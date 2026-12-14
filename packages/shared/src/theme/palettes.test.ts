import { describe, expect, it } from 'vitest';

import {
  contrastRatio,
  PALETTES,
  paletteFor,
  paletteNameFor,
  SCREEN_BACKGROUND,
  SHARED_COLORS,
} from './palettes';

describe('paletteNameFor', () => {
  it.each([
    ['male', 'male'],
    ['female', 'female'],
    ['other', 'neutral'],
    [null, 'neutral'],
  ] as const)('maps %j to %s', (gender, name) => {
    expect(paletteNameFor(gender)).toBe(name);
  });

  it('returns the palette itself', () => {
    expect(paletteFor('female')).toBe(PALETTES.female);
  });
});

describe('palettes', () => {
  it('are distinct', () => {
    const accents = Object.values(PALETTES).map((p) => p.primary);
    expect(new Set(accents).size).toBe(accents.length);
  });

  it.each(Object.entries(PALETTES))('%s keeps the shared colors', (_name, palette) => {
    expect(palette).toMatchObject(SHARED_COLORS);
  });

  it.each(Object.entries(PALETTES))('%s meets 4.5:1 for its accent', (_name, palette) => {
    expect(contrastRatio(palette.white, palette.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.primary, palette.tint)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.text, palette.tint)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('skeleton colors', () => {
  // Placeholders must stand out from the screen and from white cards at every point of the pulse.
  it.each([SHARED_COLORS.skeleton, SHARED_COLORS.skeletonPulse])('%s is visible', (color) => {
    expect(contrastRatio(color, SCREEN_BACKGROUND)).toBeGreaterThanOrEqual(1.25);
    expect(contrastRatio(color, SHARED_COLORS.white)).toBeGreaterThanOrEqual(1.25);
  });

  it('pulses toward the darker grey', () => {
    expect(contrastRatio(SHARED_COLORS.skeletonPulse, SCREEN_BACKGROUND)).toBeGreaterThan(
      contrastRatio(SHARED_COLORS.skeleton, SCREEN_BACKGROUND),
    );
  });
});

describe('contrastRatio', () => {
  it('is 21 for black on white and 1 for equal colors', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ffffff', '#ffffff')).toBe(1);
  });
});
