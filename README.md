# ContextHub

The site [contexthub.uk](https://contexthub.uk/): a static Astro site with a home page, a blog and the privacy page, plus Orbit Pinball.

```bash
npm ci
npm run dev        # local preview
npm run build      # the site in dist/, stops when the 3D bundle is too big
npm test           # logic tests
npm run e2e        # browser tests (after a build)
npm run lhci       # speed and accessibility limits (after a build)
```

- Game facts are in `src/data/games.ts`, questions of parents in `src/data/faq.ts`.
- An article is a Markdown file in `src/content/blog/`. `kind: parents` is for parents and teachers, `kind: making` tells how we built a game. `draft: true` keeps it off the site.
- When a game gets a new version that changes how it works or what it is built with, write or update its article in the same task.
- The 3D layer is in `src/scene/`. Its rules are in small modules without Three.js, so that tests can use them.

## Orbit Pinball

The game at `/pinball/` is a part of this repository. It has no build.

- `public/pinball/table.js` has the physics and the rules. It does not use the page.
- `public/pinball/levels.js` has the six worlds as data: the parts of each table, the goals and the colours.
- `public/pinball/view.js` draws the table in 3D with Three.js. `public/pinball/display.js` draws the dot display.
- `public/pinball/music.js` has the seven songs as notes, and the instruments that play them. `public/pinball/sound.js` makes the sounds and sets the volume. There are no sound files.
- `public/pinball/sw.js` keeps a copy of the game files, so that the game works without a connection. Add each new file of the game to its list.
- `public/pinball/game.js` has the screens, the controls and the progress, which it keeps in `localStorage` (`orbit-pinball`).
- `public/pinball/vendor/three.js` is Three.js 0.187.0 with only the parts that `view.js` uses. When `view.js` needs a new part, make the file again: export the names from `three` in one file, then run `esbuild --bundle --minify --format=esm --target=safari15`.
- When you change a script or the CSS of the game, increase the number `?v=` in `public/pinball/index.html`, `game.js`, `view.js` and `sound.js`, and `VERSION` in `sw.js`. The server lets browsers keep these files for one hour. A test checks that all numbers are the same.
- `tests/pinball.test.mjs` plays full games in each world: `node --test tests/unit/pinball.test.mjs`. To test one world, set `WORLD=0` to `WORLD=5`.

## Deployment

A push to `main` runs the checks, puts the built site on the branch `live` and tells the server to take it. The server script and the web server changes are in `deploy/`.

### Rollout of the first build, in this order

A push to `main` before step 2 empties the site.

1. Stop the team: `touch ~/contexthub-team/.team-runs/stop`.
2. Install `deploy/contexthub-deploy.sh` on the server and run it once. The old site must still answer.
3. Put `deploy/nginx-contexthub.conf` into the site config, run `nginx -t`, then reload.
4. Open a pull request, wait for green checks, then merge.
5. In the team folder, set the hub in `games.json` to screenshots `dist` and checks `npm run check`, `npm test`, `npm run build`, and change `team/static-check.mjs`. Then remove the stop file.

### Back to an older version

Run the deploy of an older commit again (`git revert` on `main`, then push). To go back to the site before the redesign: delete the branch `live` on GitHub first, then revert `main`.
