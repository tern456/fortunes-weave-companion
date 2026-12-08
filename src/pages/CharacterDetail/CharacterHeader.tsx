/** Top of the character page: portrait, badges, starting class, personal ability and tier. */
import type { Character } from '../../data/types';
import {
  Badge,
  FavoriteButton,
  Portrait,
  RecordLink,
  TierBadge,
  VerifiedToggle,
} from '../../components/ui';
import { capitalize } from '../../lib/format';
import { Link } from '../../lib/router';
import { useApp } from '../../state/AppProvider';

interface CharacterProps {
  character: Character;
}

/** Portrait and identity of the character, plus the consensus tier and favourite/verified controls. */
export function CharacterHeader({ character }: CharacterProps) {
  const { characterConsensus } = useApp();
  const consensus = characterConsensus.get(character.id);
  return (
    <div className="mb-6 flex flex-wrap items-start gap-6">
      <Portrait name={character.name} url={character.portrait?.url} size={112} />
      <div className="min-w-[14rem] flex-1">
        <p className="text-ink-soft">
          <Link to="/characters" className="hover:underline">
            Characters
          </Link>
        </p>
        <h1 className="font-display text-5xl leading-none text-ink">{character.name}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-ink-soft">
          {character.isFlameLord && <Badge tone="madder">Flame Lord</Badge>}
          {character.isProtagonist && <Badge tone="madder">Protagonist</Badge>}
          {character.isGuest && <Badge>Guest</Badge>}
          {character.faction && <span>{character.faction}</span>}
          {character.gender && <span>{capitalize(character.gender)}</span>}
          {character.startingClass && (
            <span>
              {'Starts as '}
              <RecordLink type="class" id={character.startingClass}>
                {character.startingClassName}
              </RecordLink>
              {character.startingLevel ? `, level ${character.startingLevel}` : ''}
            </span>
          )}
          {character.canRide === false && <Badge tone="weld">Can't ride</Badge>}
        </p>
        {character.personalAbility && (
          <p className="mt-3 max-w-[70ch]">
            <span className="font-display text-lg">{character.personalAbility.name}.</span>{' '}
            <span className="text-ink-soft">
              {character.personalAbility.effect ?? 'Effect not recorded yet.'}
            </span>
          </p>
        )}
        <SkillAptitudes character={character} />
      </div>
      <div className="flex w-full flex-row flex-wrap items-center gap-3 sm:w-auto sm:flex-col sm:items-end sm:gap-2">
        <div
          className="flex items-center gap-3"
          title={consensus?.votes.map((vote) => `${vote.site}: ${vote.letter}`).join(', ')}
        >
          <span className="text-sm text-ink-soft">
            {consensus?.final != null
              ? `Consensus ${consensus.final.toFixed(2)}`
              : 'Not ranked yet'}
          </span>
          <TierBadge tier={consensus?.finalTier ?? null} size="lg" />
        </div>
        <FavoriteButton k={`characters:${character.id}`} label={character.name} />
        <VerifiedToggle type="characters" id={character.id} />
      </div>
    </div>
  );
}

/** Badges for the skills the character grows faster (strengths) or slower (weaknesses) in. */
function SkillAptitudes({ character }: CharacterProps) {
  const { data } = useApp();
  const skillName = (skillId: string) =>
    data.meta.skills.find((skill) => skill.id === skillId)?.name ?? skillId;
  const { strengths, weaknesses } = character.skills;
  if (!strengths && !weaknesses) return null;
  return (
    <p
      className="mt-3 flex flex-wrap items-center gap-1.5 text-sm"
      title={character.skillConflicts ?? undefined}
    >
      {strengths?.map((skillId) => (
        <Badge tone="moss" title="Strength: faster skill growth" key={skillId}>
          {'▲ '}
          {skillName(skillId)}
        </Badge>
      ))}
      {weaknesses?.map((skillId) => (
        <Badge tone="madder" title="Weakness: slower skill growth" key={skillId}>
          {'▼ '}
          {skillName(skillId)}
        </Badge>
      ))}
      {weaknesses && !weaknesses.length && <span className="text-ink-faint">No weaknesses</span>}
    </p>
  );
}
