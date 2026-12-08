# Adding or updating a tier list

Tier lists live in `data/tier-sources/`, one JSON file per snapshot of a published list. The app never edits these
files; a newer snapshot is added next to the old one, and the old one is switched off so its history stays visible.

## When a source publishes a new version

1. Copy the current file for that source, e.g. `game8-2026-10-13.json`, to a new file named
   `<site>-<kind-or-role>-<YYYY-MM-DD>.json`, using the source's own "last updated" date (or the date you read it, if the
   page shows none, and say so in `notes`).
2. In the new file set `id` to the file name (without `.json`), `date`, `enabled: true`, and replace `entries` /
   `bestClassVotes` with what the page says now. Keep `weight`, `focus`, `difficulty` and `phase` from the old file.
3. Start `notes` with `Supersedes <old id> (now disabled).` and say what changed.
4. Set `enabled: false` in the old file.
5. Run `npm run validate:data`. It fails if an id doesn't exist, a letter is invalid, a unit is graded twice, or the
   superseded list is still enabled.

## Adding a new source

Same shape as above. Use `weight: 1` for a reasoned article and `0.5` for community or thin lists. Only letter-graded
groups count: leave unlettered groups ("Alternative", "Healers") out of `entries` and mention them in `notes`.

## Rules

- Never invent entries. If a page can't be read, don't add it.
- `entries[].ids` must be character ids for `kind: "character"` and class ids for `kind: "class"`. Map spellings to the
  app's ids (for example "Orichaldia" → `orichalda`).
- Letters: `S`, `A`, `B`, `C`, `D`, `F`, optionally with `+` or `-`.
- Look-alike wiki sites (fireemblemfortunesweave.wiki, fortunesweavewiki.wiki, fire-emblem-fortunes-weave.wiki) stay
  disabled; the validator enforces this.
