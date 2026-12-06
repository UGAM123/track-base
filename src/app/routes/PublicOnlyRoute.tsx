import { Navigate, Outlet } from 'react-router-dom';

import { PageLoader } from '@/components/ui/PageLoader';
import { useAuthStore } from '@/features/auth/store';

export function PublicOnlyRoute() {
  const status = useAuthStore((state) => state.status);

  if (status === 'initializing') {
    return <PageLoader label="Checking your session…" />;
  }

  if (status === 'authenticated') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
