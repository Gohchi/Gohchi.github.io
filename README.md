# Gohchi.github.io

My personal site. It's a collection of small apps and tools served by GitHub Pages.

> Check it [live](https://www.fromprototype.com/).

## How it works

- No build step. Every page is plain HTML, CSS and ES modules.
- Most sections use **Vue 3** and **Vue Router** as ES modules. They are loaded through an `importmap` from the copies in [cdn/](cdn/).
- Each section lives in its own folder and runs as its **own PWA**, with its own `manifest.webmanifest` and `sw.js` where it has them.
- [index.html](index.html) checks the browser ([legacy.js](legacy.js)) and redirects:
  - Nintendo 3DS → [3DS/](3DS/)
  - PlayStation Vita → [PSVita/](PSVita/)
  - Everything else → [welcome.html](welcome.html), the main page.

## Sections

| Folder | What it is |
| --- | --- |
| [welcome.html](welcome.html) | Main page with links to the projects |
| [japanese/](japanese/) | Notes and practice for learning Japanese (PWA, Firebase) |
| [onepiece/](onepiece/) | One Piece TCG collection (PWA, Firebase) |
| [ygo/](ygo/) | Yu-Gi-Oh! TCG collection (PWA) |
| [mtg-avatar/](mtg-avatar/) | My Magic: The Gathering Avatar: The Last Airbender collection, regular and foil copies (PWA, Firebase; only the owner edits) |
| [hangeul/](hangeul/) | Practice numbers in Hangeul (PWA) |
| [gametracker/](gametracker/) | Game trackers: unlock guides and progress for Disgaea DS to Disgaea 6, plus a Disgaea DS Action Replay code builder (PWA) |
| [tools/](tools/) | Mosaicos, a pattern generator that works from an image |
| [gallery/](gallery/) | DatSin: movie and series stills that people pick and order as stickers (PWA, Firebase) |
| [portrait/](portrait/) | Three.js test with a model I made |
| [my-links/](my-links/) | Links tool |
| [ps202/](ps202/) | Gamelist editor |
| [collections/](collections/) | My collections (books I have / want), stored in Firestore |
| [quests/](quests/) | Shared to-do list with a history, in Spanish (PWA, Firebase; private: only two accounts) |
| [3DS/](3DS/), [PSVita/](PSVita/) | Pages and tools for the handheld browsers |
| [devontrain/](devontrain/), [metro/](metro/) | Old projects, kept for history |

Shared code: [modules/](modules/) (Vue components and Three.js), [common.js](common.js) (service worker helpers), [images/](images/).

## Folder conventions (Vue sections)

| Folder | Holds |
| --- | --- |
| `views/` | Vue logic for each page |
| `templates/` | HTML for the Vue templates |
| `components/` | Reusable elements |
| `data/` | Database-like data |
| `images/` | Assets |

If two sections need the same feature, make it a component.

## Run locally

Install a static server once:

```
npm install --global http-server
```

Then run it from the repo root (`-c-1` turns off caching):

```
http-server -c-1
```

Open the address it prints and go to `/welcome.html` or a section, for example `/japanese/`.

> Service workers cache files hard. If a change doesn't show up, use DevTools → Application → *Update on reload*, or unregister the worker.

## Service worker cache versions

Each PWA's `sw.js` has a `CACHE_NAME` such as `onepiece-store-v1.8`. Bump it when you release changes so users get the new files. If you add a file to a section whose `sw.js` lists the files to cache, add the new file to that list too.

## Card data sync

The TCG sections keep card data in the repo. Two manual GitHub Actions refresh it:

| Workflow | Source | Output |
| --- | --- | --- |
| [optcg-sync.yml](.github/workflows/optcg-sync.yml) | optcgapi.com | `onepiece/data/db/` |
| [ygo-sync.yml](.github/workflows/ygo-sync.yml) | db.ygoprodeck.com | `ygo/data/db/` |
| [mtg-avatar-sync.yml](.github/workflows/mtg-avatar-sync.yml) | api.scryfall.com | `mtg-avatar/data/db/` |

Run them from the Actions tab, or from the link on each section's `#/admin` page. They commit the new data. Rerun the MTG one to refresh its prices; until it has run once, `mtg-avatar/` loads the cards live from Scryfall. To run one locally (Node 20+):

```
node onepiece/tools/sync-cards.mjs
node ygo/tools/sync-cards.mjs
node mtg-avatar/tools/sync-cards.mjs
```

## VS Code

Install the `es6-string-html` extension and add `/*html*/` before a Vue template string to get HTML highlighting.

## Debugging Vue

To use the Vue dev build, point the `importmap` at a non-`.prod` build, for example `https://unpkg.com/vue@3/dist/vue.esm-browser.js`. Switch it back before you commit.

## Inspiration

### 3DS
- https://3dspaint.com/
- http://www.froxot.de/
