[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) {
    throw 'Run this package validation on Windows; Linux cross-compilation is insufficient.'
}
$repository = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$output = Join-Path $repository 'build/windows-evidence'
New-Item -ItemType Directory -Path $output -Force | Out-Null
$installers = @(Get-ChildItem (Join-Path $repository 'studio/src-tauri/target/release/bundle/nsis') -Filter '*.exe' -File)
if ($installers.Count -ne 1) { throw 'Expected exactly one freshly built NSIS installer.' }
$installer = $installers[0]
$destination = Join-Path ([IO.Path]::GetTempPath()) ('tang-package-' + [guid]::NewGuid().ToString('N'))
$result = [ordered]@{
    status = 'running'
    revision = (& git -C $repository rev-parse HEAD)
    installer = $installer.Name
    sha256 = (Get-FileHash $installer.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    workspace = 'first-run resource provisioning without a repository checkout'
    guiAcceptance = 'not exercised'
    hardwareAcceptance = 'not exercised'
}
try {
    # NSIS requires /D as the last argument, without embedded quotation marks.
    $process = Start-Process -FilePath $installer.FullName -ArgumentList @('/S', "/D=$destination") -PassThru -Wait
    if ($process.ExitCode -ne 0) { throw "Installer exited $($process.ExitCode)." }
    $application = Join-Path $destination 'fpga-studio.exe'
    if (-not (Test-Path -LiteralPath $application -PathType Leaf)) { throw 'Installed executable was not found.' }
    $bundledWorkspace = Join-Path $destination 'workspace\fpga.ps1'
    if (-not (Test-Path -LiteralPath $bundledWorkspace -PathType Leaf)) { throw 'Installed Windows package has no bundled FPGA workspace.' }
    $previousLocalData = $env:LOCALAPPDATA
    $previousWorkspace = $env:FPGA_STUDIO_WORKSPACE
    try {
        $env:LOCALAPPDATA = Join-Path $destination 'clean-profile'
        Remove-Item Env:FPGA_STUDIO_WORKSPACE -ErrorAction SilentlyContinue
        New-Item -ItemType Directory -Path $env:LOCALAPPDATA -Force | Out-Null
        $process = Start-Process -FilePath $application -ArgumentList '--smoke-test' -WorkingDirectory $destination -PassThru -Wait
        if ($process.ExitCode -ne 0) { throw "Installed native first-run smoke test exited $($process.ExitCode)." }
        $seeded = Join-Path $env:LOCALAPPDATA 'dev.fpgastudio.desktop\workspace\fpga.ps1'
        if (-not (Test-Path -LiteralPath $seeded -PathType Leaf)) { throw 'First launch did not create a writable per-user workspace.' }
        $workspace = Split-Path -Parent $seeded
        $catalog = Get-Content -LiteralPath (Join-Path $workspace 'templates/catalog.json') -Raw | ConvertFrom-Json
        $starter = $catalog.templates | Where-Object { $_.id -eq 'mega_led_button' }
        if ($starter.supportedBoards.Count -lt 8) { throw 'Packaged Mega starter catalog is incomplete.' }
        foreach ($id in $starter.supportedBoards) {
            $package = Join-Path $workspace "boards/gowin/$id"
            $profile = Get-Content -LiteralPath (Join-Path $package 'board.json') -Raw | ConvertFrom-Json
            if ($profile.id -ne $id) { throw "Incorrect packaged Mega profile: $id" }
            foreach ($constraint in ($profile.constraints + $profile.timingConstraints)) {
                if (-not (Test-Path -LiteralPath (Join-Path $package $constraint) -PathType Leaf)) {
                    throw "Missing packaged Mega constraint: $id/$constraint"
                }
            }
        }
        $result.packagedMegaProfiles = $starter.supportedBoards

        $configPath = Join-Path $workspace 'fpga.config.psd1'
        $currentConfig = Get-Content -LiteralPath $configPath -Raw
        $oldConfig = $currentConfig.Replace('2026-10-03', '2026-07-26')
        [IO.File]::WriteAllText($configPath, $oldConfig)
        $project = Join-Path $workspace 'projects/upgrade-evidence'
        New-Item -ItemType Directory -Force -Path $project | Out-Null
        $marker = Join-Path $project 'rtl.sv'
        [IO.File]::WriteAllText($marker, '// preserved project source')
        $process = Start-Process -FilePath $application -ArgumentList '--smoke-test' -WorkingDirectory $destination -PassThru -Wait
        if ($process.ExitCode -ne 0) { throw "Installed workspace upgrade exited $($process.ExitCode)." }
        if ((Get-Content -LiteralPath $configPath -Raw) -ne $currentConfig -or
            (Get-Content -LiteralPath $marker -Raw) -ne '// preserved project source') {
            throw 'The packaged app did not refresh the old stock config while preserving project files.'
        }
        $result.installedUpgrade = 'passed'
    } finally {
        $env:LOCALAPPDATA = $previousLocalData
        if ($null -eq $previousWorkspace) { Remove-Item Env:FPGA_STUDIO_WORKSPACE -ErrorAction SilentlyContinue }
        else { $env:FPGA_STUDIO_WORKSPACE = $previousWorkspace }
    }
    $result.installedSmoke = 'passed'
    $uninstaller = Join-Path $destination 'uninstall.exe'
    if (-not (Test-Path -LiteralPath $uninstaller -PathType Leaf)) { throw 'Installed uninstaller was not found.' }
    $process = Start-Process -FilePath $uninstaller -ArgumentList '/S' -PassThru -Wait
    if ($process.ExitCode -ne 0) { throw "Uninstaller exited $($process.ExitCode)." }
    for ($attempt = 0; $attempt -lt 50 -and (Test-Path -LiteralPath $application); $attempt++) {
        Start-Sleep -Milliseconds 200
    }
    if (Test-Path -LiteralPath $application) { throw 'Uninstall left the installed application executable behind.' }
    $result.uninstall = 'passed'
    $result.status = 'passed'
} catch {
    $result.status = 'failed'
    $result.error = $_.Exception.Message
    throw
} finally {
    $result | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $output 'package-validation.json') -Encoding utf8
}
