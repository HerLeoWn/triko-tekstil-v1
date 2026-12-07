import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getExpandedRowModel,
  flexRender,
  createColumnHelper,
} from '@tanstack/react-table';
import { Fragment, useState, useMemo, useEffect, useRef } from 'react';
import {
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';

const columnHelper = createColumnHelper();

export default function DataTable({
  columns = [],
  data = [],
  keyField = 'id',
  sortable = true,
  filterable = true,
  pagination = true,
  pageSize = 25,
  pageSizeOptions = [10, 25, 50, 100],
  selection = false,
  onSelectionChange,
  expandable = false,
  expandedContent,
  loading = false,
  emptyMessage = 'Kayıt bulunamadı',
  className = '',
  rowClassName,
  onRowClick,
  stickyHeader = true,
  virtualized = false,
  virtualItemHeight = 44,
}) {
  const safeData = Array.isArray(data) ? data : [];
  const safeColumns = Array.isArray(columns) ? columns : [];

  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);
  const [paginationState, setPaginationState] = useState({ pageIndex: 0, pageSize });
  const [expanded, setExpanded] = useState({});
  const [globalFilter, setGlobalFilter] = useState('');
  const [rowSelection, setRowSelection] = useState({});

  // Build column defs with TanStack column helper
  const columnDefs = useMemo(() => {
    return safeColumns.map((col) => {
      // Selection column
      if (col.id === '_selection') {
        return columnHelper.display({
          id: '_selection',
          header: ({ table }) => (
            <IndeterminateCheckbox
              checked={table.getIsAllPageRowsSelected()}
              indeterminate={table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()}
              onChange={(e) => table.toggleAllPageRowsSelected(e.target.checked)}
              aria-label="Tüm satırları seç"
            />
          ),
          cell: ({ row }) => (
            <IndeterminateCheckbox
              checked={row.getIsSelected()}
              onChange={(e) => row.toggleSelected(e.target.checked)}
              aria-label={`${row.original?.[keyField] || row.index} numaralı satırı seç`}
            />
          ),
          enableSorting: false,
          enableFiltering: false,
          size: 48,
        });
      }

      // Expand column
      if (col.id === '_expand') {
        return columnHelper.display({
          id: '_expand',
          header: () => null,
          cell: ({ row }) => (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                row.toggleExpanded();
              }}
              className="p-1 rounded hover:bg-surface transition-colors focus-ring"
              aria-label={row.getIsExpanded() ? 'Daralt' : 'Genişlet'}
              aria-expanded={row.getIsExpanded()}
            >
              <ChevronRight className={`h-4 w-4 transition-transform ${row.getIsExpanded() ? 'rotate-90' : ''}`} />
            </button>
          ),
          enableSorting: false,
          enableFiltering: false,
          size: 40,
        });
      }

      // Action column (custom render)
      if (col.id === '_actions') {
        return columnHelper.display({
          id: '_actions',
          header: col.header || 'İşlemler',
          cell: ({ row }) => col.cell?.(row.original),
          enableSorting: false,
          enableFiltering: false,
          size: col.width || 120,
        });
      }

      const accessor = col.accessorKey || col.key;
      const customRender = col.render || col.cell;
      const colId = col.id || accessor || "col_" + Math.random().toString(36).slice(2, 7);
      const isDisplayOnly = !accessor || accessor === "select" || accessor === "actions";

      if (isDisplayOnly) {
        return columnHelper.display({
          id: colId,
          header: col.header ?? "",
          cell: customRender ? ({ row }) => customRender(undefined, row.original) : undefined,
          enableSorting: false,
          enableFiltering: false,
          size: col.width,
        });
      }

      const base = {
        id: colId,
        header: col.header ?? accessor,
        cell: customRender ? (info) => customRender(info.getValue(), info.row.original) : (info) => { const v = info.getValue(); return v === null || v === undefined || v === "" ? "-" : String(v); },
        enableSorting: sortable && col.sortable !== false,
        enableFiltering: filterable && col.filterable !== false,
        filterFn: col.filterFn || "includesString",
        size: col.width,
        minSize: col.minWidth,
        maxSize: col.maxWidth,
      };

      return columnHelper.accessor(accessor, base);
    });
  }, [safeColumns, keyField, sortable, filterable]);

  // Create table instance
  const table = useReactTable({
    data: safeData,
    columns: columnDefs,
    state: {
      sorting,
      columnFilters,
      globalFilter,
      pagination: paginationState,
      expanded,
      rowSelection,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPaginationState,
    onExpandedChange: setExpanded,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: pagination ? getPaginationRowModel() : undefined,
    getExpandedRowModel: expandable ? getExpandedRowModel() : undefined,
  });

  // Sync selection with parent
  useEffect(() => {
    if (onSelectionChange) {
      const selectedKeys = Object.entries(rowSelection)
        .filter(([, v]) => v)
        .map(([k]) => safeData[parseInt(k, 10)]?.[keyField])
        .filter(Boolean);
      onSelectionChange(selectedKeys);
    }
  }, [rowSelection, safeData, keyField, onSelectionChange]);

  // Render header cell
  const renderHeader = (header) => {
    const column = header.column;
    const canSort = Boolean(header.getCanSort?.());
    const colSize = column?.getSize?.();

    return (
      <th
        key={header.id}
        role="columnheader"
        scope="col"
        className={`th ${canSort ? 'cursor-pointer select-none hover:bg-primary-soft/50' : ''} ${header.getIsFiltered?.() ? 'text-accent' : ''}`}
        onClick={canSort ? header.getToggleSortingHandler() : undefined}
        style={colSize ? { width: colSize } : undefined}
      >
        {header.isPlaceholder ? null : (
          <div className="flex items-center gap-1.5">
            {flexRender(column.columnDef.header, header.getContext())}
            {canSort && (
              <span className="inline-flex">
                {header.getIsSorted() === 'asc' ? (
                  <ChevronUp className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                ) : header.getIsSorted() === 'desc' ? (
                  <ChevronDown className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5 text-ink-subtle opacity-50" aria-hidden="true" />
                )}
              </span>
            )}
            {header?.getCanFilter?.() && header?.getIsFiltered?.() && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  column.setFilterValue(undefined);
                }}
                className="p-0.5 rounded hover:bg-surface transition-colors focus-ring"
                aria-label={`${column.id} filtresini temizle`}
              >
                <X className="h-3.5 w-3.5 text-ink-muted" />
              </button>
            )}
          </div>
        )}
      </th>
    );
  };

  // Render data cell
  const renderCell = (cell) => {
    const column = cell.column;
    const colSize = column?.getSize?.();

    return (
      <td
        key={cell.id}
        role="gridcell"
        className="td"
        style={colSize ? { width: colSize } : undefined}
      >
        {flexRender(column.columnDef.cell, cell.getContext())}
      </td>
    );
  };

  if (loading) {
    return (
      <div className={`table-container ${className}`} role="status" aria-live="polite">
        <table className="table">
          <thead>
            <tr>
              {table.getAllLeafColumns().map((col) => (
                <th key={col.id} className="th" style={col.getSize() ? { width: col.getSize() } : undefined}>
                  <div className="h-4 w-full bg-primary-soft/50 animate-pulse rounded" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 5 }).map((_, i) => (
              <tr key={i} className="tr">
                {table.getAllLeafColumns().map((col) => (
                  <td key={col.id} className="td">
                    <div className="h-4 w-3/4 bg-primary-soft/50 animate-pulse rounded" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className={`rounded-xl border border-border bg-surface-alt overflow-hidden ${className}`} role="region" aria-label="Veri tablosu">
      {/* Global Filter Toolbar */}
      {(filterable || globalFilter) && (
        <div className="p-3 border-b border-border bg-primary-soft/30 flex items-center gap-3">
          <Search className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
          <input
            type="search"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Tabloda ara..."
            className="inp flex-1 max-w-xs"
            aria-label="Tabloda ara"
          />
          {globalFilter && (
            <button
              type="button"
              onClick={() => setGlobalFilter('')}
              className="p-1 rounded hover:bg-surface transition-colors focus-ring text-ink-muted"
              aria-label="Aramayı temizle"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <span className="text-sm text-ink-muted ml-auto">
            {table.getFilteredRowModel().rows.length} / {safeData.length} kayıt
          </span>
        </div>
      )}

      <div className="w-full overflow-x-auto"><table className="table min-w-full" role="grid">
        <thead className={stickyHeader ? 'sticky top-0 z-10' : ''}>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id} role="row">
              {headerGroup.headers.map((header) => renderHeader(header))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.length === 0 ? (
            <tr>
              <td colSpan={Math.max(table.getAllLeafColumns().length, 1)} className="py-12 text-center text-ink-muted">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            table.getRowModel().rows.map((row) => (
              <Fragment key={row.id}>
                <tr
                  className={`tr ${rowClassName?.(row.original) || ''} ${row.getIsSelected() ? 'tr-selected' : ''}`}
                  onClick={() => onRowClick?.(row.original, row)}
                  role="row"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onRowClick?.(row.original, row);
                    }
                  }}
                >
                  {row.getVisibleCells().map((cell) => renderCell(cell))}
                </tr>
                {expandable && expandedContent && row.getCanExpand() && row.getIsExpanded() && (
                  <tr key={`${row.id}-expanded`} role="row">
                    <td colSpan={table.getAllLeafColumns().length} className="p-0 border-0">
                      <div className="bg-primary-soft/30 p-4 border-t border-border">
                        {expandedContent(row.original, row)}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))
          )}
        </tbody>
      </table>

      {/* Pagination */}
      {pagination && (
        <div className="p-3 border-t border-border bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label className="text-sm text-ink-muted">Sayfa başına:</label>
            <select
              value={table.getState().pagination.pageSize}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
              className="inp inp-sm w-auto"
              aria-label="Sayfa başına kayıt sayısı"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="btn-ghost btn-sm p-2"
              aria-label="Önceki sayfa"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 text-sm text-ink-muted">
              Sayfa {table.getState().pagination.pageIndex + 1} / {Math.max(table.getPageCount(), 1)}
            </span>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="btn-ghost btn-sm p-2"
              aria-label="Sonraki sayfa"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="text-sm text-ink-muted">
            Toplam {safeData.length} kayıt
          </div>
        </div>
      )}
    </div>
  );
}

// Indeterminate checkbox component
function IndeterminateCheckbox({ checked, indeterminate, onChange, ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      className="h-4 w-4 rounded border-border text-accent focus:ring-accent"
      {...props}
    />
  );
}