/**
 * Team composition analysis: weapon coverage, roles (healers, ranged, mounted ...), answers
 * to common enemy types, movement mix, and warnings about gaps in the team.
 */
import type { Character, GameClass, GameData } from '../data/types';
import { learnsAnyWhiteMagic as learnsHealingSpell } from './learnsets';

/** Weapon and magic skills the analysis tracks, in display order. */
const TEAM_WEAPON_SKILLS = [
  'swords',
  'spears',
  'axes',
  'bows',
  'gauntlets',
  'blackMagic',
  'whiteMagic',
];

const WEAPON_SKILL_LABELS: Record<string, string> = {
  swords: 'Swords',
  spears: 'Spears',
  axes: 'Axes',
  bows: 'Bows',
  gauntlets: 'Gauntlets',
  blackMagic: 'Black Magic',
  whiteMagic: 'White Magic',
};

/** A team member: the character and the class they are (or are planned to be) in. */
export interface TeamMember {
  ch: Character;
  cls?: GameClass | null;
}

/** A labelled group of team members (by character id). */
export interface TeamGroup {
  key: string;
  label: string;
  ids: string[];
}

/** A warning or hint about the team's composition. */
export interface TeamGap {
  level: 'warn' | 'info';
  text: string;
}

/** Result of {@link analyzeTeam}. */
export interface TeamAnalysis {
  size: number;
  weapons: TeamGroup[];
  roles: TeamGroup[];
  /** Members who can answer armored units, cavalry and fliers. */
  answers: TeamGroup[];
  gaps: TeamGap[];
  /** Share of the team per movement type (0-1). */
  movement: {
    infantry: number;
    cavalry: number;
    flying: number;
    armored: number;
  };
}

/** The class's weapon skills, or the character's tracked strengths when the class lists none. */
function memberWeaponSkills(member: TeamMember): string[] {
  if (member.cls && Object.keys(member.cls.weaponSkills).length)
    return Object.keys(member.cls.weaponSkills);
  const strengths = member.ch.skills.strengths ?? [];
  return TEAM_WEAPON_SKILLS.filter((skill) => strengths.includes(skill));
}

/** Analyzes a team's composition and lists gaps worth fixing. */
export function analyzeTeam(members: TeamMember[], data: GameData): TeamAnalysis {
  const healingSpellIds = new Set(
    data.spells.filter((spell) => spell.category === 'heal').map((spell) => spell.id),
  );
  const unitTypesOf = (member: TeamMember) => member.cls?.unitTypes ?? ['infantry'];
  const idsWhere = (predicate: (member: TeamMember) => boolean) =>
    members.filter(predicate).map((member) => member.ch.id);

  const weapons: TeamGroup[] = TEAM_WEAPON_SKILLS.map((skill) => ({
    key: skill,
    label: WEAPON_SKILL_LABELS[skill],
    ids: idsWhere((member) => memberWeaponSkills(member).includes(skill)),
  }));
  const healers = idsWhere(
    (member) =>
      learnsHealingSpell(member.ch, healingSpellIds) &&
      (!member.cls || 'whiteMagic' in member.cls.weaponSkills || member.cls.tier === 'base'),
  );
  const ranged = idsWhere((member) =>
    memberWeaponSkills(member).some(
      (skill) => skill === 'bows' || skill === 'blackMagic' || skill === 'whiteMagic',
    ),
  );
  const cavalry = idsWhere((member) => unitTypesOf(member).includes('cavalry'));
  const fliers = idsWhere((member) => unitTypesOf(member).includes('flying'));
  const armored = idsWhere((member) => unitTypesOf(member).includes('armored'));
  const infantry = idsWhere(
    (member) =>
      !unitTypesOf(member).some(
        (type) => type === 'cavalry' || type === 'flying' || type === 'armored',
      ),
  );
  const dancers = idsWhere(
    (member) =>
      member.cls?.id === 'dancer' ||
      member.cls?.id === 'troubadour' ||
      member.cls?.id === 'the-apsara',
  );
  const magicUsers = idsWhere((member) =>
    memberWeaponSkills(member).some((skill) => skill === 'blackMagic' || skill === 'whiteMagic'),
  );

  const roles: TeamGroup[] = [
    { key: 'healers', label: 'Healers', ids: healers },
    { key: 'ranged', label: 'Ranged attackers', ids: ranged },
    { key: 'magic', label: 'Magic users', ids: magicUsers },
    { key: 'mounted', label: 'Cavalry', ids: cavalry },
    { key: 'fliers', label: 'Fliers', ids: fliers },
    { key: 'armored', label: 'Armored', ids: armored },
    { key: 'support', label: 'Dancers and singers', ids: dancers },
  ];
  const answers: TeamGroup[] = [
    {
      key: 'armored',
      label: 'vs armored (magic, hammers)',
      ids: idsWhere((member) =>
        memberWeaponSkills(member).some(
          (skill) => skill === 'blackMagic' || skill === 'whiteMagic' || skill === 'axes',
        ),
      ),
    },
    {
      key: 'cavalry',
      label: 'vs cavalry (spears)',
      ids: idsWhere((member) => memberWeaponSkills(member).includes('spears')),
    },
    {
      key: 'flying',
      label: 'vs fliers (bows, wind)',
      ids: idsWhere((member) =>
        memberWeaponSkills(member).some((skill) => skill === 'bows' || skill === 'blackMagic'),
      ),
    },
  ];
  const teamSize = members.length || 1;
  const gaps: TeamGap[] = [];

  if (!members.length) {
    return {
      size: 0,
      weapons,
      roles,
      answers,
      gaps,
      movement: { infantry: 0, cavalry: 0, flying: 0, armored: 0 },
    };
  }

  if (healers.length === 0) {
    gaps.push({
      level: 'warn',
      text: 'No healer. Bring someone who learns Heal or Physic, or stock Vulneraries.',
    });
  } else if (healers.length === 1 && members.length >= 9) {
    gaps.push({
      level: 'info',
      text: 'Only one healer for a large team; a second keeps you safe if they fall.',
    });
  }
  if (ranged.length === 0) {
    gaps.push({
      level: 'warn',
      text: 'No ranged attackers. Archers and mages let you hit without taking a counter.',
    });
  }
  if (answers[0].ids.length === 0) {
    gaps.push({
      level: 'warn',
      text: 'Nothing hits armored units hard. Magic is effective against them; so are hammers.',
    });
  }
  if (answers[1].ids.length === 0) {
    gaps.push({ level: 'info', text: 'No spears, so nothing is effective against cavalry.' });
  }
  if (answers[2].ids.length === 0) {
    gaps.push({ level: 'warn', text: 'No bows or wind magic. Fliers will be hard to catch.' });
  }
  if (magicUsers.length === 0) {
    gaps.push({
      level: 'info',
      text: 'No magic users: enemies with high Def but low Res will be slow going.',
    });
  }
  if (fliers.length / teamSize > 0.4) {
    gaps.push({
      level: 'warn',
      text: `${fliers.length} fliers: archers and wind magic will shred this team.`,
    });
  }
  if (cavalry.length / teamSize > 0.5) {
    gaps.push({
      level: 'info',
      text: `${cavalry.length} cavalry can't use battalions or gambits, and spears are effective against them.`,
    });
  }
  if (armored.length / teamSize > 0.35) {
    gaps.push({
      level: 'info',
      text: `${armored.length} armored units are slow and weak to magic.`,
    });
  }
  if (cavalry.length + fliers.length === 0 && members.length >= 6) {
    gaps.push({
      level: 'info',
      text: 'No mounted or flying units: the team will move slowly on big maps.',
    });
  }
  const weaponTypeCount = weapons.filter((group) => group.ids.length).length;
  if (weaponTypeCount <= 3) {
    gaps.push({
      level: 'info',
      text: `Only ${weaponTypeCount} weapon or magic types: the team can be walled by one enemy type.`,
    });
  }

  return {
    size: members.length,
    weapons,
    roles,
    answers,
    gaps,
    movement: {
      infantry: infantry.length / teamSize,
      cavalry: cavalry.length / teamSize,
      flying: fliers.length / teamSize,
      armored: armored.length / teamSize,
    },
  };
}
