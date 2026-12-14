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
topics: ["Analog", "ML acceleration", "Data converters", "Layout"]
status: in-progress
status_label: Layout underway
date_code: ""
domain: [Analog]
platform: SkyWater SKY130
preview: layout.jpg
block: ""
gallery:
  - { src: layout.jpg, caption: "Layout in progress." }
highlights:
  - Full signal chain — input DACs, sample-and-hold, capacitor crossbar, SAR ADCs and StrongARM comparators
  - Transistor-level schematics of the core blocks pass simulation across process corners, from -40 °C to 125 °C
  - Layout underway, with tapeout planned on Tiny Tapeout
links:
  - { label: GitHub, url: "https://github.com/UW-ASIC/Matrix-Vector-Multiplier" }
milestones:
  - { term: "Done", text: "Core-block schematics verified across corners and -40 °C to 125 °C", done: true }
  - { term: "Now", text: "Layout", done: false }
  - { term: "Next", text: "Tapeout on Tiny Tapeout", done: false }
---
