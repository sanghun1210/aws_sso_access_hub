import React from "react";
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";

type SortDirection = "asc" | "desc" | null;

type Column<T> = {
  key: keyof T;
  label: string;
  width?: string;
  sortable?: boolean;
};

type DataTableProps<T extends { id: string }> = {
  columns: Column<T>[];
  rows: T[];
  selectedId?: string | null;
  onSelect?: (row: T) => void;
  emptyMessage?: string;
  sortKey?: keyof T | null;
  sortDirection?: SortDirection;
  onSort?: (key: keyof T) => void;
};

export default function DataTable<T extends { id: string }>({
  columns,
  rows,
  selectedId,
  onSelect,
  emptyMessage = "No results found.",
  sortKey,
  sortDirection,
  onSort,
}: DataTableProps<T>) {
  const getSortIcon = (colKey: keyof T) => {
    if (sortKey !== colKey) {
      return <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />;
    }
    if (sortDirection === "asc") {
      return <ArrowUp className="h-3.5 w-3.5" />;
    }
    return <ArrowDown className="h-3.5 w-3.5" />;
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-ink-700/60 bg-ink-800/80 dark:bg-ink-800/60 shadow-soft backdrop-blur-sm">
      <table className="w-full text-left text-sm">
        <thead className="bg-gradient-to-b from-ink-700/50 to-ink-700/30 dark:from-ink-800/90 dark:to-ink-800/70 text-ink-100/90 dark:text-ink-100/80">
          <tr>
            {columns.map((col) => (
              <th
                key={String(col.key)}
                className={`px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] ${
                  col.sortable ? "cursor-pointer select-none hover:bg-ink-700/40 transition-colors" : ""
                }`}
                style={{ width: col.width }}
                onClick={() => col.sortable && onSort?.(col.key)}
              >
                <div className="flex items-center gap-2">
                  {col.label}
                  {col.sortable && getSortIcon(col.key)}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td className="px-5 py-8 text-center text-sm text-ink-100/80" colSpan={columns.length}>
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr
                key={row.id}
                onClick={() => onSelect?.(row)}
                className={[
                  "group cursor-pointer border-t border-ink-700/40 transition-all duration-200",
                  selectedId === row.id
                    ? "bg-gradient-to-r from-indigo-600/20 to-transparent dark:from-indigo-600/15 shadow-[inset_4px_0_0_rgb(var(--indigo-500))]"
                    : "hover:bg-ink-700/30 dark:hover:bg-ink-700/50 hover:shadow-[inset_4px_0_0_rgba(99,102,241,0.4)] dark:hover:shadow-[inset_4px_0_0_rgba(129,140,248,0.3)]",
                ].join(" ")}
                style={{ animationDelay: `${index * 30}ms` }}
              >
                {columns.map((col) => {
                  const value = row[col.key] as React.ReactNode;
                  return (
                    <td
                      key={String(col.key)}
                      className={[
                        "px-5 py-3.5 transition-colors duration-200",
                        selectedId === row.id ? "text-ink-100 font-medium" : "text-ink-100/90 group-hover:text-ink-100",
                      ].join(" ")}
                    >
                      {value ?? "-"}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
