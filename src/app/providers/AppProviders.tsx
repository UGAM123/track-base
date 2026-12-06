import { AppThemeProvider } from '@/app/theme/AppThemeProvider';
import { ToastViewport } from '@/components/feedback/ToastViewport';

import { AuthProvider } from './AuthProvider';
import { SessionProvider } from './SessionProvider';

import type { ReactNode } from 'react';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AppThemeProvider>
      <AuthProvider>
        <SessionProvider>{children}</SessionProvider>
      </AuthProvider>
      <ToastViewport />
    </AppThemeProvider>
  );
}
