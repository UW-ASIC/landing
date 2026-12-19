---
title: Cryptographic Accelerator
featured: true
weight: 65
mark: AES-SHA
tagline: A hardware AES-256 engine that takes encryption off the CPU
summary: "Built for IoT and embedded devices that need to keep their data secure without burning CPU cycles and battery on it. This takes over AES-256 encryption entirely, so the processor only has to point to the data and pick up the result, and is designed to take on more engines like SHA-256 hashing down the line!"
category: digital
process_tag: "Summer 25 - Fall 26"
concept: false
topics: ["Hardware Security", "Hashing Algorithms"]
info:
  - { label: "Process / Tapeout", value: "SkyWater 130nm PDK, Tiny Tapeout, submitted S26" }
  - { label: "Toolchain", value: "Yosys, OpenROAD, Verilator, Cocotb" }
# Tiny Tapeout 3D layout viewer for the taped-out chip
viewer3d: "https://gds-viewer.tinytapeout.com/?model=https%3A%2F%2Fshuttle-assets.tinytapeout.com%2Fttsky26a%2Ftt_um_uwasic_crypto%2Ftt_um_uwasic_crypto.oas&pdk=sky130A"
status: taped-out
preview: layout.jpg
# images in the project row slideshow, in order (first one shows first)
slides: [layout.jpg, block.jpg]
slide_labels: { block.jpg: "Microarchitecture" }
block: block.jpg
block_dark: true
block_caption: Top level, with the AES and SHA cores on a shared data bus, the control unit and the memory interface between the host CPU and external memory.
gallery:
  - { src: layout.jpg, caption: "Layout." }
# lead order (current members still link to their team cards)
project_leads:
  - { name: "Ryan Ellis" }
  - { name: "Gerry Chen" }
  - { name: "Damir Gazizullin" }
links:
  - { label: GitHub, url: "https://github.com/UW-ASIC/Crypto-Digital-Top" }
---
