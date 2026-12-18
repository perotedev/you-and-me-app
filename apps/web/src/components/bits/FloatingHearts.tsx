import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';

const COUNT = 14;

interface Heart {
  left: number;
  size: number;
  delay: number;
  duration: number;
  opacity: number;
}

function makeHearts(): Heart[] {
  return Array.from({ length: COUNT }, () => ({
    left: Math.random() * 100,
    size: 8 + Math.random() * 14,
    delay: Math.random() * 6,
    duration: 7 + Math.random() * 6,
    opacity: 0.25 + Math.random() * 0.4,
  }));
}

const PATH =
  'M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2 0 3.5 1.1 4.3 2.4.8-1.3 2.3-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z';

/** Soft hearts drifting up behind a block; nothing with reduced motion. */
const EASE = 'easeOut';

export function FloatingHearts() {
  const reduced = useReducedMotion();
  const [hearts] = useState(makeHearts);
  if (reduced) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {hearts.map((heart, index) => (
        <motion.svg
          key={index}
          viewBox="0 0 24 24"
          width={heart.size}
          height={heart.size}
          className="absolute bottom-0 text-accent"
          style={{ left: `${heart.left}%`, opacity: heart.opacity }}
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: -260, opacity: [0, heart.opacity, 0] }}
          transition={{
            duration: heart.duration,
            delay: heart.delay,
            repeat: Infinity,
            ease: EASE,
          }}
        >
          <path d={PATH} fill="currentColor" />
        </motion.svg>
      ))}
    </div>
  );
}
