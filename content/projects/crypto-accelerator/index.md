---
title: Crypto Accelerator
featured: true
weight: 70
mark: AES-SHA
tagline: A scalable AES / SHA-256 encryption accelerator in silicon
summary: A scalable cryptographic accelerator for AES and SHA-256 encryption, for IoT devices that need to cut CPU cycles and save energy. An exercise in logic optimization, with a big focus on control flow and arbitration logic.
category: digital
process_tag: "SKY130"
concept: false
topics: ["Hardware Security", "Hashing Algorithms"]
info:
  - { label: "Process", value: "SkyWater SKY130 PDK" }
  - { label: "Algorithms", value: "AES, SHA-256" }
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
