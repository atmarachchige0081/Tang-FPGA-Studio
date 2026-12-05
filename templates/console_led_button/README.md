# 50 MHz LED and button starter

One active-low LED blinks about every third of a second, the other lights
while the user button is held, and the second button clears the blink counter.
See the generated constraints and your board profile for the pin assignments.
For the 60K and 138K Mega Docks, connect a 3.3 V common-anode LED PMOD to the
left-edge PMOD connector. The Console and Mega 138K Pro use onboard LEDs.

Run Simulation, Build, Detect JTAG, and Upload SRAM in Studio. The matching
command-line tasks are `./fpga.ps1 sim`, `build`, `detect`, and `upload`.
The selected profile determines whether Build needs Gowin EDA in addition to
OSS CAD Suite.
