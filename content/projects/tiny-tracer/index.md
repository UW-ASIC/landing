---
title: Tiny Tracer
featured: true
weight: 20
mark: TT-TRACER
tagline: The first programmable ray tracer on Tiny Tapeout.
summary: A programmable ray tracer that does division, square roots and trig functions in fixed-point arithmetic, built on a custom CORDIC architecture.
category: digital
process_tag: "IHP SG13G2"
concept: false
topics: ["RTL", "Graphics", "Fixed-point math", "CORDIC", "Verification"]
status: in-progress
status_label: Tapeout S27
date_code: S27
domain: [Digital, Graphics]
platform: IHP 130nm PDK
tools: [Yosys, OpenROAD, Verilator, Cocotb]
preview: render.jpg
block: block.jpg
block_dark: true
block_caption: Architecture, with the ray tracing unit, execution unit and functional units (ALU, multiplier, CORDIC, LUT), the SRAM scene data and the accumulator.
gallery:
  - { src: render.jpg, caption: "A ray-traced test scene." }
highlights:
  - Division, square roots and trig functions in fixed-point arithmetic
  - Custom CORDIC architecture and implementation
  - Digital front-end design finished in F26
relevance: Graphics engines such as GPUs and ray tracers; AMD Radeon Graphics and NVIDIA RTX.
links:
  - { label: Documentation, url: "https://uw-asic.github.io/TinyTracer/introduction/" }
milestones:
  - { term: "F26", text: "Digital front-end design finished", done: true }
  - { term: "S27", text: "Tapeout on the IHP 130nm PDK", done: false }
---
