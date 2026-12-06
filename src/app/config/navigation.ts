import { DashboardRounded, GridViewRounded, SettingsRounded } from '@mui/icons-material';

import type { SvgIconProps } from '@mui/material/SvgIcon';
import type { ComponentType } from 'react';

export interface NavItem {
  label: string;
  to: string;
  icon: ComponentType<SvgIconProps>;
  end?: boolean;
}

export const primaryNavItems: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: DashboardRounded, end: true },
  { label: 'My Trackers', to: '/trackers', icon: GridViewRounded },
  { label: 'Settings', to: '/settings', icon: SettingsRounded },
];
