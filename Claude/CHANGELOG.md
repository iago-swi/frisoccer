# Frisoccer · Claude changelog

Changes to the Claude edition of Frisoccer, newest first. Each version is tagged `claude-vX.Y.Z` and published with these notes on the [releases page](https://github.com/iago-swi/frisoccer/releases). The rules are in [VERSIONING.md](../VERSIONING.md).

## [1.0.0] - 2026-12-29

### Added

- Frisoccer: a cartoon football match seen from the side on a scrolling pitch, seven against seven, you against the computer. Two halves of two minutes; the teams change ends at half-time.
- One-button play. Arrow keys (or `WASD`) to run, `Space` for everything else: tap to pass, hold to shoot or to kick long, and without the ball it is a sliding tackle. You always steer the player nearest the ball.
- Help with aiming. Near the goal a shot goes at the goal by itself, to the side the keeper has left open; press up or down to pick the corner yourself.
- The squad: Philippe Noth, Patrick Monney, Pascal Perroulaz and Patrick Mouret, with a keeper and two defenders who have no names yet, against seven rivals. Every player has his own cartoon head on a small animated body, and a line-up screen introduces both teams before kick-off.
- Three levels: Easy, Normal and Hard.
- Throw-ins, corners, goal kicks, posts and crossbar, keepers who dive, catch and parry. No fouls and no offside.
- A stadium with a crowd that gets louder near the goals, a goal celebration with confetti, a scoreboard with the match clock, and whistle, kick and crowd sounds made in the browser.
- Pause (`P`), sound on or off (`M`) and full screen (`F`).

### Documentation

- The shared launcher page, the root README and VERSIONING.md now list the Claude edition as playable.
- AGENTS.md records the owner's decision that player names may be written in full; the ChatGPT edition keeps first names with surname initials.
- The source photos and the full-size generated pictures are excluded from the repository in `.gitignore`.

[1.0.0]: https://github.com/iago-swi/frisoccer/releases/tag/claude-v1.0.0
