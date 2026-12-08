/** The `/roster/<id>` page: one unit's saved levels, class, stats, ranks and plans on a route. */
import { LoadoutEditor } from '../../components/LoadoutEditor';
import {
  Button,
  PageHeader,
  Portrait,
  RecordLink,
  Section,
  SelectField,
} from '../../components/ui';
import type { Character, GameData } from '../../data/types';
import { useRouteState } from '../../hooks/useRouteState';
import { useViewRoute } from '../../hooks/useViewRoute';
import { classNames } from '../../lib/format';
import { ROUTE_NAMES, SKILL_LABELS } from '../../lib/labels';
import { getNextLearnsetStep } from '../../lib/learnsets';
import { Link, navigate } from '../../lib/router';
import type { RosterUnit } from '../../lib/userState';
import { useApp } from '../../state/AppProvider';
import { CertifiedClasses } from './CertifiedClasses';
import { ClassPathPlanner } from './ClassPathPlanner';
import { LevelUpLog } from './LevelUpLog';
import { NumberInput } from './NumberInput';
import { StatProjection } from './StatProjection';
import type { UpdateUnit } from './types';

/** Skills shown in the rank editor, in display order. */
const RANKED_SKILLS = [
  'swords',
  'spears',
  'axes',
  'bows',
  'gauntlets',
  'blackMagic',
  'whiteMagic',
  'infantry',
  'riding',
  'flying',
  'heavyArmor',
  'authority',
];

interface UnitPageProps {
  /** Character id. */
  id: string;
}

/** Editor for one unit on the viewed route, or a "not on your roster" notice for unknown ids. */
export function UnitPage({ id }: UnitPageProps) {
  const { data, profile } = useApp();
  const route = useViewRoute();
  const { unit: getUnit, updateUnit, update } = useRouteState(route);
  const character = data.characters.find((candidate) => candidate.id === id);
  if (!character)
    return (
      <PageHeader
        title="Not on your roster"
        sub={
          <Link to="/roster" className="underline">
            Back to the roster
          </Link>
        }
      />
    );
  const unit = getUnit(id);
  const setUnit: UpdateUnit = (updater) => updateUnit(id, updater);
  const playableClasses = data.classes.filter((gameClass) => !gameClass.enemyOnly);
  return (
    <>
      <p className="text-ink-soft">
        <Link to={`/roster?route=${route}`} className="hover:underline">
          Roster
        </Link>{' '}
        {'· '}
        {ROUTE_NAMES[route]}'s Path
      </p>
      <div className="mb-6 flex flex-wrap items-center gap-5">
        <Portrait name={character.name} url={character.portrait?.url} size={72} />
        <div className="min-w-[12rem] flex-1">
          <h1 className="font-display text-4xl leading-none">{character.name}</h1>
          <p className="mt-1 text-sm">
            <RecordLink type="character" id={character.id}>
              Character page
            </RecordLink>
          </p>
        </div>
        <Button
          tone="danger"
          onClick={() => {
            update((current) => {
              const roster = { ...current.roster };
              delete roster[id];
              return {
                ...current,
                roster,
                recruited: current.recruited.filter((recruitedId) => recruitedId !== id),
              };
            });
            navigate(`/roster?route=${route}`);
          }}
        >
          Remove from this route
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <Section title="Now">
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <label className="flex items-center gap-2 text-ink-soft">
                {'Level '}
                <NumberInput
                  value={unit.level}
                  onChange={(level) => setUnit((current) => ({ ...current, level }))}
                  label="Level"
                  max={99}
                />
              </label>
              <SelectField
                label="Class"
                value={unit.classId ?? ''}
                onChange={(classId) =>
                  setUnit((current) => ({ ...current, classId: classId || null }))
                }
              >
                <option value="">Not set</option>
                {playableClasses.map((gameClass) => (
                  <option value={gameClass.id} key={gameClass.id}>
                    {gameClass.name}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="Mount"
                value={unit.mountId ?? ''}
                onChange={(mountId) =>
                  setUnit((current) => ({ ...current, mountId: mountId || null }))
                }
              >
                <option value="">None</option>
                {data.mounts.map((mount) => (
                  <option value={mount.id} key={mount.id}>
                    {mount.name}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="mt-4 grid grid-cols-5 gap-x-2 gap-y-3">
              {data.meta.stats.map((stat) => (
                <label
                  className="flex min-w-0 flex-col items-center gap-1 text-xs text-ink-soft"
                  key={stat.id}
                >
                  {stat.short ?? stat.name}
                  <NumberInput
                    value={unit.stats[stat.id] ?? null}
                    onChange={(value) =>
                      setUnit((current) => ({
                        ...current,
                        stats: { ...current.stats, [stat.id]: value },
                      }))
                    }
                    label={stat.name}
                    className="w-full min-w-0 px-1 text-center"
                  />
                </label>
              ))}
            </div>
          </Section>
          <SkillRanks data={data} character={character} unit={unit} setUnit={setUnit} />
          <CertifiedClasses unit={unit} setUnit={setUnit} />
          <LoadoutEditor id={id} unit={unit} set={setUnit} />
        </div>
        <div className="min-w-0">
          <ClassPathPlanner character={character} unit={unit} setUnit={setUnit} route={route} />
          <StatProjection
            character={character}
            unit={unit}
            pinned={profile.pinnedPaths[id] ?? []}
          />
          <LevelUpLog character={character} unit={unit} setUnit={setUnit} />
        </div>
      </div>
    </>
  );
}

interface SkillRanksProps {
  data: GameData;
  character: Character;
  unit: RosterUnit;
  setUnit: UpdateUnit;
}

/** Rank pickers for each skill, marking strengths/weaknesses and the next thing learned. */
function SkillRanks({ data, character, unit, setUnit }: SkillRanksProps) {
  return (
    <Section title="Skill ranks" aside="Next unlock shown beside each">
      <div className="grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {RANKED_SKILLS.map((skill) => {
          const rank = unit.ranks[skill] ?? '';
          const next = rank ? getNextLearnsetStep(character, skill, rank, data.meta.ranks) : null;
          const nextName = next
            ? (data.spells.find((spell) => spell.id === next.step.id)?.name ??
              data.combatArts.find((art) => art.id === next.step.id)?.name ??
              next.step.id)
            : null;
          const isStrength = character.skills.strengths?.includes(skill);
          const isWeakness = character.skills.weaknesses?.includes(skill);
          const label = SKILL_LABELS[skill] ?? skill;
          return (
            <div className="flex items-center gap-2 text-sm" key={skill}>
              <span
                className={classNames(
                  'w-28',
                  isStrength ? 'text-moss' : isWeakness ? 'text-madder' : 'text-ink-soft',
                )}
                title={isStrength ? 'Strength' : isWeakness ? 'Weakness' : undefined}
              >
                {isStrength ? '▲ ' : isWeakness ? '▼ ' : ''}
                {label}
              </span>
              <select
                aria-label={`${label} rank`}
                value={rank}
                onChange={(event) =>
                  setUnit((current) => ({
                    ...current,
                    ranks: { ...current.ranks, [skill]: event.target.value },
                  }))
                }
                className="rounded-md border border-thread bg-cloth px-1.5 py-0.5 text-ink"
              >
                <option value="">–</option>
                {data.meta.ranks.map((rankOption) => (
                  <option value={rankOption} key={rankOption}>
                    {rankOption}
                  </option>
                ))}
              </select>
              {next && nextName && (
                <span className="truncate text-xs text-woad">
                  {next.ranksAway}
                  {' to '}
                  {nextName}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </Section>
  );
}
