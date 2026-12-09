import { AddRounded, ContentCopyRounded, RestartAltRounded } from '@mui/icons-material';
import { Button, Chip, TextField } from '@mui/material';

import { cn } from '@/lib/format';

import type { LogicPuzzleWorkspaceType } from '../types';

interface LogicInteractiveWorkspaceProps {
  workspaceType: LogicPuzzleWorkspaceType;
  config: Record<string, unknown>;
  state: Record<string, unknown>;
  onChange: (nextState: Record<string, unknown>) => void;
  onAppendToReasoning?: (snippet: string) => void;
}

function asStringArray(value: unknown, fallback: string[]): string[] {
  if (Array.isArray(value) && value.every((item) => typeof item === 'string')) {
    return value;
  }

  return fallback;
}

type CellMark = '' | 'yes' | 'no' | 'maybe';
const NEXT_MARK: Record<CellMark, CellMark> = {
  '': 'yes',
  yes: 'no',
  no: 'maybe',
  maybe: '',
};
const MARK_DISPLAY: Record<CellMark, string> = {
  '': '·',
  yes: '✓',
  no: '✗',
  maybe: '?',
};

type TruthMark = '?' | 'T' | 'F';
const NEXT_TRUTH: Record<TruthMark, TruthMark> = {
  '?': 'T',
  T: 'F',
  F: '?',
};

function TruthTableScratchpad({
  config,
  state,
  onChange,
  onAppendToReasoning,
}: Omit<LogicInteractiveWorkspaceProps, 'workspaceType'>) {
  const variables = asStringArray(config.variables, ['A', 'B']);
  const extraCols = asStringArray(config.columns, ['Claim_1', 'Consistent']);
  const allHeaders = [...variables, ...extraCols];

  const rowCount = typeof state.rowCount === 'number' ? Math.max(2, state.rowCount) : 4;
  const cells =
    typeof state.cells === 'object' && state.cells !== null
      ? (state.cells as Record<string, TruthMark>)
      : {};

  const toggleCell = (rowIndex: number, col: string) => {
    const key = `${rowIndex}:${col}`;
    const current = cells[key] ?? '?';
    onChange({
      ...state,
      rowCount,
      cells: { ...cells, [key]: NEXT_TRUTH[current] },
    });
  };

  const exportTable = () => {
    if (!onAppendToReasoning) return;
    const lines = [
      `Truth Table (${allHeaders.join(' | ')}):`,
      ...Array.from({ length: rowCount }).map((_, r) =>
        allHeaders.map((col) => `${col}=${cells[`${r}:${col}`] ?? '?'}`).join(', '),
      ),
    ];
    onAppendToReasoning(lines.join('\n'));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          Click cells to cycle <strong className="text-ink">? → T → F</strong> while testing
          hypotheses.
        </p>
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="small"
            variant="outlined"
            startIcon={<AddRounded fontSize="small" />}
            onClick={() => onChange({ ...state, rowCount: Math.min(12, rowCount + 1), cells })}
          >
            Add row
          </Button>
          {onAppendToReasoning && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<ContentCopyRounded fontSize="small" />}
              onClick={exportTable}
            >
              Insert into reasoning
            </Button>
          )}
          <Button
            size="small"
            color="inherit"
            startIcon={<RestartAltRounded fontSize="small" />}
            onClick={() => onChange({ rowCount: 4, cells: {} })}
          >
            Clear
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="min-w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-line bg-elevated/60">
              <th className="px-3 py-2 text-left font-semibold text-subtle">#</th>
              {allHeaders.map((col) => (
                <th key={col} className="px-3 py-2 text-center font-semibold text-ink">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rowCount }).map((_, rowIndex) => (
              <tr key={rowIndex} className="border-b border-line last:border-b-0">
                <td className="px-3 py-1.5 text-subtle">Case {rowIndex + 1}</td>
                {allHeaders.map((col) => {
                  const mark = cells[`${rowIndex}:${col}`] ?? '?';
                  return (
                    <td key={col} className="p-1 text-center">
                      <button
                        type="button"
                        onClick={() => toggleCell(rowIndex, col)}
                        className={cn(
                          'h-7 min-w-10 rounded-lg border px-2 font-mono text-xs font-semibold transition-colors',
                          mark === 'T'
                            ? 'border-success/40 bg-success/15 text-success'
                            : mark === 'F'
                              ? 'border-danger/40 bg-danger/15 text-danger'
                              : 'border-line bg-elevated/40 text-subtle hover:text-ink',
                        )}
                      >
                        {mark}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DeductionGridScratchpad({
  config,
  state,
  onChange,
  onAppendToReasoning,
}: Omit<LogicInteractiveWorkspaceProps, 'workspaceType'>) {
  const rows = asStringArray(config.rows, ['Item 1', 'Item 2', 'Item 3', 'Item 4']);
  const columns = asStringArray(config.columns, ['Attr A', 'Attr B', 'Attr C', 'Attr D']);
  const cells =
    typeof state.grid === 'object' && state.grid !== null
      ? (state.grid as Record<string, CellMark>)
      : {};

  const toggleCell = (row: string, col: string) => {
    const key = `${row}::${col}`;
    const current = cells[key] ?? '';
    onChange({
      ...state,
      grid: { ...cells, [key]: NEXT_MARK[current] },
    });
  };

  const exportMatches = () => {
    if (!onAppendToReasoning) return;
    const summary = rows.map((row) => {
      const confirmed = columns.filter((col) => cells[`${row}::${col}`] === 'yes');
      return `- ${row}: ${confirmed.length > 0 ? confirmed.join(', ') : '(unassigned)'}`;
    });
    onAppendToReasoning(`Grid Deductions:\n${summary.join('\n')}`);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          Click cells to mark <strong className="text-success">✓</strong> (match),{' '}
          <strong className="text-danger">✗</strong> (eliminated), or{' '}
          <strong className="text-warning">?</strong>.
        </p>
        <div className="flex flex-wrap gap-1.5">
          {onAppendToReasoning && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<ContentCopyRounded fontSize="small" />}
              onClick={exportMatches}
            >
              Insert matches
            </Button>
          )}
          <Button
            size="small"
            color="inherit"
            startIcon={<RestartAltRounded fontSize="small" />}
            onClick={() => onChange({ grid: {} })}
          >
            Clear grid
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="min-w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-line bg-elevated/60">
              <th className="px-3 py-2 text-left font-semibold text-subtle">Entity</th>
              {columns.map((col) => (
                <th
                  key={col}
                  className="whitespace-nowrap px-2.5 py-2 text-center font-semibold text-ink"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row} className="border-b border-line last:border-b-0">
                <td className="whitespace-nowrap px-3 py-2 font-medium text-ink">{row}</td>
                {columns.map((col) => {
                  const mark = cells[`${row}::${col}`] ?? '';
                  return (
                    <td key={col} className="p-1 text-center">
                      <button
                        type="button"
                        aria-label={`${row} ${col}`}
                        onClick={() => toggleCell(row, col)}
                        className={cn(
                          'h-7 w-8 rounded-lg border font-mono text-xs font-bold transition-colors',
                          mark === 'yes'
                            ? 'border-success/50 bg-success/15 text-success'
                            : mark === 'no'
                              ? 'border-danger/40 bg-danger/10 text-danger'
                              : mark === 'maybe'
                                ? 'border-warning/40 bg-warning/15 text-warning'
                                : 'border-line bg-elevated/30 text-subtle hover:text-ink',
                        )}
                      >
                        {MARK_DISPLAY[mark]}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface WeighingRow {
  left: string;
  right: string;
  notes: string;
}

function WeighingScaleScratchpad({
  config,
  state,
  onChange,
  onAppendToReasoning,
}: Omit<LogicInteractiveWorkspaceProps, 'workspaceType'>) {
  const items = asStringArray(config.items, ['1', '2', '3', '4', '5', '6', '7', '8']);
  const maxWeighings = typeof config.maxWeighings === 'number' ? config.maxWeighings : 3;
  const defaultRows: WeighingRow[] = Array.from({ length: maxWeighings }).map(() => ({
    left: '',
    right: '',
    notes: '',
  }));

  const rows: WeighingRow[] = Array.isArray(state.weighings)
    ? (state.weighings as WeighingRow[])
    : defaultRows;

  const updateRow = (index: number, patch: Partial<WeighingRow>) => {
    const next = rows.map((row, idx) => (idx === index ? { ...row, ...patch } : row));
    onChange({ ...state, weighings: next });
  };

  const exportPlan = () => {
    if (!onAppendToReasoning) return;
    const formatted = rows
      .map(
        (row, idx) =>
          `Weighing ${idx + 1}: [${row.left || 'empty'}] vs [${row.right || 'empty'}]${
            row.notes ? ` -> ${row.notes}` : ''
          }`,
      )
      .join('\n');
    onAppendToReasoning(formatted);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted">Items:</span>
          {items.map((item) => (
            <Chip key={item} label={item} size="small" variant="outlined" sx={{ height: 22 }} />
          ))}
        </div>
        <div className="flex gap-1.5">
          {onAppendToReasoning && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<ContentCopyRounded fontSize="small" />}
              onClick={exportPlan}
            >
              Insert plan
            </Button>
          )}
          <Button
            size="small"
            color="inherit"
            startIcon={<RestartAltRounded fontSize="small" />}
            onClick={() => onChange({ weighings: defaultRows })}
          >
            Reset
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {rows.map((row, index) => (
          <div
            key={index}
            className="grid gap-2.5 rounded-xl border border-line bg-elevated/30 p-3 sm:grid-cols-3"
          >
            <TextField
              size="small"
              label={`Weighing ${index + 1} · Left Pan`}
              placeholder="e.g. 1, 2, 3"
              value={row.left}
              onChange={(event) => updateRow(index, { left: event.target.value })}
            />
            <TextField
              size="small"
              label={`Weighing ${index + 1} · Right Pan`}
              placeholder="e.g. 4, 5, 6"
              value={row.right}
              onChange={(event) => updateRow(index, { right: event.target.value })}
            />
            <TextField
              size="small"
              label="Outcome branches (<, =, >)"
              placeholder="Remaining suspects per outcome"
              value={row.notes}
              onChange={(event) => updateRow(index, { notes: event.target.value })}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function WaterJugScratchpad({
  config,
  state,
  onChange,
  onAppendToReasoning,
}: Omit<LogicInteractiveWorkspaceProps, 'workspaceType'>) {
  const jugAConfig =
    typeof config.jugA === 'object' && config.jugA !== null
      ? (config.jugA as { label?: string; capacity?: number })
      : {};
  const jugBConfig =
    typeof config.jugB === 'object' && config.jugB !== null
      ? (config.jugB as { label?: string; capacity?: number })
      : {};

  const capA = jugAConfig.capacity ?? 3;
  const capB = jugBConfig.capacity ?? 5;
  const labelA = jugAConfig.label ?? `${capA}L Jug`;
  const labelB = jugBConfig.label ?? `${capB}L Jug`;
  const target = typeof config.targetLiters === 'number' ? config.targetLiters : 4;

  const volA = typeof state.volA === 'number' ? state.volA : 0;
  const volB = typeof state.volB === 'number' ? state.volB : 0;
  const steps = asStringArray(state.steps, []);
  const hitTarget = volA === target || volB === target;

  const applyStep = (nextA: number, nextB: number, actionLabel: string) => {
    onChange({
      ...state,
      volA: nextA,
      volB: nextB,
      steps: [...steps, `${actionLabel} -> (${nextA}L, ${nextB}L)`],
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted">
            Target: <strong className="text-ink">{target}L</strong> · Steps:{' '}
            <strong className="text-ink">{steps.length}</strong>
          </span>
          {hitTarget && (
            <Chip
              label={`Target ${target}L reached!`}
              color="success"
              size="small"
              sx={{ height: 22 }}
            />
          )}
        </div>
        <div className="flex gap-1.5">
          {onAppendToReasoning && steps.length > 0 && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<ContentCopyRounded fontSize="small" />}
              onClick={() =>
                onAppendToReasoning(
                  `Water Jug Sequence (${steps.length} steps):\n` +
                    steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n'),
                )
              }
            >
              Insert steps
            </Button>
          )}
          <Button
            size="small"
            color="inherit"
            startIcon={<RestartAltRounded fontSize="small" />}
            onClick={() => onChange({ volA: 0, volB: 0, steps: [] })}
          >
            Reset jugs
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-line bg-elevated/40 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink">{labelA}</span>
            <span className="font-mono text-sm font-semibold text-brand-strong">
              {volA} / {capA} L
            </span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-canvas">
            <div
              className="h-full bg-brand transition-all"
              style={{ width: `${Math.min(100, (volA / capA) * 100)}%` }}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Button
              size="small"
              variant="outlined"
              disabled={volA === capA}
              onClick={() => applyStep(capA, volB, `Fill ${labelA}`)}
            >
              Fill
            </Button>
            <Button
              size="small"
              variant="outlined"
              disabled={volA === 0 || volB === capB}
              onClick={() => {
                const transfer = Math.min(volA, capB - volB);
                applyStep(volA - transfer, volB + transfer, `Pour ${labelA} -> ${labelB}`);
              }}
            >
              Pour → B
            </Button>
            <Button
              size="small"
              color="inherit"
              disabled={volA === 0}
              onClick={() => applyStep(0, volB, `Empty ${labelA}`)}
            >
              Empty
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-elevated/40 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink">{labelB}</span>
            <span className="font-mono text-sm font-semibold text-brand-strong">
              {volB} / {capB} L
            </span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-canvas">
            <div
              className="h-full bg-brand transition-all"
              style={{ width: `${Math.min(100, (volB / capB) * 100)}%` }}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Button
              size="small"
              variant="outlined"
              disabled={volB === capB}
              onClick={() => applyStep(volA, capB, `Fill ${labelB}`)}
            >
              Fill
            </Button>
            <Button
              size="small"
              variant="outlined"
              disabled={volB === 0 || volA === capA}
              onClick={() => {
                const transfer = Math.min(volB, capA - volA);
                applyStep(volA + transfer, volB - transfer, `Pour ${labelB} -> ${labelA}`);
              }}
            >
              Pour → A
            </Button>
            <Button
              size="small"
              color="inherit"
              disabled={volB === 0}
              onClick={() => applyStep(volA, 0, `Empty ${labelB}`)}
            >
              Empty
            </Button>
          </div>
        </div>
      </div>

      {steps.length > 0 && (
        <div className="max-h-32 overflow-y-auto rounded-xl border border-line bg-canvas/60 p-2.5 font-mono text-xs text-muted">
          {steps.map((step, index) => (
            <div key={`${index}-${step}`}>
              {index + 1}. {step}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CrossingTrackerScratchpad({
  config,
  state,
  onChange,
  onAppendToReasoning,
}: Omit<LogicInteractiveWorkspaceProps, 'workspaceType'>) {
  const entities = asStringArray(config.entities, ['A', 'B', 'C', 'D']);
  const capacityNote =
    typeof config.capacityNote === 'string'
      ? config.capacityNote
      : 'Click any item to move it across to the opposite side.';

  const rightBank = new Set(asStringArray(state.rightBank, []));
  const leftBank = entities.filter((entity) => !rightBank.has(entity));
  const farList = entities.filter((entity) => rightBank.has(entity));
  const moveLog = asStringArray(state.moveLog, []);

  const toggleEntity = (entity: string) => {
    const nextRight = new Set(rightBank);
    let direction = '-> Far Side';
    if (nextRight.has(entity)) {
      nextRight.delete(entity);
      direction = '<- Start Side';
    } else {
      nextRight.add(entity);
    }

    onChange({
      ...state,
      rightBank: [...nextRight],
      moveLog: [...moveLog, `${entity} ${direction}`],
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">{capacityNote}</p>
        <div className="flex gap-1.5">
          {onAppendToReasoning && moveLog.length > 0 && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<ContentCopyRounded fontSize="small" />}
              onClick={() =>
                onAppendToReasoning(
                  `Crossing Trace:\n${moveLog.map((m, i) => `${i + 1}. ${m}`).join('\n')}`,
                )
              }
            >
              Insert trace
            </Button>
          )}
          <Button
            size="small"
            color="inherit"
            startIcon={<RestartAltRounded fontSize="small" />}
            onClick={() => onChange({ rightBank: [], moveLog: [] })}
          >
            Reset banks
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-line bg-elevated/40 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
            Starting Side ({leftBank.length})
          </p>
          <div className="mt-2 flex min-h-9 flex-wrap gap-1.5">
            {leftBank.length === 0 ? (
              <span className="text-xs text-subtle">All crossed!</span>
            ) : (
              leftBank.map((entity) => (
                <Chip
                  key={entity}
                  label={`${entity} →`}
                  size="small"
                  onClick={() => toggleEntity(entity)}
                  color="primary"
                  variant="outlined"
                />
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-elevated/40 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
            Far Side ({farList.length})
          </p>
          <div className="mt-2 flex min-h-9 flex-wrap gap-1.5">
            {farList.length === 0 ? (
              <span className="text-xs text-subtle">Empty</span>
            ) : (
              farList.map((entity) => (
                <Chip
                  key={entity}
                  label={`← ${entity}`}
                  size="small"
                  onClick={() => toggleEntity(entity)}
                  color="success"
                  variant="filled"
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function LogicInteractiveWorkspace({
  workspaceType,
  config,
  state,
  onChange,
  onAppendToReasoning,
}: LogicInteractiveWorkspaceProps) {
  switch (workspaceType) {
    case 'truth_table':
      return (
        <TruthTableScratchpad
          config={config}
          state={state}
          onChange={onChange}
          onAppendToReasoning={onAppendToReasoning}
        />
      );
    case 'deduction_grid':
      return (
        <DeductionGridScratchpad
          config={config}
          state={state}
          onChange={onChange}
          onAppendToReasoning={onAppendToReasoning}
        />
      );
    case 'weighing_scale':
      return (
        <WeighingScaleScratchpad
          config={config}
          state={state}
          onChange={onChange}
          onAppendToReasoning={onAppendToReasoning}
        />
      );
    case 'water_jugs':
      return (
        <WaterJugScratchpad
          config={config}
          state={state}
          onChange={onChange}
          onAppendToReasoning={onAppendToReasoning}
        />
      );
    case 'crossing_tracker':
      return (
        <CrossingTrackerScratchpad
          config={config}
          state={state}
          onChange={onChange}
          onAppendToReasoning={onAppendToReasoning}
        />
      );
    default:
      return null;
  }
}
