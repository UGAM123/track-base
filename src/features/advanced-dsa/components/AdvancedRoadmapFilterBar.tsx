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
  ADVANCED_DIFFICULTIES,
  ADVANCED_DIFFICULTY_LABELS,
  ADVANCED_STATUS_LABELS,
  ADVANCED_STATUS_OPTIONS,
} from '../constants';

import type { AdvancedRoadmapFilters } from '../lib/roadmap';
import type { AdvancedCategorySummary } from '../types';

interface AdvancedRoadmapFilterBarProps {
  filters: AdvancedRoadmapFilters;
  platforms: string[];
  categories: AdvancedCategorySummary[];
  techniques: string[];
  onChange: (patch: Partial<AdvancedRoadmapFilters>) => void;
  onReset: () => void;
}

export function AdvancedRoadmapFilterBar({
  filters,
  platforms,
  categories,
  techniques,
  onChange,
  onReset,
}: AdvancedRoadmapFilterBarProps) {
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-surface p-3 sm:p-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <TextField
          size="small"
          fullWidth
          placeholder="Search phases, problems, techniques, or categories"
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
          label="Internal difficulty"
          value={filters.difficulty}
          onChange={(event) =>
            onChange({ difficulty: event.target.value as AdvancedRoadmapFilters['difficulty'] })
          }
        >
          <MenuItem value="all">All difficulties</MenuItem>
          {ADVANCED_DIFFICULTIES.map((difficulty) => (
            <MenuItem key={difficulty} value={difficulty}>
              {ADVANCED_DIFFICULTY_LABELS[difficulty]}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label="Status"
          value={filters.status}
          onChange={(event) =>
            onChange({ status: event.target.value as AdvancedRoadmapFilters['status'] })
          }
        >
          <MenuItem value="all">All statuses</MenuItem>
          {ADVANCED_STATUS_OPTIONS.map((status) => (
            <MenuItem key={status} value={status}>
              {ADVANCED_STATUS_LABELS[status]}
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

        <TextField
          select
          size="small"
          label="Category"
          value={filters.category}
          onChange={(event) => onChange({ category: event.target.value })}
        >
          <MenuItem value="all">All categories</MenuItem>
          {categories.map((category) => (
            <MenuItem key={category.id} value={category.id}>
              {category.title}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label="Technique"
          value={filters.technique}
          onChange={(event) => onChange({ technique: event.target.value })}
        >
          <MenuItem value="all">All techniques</MenuItem>
          {techniques.map((technique) => (
            <MenuItem key={technique} value={technique}>
              {technique}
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
