import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';

/** `card`: behind a block, rising 260 px. `screen`: the whole viewport, bottom to top. */
export type HeartsVariant = 'card' | 'screen';

const CARD = { count: 14, minSize: 8, sizeRange: 14, minDuration: 7, durationRange: 6, delay: 6 };
const SCREEN = {
  count: 28,
  minSize: 10,
  sizeRange: 18,
  minDuration: 12,
  durationRange: 8,
  delay: 14,
};

interface Heart {
  left: number;
  /** Where the heart rests, from the top (%), when motion is reduced. */
  top: number;
  size: number;
  delay: number;
  duration: number;
  opacity: number;
}

function makeHearts(variant: HeartsVariant): Heart[] {
  const shape = variant === 'screen' ? SCREEN : CARD;
  return Array.from({ length: shape.count }, () => ({
    left: Math.random() * 100,
    top: Math.random() * 100,
    size: shape.minSize + Math.random() * shape.sizeRange,
    delay: Math.random() * shape.delay,
    duration: shape.minDuration + Math.random() * shape.durationRange,
    opacity: 0.25 + Math.random() * 0.4,
  }));
}

const PATH =
  'M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2 0 3.5 1.1 4.3 2.4.8-1.3 2.3-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z';

const EASE = 'easeOut';
const LINEAR = 'linear';
const SCREEN_RISE = 'calc(-100dvh - 40px)';
// Rendered first in the page: the positioned content after it paints on top.
const FIXED = 'pointer-events-none fixed inset-0 overflow-hidden';
const ABSOLUTE = 'pointer-events-none absolute inset-0 overflow-hidden';

/**
 * Soft hearts drifting up behind a block or the whole screen. With reduced motion, the
 * screen hearts rest scattered and still (the background is not left empty) and the card
 * hearts are not shown.
 */
export function FloatingHearts({ variant = 'card' }: { variant?: HeartsVariant }) {
  const reduced = useReducedMotion();
  const [hearts] = useState(() => makeHearts(variant));
  const screen = variant === 'screen';
  if (reduced && !screen) return null;
  if (reduced) {
    return (
      <div className={FIXED} aria-hidden="true">
        {hearts.map((heart, index) => (
          <svg
            key={index}
            viewBox="0 0 24 24"
            width={heart.size}
            height={heart.size}
            className="absolute text-accent"
            style={{ left: `${heart.left}%`, top: `${heart.top}%`, opacity: heart.opacity }}
          >
            <path d={PATH} fill="currentColor" />
          </svg>
        ))}
      </div>
    );
  }
  return (
    <div className={screen ? FIXED : ABSOLUTE} aria-hidden="true">
      {hearts.map((heart, index) => (
        <motion.svg
          key={index}
          viewBox="0 0 24 24"
          width={heart.size}
          height={heart.size}
          className="absolute bottom-0 text-accent"
          style={{ left: `${heart.left}%`, opacity: heart.opacity }}
          initial={{ y: 20, opacity: 0 }}
          animate={{
            y: screen ? SCREEN_RISE : -260,
            opacity: screen ? [0, heart.opacity, heart.opacity, 0] : [0, heart.opacity, 0],
          }}
          transition={{
            duration: heart.duration,
            delay: heart.delay,
            repeat: Infinity,
            ease: screen ? LINEAR : EASE,
          }}
        >
          <path d={PATH} fill="currentColor" />
        </motion.svg>
      ))}
    </div>
  );
}
