# Frisoccer project layout

- The three independent games live in `Claude/`, `ChatGPT/` and `Gemini/`. Keep each game playable directly from its own `index.html` with relative paths and its own assets.
- The root `index.html` is the shared launcher. When an edition becomes playable, replace its Coming soon entry with a link to its folder's `index.html`, update the root README and add that edition's screenshot, README and changelog. Leave the other editions intact.
- This repository and GitHub Pages are public. Use first names with surname initials only. Keep full names, original personal photos and private exports out of commits.
- Other assistants may be working at the same time. Stage only the intended files and pull with rebase before pushing to an existing branch. Follow [VERSIONING.md](VERSIONING.md) for player-visible changes. Release only the edition you changed and keep published tags intact.
