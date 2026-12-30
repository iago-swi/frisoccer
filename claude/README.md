# Frisoccer · Claude

A cartoon football game built with Claude (Anthropic), in the genre of the side-view
football games of 1980s home computers: a scrolling pitch seen from the touchline, small
teams and one button. The players are old school friends, each recognisable by his head on
a small cartoon body, in two levels: primary school and college.

It is an original game. It takes the idea and the easy controls of that genre, not the
graphics, screens or sounds of any particular title.

**[Play it in your browser](https://iago-swi.github.io/frisoccer/claude/)** · [What changed in each version](CHANGELOG.md)

![Level 1: children in red and light-blue kits around the centre circle of a pitch in front of a 1970s school playground](screenshot.jpg)

![Level 2: players in striped and tan kits in front of a stone college building](../docs/captures/claude/screenshot-level2.jpg)

## Run it

Play online with the link above, or download the folder and open `index.html` in a current
version of Chrome, Edge or Firefox. No installation, build step or web server is needed,
and nothing is loaded from the internet.

## How to play

There are two levels, each with the people of one class photo:

| Level | Place | Your team | Against |
| --- | --- | --- | --- |
| 1 | Botzet, a primary-school playground in the 1970s | Botzet (red) | Middle Row (light blue) |
| 2 | St-Michel, a college courtyard in the 1980s | St-Michel (black and white stripes) | Front Row (tan) |

Win Level 1 and the game goes on to Level 2; you can also pick a level on the title screen.
A match is two halves of two minutes, and the teams change ends at half-time. You always
steer the player nearest the ball, marked with a yellow arrow and his name.

| Key | Action |
| --- | --- |
| Arrow keys or `WASD` | Run |
| `Space` (or `X`, `Enter`), tapped | Pass to the team-mate you are facing |
| `Space`, held and released | Shoot near the goal, kick long elsewhere. The longer you hold, the harder and higher |
| `Space` without the ball | Sliding tackle |
| `P` or `Esc` | Pause (`Q` while paused: back to the title screen) |
| `M` | Sound on/off |
| `F` | Full screen |
| Up / down on the title screen | Level: 1 Botzet, 2 St-Michel |
| Left / right on the title screen | Difficulty: Easy, Normal, Hard |

Good to know:

- Run into an opponent who has the ball and you may take it off him; a sliding tackle works
  more often, but leaves you on the ground if you miss.
- Close to the goal, any press of `Space` is a shot. It goes to the side the keeper has
  left open; hold up or down to choose the corner yourself.
- Throw-ins, corners and goal kicks are given to the right team, and the ball is put at
  your player's feet. There are no fouls and no offside.
- Your keeper and your team-mates play by themselves.

Add `?level=2` to the address to start on Level 2, and `?demo` to watch a match the computer
plays against itself.

## The players

Every face is a cartoon drawn from one of two class photos, 25 people from the Botzet photo
and 20 from the St-Michel photo. A person's id is the photo and a number counted row by row
from the top left: `botzet-21`, `stmichel-16`. His head is `assets/heads/botzet-21.png`.

Everything about them is in [`js/config.js`](js/config.js):

- **Names.** Add a line to `FS.NAMES`, for example `'botzet-21': 'First name Surname',`.
  Until someone has a name he is shown as "Botzet 21". Above a player's head the game
  shows the surname; two people with the same surname on one photo get "Pascal P." instead.
- **Who plays.** Each level has a `home` and an `away` squad: seven numbers in the order
  keeper, two defenders, two midfielders, two forwards. People who are in neither list
  have a head ready but sit out.
- **Team names and kits** are next to the squads; the difficulty settings are in the same file.

To replace a face, put a new picture under the same file name: a PNG with a transparent
background, the head only (no neck or shoulders), facing the camera, about 256 pixels high.
The body, the kit and the animation are drawn by the game. Arm and leg colour comes from
[`js/skins.js`](js/skins.js), one value per head.

The original photos are not part of this repository.

## How it is built

Plain HTML and JavaScript drawn on one canvas; no library and no build step.

| File | What it does |
| --- | --- |
| `index.html` | The page and the canvas |
| `js/config.js` | Sizes, difficulty, levels, squads and names |
| `js/skins.js` | Skin tone of each head, for arms and legs |
| `js/game.js` | Rules, ball physics and the computer players. No drawing in it |
| `js/render.js` | Stadium, pitch, players, scoreboard, title and line-up screens |
| `js/font.js` | The pixel lettering, drawn from a small table |
| `js/audio.js` | Crowd, whistle, kicks and jingle, generated with Web Audio |
| `js/main.js` | Loading, keyboard, game loop |
| `assets/` | Heads, one backdrop per level, the title picture |

The pitch is a flat world measured in its own units; one small function turns a position
on it into a place on the tilted pitch you see. The rules never deal with the screen, which
is why whole matches can be run without a browser to test them.

The pictures were generated with Google's Nano Banana 3 and then cut out and resized: each
head from one face of a class photo, plus the two backdrops and the title screen. Bodies,
pitch, goals, ball, lettering and all sounds are drawn or generated by the code.

## Not in this version

Fouls, offside, a two-player mode, leagues or cups, touch controls.
