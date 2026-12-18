import { motion, useReducedMotion } from 'motion/react';

interface Props {
  children: React.ReactNode;
  /** Seconds before it starts, to stagger cards. */
  delay?: number;
  className?: string;
}

/** Fades and lifts its content in when it enters the screen; still with reduced motion. */
/** Starts a little before the element scrolls into view, once. */
const VIEWPORT = { once: true, margin: '-40px' } as const;

export function FadeIn({ children, delay = 0, className }: Props) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
