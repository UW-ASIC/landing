---
title: Dino Game
featured: true
weight: 65
mark: DINO
tagline: "The Chrome Dino game implemented on silicon. UWASIC's first chip!"
summary: "Reads a gamepad Pmod for jump and duck, and drives VGA video and audio straight from the chip. With no gamepad connected, its built-in autoplayer takes over and plays on its own. Taped out through Tiny Tapeout, then validated and demoed on real silicon. See the game logic in detail and watch the chip play live with the button below!"
category: digital
process_tag: "Winter 25"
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
