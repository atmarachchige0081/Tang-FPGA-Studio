`timescale 1ns/1ps
`default_nettype none

// Send ASCII U at 115200 baud and leave the line idle between frames.
module mega_uart_tx #(
    parameter integer CLOCK_HZ = 50_000_000,
    parameter integer BAUD = 115_200,
    parameter integer FRAME_INTERVAL = CLOCK_HZ / 2
) (
    input  logic clk,
    output logic tx
);
    localparam integer BIT_CYCLES = (CLOCK_HZ + BAUD / 2) / BAUD;
    localparam integer FRAME_CYCLES = 10 * BIT_CYCLES;
    localparam integer COUNTER_WIDTH = $clog2(FRAME_INTERVAL);
    localparam integer BIT_COUNTER_WIDTH = $clog2(BIT_CYCLES);
    localparam logic [COUNTER_WIDTH-1:0] LAST_CYCLE = COUNTER_WIDTH'(FRAME_INTERVAL - 1);
    localparam logic [COUNTER_WIDTH-1:0] END_FRAME = COUNTER_WIDTH'(FRAME_CYCLES);
    localparam logic [BIT_COUNTER_WIDTH-1:0] LAST_BIT_CYCLE = BIT_COUNTER_WIDTH'(BIT_CYCLES - 1);

    logic [COUNTER_WIDTH-1:0] cycle = '0;
    logic [BIT_COUNTER_WIDTH-1:0] bit_cycle = '0;
    logic [9:0] frame = {1'b1, 8'h55, 1'b0};

    always_ff @(posedge clk) begin
        if (cycle == LAST_CYCLE) begin
            cycle <= '0;
            bit_cycle <= '0;
            frame <= {1'b1, 8'h55, 1'b0};
        end else begin
            cycle <= cycle + 1'b1;
            if (cycle < END_FRAME) begin
                if (bit_cycle == LAST_BIT_CYCLE) begin
                    bit_cycle <= '0;
                    frame <= {1'b1, frame[9:1]};
                end else begin
                    bit_cycle <= bit_cycle + 1'b1;
                end
            end
        end
    end

    assign tx = frame[0];
endmodule

`default_nettype wire
