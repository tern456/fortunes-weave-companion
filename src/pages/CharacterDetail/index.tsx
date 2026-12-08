/**
 * Character detail page (`/characters/<id>`): stats, growths, skill ladders, passives, class fit,
 * recruitment, supports, notes and sources for one character.
 */
import type { Character } from '../../data/types';
import { NotesField, PageHeader, Section, SourceLinks, Value } from '../../components/ui';
import { Link } from '../../lib/router';
import { useApp } from '../../state/AppProvider';
import { BaseStatsSection } from './BaseStatsSection';
import { BestClassesSection } from './BestClassesSection';
import { BlazeArtsSection } from './BlazeArtsSection';
import { CharacterHeader } from './CharacterHeader';
import { GrowthRatesSection } from './GrowthRatesSection';
import { PassiveSkillsSection } from './PassiveSkillsSection';
import { RecruitmentSection } from './RecruitmentSection';
import { SkillLaddersSection } from './SkillLaddersSection';
import { SupportsSection } from './SupportsSection';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** Formats a `"month/day"` birthday as e.g. "March 14"; anything else is returned unchanged. */
function formatBirthday(birthday: string): string {
  const [month, day] = birthday.split('/').map(Number);
  return month && day ? `${MONTH_NAMES[month - 1]} ${day}` : birthday;
}

/**
 * The page for character `id`. Shows a notice instead when the character doesn't exist or is
 * hidden by the spoiler shield.
 */
export function CharacterDetailPage({ id }: { id: string }) {
  const { data, full } = useApp();
  const character = data.characters.find((candidate) => candidate.id === id);
  if (!character) {
    const hiddenBySpoilers = full.characters.some((candidate) => candidate.id === id);
    return (
      <PageHeader
        title={hiddenBySpoilers ? 'Hidden by the spoiler shield' : 'No such character'}
        sub={
          hiddenBySpoilers ? (
            'This unit appears later than your current progress. Move your progress forward or turn the shield off in Playthrough and backup.'
          ) : (
            <Link to="/characters" className="underline">
              Back to characters
            </Link>
          )
        }
      />
    );
  }
  return (
    <>
      <CharacterHeader character={character} />
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-10">
        <div className="min-w-0">
          <GrowthRatesSection character={character} />
          <BaseStatsSection character={character} />
          <SkillLaddersSection character={character} />
          <PassiveSkillsSection character={character} />
          <BestClassesSection character={character} />
        </div>
        <aside className="min-w-0">
          <RecruitmentSection character={character} />
          <BlazeArtsSection character={character} />
          <LikesSection character={character} />
          <SupportsSection character={character} />
          <DataNotesSection character={character} />
          <Section title="Your notes">
            <NotesField
              k={`characters:${character.id}`}
              placeholder={`Builds, plans, what happened to ${character.name} on your run…`}
            />
          </Section>
          <SourcesSection character={character} />
        </aside>
      </div>
    </>
  );
}

interface CharacterProps {
  character: Character;
}

/** What the character likes, and their birthday. */
function LikesSection({ character }: CharacterProps) {
  return (
    <Section title="Likes">
      {character.likes?.length ? (
        <p className="text-ink-soft">{character.likes.join(', ')}</p>
      ) : (
        <Value v={null} />
      )}
      {character.birthday && (
        <p className="mt-2 text-sm text-ink-soft">
          {'Birthday '}
          {formatBirthday(character.birthday)}; birthday gifts always count as really liked.
        </p>
      )}
    </Section>
  );
}

/** Notes on the record and disagreements between sources, if there are any. */
function DataNotesSection({ character }: CharacterProps) {
  if (!(character.notes || character.conflicts != null)) return null;
  return (
    <Section title="Data notes">
      {character.notes && <p className="text-sm text-ink-soft">{character.notes}</p>}
      {character.conflicts != null && (
        <p className="mt-2 text-sm text-weld">
          {'Sources disagree: '}
          {typeof character.conflicts == 'string'
            ? character.conflicts
            : JSON.stringify(character.conflicts)}
        </p>
      )}
    </Section>
  );
}

/** Source links, portrait credit and a link to edit the record. */
function SourcesSection({ character }: CharacterProps) {
  return (
    <Section title="Sources">
      <SourceLinks sources={character.sources} />
      {character.portrait && (
        <p className="mt-2 text-xs text-ink-faint">
          {'Portrait: '}
          {character.portrait.credit}
          {character.portrait.confirmed ? '' : ' (link not yet confirmed)'}
        </p>
      )}
      <p className="mt-2 text-sm">
        <Link to={`/data/characters/${character.id}`} className="text-woad underline">
          Edit this record
        </Link>
      </p>
    </Section>
  );
}
