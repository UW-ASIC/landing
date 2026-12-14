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
topics: ["AES + SHA-256", "Arbitration logic", "Highly parametric"]
info:
  - { label: "Process", value: "SkyWater SKY130 PDK" }
  - { label: "Algorithms", value: "AES, SHA-256" }
  - { label: "Toolchain", value: "Yosys, OpenROAD, Verilator, Cocotb" }
status: taped-out
preview: layout.jpg
block: block.jpg
block_dark: true
block_caption: Top level, with the AES and SHA cores on a shared data bus, the control unit and the memory interface between the host CPU and external memory.
gallery:
  - { src: layout.jpg, caption: "Layout." }
links:
  - { label: GitHub, url: "https://github.com/UW-ASIC/Crypto-Digital-Top" }
---
