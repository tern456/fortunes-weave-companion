/**
 * Team analyzer page: build the team planned for Part II on the viewed route, set each unit's
 * planned class, and see weapon, role and movement coverage with flagged gaps.
 */
import { useMemo, useState } from 'react';

import { RecordLink, Badge, Section, Button, PageHeader, Portrait } from '../components/ui';
import { useRouteState } from '../hooks/useRouteState';
import { useViewRoute } from '../hooks/useViewRoute';
import { classNames } from '../lib/format';
import { ROUTE_NAMES } from '../lib/labels';
import { Link } from '../lib/router';
import { analyzeTeam, type TeamAnalysis, type TeamGroup, type TeamMember } from '../lib/team';
import { RouteSwitcher } from './Roster';
import { useApp } from '../state/AppProvider';

/** Team builder and coverage analysis for the viewed route. */
function TeamPage() {
  const { data, profile } = useApp();
  const route = useViewRoute();
  const { state, update, updateUnit } = useRouteState(route);
  const [unitToAdd, setUnitToAdd] = useState('');
  const deployLimit = route === 'theodora' ? 14 : 13;
  const teamIds = state.team.filter((id) =>
    data.characters.some((character) => character.id === id),
  );
  const members: TeamMember[] = teamIds.map((id) => {
    // teamIds only holds ids found in data.characters.
    const character = data.characters.find((candidate) => candidate.id === id)!;
    const unit = state.roster[id];
    const classId = unit?.plannedClass ?? unit?.classId ?? null;
    return {
      ch: character,
      cls: classId ? (data.classes.find((gameClass) => gameClass.id === classId) ?? null) : null,
    };
  });
  const analysis = useMemo(() => analyzeTeam(members, data), [members, data]);
  const characterName = (id: string) =>
    data.characters.find((character) => character.id === id)?.name ?? id;
  const rosterIds = [...new Set([route, ...state.recruited, ...Object.keys(state.roster)])].filter(
    (id) => data.characters.some((character) => character.id === id),
  );
  const lastDraw = profile.lastDraw?.result;
  const addableCharacters = data.characters
    .filter(
      (character) =>
        !character.isGuest &&
        !teamIds.includes(character.id) &&
        (character.recruitment?.[route] || character.id === route || character.laterRecruitment),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  const setTeam = (ids: string[]) =>
    update((current) => ({
      ...current,
      team: [...new Set(ids)],
    }));

  return (
    <>
      <PageHeader
        title="Team analyzer"
        sub={`Checks weapon and magic coverage, healing, mobility and armor for the team you plan to take, and flags the gaps. Part II deploys ${deployLimit} on ${ROUTE_NAMES[route]}'s Path.`}
      >
        <RouteSwitcher route={route} />
      </PageHeader>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <Section
            title={`Team (${teamIds.length})`}
            aside={
              <span className="flex flex-wrap items-center gap-2">
                <Button onClick={() => setTeam(rosterIds)}>Use my roster</Button>
                {lastDraw && (lastDraw.route === route || lastDraw.route == null) && (
                  <Button onClick={() => setTeam(lastDraw.cards.map((card) => card.characterId))}>
                    Use last draw
                  </Button>
                )}
                {teamIds.length > 0 && <Button onClick={() => setTeam([])}>Clear</Button>}
              </span>
            }
          >
            {teamIds.length === 0 ? (
              <p className="rounded-md border border-dashed border-thread px-4 py-8 text-center text-ink-soft">
                Add units below, or start from your roster or your last Fortune's Draw.
              </p>
            ) : (
              <ul className="divide-y divide-thread rounded-md border border-thread bg-cloth">
                {members.map((member) => {
                  const unit = state.roster[member.ch.id];
                  return (
                    <li className="flex flex-wrap items-center gap-3 px-3 py-2" key={member.ch.id}>
                      <Portrait name={member.ch.name} url={member.ch.portrait?.url} size={32} />
                      <RecordLink
                        type="character"
                        id={member.ch.id}
                        className="min-w-24 font-medium"
                      >
                        {member.ch.name}
                      </RecordLink>
                      <select
                        aria-label={`${member.ch.name}'s class`}
                        value={member.cls?.id ?? ''}
                        onChange={(event) =>
                          updateUnit(member.ch.id, (current) => ({
                            ...current,
                            plannedClass: event.target.value || null,
                          }))
                        }
                        className="rounded-md border border-thread bg-bg px-2 py-1 text-sm text-ink"
                      >
                        <option value="">Class not set</option>
                        {data.classes
                          .filter((gameClass) => !gameClass.enemyOnly && gameClass.tier !== 'enemy')
                          .map((gameClass) => (
                            <option value={gameClass.id} key={gameClass.id}>
                              {gameClass.name}
                            </option>
                          ))}
                      </select>
                      <span className="flex-1 text-sm text-ink-faint">
                        {member.cls
                          ? member.cls.unitTypes.join(', ')
                          : 'Uses strengths until a class is set'}
                        {unit?.level ? ` \xB7 Lv ${unit.level}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => setTeam(teamIds.filter((id) => id !== member.ch.id))}
                        className="text-sm text-ink-soft underline hover:text-madder"
                      >
                        Remove
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="mt-3 flex gap-2">
              <select
                aria-label="Add a unit"
                value={unitToAdd}
                onChange={(event) => setUnitToAdd(event.target.value)}
                className="min-w-0 flex-1 rounded-md border border-thread bg-cloth px-2 py-1 text-sm text-ink"
              >
                <option value="">Add a unit…</option>
                {addableCharacters.map((character) => (
                  <option value={character.id} key={character.id}>
                    {character.name}
                  </option>
                ))}
              </select>
              <Button
                disabled={!unitToAdd}
                onClick={() => {
                  setTeam([...teamIds, unitToAdd]);
                  setUnitToAdd('');
                }}
              >
                Add
              </Button>
            </div>
            {teamIds.length > deployLimit && (
              <p className="mt-2 text-sm text-weld">
                {"That's "}
                {teamIds.length}
                {'; only '}
                {deployLimit}
                {' deploy in Part II.'}
              </p>
            )}
            <p className="mt-2 text-xs text-ink-faint">
              Class changes here set the unit's planned class on the roster, so the planner and
              projection follow.
            </p>
          </Section>
        </div>
        <aside className="min-w-0">
          <Section title="Gaps">
            {teamIds.length === 0 ? (
              <p className="text-sm text-ink-soft">Nothing to check yet.</p>
            ) : analysis.gaps.length === 0 ? (
              <p className="text-sm text-moss">No obvious gaps. Nice balance.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {analysis.gaps.map((gap) => (
                  <li
                    className={classNames(
                      'rounded-md border px-3 py-2',
                      gap.level === 'warn'
                        ? 'border-madder/40 bg-madder-soft/40'
                        : 'border-thread bg-cloth',
                    )}
                    key={gap.text}
                  >
                    {gap.text}
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title="Movement">
            <MovementMix movement={analysis.movement} />
          </Section>
        </aside>
      </div>
      {teamIds.length > 0 && (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
          <CoverageList title="Weapons and magic" rows={analysis.weapons} name={characterName} />
          <CoverageList title="Roles" rows={analysis.roles} name={characterName} />
          <CoverageList title="Effective answers" rows={analysis.answers} name={characterName} />
        </div>
      )}
      <p className="mt-8 text-sm text-ink-soft">
        {'Want help picking? '}
        <Link to="/draw" className="text-woad underline">
          Fortune's Draw
        </Link>
        {' builds a team for you; '}
        <Link to="/supports" className="text-woad underline">
          Supports and gifts
        </Link>
        {' shows who pairs well.'}
      </p>
    </>
  );
}

interface CoverageListProps {
  title: string;
  rows: TeamGroup[];
  /** Character id -> display name. */
  name: (id: string) => string;
}

/** One coverage category: each group with how many team members fill it, and who. */
function CoverageList({ title, rows, name }: CoverageListProps) {
  return (
    <Section title={title}>
      <ul className="space-y-1.5 text-sm">
        {rows.map((row) => (
          <li className="grid grid-cols-[10rem_1fr] gap-2" key={row.key}>
            <span className={row.ids.length ? 'text-ink' : 'text-madder'}>
              {row.label} <span className="tabular text-ink-faint">{row.ids.length}</span>
            </span>
            <span className="text-ink-soft">
              {row.ids.length ? row.ids.map(name).join(', ') : <Badge tone="madder">None</Badge>}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

type MovementShares = TeamAnalysis['movement'];

const MOVEMENT_TYPES: { key: keyof MovementShares; label: string; className: string }[] = [
  { key: 'infantry', label: 'Infantry', className: 'bg-slate' },
  { key: 'cavalry', label: 'Cavalry', className: 'bg-weld' },
  { key: 'flying', label: 'Flying', className: 'bg-woad' },
  { key: 'armored', label: 'Armored', className: 'bg-moss' },
];

/** Stacked bar and legend of the team's movement types (shares from 0 to 1). */
function MovementMix({ movement }: { movement: MovementShares }) {
  return (
    <>
      <div
        className="flex h-3 overflow-hidden rounded-full bg-cloth-2"
        role="img"
        aria-label="Movement mix"
      >
        {MOVEMENT_TYPES.map((type) =>
          movement[type.key] > 0 ? (
            <div
              className={type.className}
              style={{ width: `${movement[type.key] * 100}%` }}
              key={type.key}
            />
          ) : null,
        )}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
        {MOVEMENT_TYPES.map((type) => (
          <li className="flex items-center gap-1.5" key={type.key}>
            <span className={classNames('inline-block h-2.5 w-2.5 rounded-sm', type.className)} />
            {type.label} {Math.round(movement[type.key] * 100)}%
          </li>
        ))}
      </ul>
    </>
  );
}

export { TeamPage };
