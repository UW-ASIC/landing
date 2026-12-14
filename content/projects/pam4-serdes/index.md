---
title: PAM4 SerDes
featured: true
weight: 40
mark: PAM4-56G
tagline: 64 lanes in, one 56 Gb/s stream out, and back again.
summary: A full PAM4 SerDes transceiver that turns 64 parallel lanes at 875 Mb/s into one 56 Gb/s stream. More than 40 circuit blocks, all designed by students, including transmit and receive equalization, a 14 GHz PLL and clock and data recovery.
category: analog
process_tag: "ASAP7"
concept: false
topics: ["Mixed-signal", "SerDes", "PLL", "Verilog-A"]
status: in-progress
status_label: In progress
date_code: F26
domain: [Analog, Mixed-signal]
platform: ASAP7 (7nm FinFET PDK)
tools: [Verilog-A]
preview: block.jpg
block: block.jpg
block_caption: The whole link, with the transmitter (clock generation, serializer path, PAM4 driver), the channel, and the receiver (analog front end, decision, clock and data recovery, deserializer).
highlights:
  - 64 parallel lanes at 875 Mb/s to one 56 Gb/s stream, and back
  - 40+ circuit blocks designed by students
  - Transmitter and receiver equalization, a 14 GHz PLL, and clock and data recovery
  - Full-system Verilog-A model finished in Fall 2026, error-free in simulation
links:
  - { label: Documentation, url: "https://uw-asic.github.io/PAM4SerDes/" }
milestones:
  - { term: "F26", text: "Full-system Verilog-A model, error-free in simulation", done: true }
  - { term: "Now", text: "Transistor-level schematics and layout", done: false }
---
