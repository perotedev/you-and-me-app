import { createContext, useContext, useMemo } from 'react';
import { paletteFor, parseGender, PALETTES, type Palette } from 'shared';

// Direct import: '@/auth' also exports UI that itself uses the theme.
import { useAuth } from '@/auth/AuthProvider';

const ThemeContext = createContext<Palette>(PALETTES.neutral);

/**
 * Picks the palette from the signed-in person's own profile gender. Signed-out screens,
 * "other" and no gender use the neutral palette. Changes as soon as the profile reloads.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const palette = paletteFor(parseGender(profile?.gender));
  return <ThemeContext.Provider value={palette}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Palette {
  return useContext(ThemeContext);
}

/** Builds a screen's styles for the current palette; rebuilt only when the palette changes. */
export function useThemedStyles<T>(makeStyles: (colors: Palette) => T): T {
  const palette = useTheme();
  return useMemo(() => makeStyles(palette), [makeStyles, palette]);
}
