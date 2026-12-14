---
title: Crypto Accelerator
featured: true
weight: 70
mark: AES-SHA
tagline: A scalable AES / SHA-256 encryption accelerator in silicon.
summary: A scalable cryptographic accelerator for AES and SHA-256 encryption, for IoT devices that need to cut CPU cycles and save energy. An exercise in logic optimization, with a big focus on control flow and arbitration logic.
category: digital
process_tag: "SKY130"
concept: false
topics: ["RTL", "Security", "Verification", "Physical design"]
status: taped-out
status_label: Taped out
date_code: ""
domain: [Digital, Security]
platform: SkyWater SKY130 PDK
tools: [Yosys, OpenROAD, Verilator, Cocotb]
preview: layout.jpg
block: block.jpg
block_dark: true
block_caption: Top level, with the AES and SHA cores on a shared data bus, the control unit and the memory interface between the host CPU and external memory.
gallery:
  - { src: layout.jpg, caption: "Layout." }
highlights:
  - Scalable AES / SHA-256 accelerator; can serve an IoT device by cutting CPU cycles with better energy efficiency
  - Big focus on control flow and arbitration logic, including arbiter design
  - Highly parametric design
  - Vendor memory Verilog model integration and verification
relevance: Hardware security and data encryption; embedded MCUs (STMicro, Nordic Semi) and IoT devices.
links:
  - { label: GitHub, url: "https://github.com/UW-ASIC/Crypto-Digital-Top" }
---
