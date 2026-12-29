# Frisoccer · Claude changelog

Changes to the Claude edition of Frisoccer, newest first. Each version is tagged `claude-vX.Y.Z` and published with these notes on the [releases page](https://github.com/iago-swi/frisoccer/releases). The rules are in [VERSIONING.md](../VERSIONING.md).

## [1.1.0] - 2026-12-29

### Added

- Two levels. Level 1 is Botzet, on a primary-school playground of the 1970s; Level 2 is St-Michel, in a college courtyard of the 1980s. Win Level 1 and the game goes on to Level 2, or pick a level with up and down on the title screen.
- The real gang. Every player now has a cartoon face drawn from a class photo: 25 people from the Botzet photo and 20 from the St-Michel photo. Seven play on each side; the others have a head ready and can be put in a squad in `js/config.js`.
- A backdrop for each level in place of the stadium, and a kit for each team.
- Arms and legs take the skin tone of the player's own face.
- `?level=2` in the address starts on Level 2.

### Changed

- "Level" now means the place and the squad. What was called level (Easy, Normal, Hard) is now Difficulty, chosen with left and right.
- Players are named in one table, `FS.NAMES`. The 24 children of the Botzet photo and eleven of the St-Michel class have their names; two who share a surname are told apart by first name above their heads ("Pascal P.", "Chantal P."). Until a name is entered, a player is shown by his number on the photo, such as "St-Michel 5".

### Removed

- The sixteen invented faces of version 1.0.0 and the Frisoccer and Rivals squads that used them.

### Documentation

- The root README no longer says that all faces are fictional.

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

[1.1.0]: https://github.com/iago-swi/frisoccer/releases/tag/claude-v1.1.0
[1.0.0]: https://github.com/iago-swi/frisoccer/releases/tag/claude-v1.0.0
