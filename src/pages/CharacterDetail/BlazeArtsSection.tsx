/** The Blaze Arts unique to a character. */
import type { Character } from '../../data/types';
import { Section } from '../../components/ui';
import { formatBlazeArtCost } from '../../lib/format';
import { useApp } from '../../state/AppProvider';

/** Lists the character's Blaze Arts with cost, effect and unlock; renders nothing if they have none. */
export function BlazeArtsSection({ character }: { character: Character }) {
  const { data } = useApp();
  const blazeArts = data.blazeArts.filter((art) => art.character === character.id);
  if (!blazeArts.length) return null;
  return (
    <Section title="Blaze Arts" aside="Cost in Blaze gauge points">
      <ul className="space-y-2 text-sm">
        {blazeArts.map((art) => (
          <li key={art.id}>
            <span className="font-medium text-ink">{art.name}</span>
            <span className="ml-2 text-ink-faint">{formatBlazeArtCost(art)}</span>
            {art.effect && <span className="block text-ink-soft">{art.effect}</span>}
            {art.unlock && (
              <span className="block text-xs text-ink-faint">
                {'Learned: '}
                {art.unlock}
              </span>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}
