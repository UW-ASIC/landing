---
title: Crypto Accelerator
featured: true
weight: 65
mark: AES-SHA
tagline: An AES-256 accelerator that encrypts straight from memory
summary: "With just three memory addresses from the CPU, this fetches the key and text from external flash, encrypts them, and writes the result back on its own. Built around a shared data bus so more engines like SHA-256 can be added, and a single shared S-box to fit AES-256 into 8 Tiny Tapeout tiles!"
category: digital
process_tag: "SKY130"
concept: false
topics: ["Hardware Security", "Hashing Algorithms"]
info:
  - { label: "Process", value: "SkyWater SKY130 PDK" }
  - { label: "Algorithms", value: "AES-256" }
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
links:
  - { label: GitHub, url: "https://github.com/UW-ASIC/Crypto-Digital-Top" }
---
