"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  TrendingUp,
  MessageSquare,
  BarChart2,
  Database,
  Radio,
  Newspaper,
  SlidersHorizontal,
  Search,
  ClipboardList,
} from "lucide-react";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ITEMS = [
  { label: "Home Dashboard",   href: "/dashboard",       icon: LayoutDashboard },
  { label: "Forecast",         href: "/forecast",        icon: TrendingUp      },
  { label: "Community",        href: "/community",       icon: MessageSquare   },
  { label: "Gaming Industry",  href: "/industry",        icon: Newspaper       },
  { label: "Business Review",  href: "/business-review", icon: ClipboardList   },
  { label: "Dashboards Hub",   href: "/dashboards",      icon: BarChart2       },
  { label: "Query Workspace",  href: "/queries",         icon: Database        },
  { label: "External Signals", href: "/external",        icon: Radio           },
  { label: "Control Center",   href: "/settings",        icon: SlidersHorizontal },
];

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const filtered = ITEMS.filter((i) =>
    i.label.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
      if (e.key === "Escape") onOpenChange(false);
      if (e.key === "ArrowDown") setActive((p) => Math.min(p + 1, filtered.length - 1));
      if (e.key === "ArrowUp") setActive((p) => Math.max(p - 1, 0));
      if (e.key === "Enter" && open && filtered[active]) {
        router.push(filtered[active].href);
        onOpenChange(false);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onOpenChange, filtered, active, router]);

  useEffect(() => { if (!open) { setQuery(""); setActive(0); } }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]"
      onClick={() => onOpenChange(false)}
    >
      <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }} />

      <div
        className="relative w-full max-w-md overflow-hidden rounded-xl shadow-2xl"
        style={{ background: "var(--surface-2)", border: "1px solid var(--border-strong)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input */}
        <div className="flex items-center gap-3 px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
          <Search className="w-4 h-4 flex-shrink-0" style={{ color: "var(--text-3)" }} />
          <input
            autoFocus
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            className="flex-1 bg-transparent text-[13px] outline-none"
            style={{ color: "var(--text-1)" }}
            placeholder="Go to page..."
          />
          <kbd className="text-[10px] px-1.5 py-0.5 rounded font-mono" style={{ background: "var(--surface-3)", color: "var(--text-3)", border: "1px solid var(--border)" }}>
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="py-1 max-h-72 overflow-y-auto">
          <p className="px-4 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-widest" style={{ color: "var(--text-3)" }}>
            Pages
          </p>
          {filtered.map((item, idx) => {
            const Icon = item.icon;
            const isActive = idx === active;
            return (
              <button
                key={item.href}
                onClick={() => { router.push(item.href); onOpenChange(false); }}
                onMouseEnter={() => setActive(idx)}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors duration-75"
                style={{
                  background: isActive ? "var(--surface-hover)" : "transparent",
                  color: isActive ? "var(--text-1)" : "var(--text-2)",
                }}
              >
                <Icon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: isActive ? "var(--accent)" : "var(--text-3)" }} />
                <span className="text-[12px] font-medium">{item.label}</span>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <p className="px-4 py-4 text-[12px] text-center" style={{ color: "var(--text-3)" }}>No results</p>
          )}
        </div>
      </div>
    </div>
  );
}
