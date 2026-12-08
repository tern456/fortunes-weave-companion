/** The Magic and arts page: tabs for spells, combat arts, Blaze Arts, passives and a learner lookup. */
import { PageHeader } from '../../components/ui';
import { classNames } from '../../lib/format';
import { Link } from '../../lib/router';
import { BlazeArts } from './BlazeArts';
import { CombatArts } from './CombatArts';
import { LearnerLookup } from './LearnerLookup';
import { PassiveSkills } from './PassiveSkills';
import { SpellTables } from './SpellTables';

const TABS = [
  {
    id: 'whiteMagic',
    label: 'White Magic',
  },
  {
    id: 'blackMagic',
    label: 'Black Magic',
  },
  {
    id: 'arts',
    label: 'Combat arts',
  },
  {
    id: 'blaze',
    label: 'Blaze Arts',
  },
  {
    id: 'passives',
    label: 'Passive skills',
  },
  {
    id: 'lookup',
    label: 'Who learns it',
  },
];

/** The selected tab's content; unknown tab ids fall back to the lookup. */
function TabContent({ tab }: { tab: string }) {
  if (tab === 'whiteMagic' || tab === 'blackMagic') return <SpellTables school={tab} />;
  if (tab === 'arts') return <CombatArts />;
  if (tab === 'blaze') return <BlazeArts />;
  if (tab === 'passives') return <PassiveSkills />;
  return <LearnerLookup />;
}

/** The page at `/magic/<tab>`. */
export function MagicPage({ tab }: { tab: string }) {
  return (
    <>
      <PageHeader
        title="Magic and arts"
        sub="Spell lists are personal: each unit learns their own spells and arts as skill ranks rise. The game's White and Black Magic are Faith and Reason on the wiki."
      />
      <nav className="mb-6 flex gap-1 border-b border-thread" aria-label="Magic and arts">
        {TABS.map((item) => (
          <Link
            to={`/magic/${item.id}`}
            aria-current={tab === item.id ? 'page' : undefined}
            className={classNames(
              '-mb-px border-b-2 px-4 py-2 text-[15px]',
              tab === item.id
                ? 'border-madder text-ink'
                : 'border-transparent text-ink-soft hover:text-ink',
            )}
            key={item.id}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <TabContent tab={tab} />
    </>
  );
}
