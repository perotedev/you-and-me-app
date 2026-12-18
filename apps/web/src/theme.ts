import { paletteFor, parseGender } from 'shared';

/** Soft gradient ends per palette: the app's background at the top, its tint at the bottom. */
const GRADIENT_BOTTOM: Record<string, string> = {
  '#b0306a': '#fde7ef',
  '#1a5fb4': '#e3edfb',
  '#4a4a52': '#ebebef',
};

/** Applies the member's palette (from their gender) as CSS variables on the page. */
export function applyPalette(gender: unknown): void {
  const palette = paletteFor(parseGender(gender));
  const root = document.documentElement.style;
  root.setProperty('--accent', palette.primary);
  root.setProperty('--tint', palette.tint);
  root.setProperty('--bg-top', palette.background);
  root.setProperty('--bg-bottom', GRADIENT_BOTTOM[palette.primary] ?? palette.tint);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', GRADIENT_BOTTOM[palette.primary] ?? palette.tint);
}
