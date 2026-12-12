# Tang FPGA Studio 3.7.0 — Tang Mega open-source preview

This is a **prerelease**, not a claim that every Tang Mega board is fully
supported. It integrates the Tang Mega implementation and Windows diagnostic
branches into master. The new project wizard identifies the exact carrier and
silicon revision, includes a self-checking LED/button starter, and offers an
optional UART transmit example.

## What builds without Gowin EDA

With the checksum-pinned 2026-10-03 OSS CAD Suite, the Mega 60K Dock, Mega
138K Dock Rev C, and Mega 138K Pro Dock Rev C starter projects pass simulation,
synthesis, place-and-route, and bitstream packing on Windows and Ubuntu. New
Console 60K projects and the existing Console 138K Rev C profile also use the
open-source route. Select the profile matching the physical SOM revision and
package; a shared ordering part does not identify whether a 138K device is
Rev B or Rev C.

## What is not yet supported

- **Mega 138K Rev B**, including Dock and Pro engineering samples, has no
  verified open-source nextpnr/Apicula chip database and bitstream flow. The
  project wizard does not offer it as a build-ready new target. Existing
  vendor-configured projects remain readable; their optional Gowin EDA route
  is not part of this open-source support claim.
- JTAG detection, SRAM upload, LED/button behavior, UART, and flash boot have
  not been physically verified on a Mega board. Studio restricts Mega
  programming to SRAM while flash validation is pending.
- The companion guided one-file Windows installer failed its dependency-install
  validation for this candidate. **Use only the app-only Windows package plus
  the separate, checksum-verified setup in [INSTALL.md](https://github.com/atmarachchige0081/Tang-FPGA-Studio/blob/v3.7.0/INSTALL.md).** The
  guided installer is not being synchronized or published for this prerelease.

The exact profile matrix and test evidence are in [Tang Mega compatibility](https://github.com/atmarachchige0081/Tang-FPGA-Studio/blob/v3.7.0/docs/TANG_MEGA.md)
and the [candidate technical notes](https://github.com/atmarachchige0081/Tang-FPGA-Studio/blob/v3.7.0/docs/RELEASE_3.6.3_CANDIDATE.md). Issue
[#4](https://github.com/atmarachchige0081/Tang-FPGA-Studio/issues/4) remains
open until Rev B has an open-source bitstream flow and real Mega hardware is
tested.

## Verification

The Linux AppImage now retains the Tauri-bundled WebKitGTK 4.1 runtime instead
of removing it after packaging. CI must launch its main window in a
network-disabled Ubuntu 22.04 container with no system WebKitGTK 4.1 before
the AppImage is published. This verifies a glibc 2.35 host baseline; older
distributions remain unverified. See issue
[#5](https://github.com/atmarachchige0081/Tang-FPGA-Studio/issues/5).

The integration commit passed the Windows FPGA toolchain and installed app-only
package checks, Ubuntu 22.04/24.04/26.04 native package and WebKit checks, and
frontend/Rust/Python quality gates. The 3.7.0 tag must pass the same checks
before downloadable packages are attached. A passing software build is not
physical-board acceptance.
