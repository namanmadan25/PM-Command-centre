"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  TrendingUp,
  MessageSquare,
  BarChart2,
  Database,
  Radio,
  Newspaper,
  SlidersHorizontal,
  ChevronDown,
  Activity,
  ClipboardList,
} from "lucide-react";
import { useAppSettings } from "@/hooks/useAppSettings";
import type { TabId } from "@/lib/appSettings";

const ALL_NAV: { id: TabId; href: string; label: string; icon: React.ElementType; section: string }[] = [
  { id: "dashboard",        href: "/dashboard",        label: "Home",            icon: LayoutDashboard, section: "Main" },
  { id: "metrics",          href: "/metrics",          label: "Daily Metrics",   icon: Activity,        section: "Main" },
  { id: "forecast",         href: "/forecast",         label: "Forecast",        icon: TrendingUp,      section: "Main" },
  { id: "community",        href: "/community",        label: "Community",       icon: MessageSquare,   section: "Main" },
  { id: "industry",         href: "/industry",         label: "Gaming Industry", icon: Newspaper,       section: "Main" },
  { id: "business-review",  href: "/business-review",  label: "Business Review", icon: ClipboardList,   section: "Main" },
  { id: "dashboards",       href: "/dashboards",       label: "Dashboards",      icon: BarChart2,       section: "Data" },
  { id: "queries",          href: "/queries",          label: "Queries",         icon: Database,        section: "Data" },
  { id: "external",         href: "/external",         label: "Ext. Signals",    icon: Radio,           section: "Data" },
];

export function Sidebar() {
  const pathname  = usePathname();
  const { settings } = useAppSettings();

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  // Filter nav items by enabledTabs from settings
  const enabledIds = new Set(settings.enabledTabs.filter(t => t.enabled).map(t => t.id));
  const visibleNav = ALL_NAV.filter(item => enabledIds.has(item.id));

  // Group by section
  const sections = ["Main", "Data"] as const;
  const grouped = sections
    .map(s => ({ label: s, items: visibleNav.filter(i => i.section === s) }))
    .filter(g => g.items.length > 0);

  return (
    <aside
      className="flex flex-col w-[220px] flex-shrink-0 h-screen overflow-hidden"
      style={{
        background: "var(--surface-1)",
        borderRight: "1px solid var(--border)",
      }}
    >
      {/* Team selector */}
      <div
        className="flex items-center gap-2.5 px-3 h-12 flex-shrink-0 cursor-pointer group"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div
          className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 overflow-hidden"
          style={{ border: "1px solid rgba(0,0,0,0.1)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/PvZ2/pvz2-logo.jpg" alt="PvZ 2" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-semibold truncate" style={{ color: "var(--text-1)" }}>
            PvZ 2
          </p>
        </div>
        <ChevronDown
          className="w-3.5 h-3.5 flex-shrink-0 transition-colors"
          style={{ color: "var(--text-3)" }}
        />
      </div>

      {/* Nav */}
      <nav className="flex flex-col flex-1 overflow-y-auto px-2 py-2 gap-4">
        {grouped.map((section) => (
          <div key={section.label}>
            <p
              className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-widest"
              style={{ color: "var(--text-3)" }}
            >
              {section.label}
            </p>
            <div className="flex flex-col gap-px">
              {section.items.map(({ href, label, icon: Icon }) => {
                const active = isActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      "flex items-center gap-2.5 px-2 py-1.5 rounded-md text-[13px] transition-colors duration-100 select-none",
                      active ? "font-medium" : "font-normal"
                    )}
                    style={{
                      color: active ? "var(--text-1)" : "var(--text-2)",
                      background: active ? "rgba(0,0,0,0.05)" : "transparent",
                    }}
                    onMouseEnter={(e) => {
                      if (!active) (e.currentTarget as HTMLElement).style.background = "rgba(0,0,0,0.03)";
                    }}
                    onMouseLeave={(e) => {
                      if (!active) (e.currentTarget as HTMLElement).style.background = "transparent";
                    }}
                  >
                    <Icon
                      className="w-3.5 h-3.5 flex-shrink-0"
                      style={{ color: active ? "var(--text-1)" : "var(--text-3)" }}
                    />
                    {label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* PvZ 2 art */}
      <div
        style={{
          margin: "0 8px 8px",
          borderRadius: 8,
          overflow: "hidden",
          position: "relative",
          height: 80,
          flexShrink: 0,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/PvZ2/pvz2-logo.jpg"
          alt=""
          aria-hidden="true"
          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center", opacity: 0.85 }}
        />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, var(--surface-1) 0%, rgba(249,250,251,0.3) 60%, transparent 100%)" }} />
        <div style={{ position: "absolute", bottom: 8, left: 10 }}>
          <p style={{ fontSize: "9px", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--accent)" }}>
            Live Ops
          </p>
          <p style={{ fontSize: "10px", fontWeight: 600, color: "var(--text-2)", marginTop: 1 }}>
            Current Events
          </p>
        </div>
      </div>

      {/* Bottom — Control Center link */}
      <div
        className="flex flex-col gap-px px-2 py-2"
        style={{ borderTop: "1px solid var(--border)" }}
      >
        {[{ href: "/settings", label: "Control Center", icon: SlidersHorizontal }].map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 px-2 py-1.5 rounded-md text-[13px] transition-colors duration-100 select-none"
              style={{
                color: active ? "var(--text-1)" : "var(--text-2)",
                background: active ? "rgba(0,0,0,0.05)" : "transparent",
              }}
              onMouseEnter={(e) => {
                if (!active) (e.currentTarget as HTMLElement).style.background = "rgba(0,0,0,0.03)";
              }}
              onMouseLeave={(e) => {
                if (!active) (e.currentTarget as HTMLElement).style.background = "transparent";
              }}
            >
              <Icon
                className="w-3.5 h-3.5 flex-shrink-0"
                style={{ color: active ? "var(--accent)" : "var(--text-3)" }}
              />
              {label}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
