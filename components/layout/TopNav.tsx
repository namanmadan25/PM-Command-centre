"use client";

import { Bell, Search, SlidersHorizontal, Settings, Info, X } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { CommandPalette } from "./CommandPalette";
import Link from "next/link";

interface TopNavProps {
  title?: string;
  subtitle?: string;
}

const NOTIFICATIONS = [
  { id: 1, type: "info",  text: "Daily metrics data refreshed", time: "Just now" },
  { id: 2, type: "info",  text: "Ad metrics cache updated", time: "5 min ago" },
];

function useOutsideClick(ref: React.RefObject<HTMLElement | null>, cb: () => void) {
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) cb();
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [ref, cb]);
}

export function TopNav({ title = "Home", subtitle }: TopNavProps) {
  const [cmdOpen,    setCmdOpen]    = useState(false);
  const [notifOpen,  setNotifOpen]  = useState(false);
  const [userOpen,   setUserOpen]   = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const userRef  = useRef<HTMLDivElement>(null);
  useOutsideClick(notifRef, () => setNotifOpen(false));
  useOutsideClick(userRef,  () => setUserOpen(false));

  return (
    <>
      <header
        className="h-14 flex items-center justify-between px-6 flex-shrink-0 sticky top-0 z-20"
        style={{ background: "var(--bg)", borderBottom: "1px solid var(--border)" }}
      >
        {/* Left */}
        <div className="flex items-center gap-3">
          <h1 className="text-[16px] font-semibold" style={{ color: "var(--text-1)" }}>
            {title}
          </h1>
          {subtitle && (
            <span className="text-[12px] px-2 py-0.5 rounded"
              style={{ color: "var(--text-3)", background: "rgba(255,255,255,0.05)" }}>
              {subtitle}
            </span>
          )}
        </div>

        {/* Right */}
        <div className="flex items-center gap-2">
          {/* Search */}
          <button onClick={() => setCmdOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md text-[13px] transition-colors duration-100"
            style={{ color: "var(--text-3)", background: "rgba(255,255,255,0.04)", border: "1px solid var(--border)" }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "var(--text-2)"; (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "var(--text-3)"; (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; }}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search</span>
            <kbd className="ml-1 text-[11px] px-1.5 py-px rounded font-mono"
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid var(--border)", color: "var(--text-3)" }}>
              ⌘K
            </kbd>
          </button>

          {/* Bell — notifications */}
          <div ref={notifRef} style={{ position: "relative" }}>
            <button
              onClick={() => { setNotifOpen(o => !o); setUserOpen(false); }}
              className="relative w-9 h-9 flex items-center justify-center rounded-md transition-colors duration-100"
              style={{ color: "var(--text-3)", background: notifOpen ? "rgba(255,255,255,0.06)" : "transparent" }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.06)"; (e.currentTarget as HTMLElement).style.color = "var(--text-2)"; }}
              onMouseLeave={e => { if (!notifOpen) { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = "var(--text-3)"; } }}
              title="Notifications"
            >
              <Bell style={{ width: 18, height: 18 }} />
              {NOTIFICATIONS.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full" style={{ background: "var(--accent)" }} />
              )}
            </button>

            {notifOpen && (
              <div style={{
                position: "absolute", top: "calc(100% + 8px)", right: 0, width: 300,
                background: "var(--surface-1)", border: "1px solid var(--border)",
                borderRadius: 10, boxShadow: "0 8px 32px rgba(0,0,0,0.4)", zIndex: 50, overflow: "hidden",
              }}>
                <div style={{ padding: "10px 14px 8px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-1)" }}>Notifications</span>
                  <button onClick={() => setNotifOpen(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-3)", padding: 2 }}>
                    <X style={{ width: 14, height: 14 }} />
                  </button>
                </div>
                <div style={{ maxHeight: 240, overflowY: "auto" }}>
                  {NOTIFICATIONS.map(n => (
                    <div key={n.id} style={{ padding: "10px 14px", borderBottom: "1px solid var(--border)", display: "flex", gap: 10, alignItems: "flex-start" }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--accent)", marginTop: 5, flexShrink: 0 }} />
                      <div>
                        <p style={{ fontSize: 12, color: "var(--text-1)", lineHeight: 1.4 }}>{n.text}</p>
                        <p style={{ fontSize: 10, color: "var(--text-3)", marginTop: 2 }}>{n.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{ padding: "8px 14px" }}>
                  <p style={{ fontSize: 10, color: "var(--text-3)", textAlign: "center" }}>Alerts will appear here when anomalies are detected</p>
                </div>
              </div>
            )}
          </div>

          {/* Settings icon */}
          <Link href="/settings"
            className="w-9 h-9 flex items-center justify-center rounded-md transition-colors duration-100"
            style={{ color: "var(--text-3)" }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.06)"; (e.currentTarget as HTMLElement).style.color = "var(--accent)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = "var(--text-3)"; }}
            title="Control Center"
          >
            <SlidersHorizontal style={{ width: 18, height: 18 }} />
          </Link>

          {/* PM avatar — user menu */}
          <div ref={userRef} style={{ position: "relative" }}>
            <button
              onClick={() => { setUserOpen(o => !o); setNotifOpen(false); }}
              className="w-8 h-8 rounded-full text-[11px] font-semibold flex items-center justify-center select-none cursor-pointer transition-opacity"
              style={{ background: "var(--accent)", color: "#fff", opacity: userOpen ? 0.85 : 1 }}
              title="User menu"
            >
              PM
            </button>

            {userOpen && (
              <div style={{
                position: "absolute", top: "calc(100% + 8px)", right: 0, width: 220,
                background: "var(--surface-1)", border: "1px solid var(--border)",
                borderRadius: 10, boxShadow: "0 8px 32px rgba(0,0,0,0.4)", zIndex: 50, overflow: "hidden",
              }}>
                {/* Identity header */}
                <div style={{ padding: "12px 14px 10px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "#fff", flexShrink: 0 }}>
                    PM
                  </div>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 700, color: "var(--text-1)", lineHeight: 1.3 }}>PvZ 2</p>
                    <p style={{ fontSize: 11, color: "var(--text-3)", lineHeight: 1.3 }}>PM Dashboard</p>
                  </div>
                </div>

                {/* Actions */}
                <div style={{ padding: "6px 6px" }}>
                  <Link href="/settings" onClick={() => setUserOpen(false)}
                    style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 7,
                      fontSize: 12, color: "var(--text-2)", textDecoration: "none" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.06)"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = "transparent"}
                  >
                    <Settings style={{ width: 14, height: 14, color: "var(--text-3)" }} />
                    Control Center
                  </Link>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 7, fontSize: 12, color: "var(--text-3)" }}>
                    <Info style={{ width: 14, height: 14 }} />
                    PM Command Center v1
                  </div>
                </div>

                {/* Credits footer */}
                <div style={{ padding: "8px 14px 10px", borderTop: "1px solid var(--border)" }}>
                  <p style={{ fontSize: 10, color: "var(--text-3)", textAlign: "center", letterSpacing: "0.02em" }}>
                    © Dinesh Kewlani
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
    </>
  );
}
