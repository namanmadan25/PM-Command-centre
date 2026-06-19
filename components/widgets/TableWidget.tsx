"use client";

interface Column<T> {
  key: keyof T;
  header: string;
  align?: "left" | "right";
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface TableWidgetProps<T extends Record<string, unknown>> {
  title: string;
  subtitle?: string;
  columns: Column<T>[];
  data: T[];
  className?: string;
}

export function TableWidget<T extends Record<string, unknown>>({
  title,
  subtitle,
  columns,
  data,
  className,
}: TableWidgetProps<T>) {
  return (
    <div
      className={`overflow-hidden rounded-lg ${className ?? ""}`}
      style={{ background: "var(--surface-1)", border: "1px solid var(--border)" }}
    >
      <div className="px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
        <h3 className="text-[12px] font-semibold" style={{ color: "var(--text-1)" }}>{title}</h3>
        {subtitle && <p className="mt-0.5 text-[11px]" style={{ color: "var(--text-3)" }}>{subtitle}</p>}
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead>
            <tr style={{ background: "var(--surface-2)" }}>
              {columns.map((col) => (
                <th
                  key={String(col.key)}
                  className={`px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wider ${col.align === "right" ? "text-right" : "text-left"}`}
                  style={{ color: "var(--text-3)" }}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, index) => (
              <tr
                key={index}
                className="transition-colors duration-75 cursor-default"
                style={{ borderTop: "1px solid var(--border)" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--surface-hover)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}
              >
                {columns.map((col) => (
                  <td
                    key={String(col.key)}
                    className={`px-4 py-2.5 text-[12px] ${col.align === "right" ? "text-right" : "text-left"}`}
                    style={{ color: "var(--text-2)" }}
                  >
                    {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
