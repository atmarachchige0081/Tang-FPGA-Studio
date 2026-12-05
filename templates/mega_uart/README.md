# Tang Mega UART transmit example

Create and build the LED/button starter first. Copy
`mega_uart_tx.sv` into the project's `rtl/` folder. Add
`output logic uart_tx` to the top-level ports and instantiate the example.

```systemverilog
mega_uart_tx uart_example (.clk(clk_50mhz), .tx(uart_tx));
```

Append these two lines to the project's selected CST. For a 138K Pro Dock,
replace `U15` with `P15`. The 60K and 138K non-Pro Docks use `U15`.

```text
IO_LOC "uart_tx" U15;
IO_PORT "uart_tx" IO_TYPE=LVCMOS33 PULL_MODE=NONE DRIVE=4 BANK_VCCIO=3.3;
```

Rebuild and upload to SRAM. In Studio's serial monitor select the UART
interface from the same USB cable, 115200 baud, 8 data bits, no parity,
1 stop bit and no flow control. Expect one ASCII `U` every half second.
Declare `logic uart_tx;` in `sim/tb_top.sv` so its wildcard port connection
includes the new output. The original simulation still checks the LEDs and
buttons.
The Sipeed 31004/31005 and 4071f schematics show the corresponding BL616
receive connections. Confirm physical UART behavior on your board.
