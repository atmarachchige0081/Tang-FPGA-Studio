# Tang FPGA Studio 3.6.0

Studio now starts with a dedicated progress splash and a calm welcome page.
Your recent projects are visible, but none is opened until you choose it. The
Explorer and project-specific tools appear when a project is active.

![Studio 3.6 welcome screen](images/studio-main.png)

## Highlights

- A separate startup window reports workspace, plugin and tool checks. If a
  check needs attention, Studio offers a recovery path instead of appearing
  stuck. The saved light/dark theme is applied before splash content paints.
- Continue the last project, open another folder, or create a new one from the
  welcome page. The project wizard keeps its fields and actions reachable in
  compact windows.
- Read `.json`, `.log` and `.vcd` files in the editor. Logs and waveforms are
  read-only; very large files show only a bounded first portion. Non-UTF-8 text
  is also read-only to avoid damaging original bytes.
- Search and workbench controls have cleaner spacing and responsive behavior.
- Duplicate project creation no longer risks deleting the existing folder.
  If a new project's failed setup cannot be fully cleaned up, the error names
  the partial folder so it can be inspected safely.

![Studio 3.6 custom project wizard](images/studio-custom-project.png)

## Get started

Download the Windows desktop package or Ubuntu `.deb`/AppImage from the
[Studio release](https://github.com/atmarachchige0081/Tang-FPGA-Studio/releases/tag/v3.6.0).
Windows beginners can use the matching [guided one-file installer](https://github.com/atmarachchige0081/Tang-FPGA-Studio-Installer/releases/tag/v3.6.0)
after its separate build finishes. It guides FPGA toolchain setup; the native
Studio package by itself does not include the full toolchain. See the
[Windows](../INSTALL.md) and [Linux](LINUX.md) setup guides.

## Verification scope

Frontend and native tests, source checks, layout checks and release packaging
run before publication. GitHub Actions validates clean Windows and Ubuntu
builds and attaches packages after their gates pass. These checks do not claim
physical-board JTAG, flash or UART acceptance for every board revision; verify
your own hardware before relying on a persistent flash write.
