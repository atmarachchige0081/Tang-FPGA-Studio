# Tang FPGA Studio 3.6.3 candidate

This candidate adds exact Tang Mega carrier and silicon selection, a
self-checking LED/button starter, and an optional UART transmit example.
Choose the profile that matches the actual silicon revision and package.
The 60K Dock, 138K Dock Rev C, 138K Pro Rev C and new Console 60K projects build with the
checksum-pinned October 3 OSS CAD Suite. The existing Console 138K Rev C
profile also builds with that suite.

Mega 138K Rev B is **not supported by the open-source build flow** in this
candidate. Its packages can identify the exact device, but the project wizard
does not present them as build-ready. Existing vendor-configured Rev B projects
can still generate target-specific Gowin EDA projects; simulation and Yosys
synthesis passed, but vendor implementation has not been verified. Rev B needs
an open-source chip database and packer support before it can meet the
Gowin-EDA-free support goal. No Gowin EDA installation is required for the
three open-source Mega starter targets.

See the [compatibility matrix](TANG_MEGA.md) for all tested stages, the
programmer settings, and the flash and peripheral status. Physical SRAM,
LED/button and UART evidence on installed desktops is required before
calling any Mega target fully supported. Flash boot and peripherals have
separate test gates.

This is a candidate, **not an all-Mega-boards release**. Do not mark issue #4
complete on the strength of software CI alone.

## Candidate downloads and software acceptance

All linked packages were built from
[`13da407`](https://github.com/atmarachchige0081/Tang-FPGA-Studio/commit/13da407454f93fbc37fe3429d136726ea0ade84a).
The artifact ZIPs contain the installers and their validation evidence.
Windows users can install the app-only package and run the pinned toolchain
setup separately as described in [INSTALL.md](../INSTALL.md).

| Platform | Verified package checks | Candidate artifact |
| --- | --- | --- |
| Windows x64 hosted validation | NSIS first run, eight Mega package manifests (not eight OSS builds), workspace upgrade, uninstall | [App-only installer](https://github.com/atmarachchige0081/Tang-FPGA-Studio/actions/runs/47550475090/artifacts/15945838559) |
| Ubuntu 22.04 x64 | Installed Debian package, native WebKit project workflow, AppImage smoke | [.deb and AppImage](https://github.com/atmarachchige0081/Tang-FPGA-Studio/actions/runs/47550475094/artifacts/15945343292) |
| Ubuntu 24.04 x64 | Installed Debian package, native WebKit project workflow, AppImage smoke | [.deb and AppImage](https://github.com/atmarachchige0081/Tang-FPGA-Studio/actions/runs/47550475094/artifacts/15945703682) |
| Ubuntu 26.04 x64 | Installed Debian package, native WebKit project workflow, AppImage smoke | [.deb and AppImage](https://github.com/atmarachchige0081/Tang-FPGA-Studio/actions/runs/47550475094/artifacts/15946043232) |

The Windows-hosted FPGA matrix passed all ten board builds. The pinned
Windows setup, simulation and a maintained Primer build also passed under
Windows PowerShell 5.1. The Linux native package checks created and reopened
Mega projects, built the three supported OSS Mega starters, and checked
Gowin project generation for the tested Rev B fallbacks. Physical
Windows 10 and 11 acceptance still needs tester workstations.
[Windows FPGA evidence](https://github.com/atmarachchige0081/Tang-FPGA-Studio/actions/runs/47550475090/artifacts/15945777323) · [PowerShell 5.1 run](https://github.com/atmarachchige0081/Tang-FPGA-Studio/actions/runs/47550948773)

The separate guided Windows installer was built for diagnostics. Its
embedded dependency setup exited with code 1 and opened a modal during
silent validation. A fresh diagnostic run reproduced the modal and then
successfully executed the installed PowerShell dependency script directly
from the same workspace. The candidate download for Windows is the
verified app-only NSIS package with separate setup.
[Guided installer and validation evidence](https://github.com/atmarachchige0081/Tang-FPGA-Studio/actions/runs/47550475135/artifacts/15945734817) · [Guided install reproduction](https://github.com/atmarachchige0081/Tang-FPGA-Studio/actions/runs/47552663608)

| Package | SHA-256 |
| --- | --- |
| Windows app-only installer | `a230785c9929f138c327bd0c29ac231e7cb9d375e76c2fd0f8372b835db5c87c` |
| Ubuntu 22.04 .deb | `db5a7d8153294725d429f14684b3f9ffc750d7aaa4de7a67a21947da2b36152d` |
| Ubuntu 22.04 AppImage | `e75556ebc82f82011eabf73877dde1c68f608ceb139add33ca4054cd8144631b` |
| Ubuntu 24.04 .deb | `b9c1ce77d8b759e3fbda4891f5be25c0227364e418c99fc9a24a3960dfd5ae11` |
| Ubuntu 24.04 AppImage | `832ced321d5c529d35cd42630a6f202811824d568895c56036694b8cb0eca395` |
| Ubuntu 26.04 .deb | `086595526dd535cf20ac31fb07e3cddf36e2924c5be810d958fcbf2a69e680da` |
| Ubuntu 26.04 AppImage | `d76464924a00847799e0dbcd23dd6969daef5317e710f22a47bb44d8206a0042` |

## Draft reply for issue #4

Thanks for requesting Tang Mega support. The candidate adds separate
profiles for the Mega 60K Dock, Mega 138K Dock Rev B and Rev C, and
Mega 138K Pro Dock Rev B and Rev C. The Rev B selection includes the
documented engineering samples.
If you have one of these boards and can try the [candidate downloads](#candidate-downloads-and-software-acceptance), please share:

1. Your exact carrier and SOM PCB markings, full FPGA marking and silicon
   revision, Windows or Ubuntu version, installer type, and FPGA tool
   versions. For the Console 138K, reports of the shipped SOM revision
   are especially helpful.
2. The result of creating and reopening the LED/button project, **Simulation**
   and **Build**. For a build failure, include the first tool error.
3. The debugger firmware, detected USB or serial interface, and output of
   **Detect JTAG**. Report **Upload SRAM** and the LED/button behavior
   separately. The non-Pro Mega Docks use a common-anode LED PMOD.
4. If you tried the optional UART example, report whether Studio received
   the repeating `U` at 115200 baud. Include the port and any driver changes.
5. Flash testing is optional and should use a board you can safely overwrite.
   If you used Sipeed's documented vendor procedure, report the flash device,
   programming and verify result, then power-cycle and check the LED starter.

The [setup and test matrix](TANG_MEGA.md) lists the exact profiles and
open-source limitations. Rev B cannot be built to a bitstream with the pinned
open-source toolchain; a vendor tool is an optional legacy workaround, not a
requirement for supported Mega projects.
