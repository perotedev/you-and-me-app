import type { ProfileGender } from '../profile';

/**
 * The colors every screen draws with. Only `primary`, `tint` and `background` differ
 * between palettes.
 */
export interface Palette {
  /** Accent: buttons, links, selected items and tabs, action icons, spinners. */
  primary: string;
  /** Soft accent background: selected options, placeholders. */
  tint: string;
  /** Screen background: a very light tint of the accent, behind the cards. */
  background: string;
  /** Cards, the tab bar and dialogs. */
  surface: string;
  text: string;
  muted: string;
  border: string;
  error: string;
  white: string;
  /** Loading placeholder, light end of its pulse. */
  skeleton: string;
  /** Loading placeholder, dark end of its pulse; also its color when still. */
  skeletonPulse: string;
}

export type PaletteName = 'male' | 'female' | 'neutral';

/** Colors shared by every palette, so the app reads as one product. */
export const SHARED_COLORS = {
  text: '#1d1d1f',
  muted: '#555555',
  border: '#c7c7cc',
  error: '#b42318',
  white: '#ffffff',
  surface: '#ffffff',
  // Neutral greys, the same on every palette, so placeholders read as "loading".
  skeleton: '#d8d8dd',
  skeletonPulse: '#c4c4ca',
} as const;

export const PALETTES: Record<PaletteName, Palette> = {
  // Blue tones.
  male: { ...SHARED_COLORS, primary: '#1a5fb4', tint: '#e0eafa', background: '#f3f7fd' },
  // Light pink tints; the accent is a deeper rose so white labels stay readable.
  female: { ...SHARED_COLORS, primary: '#b0306a', tint: '#fde8f0', background: '#fdf3f7' },
  // Graphite: "other", no gender chosen, and signed-out screens.
  neutral: { ...SHARED_COLORS, primary: '#4a4a52', tint: '#e9e9ed', background: '#f4f4f6' },
};

export function paletteNameFor(gender: ProfileGender): PaletteName {
  return gender === 'male' || gender === 'female' ? gender : 'neutral';
}

export function paletteFor(gender: ProfileGender): Palette {
  return PALETTES[paletteNameFor(gender)];
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two `#rrggbb` colors (1 to 21). */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}
