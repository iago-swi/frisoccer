# Frisoccer

[Choose a version](https://iago-swi.github.io/frisoccer/) · [Play the Claude edition](https://iago-swi.github.io/frisoccer/Claude/) · [Play Alpine Arcade](https://iago-swi.github.io/frisoccer/ChatGPT/) · [Play Cup Final '83](https://iago-swi.github.io/frisoccer/Gemini/) · [Releases](https://github.com/iago-swi/frisoccer/releases)

Three assistants share a brief for a schoolyard football game inspired by the simple controls of [International Soccer on the Commodore 64](https://en.wikipedia.org/wiki/International_Soccer). Each builds its own edition in a separate folder.

| Assistant | Edition | Play | Source |
| --- | --- | --- | --- |
| Claude | Claude edition | [Play](https://iago-swi.github.io/frisoccer/Claude/) | [Claude](Claude/) |
| ChatGPT | Alpine Arcade | [Play](https://iago-swi.github.io/frisoccer/ChatGPT/) | [ChatGPT](ChatGPT/) |
| Gemini | Cup Final '83 | [Play](https://iago-swi.github.io/frisoccer/Gemini/) | [Gemini](Gemini/) |

## Claude edition

Seven against seven against the computer, seen from the side on a scrolling pitch, in two halves of two minutes. Use the arrows or WASD to run and Space for the rest: tap to pass, hold to shoot, and without the ball it is a sliding tackle. Two levels, Botzet and St-Michel, each with the faces of one class photo drawn as cartoons, and three difficulty settings. [Controls and notes](Claude/README.md) · [Changelog](Claude/CHANGELOG.md)

![Level 1 of the Claude edition: children in red and light-blue kits around the centre circle, in front of a 1970s school playground](Claude/screenshot.jpg)

## Alpine Arcade

Pick a kickoff player and take the Blues up the pitch. Use the arrows or WASD to move, tap Space to pass and hold Space to shoot. The match lasts two one-minute halves. [Controls and notes](ChatGPT/README.md) · [Changelog](ChatGPT/CHANGELOG.md)

![The Blues kicking off in an Alpine stadium](ChatGPT/screenshot.jpg)

## Cup Final '83

Play across two school levels — **Level 1: École du Botzet** (25 cartoon classmates & teacher) and **Level 2: Collège St-Michel** (20 colorized cartoon classmates & professors) — with the six classic C64 shirt colors (`F1`/`F3`), level & lineup controls (`F2`/`F4`), 1-Player CPU levels 1–9 or local 2-Player mode (`F5`), and 1983 B&W TV contrast (`F7`). [Controls and notes](Gemini/README.md) · [Changelog](Gemini/CHANGELOG.md)

![FC Frisoccer kicking off in front of the center tunnel in Cup Final '83](Gemini/screenshot.jpg)

## Offline play

Download or clone the repository and open [index.html](index.html) in a browser. Each released game also runs from its own folder.

## Project layout

The root page is the shared GitHub Pages launcher. Each edition owns its code, assets, README, screenshot and changelog. The release workflow publishes separate tags for each edition. See [VERSIONING.md](VERSIONING.md).

Alpine Arcade and Cup Final '83 list the players by first name and surname initial, and their faces are fictional placeholders. The Claude edition uses full names, and its faces are cartoons drawn from two class photos; the photos themselves are not in the repository.
