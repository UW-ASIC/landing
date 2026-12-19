---
title: PAM4 SerDes
featured: true
weight: 40
mark: PAM4-56G
tagline: 64 lanes in, one 56 Gb/s stream out, and back again
summary: A full PAM4 SerDes transceiver that turns 64 parallel lanes at 875 Mb/s into one 56 Gb/s stream. More than 40 circuit blocks, all designed by students, including transmit and receive equalization, a 14 GHz PLL and clock and data recovery.
category: analog
process_tag: "Summer 26 - Summer 27"
concept: false
topics: ["Mixed-Signal Design", "High-Speed SerDes", "Behavioural Modelling"]
info:
  - { label: "Process", value: "ASAP7 7nm FinFET PDK" }
  - { label: "Link", value: "64 × 875 Mb/s lanes to 56 Gb/s PAM4" }
  - { label: "Modelling", value: "Verilog-A" }
status: in-progress
preview: block.jpg
block: block.jpg
block_caption: The whole link, with the transmitter (clock generation, serializer path, PAM4 driver), the channel, and the receiver (analog front end, decision, clock and data recovery, deserializer).
links:
  - { label: Documentation, url: "https://uw-asic.github.io/PAM4SerDes/" }
milestones:
  - { term: "F26", text: "Full-system Verilog-A model, error-free in simulation", done: true }
  - { term: "Now", text: "Transistor-level schematics and layout", done: false }
# leads who are no longer on the team (current members are set in data/team.yaml)
project_leads:
  - { name: "Omar El-Sawy", linkedin: "https://www.linkedin.com/in/omar-el-sawy/" }
  - { name: "David Gao", linkedin: "https://www.linkedin.com/in/david-q-gao/" }
  - { name: "Ethan Sun" }
---
