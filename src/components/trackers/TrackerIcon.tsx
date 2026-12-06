import {
  CodeRounded,
  MenuBookRounded,
  WorkOutlineRounded,
  WorkspacePremiumRounded,
  FlagRounded,
  LayersRounded,
} from '@mui/icons-material';

import type { SvgIconProps } from '@mui/material/SvgIcon';
import type { ComponentType } from 'react';
import type { TrackerIconName } from '@/features/trackers/types';

const icons: Record<TrackerIconName, ComponentType<SvgIconProps>> = {
  code: CodeRounded,
  book: MenuBookRounded,
  briefcase: WorkOutlineRounded,
  award: WorkspacePremiumRounded,
  target: FlagRounded,
  layers: LayersRounded,
};

interface TrackerIconProps extends SvgIconProps {
  name: TrackerIconName;
}

export function TrackerIcon({ name, ...props }: TrackerIconProps) {
  const Icon = icons[name];
  return <Icon {...props} />;
}
