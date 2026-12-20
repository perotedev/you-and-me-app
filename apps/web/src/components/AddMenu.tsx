import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { Icon } from './icons';

const OPTIONS = [
  { label: 'story.addMenu.chapter', to: '/story/chapters/new', icon: 'story' },
  { label: 'story.addMenu.milestone', to: '/milestones/new', icon: 'star' },
] as const;

/**
 * The Story tab's "+" above the tab bar. It opens Chapter and Milestone; a second tap, a
 * click outside or Esc closes it.
 */
export function AddMenu() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-20">
      <div ref={root} className="mx-auto flex max-w-xl flex-col items-end gap-3 px-4">
        <AnimatePresence>
          {open ? (
            <motion.ul
              id={menuId}
              className="pointer-events-auto flex flex-col items-end gap-2"
              initial={{ opacity: 0, y: reduced ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduced ? 0 : 12 }}
              transition={{ duration: 0.16 }}
            >
              {OPTIONS.map((option) => (
                <li key={option.to}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      void navigate(option.to);
                    }}
                    className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 font-semibold text-ink shadow-lg hover:bg-tint"
                  >
                    <Icon name={option.icon} className="h-5 w-5 text-accent" />
                    {t(option.label)}
                  </button>
                </li>
              ))}
            </motion.ul>
          ) : null}
        </AnimatePresence>
        <button
          ref={button}
          type="button"
          aria-label={t('story.add')}
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={() => setOpen((value) => !value)}
          className="btn pointer-events-auto h-14 w-14 rounded-full p-0"
        >
          <Icon
            name="plus"
            className={`h-7 w-7 transition-transform ${open ? 'rotate-45' : ''} motion-reduce:transition-none`}
          />
        </button>
      </div>
    </div>
  );
}
