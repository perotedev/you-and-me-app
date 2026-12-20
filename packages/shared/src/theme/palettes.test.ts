import { describe, expect, it } from 'vitest';

import { contrastRatio, PALETTES, paletteFor, paletteNameFor, SHARED_COLORS } from './palettes';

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

  it.each(Object.entries(PALETTES))(
    '%s keeps text and icons readable on its screens',
    (_name, p) => {
      // Accent text and links on the screen background and on cards.
      expect(contrastRatio(p.primary, p.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.primary, p.surface)).toBeGreaterThanOrEqual(4.5);
      // Body text, and secondary text and unselected tab icons (3:1 for icons).
      expect(contrastRatio(p.text, p.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.muted, p.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.muted, p.surface)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(Object.entries(PALETTES))('%s badges stand out from cards and screen', (_name, p) => {
    // Pills and icon tiles use the tint: it must not blend into white cards or the screen.
    expect(contrastRatio(p.tint, p.surface)).toBeGreaterThanOrEqual(1.15);
    expect(contrastRatio(p.tint, p.background)).toBeGreaterThanOrEqual(1.07);
  });

  it.each(Object.entries(PALETTES))('%s sets cards apart from the screen', (_name, p) => {
    // A soft tint: lighter than the selected-option tint, but not white.
    expect(p.background).not.toBe(p.surface);
    expect(contrastRatio(p.surface, p.background)).toBeLessThan(contrastRatio(p.surface, p.tint));
  });
});

describe('skeleton colors', () => {
  // Placeholders must stand out from the screen and from white cards at every point of the pulse.
  const backgrounds = Object.values(PALETTES).map((p) => p.background);

  it.each([SHARED_COLORS.skeleton, SHARED_COLORS.skeletonPulse])('%s is visible', (color) => {
    for (const background of backgrounds) {
      expect(contrastRatio(color, background)).toBeGreaterThanOrEqual(1.25);
    }
    expect(contrastRatio(color, SHARED_COLORS.surface)).toBeGreaterThanOrEqual(1.25);
  });

  it('pulses toward the darker grey', () => {
    for (const background of backgrounds) {
      expect(contrastRatio(SHARED_COLORS.skeletonPulse, background)).toBeGreaterThan(
        contrastRatio(SHARED_COLORS.skeleton, background),
      );
    }
  });
});

describe('contrastRatio', () => {
  it('is 21 for black on white and 1 for equal colors', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ffffff', '#ffffff')).toBe(1);
  });
});
