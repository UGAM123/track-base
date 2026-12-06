import { Suspense, useState } from 'react';
import { Drawer } from '@mui/material';
import { Link, Outlet } from 'react-router-dom';

import { Logo } from '@/components/brand/Logo';
import { LoadingState } from '@/components/ui/LoadingState';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export function AppLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="min-h-screen bg-canvas">
      <div className="fixed inset-y-0 left-0 z-40 hidden lg:block">
        <Sidebar />
      </div>

      <Drawer
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        ModalProps={{ keepMounted: true }}
        slotProps={{
          paper: { sx: { width: 256, borderRight: '1px solid', borderColor: 'divider' } },
        }}
      >
        <div className="flex h-16 items-center border-b border-line px-5">
          <Link to="/" onClick={() => setMobileNavOpen(false)} aria-label="TrackBase home">
            <Logo />
          </Link>
        </div>
        <Sidebar showLogo={false} onNavigate={() => setMobileNavOpen(false)} />
      </Drawer>

      <div className="lg:pl-64">
        <Topbar onMenuClick={() => setMobileNavOpen(true)} />
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Suspense fallback={<LoadingState label="Loading page…" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
