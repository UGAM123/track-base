import { createTheme } from '@mui/material/styles';

import { themeTokens } from './tokens';

import type { ResolvedThemeMode } from './types';

export function createAppTheme(mode: ResolvedThemeMode) {
  const tokens = themeTokens[mode];

  return createTheme({
    palette: {
      mode,
      primary: {
        main: tokens.brand,
        light: tokens.brandStrong,
        contrastText: '#ffffff',
      },
      secondary: {
        main: '#22d3ee',
      },
      success: { main: tokens.success },
      warning: { main: tokens.warning },
      error: { main: tokens.danger },
      background: {
        default: tokens.canvas,
        paper: tokens.surface,
      },
      text: {
        primary: tokens.ink,
        secondary: tokens.muted,
        disabled: tokens.subtle,
      },
      divider: tokens.line,
    },
    shape: {
      borderRadius: 10,
    },
    typography: {
      fontFamily: "'Inter', 'Segoe UI', ui-sans-serif, system-ui, -apple-system, sans-serif",
      h1: { fontSize: '2rem', fontWeight: 650, letterSpacing: '-0.025em' },
      h2: { fontSize: '1.5rem', fontWeight: 650, letterSpacing: '-0.02em' },
      h3: { fontSize: '1.25rem', fontWeight: 600, letterSpacing: '-0.015em' },
      h4: { fontSize: '1.125rem', fontWeight: 600 },
      h5: { fontSize: '1rem', fontWeight: 600 },
      h6: { fontSize: '0.875rem', fontWeight: 600 },
      body1: { fontSize: '0.9375rem', lineHeight: 1.65 },
      body2: { fontSize: '0.875rem', lineHeight: 1.6 },
      button: { fontSize: '0.875rem', fontWeight: 600, textTransform: 'none' },
      caption: { fontSize: '0.75rem', lineHeight: 1.5 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: tokens.canvas,
            color: tokens.ink,
          },
        },
      },
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            borderRadius: 10,
            textTransform: 'none',
            fontWeight: 600,
            paddingInline: 16,
          },
          sizeSmall: {
            paddingInline: 12,
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            backgroundColor: mode === 'dark' ? tokens.elevated : tokens.surface,
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: {
            fontSize: '0.875rem',
          },
        },
      },
      MuiSelect: {
        styleOverrides: {
          select: {
            fontSize: '0.875rem',
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            fontWeight: 550,
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            borderColor: tokens.line,
            fontSize: '0.875rem',
          },
          head: {
            color: tokens.subtle,
            fontSize: '0.6875rem',
            fontWeight: 700,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            backgroundColor: tokens.elevated,
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: 16,
            border: `1px solid ${tokens.line}`,
            backgroundImage: 'none',
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: 12,
            border: `1px solid ${tokens.line}`,
            backgroundImage: 'none',
          },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            fontSize: '0.75rem',
            borderRadius: 8,
          },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: {
            borderRadius: 10,
          },
        },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: {
            borderRadius: 999,
            height: 6,
          },
        },
      },
    },
  });
}
