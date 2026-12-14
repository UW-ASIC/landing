---
title: Matrix-Vector Multiplier
featured: true
weight: 50
mark: MVM-CAP
tagline: An analog matrix math engine that computes with capacitors instead of logic gates.
summary: A full signal chain of input DACs, sample-and-hold, a capacitor crossbar, SAR ADCs and StrongARM comparators.
category: analog
process_tag: "SKY130"
concept: false
topics: ["Capacitor crossbar", "SAR ADCs", "Verified −40 to 125 °C"]
info:
  - { label: "Process", value: "SkyWater SKY130" }
  - { label: "Tapeout", value: "Tiny Tapeout, planned" }
  - { label: "Toolchain", value: "" }
status: in-progress
preview: layout.jpg
block: ""
gallery:
  - { src: layout.jpg, caption: "Layout in progress." }
links:
  - { label: GitHub, url: "https://github.com/UW-ASIC/Matrix-Vector-Multiplier" }
milestones:
  - { term: "Done", text: "Core-block schematics verified across corners and -40 °C to 125 °C", done: true }
  - { term: "Now", text: "Layout", done: false }
  - { term: "Next", text: "Tapeout on Tiny Tapeout", done: false }
---
