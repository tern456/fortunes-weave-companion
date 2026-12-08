/** Round character portrait that falls back to coloured initials. */
import { useState } from 'react';

import { classNames } from '../../lib/format';
import { useApp } from '../../state/AppProvider';

const INITIALS_BACKGROUNDS = ['#a3243b', '#34478a', '#9a6f12', '#4d6b3c', '#6a3f8a', '#2f6f73'];

interface PortraitProps {
  name: string;
  url?: string | null;
  /** Diameter in pixels. */
  size?: number;
  className?: string;
}

/**
 * Shows the portrait image when portraits are enabled in settings and the image loads;
 * otherwise shows up to two initials on a background colour derived from the name.
 */
export function Portrait({ name, url, size = 48, className }: PortraitProps) {
  const { user } = useApp();
  const [imageFailed, setImageFailed] = useState(false);
  const initials = name
    .split(/[\s-]+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2);
  const charCodeSum = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const background = INITIALS_BACKGROUNDS[charCodeSum % INITIALS_BACKGROUNDS.length];
  const showImage = user.settings.portraits && url && !imageFailed;
  return (
    <span
      className={classNames(
        'relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-display text-white',
        className,
      )}
      style={{
        width: size,
        height: size,
        background,
        fontSize: size * 0.38,
      }}
      aria-hidden={!!showImage}
    >
      {showImage ? (
        <img
          src={url}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="h-full w-full object-cover object-top"
          style={{
            background: 'var(--cloth-2)',
          }}
        />
      ) : (
        <span aria-hidden>{initials}</span>
      )}
    </span>
  );
}
