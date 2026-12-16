# Terrain Run

A first-person 3D off-road driving game that runs in your browser.

## ▶ [Play the game](https://mahadajmal586.github.io/my-hill-clime/)

Drive a jeep across sand, snow, mud, and rock to reach the flag at 1000 m. Don't run out of fuel, flip over, wreck the jeep, or fall into a gap.

## Features

- **Four terrains**, each with its own trouble: crosswinds, ice, bogs, and falling boulders
- **Two modes:** Run (reach the flag) and Endless (see how far you get)
- **Changing weather and time of day**, from a clear day to snow, rain, and a foggy night
- **Gaps to jump** and loose bridges that snap if you go too slowly
- **A driving test** with 9 short lessons, which you can skip
- **Automatic or manual gears**
- **Optional webcam controls:** look around with your eyes, or lean to steer
- **Original background music**, generated live in the browser

## Controls

| Key | Action |
| :--- | :--- |
| `↑` or `W` | Drive (lifts the nose in the air) |
| `↓` or `S` | Brake and reverse (lowers the nose in the air) |
| `←` `→` or `A` `D` | Steer |
| `E` / `Q` | Shift up / down (manual gears) |
| `T` | Switch between automatic and manual gears |
| `M` | Music on or off |
| `C` | Recalibrate the camera |
| `N` | Skip the current lesson |
| `P` or `Esc` | Pause |
| `Space` | Restart |

## Scoring

| Event | Points |
| :--- | :--- |
| Each meter driven | +1 |
| Fuel canister | +50 |
| Reaching the flag | +500 |
| Fuel left at the flag | +10 for each percent |

## Camera privacy

The webcam is optional. Video is processed only in your browser, and is never recorded or uploaded.

## Run it on your computer

Download the project and open `index.html` in a modern browser. There is nothing to install or build.

If the webcam doesn't work that way, start a local server in the project folder and open <http://localhost:8000>:

```bash
python3 -m http.server
```

## Built with

Plain HTML, CSS, and JavaScript, using WebGL2 for graphics and Web Audio for music. No libraries or frameworks.
