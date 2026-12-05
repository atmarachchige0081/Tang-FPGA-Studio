# Sipeed Tang Console 60K

This package targets the Tang Console carrier with the Tang Mega 60K SOM:
`GW5AT-LV60PG484AC1/I0`, Gowin device `GW5AT-60B`, package PG484A, and the
50 MHz input on `V22`.

The starter exposes the two active-low buttons (`AB13`, `AA13`) and two
active-low status/user LEDs (`G11`, `U12`). The 60K button bank is 1.5 V, so
its constraints intentionally use `LVCMOS15`. The on-board BL616 presents the
JTAG/programmer and UART interfaces; openFPGALoader uses board alias
`tangconsole`.

New projects use the pinned open-source nextpnr/Apicula GW5AT-60B database.
Existing projects configured for Gowin EDA still use their saved backend and
can locate `gw_sh` through `GOWIN_EDA_ROOT`.

See [PINOUT.md](PINOUT.md) for the verified carrier subset and guidance for
adding PMOD, SD, HDMI, BL616, or memory signals without polluting the beginner
starter with unused ports.
