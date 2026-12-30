# Frisoccer project layout

- The three independent games live in `claude/`, `chatgpt/` and `gemini/`. Keep each game playable directly from its own `index.html` with relative paths and its own assets.
- The root `index.html` is the shared launcher. When an edition becomes playable, replace its Coming soon entry with a link to its folder's `index.html`, update the root README and add that edition's screenshot, README and changelog. Leave the other editions intact.
- This repository and GitHub Pages are public. Player names may be written in full: the owner decided this for the Claude edition on 2026-12-29 (the ChatGPT edition uses first names with surname initials). Keep original personal photos and private exports out of commits.
- Other assistants may be working at the same time. Stage only the intended files and pull with rebase before pushing to an existing branch. Follow [VERSIONING.md](VERSIONING.md) for player-visible changes. Release only the edition you changed and keep published tags intact.
