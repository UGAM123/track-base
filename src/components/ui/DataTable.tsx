import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Skeleton,
} from '@mui/material';

import { EmptyState } from './EmptyState';

import type { ReactNode } from 'react';

export interface DataTableColumn<T> {
  id: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  render: (row: T) => ReactNode;
  width?: string;
  hideBelow?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface DataTablePagination {
  count: number;
  page: number;
  rowsPerPage: number;
  rowsPerPageOptions?: number[];
  onPageChange: (page: number) => void;
  onRowsPerPageChange?: (rowsPerPage: number) => void;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  onRowClick?: (row: T) => void;
  pagination?: DataTablePagination;
}

function responsiveSx(hideBelow?: 'sm' | 'md' | 'lg' | 'xl') {
  if (!hideBelow) {
    return undefined;
  }

  return { display: { xs: 'none', [hideBelow]: 'table-cell' } };
}

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  loading = false,
  emptyTitle = 'No records yet',
  emptyDescription,
  emptyAction,
  onRowClick,
  pagination,
}: DataTableProps<T>) {
  return (
    <div>
      <TableContainer>
        <Table size="medium" aria-label={emptyTitle}>
          <TableHead>
            <TableRow>
              {columns.map((column) => (
                <TableCell
                  key={column.id}
                  align={column.align ?? 'left'}
                  sx={{
                    width: column.width,
                    whiteSpace: 'nowrap',
                    ...responsiveSx(column.hideBelow),
                  }}
                >
                  {column.header}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading &&
              Array.from({ length: 3 }).map((_, index) => (
                <TableRow key={`skeleton-${index}`}>
                  {columns.map((column) => (
                    <TableCell key={column.id} sx={responsiveSx(column.hideBelow)}>
                      <Skeleton variant="text" width={column.width ?? '70%'} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}

            {!loading &&
              rows.map((row) => (
                <TableRow
                  key={getRowId(row)}
                  hover
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                  tabIndex={onRowClick ? 0 : undefined}
                  sx={onRowClick ? { cursor: 'pointer' } : undefined}
                >
                  {columns.map((column) => (
                    <TableCell
                      key={column.id}
                      align={column.align ?? 'left'}
                      sx={responsiveSx(column.hideBelow)}
                    >
                      {column.render(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}

            {!loading && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length} sx={{ p: 0, borderBottom: 0 }}>
                  <EmptyState
                    title={emptyTitle}
                    description={emptyDescription}
                    action={emptyAction}
                  />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {pagination && (
        <TablePagination
          component="div"
          count={pagination.count}
          page={pagination.page}
          rowsPerPage={pagination.rowsPerPage}
          rowsPerPageOptions={pagination.rowsPerPageOptions ?? [10, 25, 50]}
          onPageChange={(_event, page) => pagination.onPageChange(page)}
          onRowsPerPageChange={
            pagination.onRowsPerPageChange
              ? (event) => pagination.onRowsPerPageChange?.(Number(event.target.value))
              : undefined
          }
          sx={{ borderTop: '1px solid', borderColor: 'divider' }}
        />
      )}
    </div>
  );
}
