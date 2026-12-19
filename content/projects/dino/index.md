---
title: Dino Game
featured: true
weight: 65
mark: DINO
tagline: The Chrome Dino game, as a chip. UWASIC's first project
summary: Our first project, finished in one term. A hardware version of the Chrome Dino game with VGA graphics and audio, entered in Tiny Tapeout's DemoScene competition. Taped out, then validated and demoed on real silicon.
category: digital
process_tag: "IHP SG13G2"
concept: false
topics: ["Hardware Game Logic", "VGA"]
info:
  - { label: "Process", value: "IHP 130nm (Tiny Tapeout)" }
  - { label: "Submitted", value: "W25" }
  - { label: "Silicon", value: "Validated and demoed S26" }
# Tiny Tapeout 3D layout viewer for the taped-out chip
viewer3d: "https://gds-viewer.tinytapeout.com/?model=https%3A%2F%2Fshuttle-assets.tinytapeout.com%2Fttihp25a%2Ftt_um_uwasic_dinogame%2Ftt_um_uwasic_dinogame.oas&pdk=ihp-sg13g2"
status: taped-out
preview: layout.jpg
# images in the project row slideshow, in order (first one shows first)
slides: [layout.jpg, game.jpg]
block: block.jpg
block_caption: Game architecture, with the game state and player physics, obstacle and background managers, sprite ROMs and renderers, collision detection, and the VGA, audio and controller interfaces.
sim: true
gallery:
  - { src: game.jpg, caption: "The game running." }
  - { src: layout.jpg, caption: "Layout." }
links:
  - { label: GitHub, url: "https://github.com/UW-ASIC/Dino" }
  - { label: Tiny Tapeout page, url: "https://tinytapeout.com/runs/ttihp25a/tt_um_uwasic_dinogame" }
milestones:
  - { term: "W25", text: "Submitted to Tiny Tapeout", done: true }
  - { term: "S26", text: "Taped out, validated and demoed", done: true }
---
