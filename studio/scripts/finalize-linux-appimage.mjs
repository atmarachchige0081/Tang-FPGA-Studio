import { existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

// linuxdeploy can preserve mode 0770 when it renames Tauri's cached AppRun
// launcher to AppRun.wrapped. An AppImage mounted by root then fails for a
// regular user, even though extract-and-run as the owner works. Preserve the
// entire Tauri/WebKit bundle, make the AppDir accessible, and repack it.
const studio = fileURLToPath(new URL('..', import.meta.url));
const target = process.env.CARGO_TARGET_DIR ?? path.join(studio, 'src-tauri/target');
const directory = path.resolve(studio, target, 'release/bundle/appimage');
const appdir = path.join(directory, 'Tang FPGA Studio.AppDir');
const apprun = path.join(appdir, 'AppRun');
const wrapped = path.join(appdir, 'AppRun.wrapped');
if (!existsSync(apprun) || !existsSync(wrapped)) {
  throw new Error('Tauri AppImage launchers are missing; refusing to publish an unverified package');
}
const images = readdirSync(directory).filter((entry) => entry.endsWith('.AppImage'));
if (images.length !== 1) throw new Error(`Expected one Tauri AppImage, found ${images.length}`);

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { stdio: 'inherit', env });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed with exit code ${result.status ?? 'unknown'}`);
}
run('chmod', ['-R', 'a+rX', appdir]);
run('chmod', ['a+rx', apprun, wrapped]);
const cache = process.env.XDG_CACHE_HOME ?? path.join(os.homedir(), '.cache');
const packer = path.join(cache, 'tauri/linuxdeploy-plugin-appimage.AppImage');
if (!existsSync(packer)) throw new Error('Tauri AppImage packer is missing; refusing to publish the old image');
run(packer, ['--appdir', appdir], {
  ...process.env,
  APPIMAGE_EXTRACT_AND_RUN: '1',
  ARCH: 'x86_64',
  OUTPUT: path.join(directory, images[0]),
});
