# Animal Kiss

Tap or click a critter to give it a kiss and meet a new animal. With a keyboard, focus the photo and press Enter or Space. The counter resets when the page is reloaded.

## Run locally

- `npm start`, then open <http://127.0.0.1:3000>.
- `npm run check` and `npm test` (Node 24). No dependencies or build step are needed.

The Pages workflow checks pull requests and publishes the `site/` directory from `main`. The Pages publishing source is **GitHub Actions**.

## Photos

The app shuffles 50 bundled zoo and aquarium animals, with no repeats until the next shuffle. See [photo credits](site/photo-credits.html) for the Wikimedia Commons sources and licenses.

After an online visit, the service worker keeps the app shell available on an offline reload. If a photo can't load, the app asks you to reconnect and resumes when you're back online.
