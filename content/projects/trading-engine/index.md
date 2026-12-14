---
title: Ethernet Trading Engine
featured: true
weight: 30
mark: TRADE-10G
tagline: The first student-designed low-latency trading engine.
summary: Built around a custom 10G Ethernet datapath, made entirely from student-designed peripherals and IP. Next, it grows into a complete trading system that takes live Nasdaq market data over UDP and makes trading decisions in hardware, in real time.
category: digital
process_tag: "FPGA"
concept: false
topics: ["FPGA", "Networking", "10G Ethernet", "Low latency"]
status: in-progress
status_label: In progress
date_code: S26
domain: [FPGA, Networking]
platform: AMD Zynq UltraScale+ RFSoC 4x2
tools: [AMD Vivado]
preview: block.jpg
block: block.jpg
block_caption: The 10G Ethernet datapath, from the QSFP port through the 10GBase-R PCS, MAC, frame and IP parsing, to the Zynq processing system over AXI.
highlights:
  - Custom 10G Ethernet datapath, built entirely from student-designed peripherals and IP
  - Next — take in live Nasdaq market data over UDP and make trading decisions in hardware, in real time
  - Gets its high-speed Ethernet interface from the QSFP28 port on AMD's RFSoC 4x2
  - Targeting demos around high-frequency trading, data centres and low-latency networking
relevance: High-frequency trading firms (Jane Street, HRT, Citadel, Point72); low-latency Nasdaq trading.
links:
  - { label: GitHub, url: "https://github.com/UW-ASIC/10G-Ethernet-Parser" }
milestones:
  - { term: "S26", text: "10G Ethernet datapath finished", done: true }
  - { term: "Next", text: "Complete trading system on live market data", done: false }
---
