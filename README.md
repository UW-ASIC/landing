# UWASIC website

Use Hugo 0.172.3, the version pinned in GitHub Pages and Netlify.
Run `hugo server` for a local preview or `hugo --minify` to build into `public/`.

- Edit the homepage layout in `layouts/index.html` and its sections in `layouts/partials/home/`.
- Update projects in `content/projects/`. Digital and analog projects appear at `/#projects`, ordered by weight within each group.
- Edit directors and advisors in `data/team.yaml` and project leads in each project's front matter.
- Configure contact links in `config/_default/params.yaml`.
- Shared styles and scripts live in `static/uw/`.

## Dino simulator

Choose a saved cycle and press Skip to jump directly to that position. The 11
checkpoints span 0 through 100 million cycles in 10-million increments. Selecting
0 restores the initial circuit and screen. Playback resumes at the selected speed.

Run `node scripts/generate-dino-checkpoints.cjs` with Node.js 22 to regenerate
`static/dino-checkpoints/` after changing the circuit, simulator logic or WebAssembly.
The generator is only needed when updating snapshots. Hugo serves them as static files.
Snapshots assume the demo’s fixed input sequence.
