import React from "react";

type Column<T> = {
  key: keyof T;
  label: string;
  width?: string;
};

type DataTableProps<T extends { id: string }> = {
  columns: Column<T>[];
  rows: T[];
  selectedId?: string | null;
  onSelect?: (row: T) => void;
  emptyMessage?: string;
};

export default function DataTable<T extends { id: string }>({
  columns,
  rows,
  selectedId,
  onSelect,
  emptyMessage = "No results found.",
}: DataTableProps<T>) {
  return (
    <div className="overflow-hidden rounded-2xl border border-ink-700/60 bg-ink-800/60">
      <table className="w-full text-left text-sm">
        <thead className="bg-ink-800/80 text-ink-100/80">
          <tr>
            {columns.map((col) => (
              <th
                key={String(col.key)}
                className="px-4 py-3 text-xs font-medium uppercase tracking-[0.2em]"
                style={{ width: col.width }}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td className="px-4 py-6 text-sm text-ink-100/80" colSpan={columns.length}>
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={row.id}
                onClick={() => onSelect?.(row)}
                className={[
                  "cursor-pointer border-t border-ink-700/60 transition",
                  selectedId === row.id
                    ? "bg-ink-700/80 shadow-[inset_3px_0_0_rgb(var(--mint-500))]"
                    : "hover:bg-ink-700/60",
                ].join(" ")}
              >
                {columns.map((col) => {
                  const value = row[col.key] as React.ReactNode;
                  return (
                    <td key={String(col.key)} className="px-4 py-3 text-ink-100">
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
