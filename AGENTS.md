# Pokelist - Agent File

Web app to keep track of one's Pokémon cards (paper ones), owned and wanted,
set by set, on a phone and on a computer. Interface in French.

## Roadmap

1. Local app: French catalogue, owned versions, followed sets, checklist, quick
   entry by number, search, export and import (done).
2. Google sign-in, each user's cards synced in their own Drive (done; deployed
   on Vercel at pokelist.yavadeus.dev; Google app in production, branding
   validated).
3. Photo of a ticked list, read in the browser, corrected by the user, then added
   (done; see Sheet reading).
4. Photo of a real card. Then an APK (Capacitor), if the web app falls short.

Nothing of step 4 exists yet.

## Stack

React 19 + strict TypeScript, Vite (port 2525, `base: './'`), Tailwind v4 (no JS
config), Vitest + Testing Library, Playwright, Prettier / ESLint / Knip. Node:
the version in `.nvmrc` (the Makefile refuses another one). Playwright is held
at mlogistic's minor version, to share its installed browser.

## Structure

```
api/                    # Vercel functions: one line each, the code is in server/
pwa/                    # Service worker, and the Vite plugin that lists its files
scripts/icons.js        # Draws the PNG icons (make icons)
server/                 # Sign-in (auth.ts), encrypted cookies, api/ served in development
src/
├── App.tsx, paths.ts   # Hash navigation (lib/useHashPath.ts), the screen of each path
├── screens/            # Sets (and the search), one set, owned / wanted, data
├── components/         # Card grid, checklist, version boxes, card sheet, quick entry form, case
├── features/
│   ├── catalog/        # TCGdex: download, cache, index, search
│   ├── account/        # Session, Drive file, sync engine
│   ├── print/          # The A4 checklist of a set, laid out to fit on one page
│   ├── sheet/          # Reading the photo of a ticked checklist
│   └── collection/     # The user's cards: rules, store, quick entry parser, file format
└── lib/                # localStorage, IndexedDB, text, typos
tests/                  # unit, component, e2e ; support/catalog.ts: fake TCGdex answers
```

The rest of the code imports a feature through its `index.ts` only.

## Catalogue

- [TCGdex](https://tcgdex.dev) (free, no key): series, then every card in one
  list, about 2 MB per language, and lighter lists filtered by version and by
  rarity (the plain list gives neither; their GraphQL API fails on all cards). Kept in IndexedDB, served from there at once
  and renewed after a week.
- Change `CACHE_KEY` (`CatalogProvider.tsx`) with the shape of `CatalogData`.
- Oddities handled in `tcgdex.ts`: the series `tcgp` is the mobile game, left
  out; a set can be missing from its series (pl4, Arceus) and even from the
  French sets; a card without a French picture takes the English one.
- TCGdex has a single picture per card, whatever the version.
- Pictures are loaded from TCGdex when shown; the installed app keeps the last
  1500 seen.

## Collection

- `localStorage`, key `pokelist.collection`, same format as the exported file.
- `cards`: copies of each version, per card. `sets`: followed or not.
- Nothing is marked as wanted card by card: every missing version of a followed
  set is wanted. A set is ignored until it is followed.
- Every entry has an `updatedAt` and is merged on its own, latest change wins
  (import, other tabs, and Drive later). An emptied entry is therefore kept:
  removing it would bring the card back from an older copy.
- Versions (`VARIANTS`): `standard` is the card as it usually comes, holographic
  or not; `reverse`; `holo` only when there is a plain one too. Progress is
  counted in versions, as the boxes of a checklist.
- A tap on a box ticks it or not; with several copies it opens the card instead,
  so as not to lose the count.

## Sheet reading

- No AI and no server (the user wants no Gemini): the photo never leaves the device.
- The lists are checklists of one set, drawn by hand or printed by the app: black or
  red box for the normal version, blue for the reverse. Digits are not read: the
  catalogue gives the cards, in the order of the rows.
- `boxes.ts`: finds the outlines, then the ink inside. `rows.ts`: columns, blocks,
  second boxes. `match.ts`: cards, and the user's corrections. All pure; run in
  `worker.ts`. `photo.ts` brings every photo to 2048 px: the sizes in `boxes.ts` are
  in those pixels.
- Tuned on seven real sheets of the user, not in the repository (it is public). On
  them every row was found, and every wrong tick was marked as doubtful: keep it so,
  a doubt costs a glance, a silent mistake a wrong collection.
- A row count other than the number of cards is told to the user: a card is missing
  on the sheet, and everything after it is off by one.
- A tick means one copy, and adds none to a version already owned.

## Account and sync

- No database. `/api/auth/login` and `callback` run Google's code flow (PKCE);
  the long-lived token stays in an encrypted HttpOnly cookie; `POST token`
  exchanges it for a one-hour token, with which the browser talks to Drive.
- Only scope on Drive: `drive.file` (non-sensitive). File: `pokelist.json`, same
  format as the export. Asking for more would need a review by Google.
- `sync.ts`: read, merge, write back if different. When the page opens or comes
  back, two seconds after a change, when the network returns. An unreadable or
  more recent file is never overwritten.
- `localStorage`: one collection per account (`pokelist.collection.<id>`). The
  cards entered without an account go to the first one that signs in.
- `confidentialite.html`: the privacy page given to Google, plain HTML. Keep it true
  (and its date) when the data read, stored or sent changes.
- `Footer.tsx`, on the home page: what the app does and the link to the privacy page,
  both required by Google.
- `docs/google-logo.png`: the logo given to Google (120 px, no SVG accepted),
  drawn by `make icons`.
- Signing out does not revoke the token: it would sign out the other devices.
- Imports in `api/` and `server/` end in `.js`: Node runs them unbundled on Vercel.
- Settings, in `.env.local` and on Vercel: `GOOGLE_CLIENT_ID`,
  `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET` (changing it signs everyone out).
- `make preview` has no API: use `make start`. Google refuses plain HTTP outside
  localhost: no sign-in with `make start-lan`.

## Installed app

- `public/manifest.webmanifest` and `pwa/sw.js`: installable, opens without network.
- The page is asked from the network first, three seconds at most: reopening the app
  gives the latest version. Files in `assets/` are served from the copy.
- `/api/` never goes through the copy. No service worker in development, and it is
  blocked in e2e, where it would fetch past the fake answers (but `offline.spec.ts`).
- Icons are drawn from `public/favicon.svg`: `make icons` when it changes.

## Look

A pocket encyclopedia: red case, yellow keys, day sky (light theme) or starry
night (dark). Colours and fonts are tokens in `index.css`; titles in Lilita One,
text in Nunito, both bundled. No official logo nor drawing in the interface.

`public/og.jpg` (1200 x 630) is the card of shared links, `docs/readme/` the pictures of
the README: screenshots, to be made again when the look changes.

## Rules

- One component per file, files under about 300 lines, no dead code (`make knip`).
- Shared at the second copy. Comments: only the why.
- Code, comments and docs in English, displayed texts in French.
- Business rules are pure functions, unit tested; e2e only when the interface
  changes. No real network in tests.
- No `Co-Authored-By` trailer in commits. No em-dash nor en-dash anywhere.
- Spare the machine: targeted tests while iterating, `make check` once at the
  end, one heavy check at a time.

## Commands

`make help` lists them. `make start`, `make start-lan` (from a phone on the same
network), `make test`, `make test-e2e`, `make check`.
