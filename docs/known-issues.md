# Known issues

These were found while rewriting the app as readable TypeScript. They were left unchanged on purpose so that the
rewrite behaves exactly like the original; each is a candidate for a small, separately tested fix.

## Logic

- **Battle forecast, kill chance** (`lib/combat.ts`): only checks whether the attacker's hits land, so crits are
  ignored, and it ignores the attacker dying to the counter before a follow-up. The expected-damage figure does count
  crits.
- **Battle forecast, spells** (`lib/combat.ts`): every spell is treated as effective against armored units,
  regardless of the spell's data.
- **Axe minimum damage** (`lib/combat.ts`): the 5-damage minimum also applies when calculated damage is 0.
- **Class exam level** (`lib/exams.ts`, `pages/ClassDetail.tsx`): reads `exam.level`, but the data stores
  `exam.recommendedLevel`, so the per-tier default is always used and the "Level" row is always empty.
- **Unknown skill ranks** (`lib/exams.ts`): a rank missing from `meta.ranks` is treated as already met.
- **Missable recruits** (`lib/recruitment.ts`): one function checks quests and the missables list, another only quests.
- **Spoiler shield for missables** (`lib/spoilers.ts`): uses the furthest part reached on any route, ignoring the
  missable's own route and chapter.
- **Tier disagreement note** (`lib/tiers.ts`): "sources differ by N tiers" prints the raw point gap (e.g. "2.5 tiers").
- **Assistant search** (`lib/assistant`): passes a lowercased but not fully normalised query, so accents and
  apostrophes typed by the user aren't stripped.
- **Fortune's Draw** (`pages/Draw`): after "Reroll this slot", the displayed code no longer reproduces the team on
  screen; the Gender rule lets units with no recorded gender through.
- **Tier list "Your score" note** (`pages/TierList/ConsensusBreakdown.tsx`): the note field keeps the first selected
  entry's note when you pick another entry.
- **Paste importer** (`pages/TierList/tierImport.ts`): an id typed as `the-blade` isn't recognised, while "The Blade"
  and "Blade" are.
- **Roster exam %** (`pages/Roster`): clearing the box doesn't remove the saved chance.

## Text

- The exam advice can read "a advanced License".
- The "Paired ending" badge tooltip says "support level 5", but support levels are C/B/A/S.
- The profile list labels any difficulty other than Hard or Normal as "Maddening".

## Performance

- A few `useMemo` calls depend on arrays rebuilt every render (Team analyzer, paste importer, Compare), so they never
  cache. ESLint flags one of them (`pages/Supports.tsx`).
- All game data is bundled into the main chunk (about 290 kB gzipped). Splitting rarely used collections into lazy
  chunks would speed up the first load.

## Data

- `combatArts/unknown.json` › `mist-reaper` has an unknown weapon skill; sources don't document it.
- `tier-sources/game8-best-characters.json` is an undated, disabled placeholder (Game8 couldn't be reached when it was
  recorded).
- Some fields hold display names rather than ids (`routes.paralogues`, `quests.rewards`, `mounts.usedByClasses`), so
  they can't be cross-checked automatically yet.
