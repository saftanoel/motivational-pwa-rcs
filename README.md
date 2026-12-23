# Pași Mici

A small, cozy pixel-art Progressive Web App in Romanian, for encouragement while studying:

- **Acasă (Home):** a window-sill scene, an "I studied today" card with a random encouragement and confetti, and shortcuts to the other screens.
- **Bilețele (Notes jar):** tap the jar for a short note. Recently shown notes are avoided, so the same note never comes up twice in a row.
- **Deschide doar când... (Open When):** a signpost of situations ("when I feel stressed", "when I need a break", ...). Each sign opens a message, preferring ones not read yet.
- **Scrisori către viitor (Future letters):** write a letter to yourself, choose a date, and it stays sealed until that day.
- **Setări (Settings):** colour theme, background decorations and their density, and reduced motion.

It works offline after the first load, needs no account, and keeps everything on the device.

## Requirements

- Node.js `^22.13.0 || ^24.0.0 || >=26.0.0` (the `engines` range in `package.json`; `.nvmrc` pins 24)
- npm

## Getting started

```sh
npm ci            # install exactly what package-lock.json lists
npm run dev       # development server on http://localhost:5317
```

The service worker is **not** active in development. To try the installable, offline app, use a production build:

```sh
npm run build
npm run preview   # http://localhost:4317
```

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server on port 5317 |
| `npm run dev:lan` | The same, reachable from other devices on the network |
| `npm run build` | Type-check (`tsc -b`) and build to `dist/`, including the service worker |
| `npm run preview` | Serve `dist/` on port 4317 (fixed port) |
| `npm run lint` | ESLint, with zero warnings allowed |
| `npm run typecheck` | TypeScript, no output |
| `npm run test` | Vitest unit and component tests (jsdom) |
| `npm run test:tz` | The Vitest suite under Europe/Bucharest, America/New_York, Pacific/Kiritimati and America/Santiago |
| `npm run audit:source` | Source checks: no suppression comments, no network or IndexedDB APIs, no removed integrations, and every `public/` file referenced and present |
| `npm run audit:dist` | Build checks: precache contents, size limit, allowed URLs, icon sizes, manifest |
| `npm run test:e2e` | Playwright end-to-end tests in Chromium (see below) |
| `npm run verify` | lint → typecheck → audit:source → test → test:tz → build → audit:dist |

## End-to-end tests (Playwright)

The E2E suite runs against the production build on port 4317 and checks that every request is same-origin, that the service worker takes control and precaches the app and fonts, that every route loads and reloads offline, and that data persists across reloads online and offline.

Playwright needs its own Chromium build, installed once:

```sh
npx playwright install chromium
npm run test:e2e
```

`test:e2e` builds the app and starts `npm run preview` itself; port 4317 must be free.

## Testing offline by hand

1. `npm run build && npm run preview`, then open `http://localhost:4317` in Chrome.
2. Wait for the first load to finish. DevTools → **Application → Service workers** should show the worker as activated and running.
3. DevTools → **Network** → set throttling to **Offline**, then reload and visit every tab.
4. To start from scratch: DevTools → **Application → Storage → Clear site data**. This removes the service worker, its caches and the app's local data.

The development server (5317) and the preview server (4317) use different ports, so each has its own origin, storage and service worker.

## iOS Simulator

A physical device needs HTTPS, which means installing and trusting a local certificate authority; that is optional. In the Simulator, `localhost` counts as a secure context:

1. On the Mac, run `npm run preview`.
2. In Simulator Safari, open `http://localhost:4317`.
3. Share → **Add to Home Screen**.
4. Launch the app **from the Home Screen icon while the server is still running**, wait for it to load, and visit every tab. Close it in the app switcher and launch it once more while online. The installed app has its own storage and service worker, separate from Safari's.
5. To simulate offline, **stop the preview server**. The Simulator has no airplane mode, and turning off the Mac's Wi-Fi does not affect `localhost`.
6. Cold-launch, visit every tab, read an Open When message, write a letter, cold-launch again, and confirm everything is still there.

## Data

There are three kinds of data, and only the last two live on the device.

**Bundled synthetic seed content.** The notes, Open When messages and the two example letters are in `src/data/seed.ts`. They are read-only, are never copied into storage, and change only with a new release of the app.

**Local user data.** What you do in the app is stored in `localStorage` under keys starting with `cozy:v1:`: preferences (`prefs`), recently shown notes (`jarHistory`), read Open When messages (`openWhenReads`), the letters you write (`futureLetters`), when letters were opened (`futureLetterOpens`), and a small `meta` record. This data:

- stays on this device and in this browser profile, and is never sent anywhere;
- is removed when you clear the site's data (for example DevTools → Application → Storage → Clear site data, or the browser's settings);
- may be evicted by Safari after a period without use when the app runs in a normal browser tab rather than from the Home Screen.

If storage is unavailable (for example in some private-browsing modes) the app still works, keeps changes in memory for the session only, and shows a banner saying data can't be saved.

**Preserved unreadable values.** If a stored value can't be read (for example it was edited by hand or written by a different version), the app never deletes it. Before anything replaces it, it copies the original text to `cozy:v1:recovery:<key>` (or `cozy:v1:recovery:<key>:<time>` for a later, different value) and shows a banner. To look at or save these copies:

1. Open DevTools → **Application → Local storage →** the app's origin.
2. Filter by `cozy:v1:recovery:`.
3. Select an entry. Its value is JSON: `{"raw": "<original text>", "detectedAt": <milliseconds>}`. Copy it from there, or in the Console run `copy(localStorage.getItem('cozy:v1:recovery:prefs'))` (with the key you want) and paste it into a file.

## Privacy and network

- No accounts and no analytics.
- The app makes **no third-party or cross-origin requests** and calls **no external APIs**. Fonts and images are bundled and served from the app's own origin.
- It needs **one successful online load**, which installs the service worker and precaches the whole app. From then on it works offline.
- While online it still makes same-origin requests to the host that serves it: the page, its assets, and the service worker's update checks. A new version is installed in the background and applied only after you confirm the "new version available" prompt.

## Project documents

- [PROVENANCE.md](PROVENANCE.md): where this project comes from
- [ASSETS.md](ASSETS.md): every image and font, with its origin and status
- [licenses/](licenses/): the font licences (SIL Open Font License 1.1)
- [docs/PHASE_B.md](docs/PHASE_B.md): provisional design notes for possible future work; **not implemented**

## License

The original source code of this project is licensed under the [MIT License](LICENSE). This covers the application code, tests, build and audit scripts, configuration, and the project's own documentation.

The MIT License does **not** cover:

- the images and other visual assets listed in [ASSETS.md](ASSETS.md), or any other third-party visual or media files;
- the Outfit and Pixelify Sans fonts, which remain under their own SIL Open Font License 1.1 (see [licenses/](licenses/));
- third-party dependencies, which keep their own licences.
