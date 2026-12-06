import {
  Button,
  FormControlLabel,
  InputAdornment,
  MenuItem,
  Switch,
  TextField,
} from '@mui/material';
import { RestartAltRounded, SearchRounded } from '@mui/icons-material';

import {
  DSA_DIFFICULTIES,
  DSA_DIFFICULTY_LABELS,
  DSA_STATUS_LABELS,
  DSA_STATUS_OPTIONS,
} from '../constants';

import type { DsaRoadmapFilters } from '../lib/roadmap';

interface DsaRoadmapFilterBarProps {
  filters: DsaRoadmapFilters;
  platforms: string[];
  onChange: (patch: Partial<DsaRoadmapFilters>) => void;
  onReset: () => void;
}

export function DsaRoadmapFilterBar({
  filters,
  platforms,
  onChange,
  onReset,
}: DsaRoadmapFilterBarProps) {
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-surface p-3 sm:p-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
        <TextField
          size="small"
          fullWidth
          placeholder="Search phases, topics, or problems"
          value={filters.search}
          onChange={(event) => onChange({ search: event.target.value })}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRounded fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />

        <TextField
          select
          size="small"
          label="Difficulty"
          value={filters.difficulty}
          onChange={(event) =>
            onChange({ difficulty: event.target.value as DsaRoadmapFilters['difficulty'] })
          }
        >
          <MenuItem value="all">All difficulties</MenuItem>
          {DSA_DIFFICULTIES.map((difficulty) => (
            <MenuItem key={difficulty} value={difficulty}>
              {DSA_DIFFICULTY_LABELS[difficulty]}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label="Status"
          value={filters.status}
          onChange={(event) =>
            onChange({ status: event.target.value as DsaRoadmapFilters['status'] })
          }
        >
          <MenuItem value="all">All statuses</MenuItem>
          {DSA_STATUS_OPTIONS.map((status) => (
            <MenuItem key={status} value={status}>
              {DSA_STATUS_LABELS[status]}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label="Platform"
          value={filters.platform}
          onChange={(event) => onChange({ platform: event.target.value })}
        >
          <MenuItem value="all">All platforms</MenuItem>
          {platforms.map((platform) => (
            <MenuItem key={platform} value={platform}>
              {platform}
            </MenuItem>
          ))}
        </TextField>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FormControlLabel
          control={
            <Switch
              size="small"
              checked={filters.hideCompleted}
              onChange={(event) => onChange({ hideCompleted: event.target.checked })}
            />
          }
          label={<span className="text-sm text-muted">Hide solved problems</span>}
        />
        <Button
          size="small"
          color="inherit"
          startIcon={<RestartAltRounded fontSize="small" />}
          onClick={onReset}
        >
          Reset filters
        </Button>
      </div>
    </div>
  );
}
