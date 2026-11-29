import { execFileSync } from 'node:child_process';
import { chmodSync, cpSync, lstatSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export function prepareWorkspace() {
  const repository = fileURLToPath(new URL('../..', import.meta.url));
  const destination = path.join(repository, 'studio/src-tauri/resources/workspace');
  const entries = ['fpga.ps1', 'fpga.config.psd1', 'rtl', 'sim', 'constraints', 'scripts', 'projects', 'templates', 'boards', 'ip', 'plugins', 'ide', 'docs', 'LICENSE'];
  // A local package must not accidentally include private, untracked projects.
  const tracked = execFileSync('git', ['ls-files', '-z', '--', ...entries], { cwd: repository })
    .toString('utf8').split('\0').filter(Boolean);
  if (!tracked.includes('fpga.ps1') || !tracked.includes('projects/AGENTS.md')) {
    throw new Error('The checked-out FPGA workspace is incomplete; refusing to bundle it.');
  }
  rmSync(destination, { recursive: true, force: true });
  mkdirSync(destination, { recursive: true });
  for (const file of tracked) {
    const source = path.join(repository, file);
    if (!lstatSync(source).isFile()) throw new Error(`Refusing to bundle a non-file: ${file}`);
    const target = path.join(destination, file);
    mkdirSync(path.dirname(target), { recursive: true });
    cpSync(source, target);
  }
  function permissions(directory) {
    chmodSync(directory, 0o755);
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const target = path.join(directory, entry.name);
      if (entry.isDirectory()) permissions(target);
      else if (entry.isFile()) chmodSync(target, entry.name.endsWith('.sh') ? 0o755 : 0o644);
      else throw new Error(`Unsupported packaged resource: ${target}`);
    }
  }
  if (process.platform !== 'win32') permissions(destination);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) prepareWorkspace();
