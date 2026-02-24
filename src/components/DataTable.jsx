import { useState, useMemo } from 'react';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';

const PAGE_SIZE = 15;

export default function DataTable({
  columns,
  data,
  searchField,
  searchPlaceholder = 'Buscar...',
  filters,
  emptyMessage = 'Sin resultados',
  actions,
}) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [filterValues, setFilterValues] = useState({});

  const filtered = useMemo(() => {
    let result = data || [];

    if (search && searchField) {
      const q = search.toLowerCase();
      result = result.filter((row) => {
        const val = typeof searchField === 'function'
          ? searchField(row)
          : row[searchField];
        return val?.toString().toLowerCase().includes(q);
      });
    }

    if (filters) {
      filters.forEach((f) => {
        const val = filterValues[f.key];
        if (val && val !== '__all__') {
          result = result.filter((row) => row[f.key] === val);
        }
      });
    }

    return result;
  }, [data, search, searchField, filterValues, filters]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        {searchField && (
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              placeholder={searchPlaceholder}
              className="pl-9 w-full"
            />
          </div>
        )}
        {filters?.map((f) => (
          <select
            key={f.key}
            value={filterValues[f.key] || '__all__'}
            onChange={(e) => {
              setFilterValues((prev) => ({ ...prev, [f.key]: e.target.value }));
              setPage(0);
            }}
            className="text-sm"
          >
            <option value="__all__">{f.label}</option>
            {f.options.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        ))}
        {actions && <div className="ml-auto flex gap-2">{actions}</div>}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-cream-300 bg-white">
        <table className="table-base">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={col.className || ''}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="text-center py-8 text-gray-400">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paged.map((row, i) => (
                <tr key={row.id || i}>
                  {columns.map((col) => (
                    <td key={col.key} className={col.cellClassName || ''}>
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-3 text-sm text-gray-500">
          <span>{filtered.length} registros</span>
          <div className="flex items-center gap-2">
            <button
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
              className="p-1 rounded hover:bg-cream-200 disabled:opacity-30"
            >
              <ChevronLeft size={18} />
            </button>
            <span>{page + 1} / {totalPages}</span>
            <button
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => p + 1)}
              className="p-1 rounded hover:bg-cream-200 disabled:opacity-30"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
