import type { ResolvedThemeMode, ThemeMode } from './types';

export interface ThemeTokens {
  canvas: string;
  surface: string;
  elevated: string;
  line: string;
  lineStrong: string;
  ink: string;
  muted: string;
  subtle: string;
  brand: string;
  brandStrong: string;
  success: string;
  warning: string;
  danger: string;
}

export const themeTokens: Record<ResolvedThemeMode, ThemeTokens> = {
  dark: {
    canvas: '#070b14',
    surface: '#0d1424',
    elevated: '#121b2e',
    line: '#1e2a40',
    lineStrong: '#2b3a55',
    ink: '#edf2fb',
    muted: '#9aa8bf',
    subtle: '#6b7c96',
    brand: '#6366f1',
    brandStrong: '#a5b4fc',
    success: '#22c55e',
    warning: '#f59e0b',
    danger: '#ef4444',
  },
  light: {
    canvas: '#f4f6fb',
    surface: '#ffffff',
    elevated: '#f8fafc',
    line: '#e2e8f0',
    lineStrong: '#cbd5e1',
    ink: '#0f172a',
    muted: '#526178',
    subtle: '#7c8ba1',
    brand: '#4f46e5',
    brandStrong: '#3730a3',
    success: '#16a34a',
    warning: '#d97706',
    danger: '#dc2626',
  },
};

export const themeModes: ThemeMode[] = ['dark', 'light', 'system'];
