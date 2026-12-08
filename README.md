# Fortune's Weave Companion

An unofficial companion web app for **Fire Emblem: Fortune's Weave** (Nintendo Switch 2, 2026). It combines a dozen
published tier lists into one weighted consensus ranking, recommends classes for each character, and tracks a
playthrough: roster, recruitment, deadlines, missables, supports and more.

**Live app:** https://tern456.github.io/fortunes-weave-companion/ (deployed from `main` by GitHub Actions)

![Character tier list](docs/screenshots/character-tier-list.png)

| Character page                                    | Overview                                   | Mobile                                                     |
| ------------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------- |
| ![Character page](docs/screenshots/character.png) | ![Overview](docs/screenshots/overview.png) | ![Mobile tier list](docs/screenshots/mobile-tier-list.png) |

## Features

- **Consensus tier lists** for characters and classes, built from 17 enabled tier-list snapshots (Game8, Pocket Tactics,
  KeenGamer, Mobalytics, LUM.GG, community lists, ...). Filter by difficulty, game phase and route, switch individual
  sources on or off, paste in your own list, or drag a unit to set your own score.
- **Class recommendations** per character, scoring every class on growth rates, consensus rank, skill fit and
  synergy, with the reasoning shown.
- **Reference pages** for 69 characters, 66 classes, 107 weapons, 45 spells, 145 combat arts, items, mounts and quests,
  with global fuzzy search (`Ctrl K`).
- **Playthrough tools:** roster and renown tracker, recruitment planner per route, chapter deadline calendar,
  missables checklist, support and gift planner, route team builder, team analyzer, battle forecast calculator and a
  random team generator with shareable codes.
- **Spoiler shield** that hides characters, classes and events past your current chapter.
- **Ask the database:** a floating "Ask" panel where Claude answers questions using only the app's data (search,
  record lookup, and a list of the records it used), with its own Part I/II/III spoiler setting and a built-in
  accuracy check. Answering needs the claude.ai runtime.
- **Your data stays local:** everything is stored in IndexedDB, with JSON backup/restore and optional GitHub Gist
  sync.

## How the consensus ranking works

Each source's letter grades become points from 0 to 5 (S = 5, A = 4, B = 3, C = 2, D = 1, F = 0, with +/- worth half
a point). A source starts at its published weight (1.0 for a reasoned article, 0.5 for community or thin lists), and
that weight is halved once for each mismatch with what you are viewing: a different difficulty, a different game
phase (Parts I–II vs Part III), or a game patch released after the list. If a list grades the same unit twice, the
grades are averaged. The consensus score is the weighted average of all enabled sources, and it is flagged as low
confidence when the total weight is under 2 or the sources disagree by 2 or more points. The final letter is S from
4.5, A from 3.75, B from 3, C from 2, and D below that. A manual override replaces the score.

The engine is in [`src/lib/tiers.ts`](src/lib/tiers.ts) and is covered by [`tests/tiers.test.ts`](tests/tiers.test.ts).

## Tech stack

React 19 · TypeScript (strict) · Vite · Tailwind CSS v4 · Zod · Vitest · Playwright · ESLint · Prettier ·
GitHub Actions

## Project structure

```
data/                     Game data as JSON (the source of truth, reviewed like code)
  characters/<id>.json    one file per character / class / route
  weapons/swords.json     grouped collections: one file per weapon type, item kind, ...
  tier-sources/<id>.json  one file per published tier list snapshot
src/
  data/                   Zod schemas, types, collection registry, loader and validator
  lib/                    Pure logic: tier consensus, class fit, recruitment, combat, calendar, search, ...
  state/AppProvider.tsx   App state (profiles, settings, edits) persisted to IndexedDB
  components/             Layout and shared UI primitives
  pages/                  One folder or file per route
scripts/validate-data.ts  Data integrity check (runs in CI)
tests/                    Vitest unit tests
e2e/                      Playwright smoke tests (desktop and mobile)
```

Routing is a small hash router ([`src/lib/router.tsx`](src/lib/router.tsx)), so the build is a static site that can be
hosted anywhere, and `npm run build:single` produces a single self-contained HTML file.

## Data quality

Every record carries its `sources` (the pages it was taken from) and a `verified` flag. `npm run validate:data` checks
the whole `data/` folder and fails CI on any error:

- every record matches its Zod schema, ids are unique slugs, and per-record files are named after their id;
- every cross-reference resolves (learnsets → spells/arts, supports and gifts → characters, recruitment → routes,
  tier-list entries → characters or classes, ...);
- tier sources have valid dates, weights and letters, no unit is graded twice in one list, and a list that supersedes
  another leaves the old one disabled;
- implausible values are flagged (growth rates, levels, prices, ...).

How to add or update a tier list is described in [docs/updating-tier-lists.md](docs/updating-tier-lists.md).

## Getting started

Requires Node.js 22.

```bash
npm install
npm run dev            # start the dev server
npm run build          # type-check and build to dist/
npm test               # unit tests
npm run test:e2e       # Playwright smoke tests (run `npx playwright install chromium` once)
npm run validate:data  # data integrity check
npm run lint && npm run format:check
```

## History

The app first shipped as a single-file build. This repository is its full source, rewritten as readable, strictly typed
TypeScript, with the data moved out of the bundle into reviewable JSON. The rewrite was checked against the original by
comparing the rendered text of every route, so it behaves the same. Issues found during the rewrite and deliberately left
unchanged are listed in [docs/known-issues.md](docs/known-issues.md).

## Disclaimer

This is an unofficial fan project. It is not affiliated with or endorsed by Nintendo or Intelligent Systems. Fire Emblem
and all related names are trademarks of their owners. Character portraits are linked from the Fire Emblem Wiki and are
not stored in this repository. Game data was collected from the sources listed in each record.
