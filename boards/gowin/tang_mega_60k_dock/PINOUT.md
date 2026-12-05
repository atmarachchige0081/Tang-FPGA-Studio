# Tang Mega 60K Dock (Rev B) pinout

FPGA: `GW5AT-LV60PG484AC1/I0`, silicon revision B.

| Starter signal | FPGA pin | I/O |
| --- | --- | --- |
| `clk_50mhz` | `V22` | LVCMOS33 |
| `btn_n[0]` | `AA13` | LVCMOS15 |
| `btn_n[1]` | `AB13` | LVCMOS15 |
| `led_n[0]` | `P19` | LVCMOS33 |
| `led_n[1]` | `R19` | LVCMOS33 |

The board has two active-low starter inputs and two active-low starter outputs. Connect a 3.3 V common-anode LED PMOD to the connector near the left edge of the Dock. The two signals are PMOD IO0 and IO1.

[Sipeed reference constraints](https://github.com/sipeed/TangMega-60K-example/tree/639d701/pmod_led_neo) · [Setup and verification](../../../docs/TANG_MEGA.md)
