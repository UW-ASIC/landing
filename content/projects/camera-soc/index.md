---
title: Camera SoC
featured: true
weight: 10
mark: CAM-SOC
tagline: A full packaged camera, built around our own chip.
summary: Off-the-shelf sensor; everything else is ours. A custom ISP, CPU subsystem and image encoding on chip, with live display, photo capture to SD card and a gallery of previous shots.
category: digital
process_tag: "GF180MCU"
concept: false
topics: ["SoC", "Image processing", "RTL", "Physical design"]
status: in-progress
status_label: In progress
date_code: F27
domain: [Digital, SoC, Physical design]
platform: GF180MCU PDK
tools: [Physical design & verification]
preview: block.jpg
block: block.jpg
block_caption: System block diagram, with the sensor and screen off chip and the ISP, CPU subsystem, JPEG encoder, display and SD interface on chip.
highlights:
  - Off-the-shelf image sensor; the custom ISP, CPU subsystem and image encoding are designed by the team
  - Live display, takes photos and saves them to an external SD card, with access to previous captures from a gallery
  - Our first chip with physical design done in-house
relevance: Flagship camera technologies from Qualcomm, Apple and Google; smartphones, professional AV and multimedia equipment.
milestones:
  - { term: "W27", text: "Front-end design and FPGA demo", done: false }
  - { term: "F27", text: "Submission to wafer.space", done: false }
---
