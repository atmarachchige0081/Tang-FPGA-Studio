# Tang Mega 138K Pro Dock (Rev B, ES) pinout

FPGA: `GW5AST-LV138FPG676AES`, silicon revision B.

| Starter signal | FPGA pin | I/O |
| --- | --- | --- |
| `clk_50mhz` | `P16` | LVCMOS33 |
| `btn_n[0]` | `F15` | LVCMOS33 |
| `btn_n[1]` | `K16` | LVCMOS33 |
| `led_n[0]` | `J14` | LVCMOS33 |
| `led_n[1]` | `R26` | LVCMOS33 |

The board has two active-low starter inputs and two active-low starter outputs. The starter uses the onboard oscillator, KEY0, RESET, and user LEDs 0 and 1.

[Sipeed reference constraints](https://github.com/sipeed/TangMega-138KPro-example/tree/d3cebf1/key_led) · [Setup and verification](../../../docs/TANG_MEGA.md)
