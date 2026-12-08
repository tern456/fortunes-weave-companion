/** The Blaze Arts tab: each character's Blaze Arts plus the shared gauge abilities. */
import { Section } from '../../components/ui';
import { formatBlazeArtCost } from '../../lib/format';
import { useApp } from '../../state/AppProvider';

/** Blaze Arts grouped by the character who owns them, then abilities owned by no one. */
export function BlazeArts() {
  const { data } = useApp();
  const ownerIds = [
    ...new Set(
      data.blazeArts.map((art) => art.character).filter((id): id is string => Boolean(id)),
    ),
  ];
  const gaugeAbilities = data.blazeArts.filter((art) => !art.character);
  return (
    <>
      <p className="mb-4 max-w-[75ch] text-ink-soft">
        Blaze Arts spend points from the Blaze gauge, and the strongest also need the gauge at a
        minimum level. At half gauge a unit enters Overblaze; a full gauge (Burst) ends the bonuses
        and halves max HP for the rest of the battle.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {ownerIds.map((ownerId) => {
          const owner = data.characters.find((character) => character.id === ownerId);
          return (
            <Section title={owner?.name ?? ownerId} key={ownerId}>
              <ul className="space-y-2 text-sm">
                {data.blazeArts
                  .filter((art) => art.character === ownerId)
                  .map((art) => (
                    <li title={art.unlock ? `Learned: ${art.unlock}` : undefined} key={art.id}>
                      <span className="font-medium">{art.name}</span>{' '}
                      <span className="text-ink-faint">{formatBlazeArtCost(art)}</span>
                      <span className="block text-ink-soft">
                        {art.effect ?? 'Effect not recorded.'}
                      </span>
                    </li>
                  ))}
              </ul>
            </Section>
          );
        })}
      </div>
      {gaugeAbilities.length > 0 && (
        <Section title="Gauge abilities">
          <ul className="space-y-1.5 text-sm">
            {gaugeAbilities.map((ability) => (
              <li key={ability.id}>
                <span className="font-medium">{ability.name}</span>{' '}
                <span className="text-ink-soft">{ability.effect}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
