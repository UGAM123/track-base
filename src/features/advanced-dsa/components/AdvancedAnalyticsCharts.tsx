import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { ADVANCED_DIFFICULTY_LABELS } from '../constants';

import type {
  AdvancedActivityPoint,
  AdvancedTimelinePoint,
  AdvancedWeakCategory,
} from '../lib/analytics';
import type { AdvancedDifficultyProgress, AdvancedPlatformProgress } from '../types';

const CHART_COLORS = {
  brand: '#6366f1',
  brandSoft: '#a5b4fc',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
  axis: '#8b9bb4',
  grid: '#273449',
} as const;

const axisProps = {
  tick: { fill: CHART_COLORS.axis, fontSize: 12 },
  axisLine: { stroke: CHART_COLORS.grid },
  tickLine: false,
} as const;

const tooltipStyle = {
  backgroundColor: '#0d1424',
  border: `1px solid ${CHART_COLORS.grid}`,
  borderRadius: 12,
  color: '#edf2fb',
  fontSize: 12,
} as const;

const legendStyle = {
  fontSize: 12,
  color: CHART_COLORS.axis,
} as const;

export function AdvancedSolvedTrendChart({ data }: { data: AdvancedTimelinePoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="advancedSolvedGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS.brand} stopOpacity={0.45} />
            <stop offset="100%" stopColor={CHART_COLORS.brand} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" {...axisProps} minTickGap={24} />
        <YAxis allowDecimals={false} {...axisProps} />
        <Tooltip
          contentStyle={tooltipStyle}
          labelStyle={{ color: '#edf2fb', fontWeight: 600 }}
          itemStyle={{ color: CHART_COLORS.brandSoft }}
        />
        <Area
          type="monotone"
          dataKey="cumulative"
          name="Problems solved"
          stroke={CHART_COLORS.brand}
          strokeWidth={2}
          fill="url(#advancedSolvedGradient)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function AdvancedActivityChart({ data }: { data: AdvancedActivityPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
        <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" {...axisProps} minTickGap={16} />
        <YAxis allowDecimals={false} {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }} />
        <Legend wrapperStyle={legendStyle} />
        <Bar
          dataKey="attempts"
          name="Attempts"
          fill={CHART_COLORS.brand}
          radius={[4, 4, 0, 0]}
          maxBarSize={22}
        />
        <Bar
          dataKey="revisions"
          name="Revisions"
          fill={CHART_COLORS.success}
          radius={[4, 4, 0, 0]}
          maxBarSize={22}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function AdvancedCategoryCompletionChart({ data }: { data: AdvancedWeakCategory[] }) {
  const height = Math.max(260, data.length * 34);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 18, left: 4, bottom: 0 }}
        barCategoryGap={10}
      >
        <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" domain={[0, 100]} unit="%" {...axisProps} />
        <YAxis
          type="category"
          dataKey="title"
          width={148}
          {...axisProps}
          tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
          formatter={(value) => [`${value}%`, 'Solved']}
        />
        <Bar dataKey="percent" name="Solved" fill={CHART_COLORS.brand} radius={[0, 4, 4, 0]}>
          {data.map((entry) => (
            <Cell
              key={entry.categoryId}
              fill={entry.percent < 25 ? CHART_COLORS.danger : CHART_COLORS.brand}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

interface DifficultyChartRow {
  label: string;
  solved: number;
  remaining: number;
}

export function AdvancedDifficultyChart({ data }: { data: AdvancedDifficultyProgress[] }) {
  const rows: DifficultyChartRow[] = data.map((item) => ({
    label: ADVANCED_DIFFICULTY_LABELS[item.difficulty],
    solved: item.solved,
    remaining: Math.max(0, item.total - item.solved),
  }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={rows} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
        <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis allowDecimals={false} {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }} />
        <Legend wrapperStyle={legendStyle} />
        <Bar dataKey="solved" name="Solved" stackId="difficulty" fill={CHART_COLORS.success} />
        <Bar
          dataKey="remaining"
          name="Remaining"
          stackId="difficulty"
          fill={CHART_COLORS.warning}
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function AdvancedPlatformChart({ data }: { data: AdvancedPlatformProgress[] }) {
  const rows = data.map((item) => ({
    label: item.platform,
    solved: item.solved,
    remaining: Math.max(0, item.total - item.solved),
  }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={rows} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
        <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" {...axisProps} />
        <YAxis allowDecimals={false} {...axisProps} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }} />
        <Legend wrapperStyle={legendStyle} />
        <Bar dataKey="solved" name="Solved" stackId="platform" fill={CHART_COLORS.success} />
        <Bar
          dataKey="remaining"
          name="Remaining"
          stackId="platform"
          fill={CHART_COLORS.warning}
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
