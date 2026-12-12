# Tang FPGA Studio 3.7.1 — Linux AppImage launcher hotfix

The v3.7.0 AppImage restored its WebKitGTK bundle, but the AppImage catalog
found that linuxdeploy packaged `AppRun.wrapped` without execute permission
for users other than the packaging owner. Its root-mounted test could not
start the application. This hotfix retains the complete Tauri/WebKit bundle,
makes the AppDir accessible to other users, and repacks the AppImage.

Linux CI checks both launchers through a read-only bind mount owned by a
different user, then starts the published AppImage without network access or
system WebKitGTK 4.1 and requires the main window to appear. Ubuntu 22.04
(glibc 2.35) is the oldest verified runtime baseline; older systems are not
claimed. The `.deb` and Windows app-only packages are rebuilt from the same
tag and verified by the release pipeline.

Tang Mega support remains as documented in the [3.7.0 notes](RELEASE_3.7.0.md):
the 60K and 138K Rev C open-source paths are available, while 138K Rev B has
no verified open-source bitstream flow and physical Mega-board programming
has not been validated. The separate guided one-file Windows installer must
pass its own dependency-install validation before being recommended.

After the fixed AppImage is published and checked, request `/retest` on the
[AppImage catalog PR](https://github.com/AppImage/appimage.github.io/pull/12839).
