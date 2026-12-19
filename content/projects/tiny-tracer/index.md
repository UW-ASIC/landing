---
title: Tiny Tracer
featured: true
weight: 20
mark: TT-TRACER
tagline: The first programmable ray tracer on Tiny Tapeout!
summary: A programmable ray tracer that does division, square roots and trig functions in fixed-point arithmetic, built on a custom CORDIC architecture.
category: digital
process_tag: "Winter 26 - Fall 26"
concept: false
topics: ["Graphical Rendering"]
info:
  - { label: "Process / Tapeout", value: "IHP 130nm PDK, Tiny Tapeout, scheduled S27" }
  - { label: "Toolchain", value: "Yosys, OpenROAD, Verilator, Cocotb" }
status: in-progress
preview: render.jpg
# images in the project row slideshow, in order (first one shows first)
slides: [render.jpg, block.jpg]
block: block.jpg
block_dark: true
block_caption: Architecture, with the ray tracing unit, execution unit and functional units (ALU, multiplier, CORDIC, LUT), the SRAM scene data and the accumulator.
gallery:
  - { src: render.jpg, caption: "A ray-traced test scene." }
links:
  - { label: Documentation, url: "https://uw-asic.github.io/TinyTracer/introduction/" }
milestones:
  - { term: "F26", text: "Digital front-end design finished", done: true }
  - { term: "S27", text: "Tapeout on the IHP 130nm PDK", done: false }
---
