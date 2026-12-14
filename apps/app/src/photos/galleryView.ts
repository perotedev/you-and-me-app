import { useSyncExternalStore } from 'react';

export type GalleryView = 'photos' | 'moments';

// Kept in memory only: the choice lasts while the app is open, not across restarts.
let current: GalleryView = 'photos';
const listeners = new Set<() => void>();

export function setGalleryView(view: GalleryView) {
  if (view === current) return;
  current = view;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function snapshot(): GalleryView {
  return current;
}

/** The Gallery tab's selected view, "Photos" or "Moments". */
export function useGalleryView(): GalleryView {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
