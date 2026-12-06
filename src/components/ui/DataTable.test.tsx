import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DataTable } from './DataTable';

interface TestRow {
  id: string;
  name: string;
}

const columns = [
  {
    id: 'name',
    header: 'Name',
    render: (row: TestRow) => row.name,
  },
];

describe('DataTable', () => {
  it('renders column headers and rows', () => {
    render(
      <DataTable<TestRow>
        columns={columns}
        rows={[{ id: '1', name: 'Arrays' }]}
        getRowId={(row) => row.id}
      />,
    );

    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
    expect(screen.getByText('Arrays')).toBeInTheDocument();
  });

  it('renders the empty state when there are no rows', () => {
    render(
      <DataTable<TestRow>
        columns={columns}
        rows={[]}
        getRowId={(row) => row.id}
        emptyTitle="Nothing here yet"
        emptyDescription="Add a record to get started."
      />,
    );

    expect(screen.getByText('Nothing here yet')).toBeInTheDocument();
    expect(screen.getByText('Add a record to get started.')).toBeInTheDocument();
  });

  it('renders skeleton rows while loading', () => {
    const { container } = render(
      <DataTable<TestRow> columns={columns} rows={[]} getRowId={(row) => row.id} loading />,
    );

    expect(container.querySelectorAll('.MuiSkeleton-root')).toHaveLength(3);
  });

  it('reports pagination changes', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    render(
      <DataTable<TestRow>
        columns={columns}
        rows={[{ id: '1', name: 'Arrays' }]}
        getRowId={(row) => row.id}
        pagination={{
          count: 25,
          page: 0,
          rowsPerPage: 10,
          onPageChange,
        }}
      />,
    );

    await user.click(screen.getByRole('button', { name: /next page/i }));

    expect(onPageChange).toHaveBeenCalledWith(1);
  });
});
