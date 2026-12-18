---
title: Ethernet Trading Engine
featured: true
weight: 30
mark: TRADE-10G
tagline: A trading system designed to process Nasdaq market data over a 10G Ethernet UDP stack on custom FPGA hardware
summary: Built around a custom 10G Ethernet datapath, made entirely from student-designed peripherals and IP. Next, it grows into a complete trading system that takes live Nasdaq market data over UDP and makes trading decisions in hardware, in real time.
category: digital
process_tag: "Winter 26 - Winter 27"
concept: false
topics: ["FPGA Design", "Low Latency Datapath", "Networking"]
info:
  - { label: "Board", value: "AMD Zynq UltraScale+ RFSoC 4x2" }
  - { label: "Interface", value: "10G Ethernet, QSFP28" }
  - { label: "Toolchain", value: "AMD Vivado" }
status: in-progress
preview: block.jpg
block: block.jpg
block_caption: The 10G Ethernet datapath, from the QSFP port through the 10GBase-R PCS, MAC, frame and IP parsing, to the Zynq processing system over AXI.
links:
  - { label: GitHub, url: "https://github.com/UW-ASIC/10G-Ethernet-Parser" }
milestones:
  - { term: "S26", text: "10G Ethernet datapath finished", done: true }
  - { term: "Next", text: "Complete trading system on live market data", done: false }
---
