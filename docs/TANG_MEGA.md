# Tang Mega candidate compatibility and setup

Select **Tang Mega LED and buttons**, then choose the exact carrier, silicon
revision and ordering part. For custom projects, select the FPGA family and
part before selecting the carrier. The PG484A C1/I0 marking can occur on both
138K revisions. Check the silicon revision using Sipeed's identification guide
or the board's purchase records before choosing either profile.
[Sipeed device-revision guide](https://wiki.sipeed.com/hardware/en/tang/common-doc/questions.html#How-to-Identify-Device-Version)

**Open-source support boundary:** Mega 60K and Mega 138K Rev C starter builds
use the pinned OSS CAD Suite on Windows and Ubuntu, with no Gowin EDA install.
Mega 138K Rev B (including engineering samples) lacks a verified open-source
device database and bitstream packer. It is not a build-ready target in the
Studio project wizard. The bundled Rev B manifests remain for identification
and existing vendor-configured projects, not as a claim of OSS support.
No Mega board has yet passed physical JTAG, SRAM, UART or flash acceptance.

| Carrier | FPGA and ordering part | Build route |
| --- | --- | --- |
| Mega 60K Dock | GW5AT-60B · GW5AT-LV60PG484AC1/I0 | OSS CAD Suite |
| Mega 138K Dock | GW5AST-138B · GW5AST-LV138PG484AC1/I0 | No verified OSS build; optional legacy vendor project |
| Mega 138K Dock | GW5AST-138B · GW5AST-LV138PG484AC2/I1 | No verified OSS build; optional legacy vendor project |
| Mega 138K Dock | GW5AST-138B · GW5AST-LV138PG484AES | No verified OSS build; optional legacy vendor project |
| Mega 138K Dock | GW5AST-138C · GW5AST-LV138PG484AC1/I0 | OSS CAD Suite |
| Mega 138K Pro Dock | GW5AST-138B · GW5AST-LV138FPG676AC1/I0 | No verified OSS build; optional legacy vendor project |
| Mega 138K Pro Dock | GW5AST-138B · GW5AST-LV138FPG676AES | No verified OSS build; optional legacy vendor project |
| Mega 138K Pro Dock | GW5AST-138C · GW5AST-LV138FPG676AC1/I0 | OSS CAD Suite |
| Console 60K | GW5AT-60B · GW5AT-LV60PG484AC1/I0 | OSS CAD Suite for new projects |
| Console 138K | GW5AST-138C · GW5AST-LV138PG484AC1/I0 | OSS CAD Suite |

Optional legacy Gowin EDA builds need `gw_sh` with the exact device in its catalog. The
commercial edition requires a license. Sipeed specifies Education 1.9.9+ or commercial 1.9.11.03+ for the
138K Dock and commercial 1.9.9+ for the Pro. Use a current version and check
the selected ordering part and revision. Set `GOWIN_EDA_ROOT` to the Gowin
installation directory or put `gw_sh` on PATH. The pinned OSS CAD Suite still
provides simulation and Studio's analysis netlist. Existing Console 60K
projects with a saved Gowin EDA backend continue to use that backend.
[Windows setup](../INSTALL.md) · [Ubuntu setup](LINUX.md)

## Connections and expected behavior

- Use the Dock's USB JTAG/UART port and a USB data cable. The BL616 presents
  a dual-interface FT2232-compatible USB device in the normal debugger mode.
  On Windows, use WinUSB on JTAG interface 0 and keep the UART driver on
  interface 1. On Ubuntu, install Studio's udev rules and use the serial
  device exposed by interface 1.
- The 60K and 138K Docks need a 3.3 V common-anode LED PMOD in the left-edge
  PMOD connector. The Pro and Console starters use onboard LEDs.
- Run **Simulation**, **Build**, **Detect JTAG**, then **Upload SRAM**. One
  LED should blink, the user key should light the other while held, and the
  second key should reset the blink counter. See the [board pinouts](../boards/gowin/)
  for the exact pins. Mega profiles restrict Studio programming to SRAM
  while flash verification is pending.
- Studio's serial monitor can open the debugger UART if the OS exposes it.
  The optional [UART transmit example](../templates/mega_uart/README.md)
  sends a repeating character at 115200 baud, 8N1.

## Interfaces and flash

| Carrier | Documented vendor references | Pending Studio verification |
| --- | --- | --- |
| Mega 60K Dock | PCIe x1, SDRAM example, camera-to-DVI, USB3 bridge | DDR3, SDRAM, HDMI, PCIe, Ethernet, MIPI D-PHY, SD, audio and USB3 |
| Mega 138K Dock | DDR3 UART test (Rev C), HDMI, PCIe, RGMII Ethernet, DVP, SD, USB3 bridge | All listed interfaces and MIPI |
| Mega 138K Pro Dock | DDR3, HDMI, PCIe, RGMII Ethernet, SFP+, DVP and USB2 | All listed interfaces, plus MIPI |
| Console 60K and 138K | Console schematics and Sipeed SOM examples | DDR3, HDMI, PCIe, SD, USB3 and expansion I/O |

The 60K Dock has 64 Mbit external flash. The 138K Dock has 64 or 128 Mbit
depending on SOM production date. The Pro has two 128 Mbit devices. Use the
vendor's board-specific GAO bridge or flash mode on hardware approved for
overwriting, then power-cycle and check the starter. Studio flash is
pending for every Mega profile. [60K flash procedure](https://wiki.sipeed.com/hardware/en/tang/tang-mega-60k/mega-60k.html#burn_flash) · [138K flash procedure](https://wiki.sipeed.com/hardware/en/tang/tang-mega-138k/mega-138k.html#burn_flash) · [Pro flash procedure](https://wiki.sipeed.com/hardware/en/tang/tang-mega-138k/mega-138k-pro.html#burn_flash)

## Source findings

- The Mega 60K guide abbreviates its package in the introduction, while its
  device selection instructions and Sipeed's example project specify
  `GW5AT-LV60PG484AC1/I0`, code `gw5at60b-002`. The 31004 schematic and
  official PMOD example agree on the 1.5 V button bank and the PMOD pins.
  [Guide](https://wiki.sipeed.com/hardware/en/tang/tang-mega-60k/mega-60k.html) · [Examples](https://github.com/sipeed/TangMega-60K-example/tree/639d701)
- The 138K Dock and Console guides each mention FPG676A in one FAQ. The
  138K Dock's setup section, PG484A example targets and module pinout
  corroborate PG484A. Sipeed's Rev B projects use codes `gw5ast138b-011` and
  `gw5ast138b-010`. Its Rev C DDR3 project uses `gw5ast138c-007`. The
  31005 Dock schematic confirms the PMOD and UART routing. Sipeed’s early
  USB3 designs target PG484A Rev B ES using `gw5ast138b-000`. Confirm the
  ES marking and the actual carrier before selecting that profile.
  [Guide](https://wiki.sipeed.com/hardware/en/tang/tang-mega-138k/mega-138k.html) · [Examples](https://github.com/sipeed/TangMega-138K-example/tree/77e5003)
- Pro SOM 4071/4072 and Dock 4071f/4071f2 share Sipeed schematic sets.
  The 4071f board schematic identifies the onboard LEDs, debugger UART
  and keys. The Pro guide and Sipeed `key_led` project specify FPG676A
  Rev B, and the early LED and DDR examples use the Rev B ES target.
  The Pro-specific guide’s part-selection example shows B. Sipeed’s general
  IDE guide records the July 2025 transition to C for both PG484A and
  FPG676A, confirming the separate Pro Rev C target.
  [Sipeed IDE guide](https://wiki.sipeed.com/hardware/en/tang/common-doc/get_started/install-the-ide.html)
  [Pro schematics](https://dl.sipeed.com/shareURL/TANG/Mega_138K_Pro/02_Schematic) · [Examples](https://github.com/sipeed/TangMega-138KPro-example/tree/d3cebf1)
- The Console 32001A and 32001C schematics describe a replaceable Mega SOM.
  PCB letters identify carrier revisions. The 138K carrier documentation
  and schematics do not establish which lots shipped with Rev B. The
  existing Rev C profile is the confirmed Studio target.
  [Console schematics](https://dl.sipeed.com/shareURL/TANG/Console/02_Schematic) · [60K/138K SOM and Dock schematics](https://dl.sipeed.com/shareURL/TANG/Mega_138K_60K/02_Schematic)

## Toolchain and test status

The July 26 bundle lacks both `chipdb-GW5AT-60B.bin` and
`chipdb-GW5AST-138B.bin`. The August 24 bundle has the 60B database, but
clocked 60B designs reached placement and failed with
`Unable to place cell 'clk_50mhz_IBUF_I_O_BUFG', no BELs remaining to implement cell type 'BUFG'`.
The October 3 pin follows the upstream 60B clock-routing fix.
[60B database commit](https://github.com/YosysHQ/nextpnr/commit/b17408e2) · [60B clock fix](https://github.com/YosysHQ/nextpnr/commit/e2fe86b3) · [October 3 bundle](https://github.com/YosysHQ/oss-cad-suite-build/releases/tag/2026-10-03)

The 138B Dock and Pro get through Yosys, then OSS nextpnr stops opening
`chipdb-GW5AST-138B.bin`. Current upstream nextpnr enumerates 138C and 60B
but has no 138B entry. Current Apicula's device builder has no 138B target;
its fuse-format metadata alone cannot route or pack 138B designs. Both
PG484A and FPG676A Rev B need corresponding package mappings, routing and
timing data, and validated fuse and bitstream generation. A C-revision
database substitution would also bypass a documented Rev B silicon erratum.
openFPGALoader recognizes the GW5AST-138 JTAG ID and exposes the
`tangmega138k` alias. This confirms loader code coverage. JTAG detection,
SRAM load, LED/button behavior, UART, and flash boot still need physical
evidence for each profile.
[nextpnr device list](https://github.com/YosysHQ/nextpnr/blob/ff47363/himbaechel/uarch/gowin/CMakeLists.txt) · [Apicula device builder](https://github.com/YosysHQ/apicula/blob/b392773/apycula/chipdb_builder.py) · [openFPGALoader boards](https://github.com/trabucayre/openFPGALoader/blob/ea44bb1/src/board.hpp)

## Starter build evidence

The 2026-10-03 Linux archive was downloaded and verified against
`41b1e1c669efe199ac6e3969b067b84622c365871b4bc09e6b9357ea2f001dcc`.
The matching Windows archive was also verified against
`259f18875cb308f61a540a2137c8b7a42f987500f42c156a5b8354287723c33a`.
The Windows archive contains the 60B chip database and native FPGA tools.

Local software tests ran on Debian 13 x86-64. Versions were Yosys
`0.69+187 (2f08661dd)`, nextpnr-himbaechel `0.11.1-47-ge2fe86b3`, Apicula
(Apycula 0.34), and openFPGALoader `1.1.1`. The open-source build
invokes `synth_gowin -family gw5a`, nextpnr `--device <ordering part>
--vopt family=<revision device> --freq 50`, and `gowin_pack -d <revision device>`.

The October Windows ABC executable reads the test design but asserts
`firstIn+i < p->nCos` in `timBox.c` when Yosys sends XAIGER2 timing boxes.
Studio requests XAIGER1 on Windows while keeping ABC9 mapping. The Ubuntu
runner keeps the bundle default.

| Target | Simulation | Synthesis | Placement, routing and FS packing | Physical JTAG/SRAM/UART/flash |
| --- | --- | --- | --- | --- |
| Mega 60K Dock B | Pass | Pass | Pass at 50 MHz | Pending |
| Mega 138K Dock C | Pass | Pass | Pass at 50 MHz | Pending |
| Mega 138K Dock B C1/I0 | Pass | Pass | OSS database missing; Gowin project generated, vendor implementation pending | Pending |
| Mega 138K Dock B C2/I1 | Pass | Pass | OSS database missing; Gowin project generated, vendor implementation pending | Pending |
| Mega 138K Dock B ES | Pass | Pass | OSS database missing; Gowin project generated, vendor implementation pending | Pending |
| Mega 138K Pro C | Pass | Pass | Pass at 50 MHz | Pending |
| Mega 138K Pro B C1/I0 | Pass | Pass | OSS database missing; Gowin project generated, vendor implementation pending | Pending |
| Mega 138K Pro B ES | Pass | Pass | OSS database missing; Gowin project generated, vendor implementation pending | Pending |
| Console 60K B | Pass | Pass | Pass at 50 MHz | Pending on candidate |
| Console 138K C | Pass | Pass | Pass at 50 MHz | Pending on candidate |

The same matrix built Nano 1K, 4K, 9K and 20K and Primer 20K. The shared
Linux runner passed the maintained project and template HDL checks. In the
Cloud runner `openFPGALoader -b tangmega138k --detect` returned
`unable to open ftdi device: -3 (device not found)`. Physical programming
and flash boot require a tester's board.

The hosted Windows matrix passed synthesis, place-and-route and packing for
all ten OSS targets. Hosted Ubuntu 22.04, 24.04 and 26.04 passed the board
matrix and installed-app smoke checks. Build evidence and package SHA-256
values are in the [candidate notes](RELEASE_3.6.3_CANDIDATE.md).

## Upgrading an existing workspace

Rerun the toolchain setup to install the October bundle alongside the July
bundle. The guided Windows installer refreshes installed board profiles
and templates. On native package startup, Studio adds missing packaged
resources and updates stock 3.6.2 board, catalog, runner and dependency
defaults. Source checkouts and workspaces selected with an explicit
`--workspace` use the files in that workspace.

Existing project configs stay with their saved backend and installed tool
location. On Windows, a project still pointing at the old default July
location can use a present October install if the old location is absent.
To use the new bundle with an intentionally customized config, select it
explicitly with `OSS_CAD_SUITE_ROOT`. If you customized managed workspace
files, merge the relevant candidate files before creating new Mega projects.
