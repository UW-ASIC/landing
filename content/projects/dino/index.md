---
title: Dino Game
featured: true
weight: 70
mark: DINO
tagline: "The Chrome Dino game implemented on silicon. UWASIC's first chip!"
summary: "With a gamepad Pmod registering player input, and VGA video and audio output driven straight from the chip, this also comes with an autoplayer mode that plays the game on its own when no gamepad is connected. Taped out through Tiny Tapeout, then validated and demoed on real silicon. You may see details on the game logic and the chip played live by clicking the button below!"
category: digital
process_tag: "Winter 25"
concept: false
topics: ["Hardware Game Logic", "VGA"]
info:
  - { label: "Process / Tapeout", value: "IHP 130nm PDK, Tiny Tapeout, submitted W25" }
  - { label: "Bring-up", value: "Validated and demoed S26" }
# Tiny Tapeout 3D layout viewer for the taped-out chip
viewer3d: "https://gds-viewer.tinytapeout.com/?model=https%3A%2F%2Fshuttle-assets.tinytapeout.com%2Fttihp25a%2Ftt_um_uwasic_dinogame%2Ftt_um_uwasic_dinogame.oas&pdk=ihp-sg13g2"
status: taped-out
# working silicon: adds the "Chip validated" badge
validated: true
# leads who are no longer on the team (current members are set in data/team.yaml)
project_leads:
  - { name: "Roni Kant", linkedin: "https://www.linkedin.com/in/roni-kant/" }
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
