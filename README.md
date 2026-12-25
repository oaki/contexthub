# ContextHub dashboard

Static landing page for [contexthub.uk](https://contexthub.uk/), linking to the small apps hosted across ContextHub and Chess Analysis.

## Orbit Pinball

The game at `/pinball/` is a part of this repository. It has no build and no dependencies.

- `pinball/table.js` has the physics and the rules. It does not use the page.
- `pinball/game.js` has the drawing, the controls and the sound. It keeps nothing on the device.
- `tests/pinball.test.mjs` plays full games: `node --test tests/`.

## Local preview

```bash
python3 -m http.server 4173
```

## Deployment

Every push to `main` invokes a command-restricted deployment script on the DigitalOcean droplet. Nginx serves this repository directly from `/opt/apps/contexthub`.
