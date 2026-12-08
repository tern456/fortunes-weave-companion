/** A character's support partners and gift preferences. */
import type { Character } from '../../data/types';
import { Section } from '../../components/ui';
import { Link } from '../../lib/router';
import { getGiftPreferences, getSupportPartners } from '../../lib/supports';
import { useApp } from '../../state/AppProvider';

/** How many partners are named before the rest are summarised as "and N more". */
const MAX_PARTNERS_SHOWN = 12;

/**
 * Support partners (with the player's current level out of the max) and liked, unconfirmed and
 * disliked gifts; renders nothing when there is neither.
 */
export function SupportsSection({ character }: { character: Character }) {
  const { data, profile } = useApp();
  const partners = getSupportPartners(data, character.id);
  const gifts = getGiftPreferences(data, character.id);
  if (!partners.length && !gifts.liked.length && !gifts.unsure.length) return null;
  const characterName = (id: string) =>
    data.characters.find((other) => other.id === id)?.name ?? id;
  return (
    <Section
      title="Supports and gifts"
      aside={
        <Link to={`/supports?c=${character.id}`} className="underline">
          Planner
        </Link>
      }
    >
      {partners.length > 0 && (
        <p className="text-sm text-ink-soft">
          {partners.length}
          {' partners:'}{' '}
          {partners.slice(0, MAX_PARTNERS_SHOWN).map((partner, index) => (
            <span key={partner.pair.id}>
              {index > 0 && ', '}
              {characterName(partner.partner)}
              <span className="text-ink-faint">
                {' '}
                {profile.supports[partner.pair.id] ? `${profile.supports[partner.pair.id]}/` : ''}
                {partner.max ?? '?'}
              </span>
            </span>
          ))}
          {partners.length > MAX_PARTNERS_SHOWN &&
            ` and ${partners.length - MAX_PARTNERS_SHOWN} more`}
        </p>
      )}
      {gifts.liked.length + gifts.unsure.length > 0 && (
        <p className="mt-2 text-sm">
          <span className="text-moss">Gifts:</span>{' '}
          <span className="text-ink-soft">
            {[
              ...gifts.liked.map((gift) => gift.name),
              ...gifts.unsure.map((gift) => `${gift.name}?`),
            ].join(', ')}
          </span>
        </p>
      )}
      {gifts.disliked.length > 0 && (
        <p className="mt-1 text-sm">
          <span className="text-madder">Avoid:</span>{' '}
          <span className="text-ink-soft">
            {gifts.disliked.map((gift) => gift.name).join(', ')}
          </span>
        </p>
      )}
    </Section>
  );
}
