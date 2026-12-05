# Tang Mega 138K Dock (Rev B, C2/I1) pinout

FPGA: `GW5AST-LV138PG484AC2/I1`, silicon revision B.

| Starter signal | FPGA pin | I/O |
| --- | --- | --- |
| `clk_50mhz` | `V22` | LVCMOS33 |
| `btn_n[0]` | `AA13` | LVCMOS33 |
| `btn_n[1]` | `AB13` | LVCMOS33 |
| `led_n[0]` | `P19` | LVCMOS33 |
| `led_n[1]` | `R19` | LVCMOS33 |

The board has two active-low starter inputs and two active-low starter outputs. Connect a 3.3 V common-anode LED PMOD to the connector near the left edge of the Dock. The two signals are PMOD IO0 and IO1.

[Sipeed reference constraints](https://github.com/sipeed/TangMega-138K-example/tree/77e5003) · [Setup and verification](../../../docs/TANG_MEGA.md)
