# UWASIC website

Use Hugo Extended 0.136.5, the version pinned in GitHub Pages and Netlify.
Run `hugo server` for a local preview or `hugo --minify` to build into `public/`.

- Edit the homepage layout in `layouts/index.html` and its sections in `layouts/partials/home/`.
- Update projects in `content/projects/`. Set `featured: true` to show a project on the homepage.
- Edit directors and advisors in `data/team.yaml` and project leads in each project's front matter.
- Configure contact links in `config/_default/params.yaml`.
- Shared styles and scripts live in `static/uw/`.
