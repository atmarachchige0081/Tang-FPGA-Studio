# Tang FPGA Studio 3.6.3 candidate

This candidate adds exact Tang Mega carrier and silicon selection, a
self-checking LED/button starter, and an optional UART transmit example.
Choose the profile that matches the actual silicon revision and package.
The 60K Dock, 138K Dock Rev C, 138K Pro Rev C and new Console 60K projects build with the
checksum-pinned October 3 OSS CAD Suite. The existing Console 138K Rev C
profile also builds with that suite.

The 138K Dock Rev B and 138K Pro Rev B profiles generate target-specific
Gowin EDA projects. They pass simulation and Yosys synthesis. Gowin implementation still needs verification. Open-source Rev B
implementation requires a new chip database and packer support.

See the [compatibility matrix](TANG_MEGA.md) for all tested stages, the
programmer settings, and the flash and peripheral status. Physical SRAM,
LED/button and UART evidence on installed desktops is required before
calling any Mega target fully supported. Flash boot and peripherals have
separate test gates.

## Draft reply for issue #4

Thanks for requesting Tang Mega support. The candidate adds separate
profiles for the Mega 60K Dock, Mega 138K Dock Rev B and Rev C, and
Mega 138K Pro Dock Rev B and Rev C. The Rev B selection includes the
documented engineering samples.
If you have one of these boards and can try the candidate, please share:

1. Your exact carrier and SOM PCB markings, full FPGA marking and silicon
   revision, Windows or Ubuntu version, installer type, and FPGA tool
   versions. For the Console 138K, reports of the shipped SOM revision
   are especially helpful.
2. The result of creating and reopening the LED/button project, **Simulation**
   and **Build**. For a build failure, include the first tool error.
3. The debugger firmware, detected USB or serial interface, and output of
   **Detect JTAG**. Report **Upload SRAM** and the LED/button behavior
   separately. The non-Pro Mega Docks use a common-anode LED PMOD.
4. If you tried the optional UART example, report whether Studio received
   the repeating `U` at 115200 baud. Include the port and any driver changes.
5. Flash testing is optional and should use a board you can safely overwrite.
   If you used Sipeed's documented vendor procedure, report the flash device,
   programming and verify result, then power-cycle and check the LED starter.

The [setup and test matrix](TANG_MEGA.md) lists the exact profiles and
Gowin EDA requirements. Rev B needs a compatible Gowin EDA installation for
place and route.
