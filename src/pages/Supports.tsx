/**
 * Supports and gifts page: one character's support partners with the conversations seen, the
 * gifts they like, the best gifts for the current roster, a gift lookup and the support rules.
 */
import { useMemo, useState } from 'react';

import { RecordLink, TextInput, Badge, Section, PageHeader, Portrait } from '../components/ui';
import { classNames } from '../lib/format';
import { ROUTE_NAMES } from '../lib/labels';
import { getRouteState } from '../lib/routeState';
import { updateQuery, useRoute } from '../lib/router';
import {
  supportProgress,
  getGiftPreferences,
  supportLevelIndex,
  SUPPORT_LEVELS,
  bestGiftsForGroup,
  getSupportPartners,
} from '../lib/supports';
import { useApp } from '../state/AppProvider';

/** Support tracker and gift guide for the character in `?c=` (default: the current lord). */
function SupportsPage() {
  const { data, profile, updateProfile } = useApp();
  const { query } = useRoute();
  const requestedId = query.get('c');
  const characterId =
    requestedId && data.characters.some((character) => character.id === requestedId)
      ? requestedId
      : profile.route;
  const character = data.characters.find((candidate) => candidate.id === characterId);
  const partners = useMemo(() => getSupportPartners(data, characterId), [data, characterId]);
  const reachedLevels = profile.supports;
  const progress = supportProgress(
    partners.map((partner) => partner.pair),
    reachedLevels,
  );
  const giftPreferences = useMemo(() => getGiftPreferences(data, characterId), [data, characterId]);
  const otherGuides = data.rules.giftPrefs.filter((entry) => entry.character === characterId);
  const routeState = getRouteState(profile, profile.route);
  const armyIds = [
    ...new Set([profile.route, ...routeState.recruited, ...Object.keys(routeState.roster)]),
  ];
  const armyGifts = useMemo(
    () => bestGiftsForGroup(data, armyIds, 8),
    // armyIds is rebuilt every render; its contents are what matter.
    [data, armyIds.join()],
  );
  const characterName = (id: string) =>
    data.characters.find((candidate) => candidate.id === id)?.name ?? id;
  const setReachedLevel = (pairId: string, level: string) =>
    updateProfile((current) => {
      const supports = { ...current.supports };
      if (level) supports[pairId] = level;
      else delete supports[pairId];
      return { ...current, supports };
    });
  const charactersWithSupports = data.characters
    .filter((candidate) =>
      data.supports.some((pair) => pair.a === candidate.id || pair.b === candidate.id),
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        title="Supports and gifts"
        sub="Support levels carry over between Part I routes, so they're tracked for the whole save, not per route. Each lord keeps their own bond with each unit, though."
      >
        <select
          aria-label="Character"
          value={characterId}
          onChange={(event) => updateQuery({ c: event.target.value })}
          className="rounded-md border border-thread bg-cloth px-3 py-1.5 text-ink"
        >
          {charactersWithSupports.map((candidate) => (
            <option value={candidate.id} key={candidate.id}>
              {candidate.name}
            </option>
          ))}
        </select>
      </PageHeader>
      {character && (
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <Portrait name={character.name} url={character.portrait?.url} size={56} />
          <div>
            <RecordLink type="character" id={character.id} className="font-display text-3xl">
              {character.name}
            </RecordLink>
            <p className="text-sm text-ink-soft">
              {partners.length}
              {' support partners'}
              {progress.pct != null ? `, ${progress.pct}% of conversations seen` : ''}
              {character.birthday ? `. Birthday ${character.birthday}` : ''}
              {character.likes?.length ? `. Likes ${character.likes.join(', ')}` : ''}
            </p>
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Section title="Support partners" aside="Highest conversation you've seen">
          {partners.length === 0 ? (
            <p className="text-sm text-ink-soft">
              {'No support data for '}
              {character?.name ?? 'this unit'}
              {' yet.'}
            </p>
          ) : (
            <ul className="divide-y divide-thread rounded-md border border-thread bg-cloth">
              {partners.map((partner) => {
                const partnerCharacter = data.characters.find(
                  (candidate) => candidate.id === partner.partner,
                );
                const maxLevelIndex = supportLevelIndex(partner.max);
                const reached = reachedLevels[partner.pair.id] ?? '';
                const availableLevels = SUPPORT_LEVELS.slice(0, Math.max(0, maxLevelIndex) + 1);
                return (
                  <li className="flex flex-wrap items-center gap-3 px-3 py-2" key={partner.pair.id}>
                    <Portrait
                      name={partnerCharacter?.name ?? partner.partner}
                      url={partnerCharacter?.portrait?.url}
                      size={30}
                    />
                    <button
                      type="button"
                      onClick={() => updateQuery({ c: partner.partner })}
                      className="min-w-24 text-left font-medium text-ink hover:underline"
                    >
                      {partnerCharacter?.name ?? partner.partner}
                    </button>
                    <span className="flex gap-1" aria-label={`Up to ${partner.max ?? 'unknown'}`}>
                      {availableLevels.map((level, index) => (
                        <span
                          className={classNames(
                            'inline-grid h-6 w-6 place-items-center rounded font-display text-sm',
                            index <= supportLevelIndex(reached)
                              ? 'bg-madder text-cloth'
                              : 'border border-thread text-ink-faint',
                          )}
                          key={level}
                        >
                          {level}
                        </span>
                      ))}
                    </span>
                    {partner.pair.pairedEnding && (
                      <Badge
                        tone="weld"
                        title="Reach support level 5 with Eshmel and pick them at the end of Part III"
                      >
                        Paired ending
                      </Badge>
                    )}
                    <select
                      aria-label={`Seen with ${partnerCharacter?.name}`}
                      value={reached}
                      onChange={(event) => setReachedLevel(partner.pair.id, event.target.value)}
                      className="ml-auto rounded-md border border-thread bg-bg px-2 py-0.5 text-sm text-ink"
                    >
                      <option value="">None yet</option>
                      {availableLevels.map((level) => (
                        <option value={level} key={level}>
                          {level}
                        </option>
                      ))}
                    </select>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
        <aside className="min-w-0">
          <Section title="Gifts they like">
            {giftPreferences.liked.length + giftPreferences.unsure.length === 0 ? (
              <p className="text-sm text-ink-soft">No gift data yet.</p>
            ) : (
              <ul className="flex flex-wrap gap-1.5 text-sm">
                {giftPreferences.liked.map((gift) => (
                  <li key={gift.id}>
                    <Badge tone="moss" title={gift.obtain ?? undefined}>
                      {gift.name}
                    </Badge>
                  </li>
                ))}
                {giftPreferences.unsure.map((gift) => (
                  <li key={gift.id}>
                    <Badge title="The source marks this one with a question mark">
                      {gift.name}?
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
            {giftPreferences.disliked.length > 0 && (
              <p className="mt-3 text-sm">
                <span className="text-madder">Avoid:</span>{' '}
                {giftPreferences.disliked.map((gift) => gift.name).join(', ')}
              </p>
            )}
            {otherGuides.map((guide) => (
              <p className="mt-3 text-sm text-ink-soft" key={guide.source}>
                {guide.likes.length > 0 && (
                  <>
                    {'Another guide: likes '}
                    {guide.likes.join(', ')}
                    {'. '}
                  </>
                )}
                {guide.dislikes.length > 0 && (
                  <>
                    {'Dislikes '}
                    {guide.dislikes.join(', ')}.
                  </>
                )}
              </p>
            ))}
            <p className="mt-3 text-xs text-ink-faint">
              One gift per character per week in Dagsion. The Shopping Arcade sells pricier gifts;
              the Lowtown tavern sells cheap ones for first gifts.
            </p>
          </Section>
          <Section
            title="Best gifts for your army"
            aside={`${ROUTE_NAMES[profile.route]}'s roster`}
          >
            {armyGifts.length === 0 ? (
              <p className="text-sm text-ink-soft">
                Add recruits on the Roster to get suggestions.
              </p>
            ) : (
              <ol className="space-y-1.5 text-sm">
                {armyGifts.map((entry) => (
                  <li key={entry.gift.id}>
                    <span className="font-medium text-ink">{entry.gift.name}</span>{' '}
                    <span className="text-ink-soft">
                      {'pleases '}
                      {[
                        ...entry.likes.map(characterName),
                        ...entry.uncertain.map((id) => `${characterName(id)}?`),
                      ].join(', ')}
                    </span>
                    {entry.dislikes.length > 0 && (
                      <span className="text-madder">
                        {' \xB7 not '}
                        {entry.dislikes.map(characterName).join(', ')}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </aside>
      </div>
      <GiftLookup />
      <Section
        title="How supports work"
        aside={data.rules.support.carriesBetweenRoutes ? 'Carries between routes' : undefined}
      >
        <p className="max-w-[75ch] text-sm text-ink-soft">{data.rules.support.summary}</p>
        <ul className="mt-3 grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
          {data.rules.support.raisedBy.map((way) => (
            <li className="rounded-md border border-thread bg-cloth px-3 py-2" key={way.activity}>
              <span className="font-medium text-ink">{way.activity}</span>
              <span className="block text-ink-soft">{way.effect}</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

/** Maximum number of gifts the lookup lists at once. */
const GIFT_LOOKUP_LIMIT = 40;

/** Searchable list of every gift by name, category or the characters who like it. */
function GiftLookup() {
  const { data } = useApp();
  const [search, setSearch] = useState('');
  const characterName = (id: string) =>
    data.characters.find((character) => character.id === id)?.name ?? id;
  const matchingGifts = data.gifts.filter(
    (gift) =>
      !search.trim() ||
      gift.name.toLowerCase().includes(search.trim().toLowerCase()) ||
      (gift.category ?? '').toLowerCase().includes(search.trim().toLowerCase()) ||
      gift.likedBy.some((id) =>
        characterName(id).toLowerCase().includes(search.trim().toLowerCase()),
      ),
  );
  return (
    <Section title="Gift lookup" aside={`${data.gifts.length} gifts`}>
      <TextInput
        placeholder="Search a gift, a kind (Sweets, Books…) or a character"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        aria-label="Search gifts"
        className="mb-3 w-full max-w-md"
      />
      <ul className="grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
        {matchingGifts.slice(0, GIFT_LOOKUP_LIMIT).map((gift) => (
          <li className="rounded-md border border-thread bg-cloth px-3 py-2" key={gift.id}>
            <span className="font-medium text-ink">{gift.name}</span>
            {gift.category && <span className="ml-2 text-ink-faint">{gift.category}</span>}
            {gift.obtain && <span className="block text-xs text-ink-faint">{gift.obtain}</span>}
            <span className="block text-ink-soft">
              {gift.likedBy.length
                ? gift.likedBy
                    .map((id) => characterName(id) + (gift.uncertainFor.includes(id) ? '?' : ''))
                    .join(', ')
                : "Who likes it isn't documented yet"}
              {gift.dislikedBy.length > 0 && (
                <span className="text-madder">
                  {' \xB7 disliked by '}
                  {gift.dislikedBy.map(characterName).join(', ')}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {matchingGifts.length > GIFT_LOOKUP_LIMIT && (
        <p className="mt-2 text-sm text-ink-faint">
          {matchingGifts.length - GIFT_LOOKUP_LIMIT}
          {' more; narrow the search.'}
        </p>
      )}
    </Section>
  );
}

export { SupportsPage };
