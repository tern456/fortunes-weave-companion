/** The "Who learns it" tab: search spells and arts and list the units that learn the chosen one. */
import { useMemo, useState } from 'react';

import {
  Badge,
  Portrait,
  RecordLink,
  Section,
  SourceLinks,
  TextInput,
  Value,
} from '../../components/ui';
import { classNames } from '../../lib/format';
import { ROUTE_NAMES, SKILL_LABELS } from '../../lib/labels';
import { findLearners } from '../../lib/learnsets';
import { updateQuery, useRoute } from '../../lib/router';
import { useApp } from '../../state/AppProvider';

/** A spell or art in the search list. */
interface LookupEntry {
  id: string;
  name: string;
  /** Shown beside the name, e.g. "White Magic" or "Swords art". */
  kind: string;
}

/** Shown in the list while the search box is empty. */
const COMMON_LOOKUP_IDS = [
  'physic',
  'bolganone',
  'recover',
  'warp',
  'rescue',
  'fortify',
  'restore',
  'ward',
];

/** Search list on the left; on the right, the selected (`?id=`) spell or art and its learners. */
export function LearnerLookup() {
  const { data } = useApp();
  const { query } = useRoute();
  const selectedId = query.get('id') ?? '';
  const [search, setSearch] = useState('');
  const entries = useMemo(
    () =>
      [
        ...data.spells.map((spell): LookupEntry => ({
          id: spell.id,
          name: spell.name,
          kind: spell.school === 'whiteMagic' ? 'White Magic' : 'Black Magic',
        })),
        ...data.combatArts.map((art): LookupEntry => ({
          id: art.id,
          name: art.name,
          kind: `${SKILL_LABELS[art.skill] ?? art.skill} art`,
        })),
      ].sort((a, b) => a.name.localeCompare(b.name)),
    [data.spells, data.combatArts],
  );
  const spell = data.spells.find((candidate) => candidate.id === selectedId);
  const art = data.combatArts.find((candidate) => candidate.id === selectedId);
  const learners = selectedId ? findLearners(data, selectedId) : [];
  const searchResults = search
    ? entries
        .filter((entry) => entry.name.toLowerCase().includes(search.toLowerCase()))
        .slice(0, 30)
    : [];
  const healingSpellIds = new Set(
    data.spells
      .filter((candidate) => candidate.category === 'heal')
      .map((candidate) => candidate.id),
  );
  const healers = data.characters.filter(
    (character) =>
      !character.isGuest &&
      (character.learnset.whiteMagic ?? []).some(
        (entry) => entry.spell && healingSpellIds.has(entry.spell),
      ),
  );
  const listed = search
    ? searchResults
    : entries.filter((entry) => COMMON_LOOKUP_IDS.includes(entry.id));
  const selected = spell ?? art;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-8">
      <div>
        <TextInput
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Find a spell or art"
          aria-label="Find a spell or art"
          className="w-full"
        />
        <ul className="mt-2 max-h-[60vh] overflow-y-auto">
          {listed.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                onClick={() =>
                  updateQuery({
                    id: entry.id,
                  })
                }
                className={classNames(
                  'flex w-full justify-between rounded-md px-2 py-1 text-left text-sm',
                  entry.id === selectedId ? 'bg-ink text-cloth' : 'hover:bg-cloth-2',
                )}
              >
                <span>{entry.name}</span>
                <span className="opacity-60">{entry.kind}</span>
              </button>
            </li>
          ))}
        </ul>
        {!search && (
          <p className="mt-2 text-xs text-ink-faint">
            {'Common lookups shown; type to search all '}
            {entries.length}.
          </p>
        )}
      </div>
      <div className="min-w-0">
        {!selected ? (
          <>
            <p className="text-ink-soft">
              Pick a spell or art to see who learns it, at which rank and on which route.
            </p>
            <Section title="Units who will learn healing" aside={`${healers.length} units`}>
              <p className="mb-2 text-sm text-ink-soft">
                Counts only units whose own learnset includes a healing spell.
              </p>
              <ul className="flex flex-wrap gap-2">
                {healers.map((character) => (
                  <li key={character.id}>
                    <RecordLink type="character" id={character.id} className="text-sm">
                      {character.name}
                    </RecordLink>
                  </li>
                ))}
              </ul>
            </Section>
          </>
        ) : (
          <>
            <h2 className="font-display text-3xl">{selected.name}</h2>
            <p className="mt-1 text-ink-soft">
              {spell
                ? spell.school === 'whiteMagic'
                  ? 'White Magic'
                  : 'Black Magic'
                : // Without a spell, `selected` is the art.
                  `${SKILL_LABELS[art!.skill] ?? art!.skill} combat art`}
              {', '}
              {spell
                ? spell.category === 'heal'
                  ? `Heals ${spell.healAmount ?? '?'}`
                  : `Might ${spell.might ?? '–'}`
                : `Might ${art!.might ?? '–'}`}
              {', Hit '}
              {selected.hit ?? '–'}
              {', Range '}
              {selected.range ?? '–'}
              {spell
                ? `, ${spell.uses ?? '?'} uses`
                : `, durability cost ${art!.durabilityCost ?? '?'}`}
            </p>
            <p className="mt-2 max-w-[70ch]">{selected.effect ?? <Value v={null} />}</p>
            <Section
              title="Who learns it"
              aside={`${learners.length} unit${learners.length === 1 ? '' : 's'}`}
            >
              {learners.length ? (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-thread text-left text-ink-soft">
                      <th className="py-1.5 font-medium">Unit</th>
                      <th className="py-1.5 font-medium">Rank</th>
                      <th className="py-1.5 font-medium">Skill</th>
                      <th className="py-1.5 font-medium">Routes</th>
                      <th className="py-1.5 font-medium" />
                    </tr>
                  </thead>
                  <tbody>
                    {learners.map((learner) => {
                      // Learners come from the same character list, so the lookup always succeeds.
                      const character = data.characters.find(
                        (candidate) => candidate.id === learner.characterId,
                      )!;
                      return (
                        <tr
                          className="border-b border-thread/60"
                          key={learner.characterId + learner.skill}
                        >
                          <td className="py-1.5">
                            <span className="flex items-center gap-2">
                              <Portrait
                                name={character.name}
                                url={character.portrait?.url}
                                size={26}
                              />
                              <RecordLink type="character" id={character.id}>
                                {character.name}
                              </RecordLink>
                            </span>
                          </td>
                          <td className="py-1.5 font-display text-lg">{learner.rank ?? '?'}</td>
                          <td className="py-1.5">{SKILL_LABELS[learner.skill] ?? learner.skill}</td>
                          <td className="py-1.5 text-ink-soft">
                            {learner.routes.length
                              ? learner.routes.map((route) => ROUTE_NAMES[route]).join(', ')
                              : character.laterRecruitment
                                ? 'Joins later'
                                : '–'}
                          </td>
                          <td className="py-1.5">
                            {learner.status === 'verified' ? (
                              <Badge tone="moss">Verified</Badge>
                            ) : learner.status === 'unverified' ? (
                              <Badge tone="warn">Unverified</Badge>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <p className="text-ink-soft">
                  No recorded learnset includes it. It may come from a class, an item or a scroll.
                </p>
              )}
            </Section>
            <Section title="Sources">
              <SourceLinks sources={selected.sources} />
            </Section>
          </>
        )}
      </div>
    </div>
  );
}
