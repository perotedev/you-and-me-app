import { useReducedMotion } from 'motion/react';
import { paletteFor, parseGender } from 'shared';

import SoftAurora from './react-bits/SoftAurora';

/**
 * React Bits' SoftAurora behind a card, in the member's palette. Left out under
 * prefers-reduced-motion (SoftAurora only slows down), so the card keeps its plain gradient.
 */
export function Aurora({ gender }: { gender: unknown }) {
  const reduced = useReducedMotion();
  if (reduced) return null;
  const palette = paletteFor(parseGender(gender));
  return (
    <div className="pointer-events-none absolute inset-0 opacity-70" aria-hidden="true">
      <SoftAurora
        lightMode
        color1={palette.primary}
        color2={palette.tint}
        spectrum={0}
        speed={0.4}
        brightness={0.9}
        enableMouseInteraction={false}
      />
    </div>
  );
}
