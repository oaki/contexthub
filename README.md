# ContextHub dashboard

Static landing page for [contexthub.uk](https://contexthub.uk/), linking to the small apps hosted across ContextHub and Chess Analysis.

## Orbit Pinball

The game at `/pinball/` is a part of this repository. It has no build.

- `pinball/table.js` has the physics and the rules. It does not use the page.
- `pinball/levels.js` has the six worlds as data: the parts of each table, the goals and the colours.
- `pinball/view.js` draws the table in 3D with Three.js. `pinball/display.js` draws the dot display.
- `pinball/music.js` has the seven songs as notes, and the instruments that play them. `pinball/sound.js` makes the sounds and sets the volume. There are no sound files.
- `pinball/sw.js` keeps a copy of the game files, so that the game works without a connection. Add each new file of the game to its list.
- `pinball/game.js` has the screens, the controls and the progress, which it keeps in `localStorage` (`orbit-pinball`).
- `pinball/vendor/three.js` is Three.js 0.187.0 with only the parts that `view.js` uses. When `view.js` needs a new part, make the file again: export the names from `three` in one file, then run `esbuild --bundle --minify --format=esm --target=safari15`.
- When you change a script or the CSS of the game, increase the number `?v=` in `pinball/index.html`, `game.js`, `view.js` and `sound.js`, and `VERSION` in `sw.js`. The server lets browsers keep these files for one hour. A test checks that all numbers are the same.
- `tests/pinball.test.mjs` plays full games in each world: `node --test tests/`. To test one world, set `WORLD=0` to `WORLD=5`.

## Local preview

```bash
python3 -m http.server 4173
```

## Deployment

Every push to `main` invokes a command-restricted deployment script on the DigitalOcean droplet. Nginx serves this repository directly from `/opt/apps/contexthub`.
