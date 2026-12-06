import { CssBaseline, ThemeProvider, useMediaQuery } from '@mui/material';
import { useEffect, useMemo } from 'react';

import { createAppTheme } from './create-theme';
import { useThemeStore } from './store';

import type { ResolvedThemeMode } from './types';
import type { ReactNode } from 'react';

interface AppThemeProviderProps {
  children: ReactNode;
}

export function AppThemeProvider({ children }: AppThemeProviderProps) {
  const mode = useThemeStore((state) => state.mode);
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');

  const resolvedMode: ResolvedThemeMode =
    mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode;

  const theme = useMemo(() => createAppTheme(resolvedMode), [resolvedMode]);

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedMode;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', resolvedMode === 'dark' ? '#070b14' : '#f4f6fb');
  }, [resolvedMode]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      {children}
    </ThemeProvider>
  );
}
