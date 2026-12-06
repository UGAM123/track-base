import { useState } from 'react';
import { Avatar, Divider, IconButton, ListItemIcon, Menu, MenuItem, Tooltip } from '@mui/material';
import {
  LogoutRounded,
  MenuRounded,
  PersonOutlineRounded,
  SettingsRounded,
} from '@mui/icons-material';
import { useLocation, useNavigate } from 'react-router-dom';

import { useAccountStore } from '@/features/account/store';
import { useAuthStore } from '@/features/auth/store';
import { getTrackerModuleByRoute } from '@/features/trackers/registry';
import { getDisplayName, getInitials } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';
import { useToastStore } from '@/components/feedback/toast-store';
import { primaryNavItems } from '@/app/config/navigation';

interface TopbarProps {
  onMenuClick: () => void;
}

function useCurrentSectionLabel(): string {
  const location = useLocation();
  const navItem = primaryNavItems.find((item) =>
    item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to),
  );

  if (location.pathname.startsWith('/trackers/')) {
    return getTrackerModuleByRoute(location.pathname)?.name ?? 'Tracker';
  }

  return navItem?.label ?? 'Workspace';
}

export function Topbar({ onMenuClick }: TopbarProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const navigate = useNavigate();
  const sectionLabel = useCurrentSectionLabel();

  const email = useAuthStore((state) => state.user?.email);
  const signOut = useAuthStore((state) => state.signOut);
  const profile = useAccountStore((state) => state.profile);
  const showToast = useToastStore((state) => state.show);

  const displayName = getDisplayName(profile, email);

  const handleSignOut = async () => {
    setAnchorEl(null);

    try {
      await signOut();
    } catch (error) {
      showToast(getErrorMessage(error, 'Could not sign out.'), 'error');
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <IconButton
          aria-label="Open navigation"
          onClick={onMenuClick}
          size="small"
          sx={{ display: { lg: 'none' } }}
        >
          <MenuRounded />
        </IconButton>

        <div className="hidden items-center gap-2 text-sm sm:flex">
          <span className="text-subtle">Workspace</span>
          <span className="text-line-strong">/</span>
          <span className="font-medium text-ink">{sectionLabel}</span>
        </div>

        <div className="ml-auto">
          <Tooltip title="Account menu">
            <button
              type="button"
              onClick={(event) => setAnchorEl(event.currentTarget)}
              className="flex items-center gap-2.5 rounded-xl border border-transparent p-1 pr-2 text-left transition-colors hover:border-line hover:bg-elevated focus-visible:border-line-strong focus-visible:outline-none"
              aria-label="Open account menu"
              aria-haspopup="menu"
              aria-expanded={Boolean(anchorEl)}
            >
              <Avatar
                sx={{
                  width: 34,
                  height: 34,
                  fontSize: 13,
                  fontWeight: 700,
                  bgcolor: 'primary.main',
                }}
              >
                {getInitials(displayName)}
              </Avatar>
              <span className="hidden min-w-0 sm:block">
                <span className="block max-w-40 truncate text-xs font-semibold text-ink">
                  {displayName}
                </span>
                <span className="block max-w-40 truncate text-[11px] text-subtle">{email}</span>
              </span>
            </button>
          </Tooltip>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={() => setAnchorEl(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            slotProps={{ paper: { sx: { minWidth: 220, mt: 1 } } }}
          >
            <MenuItem
              onClick={() => {
                setAnchorEl(null);
                navigate('/settings');
              }}
            >
              <ListItemIcon>
                <SettingsRounded fontSize="small" />
              </ListItemIcon>
              Settings
            </MenuItem>
            <MenuItem
              onClick={() => {
                setAnchorEl(null);
                navigate('/settings');
              }}
            >
              <ListItemIcon>
                <PersonOutlineRounded fontSize="small" />
              </ListItemIcon>
              Profile
            </MenuItem>
            <Divider />
            <MenuItem onClick={() => void handleSignOut()}>
              <ListItemIcon>
                <LogoutRounded fontSize="small" />
              </ListItemIcon>
              Sign out
            </MenuItem>
          </Menu>
        </div>
      </div>
    </header>
  );
}
