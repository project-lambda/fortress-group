import clsx from "clsx";
import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell?: (row: T, index: number) => ReactNode;
  width?: string;
  align?: "left" | "right" | "center";
  /** hide below the md breakpoint */
  hideOnMobile?: boolean;
  className?: string;
}
export interface TableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  onRowClick?: (row: T) => void;
  /** shown inside the table when rows is empty */
  empty?: ReactNode;
  className?: string;
}

export default function Table<T>({ columns, rows, rowKey, onRowClick, empty, className }: TableProps<T>) {
  return (
    <div className={clsx("w-full overflow-x-auto scrollbar-thin", className)}>
      <table className="w-full text-[13px]">
        <thead>
          <tr className="border-b border-line bg-paper/60 text-left text-[11px] uppercase tracking-wide text-muted">
            {columns.map((c) => (
              <th key={c.key} style={{ width: c.width }} className={clsx("px-3 py-2 font-medium", c.align === "right" && "text-right", c.align === "center" && "text-center", c.hideOnMobile && "hidden md:table-cell", c.className)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-3 py-10 text-center text-muted">
                {empty ?? "Nothing here yet"}
              </td>
            </tr>
          )}
          {rows.map((row, i) => (
            <tr
              key={rowKey(row, i)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={clsx("border-b border-line last:border-0", onRowClick && "cursor-pointer hover:bg-brand-light/40")}
            >
              {columns.map((c) => (
                <td key={c.key} className={clsx("px-3 py-2 align-middle", c.align === "right" && "text-right", c.align === "center" && "text-center", c.hideOnMobile && "hidden md:table-cell", c.className)}>
                  {c.cell ? c.cell(row, i) : String((row as Record<string, unknown>)[c.key] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
