import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

type Glyph = ComponentProps<typeof Ionicons>['name'];

/**
 * Every icon the app uses, by what it means. Screens name these keys, never glyphs, so the
 * same action always has the same symbol.
 */
export const ICONS = {
  back: 'chevron-back',
  close: 'close',
  settings: 'settings-outline',
  edit: 'create-outline',
  delete: 'trash-outline',
  share: 'share-outline',
  addPhoto: 'image-outline',
  camera: 'camera-outline',
  previous: 'chevron-back',
  next: 'chevron-forward',
  add: 'add',
  home: 'home-outline',
  homeSelected: 'home',
  gallery: 'images-outline',
  gallerySelected: 'images',
  story: 'book-outline',
  storySelected: 'book',
  settingsSelected: 'settings',
  drive: 'cloud-outline',
  disconnect: 'cloud-offline-outline',
  signOut: 'log-out-outline',
  invite: 'person-add-outline',
  person: 'person-outline',
  leave: 'exit-outline',
  copy: 'copy-outline',
  mail: 'mail-outline',
  google: 'logo-google',
  heart: 'heart',
  calendar: 'calendar-outline',
  chapter: 'flag-outline',
  milestone: 'star-outline',
  save: 'checkmark',
  join: 'enter-outline',
  create: 'add-circle-outline',
  photo: 'camera-outline',
  split: 'albums-outline',
  search: 'search-outline',
  filters: 'options-outline',
  celebration: 'gift-outline',
  onThisDay: 'time-outline',
  dayCount: 'ribbon-outline',
  couplesDay: 'heart-outline',
} as const satisfies Record<string, Glyph>;

export type IconName = keyof typeof ICONS;
