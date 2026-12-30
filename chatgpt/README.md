# Frisoccer · Alpine Arcade

[Play on GitHub Pages](https://iago-swi.github.io/frisoccer/chatgpt/) · [All editions](../README.md) · [Release notes](CHANGELOG.md)

Open `index.html` directly in a browser. No installation, server or network connection is needed.

## First match

Select **My Team** to pick your kickoff player, then **Play Match**. You control the blue player under the yellow arrow. Attack the goal on the right. The clock starts when you move or kick.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | Arrow keys or WASD | Drag the stick |
| Pass | Tap Space | Tap Kick |
| Shoot | Hold Space for a quarter second or longer | Hold Kick |
| Rush toward a loose ball | Press Space and steer | Tap Kick and steer |
| Pause | P or Esc | Pause button |

Aim a pass by moving toward a teammate. Shoot across the keeper by aiming up or down before releasing. Holding the button for a little over half a second kicks automatically. Players switch and tackle on their own. The ball rebounds at the boundaries, and both teams play through two 60-second halves without fouls or offside. A draw stands.

## Files

- `match.js` runs the match and defines the roster, with a separate head index and shirt number for each player.
- `draw.js` projects the pitch, animates the players and draws the ball and goals.
- `game.js` manages controls, menus, sound and the clock.
- `assets/` contains original artwork made with Nano Banana 3 through Higgsfield. The heads are placeholders. Replace individual `head0.webp` through `head3.webp` portraits with transparent right-facing head sprites to change the four outfield players.
- The bundled Jersey 10 font comes with its [open font license](assets/jersey-license.txt).

![Kickoff](screenshot.jpg)
