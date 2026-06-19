"use client";

import { useState } from "react";
import { BarChart2, Calendar, TrendingUp, Clock } from "lucide-react";
import { WeeklyBusinessReview } from "@/components/modules/WeeklyBusinessReview";

type BRSubTab = "weekly" | "monthly" | "quarterly";

const SUBTABS: { id: BRSubTab; label: string; icon: React.ElementType; available: boolean }[] = [
  { id: "weekly",    label: "Weekly Business Review",    icon: Calendar,   available: true  },
  { id: "monthly",   label: "Monthly Review",            icon: BarChart2,  available: false },
  { id: "quarterly", label: "Quarterly Review",          icon: TrendingUp, available: false },
];

export function BusinessReviewModule() {
  const [activeTab, setActiveTab] = useState<BRSubTab>("weekly");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
      {/* Sub-tab bar */}
      <div style={{ display: "flex", gap: 2, borderBottom: "1px solid var(--border)", marginBottom: 24, paddingBottom: 0 }}>
        {SUBTABS.map(tab => {
          const Icon    = tab.icon;
          const active  = activeTab === tab.id;
          const enabled = tab.available;
          return (
            <button
              key={tab.id}
              onClick={() => enabled && setActiveTab(tab.id)}
              disabled={!enabled}
              title={enabled ? undefined : "Coming soon"}
              style={{
                display: "flex", alignItems: "center", gap: 6, padding: "8px 16px",
                fontSize: "13px", fontWeight: active ? 600 : 400,
                color: active ? "var(--text-1)" : enabled ? "var(--text-3)" : "var(--text-3)",
                background: "transparent", border: "none",
                borderBottom: active ? "2px solid var(--accent)" : "2px solid transparent",
                cursor: enabled ? "pointer" : "not-allowed", opacity: enabled ? 1 : 0.45,
                marginBottom: -1, transition: "color 0.1s",
              }}
            >
              <Icon style={{ width: 13, height: 13 }} />
              {tab.label}
              {!enabled && (
                <span style={{ fontSize: "9px", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", padding: "1px 5px", borderRadius: 3, background: "var(--surface-3)", color: "var(--text-3)" }}>
                  Soon
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Sub-tab content */}
      {activeTab === "weekly" && <WeeklyBusinessReview />}

      {activeTab === "monthly" && (
        <div style={{ textAlign: "center", padding: "64px 0", color: "var(--text-3)" }}>
          <Clock style={{ width: 32, height: 32, margin: "0 auto 12px", opacity: 0.4 }} />
          <p style={{ fontSize: "14px", fontWeight: 600, marginBottom: 6, color: "var(--text-2)" }}>Monthly Review — Coming Soon</p>
          <p style={{ fontSize: "12px" }}>Monthly aggregations and trend analysis will be available in a future update.</p>
        </div>
      )}

      {activeTab === "quarterly" && (
        <div style={{ textAlign: "center", padding: "64px 0", color: "var(--text-3)" }}>
          <Clock style={{ width: 32, height: 32, margin: "0 auto 12px", opacity: 0.4 }} />
          <p style={{ fontSize: "14px", fontWeight: 600, marginBottom: 6, color: "var(--text-2)" }}>Quarterly Review — Coming Soon</p>
          <p style={{ fontSize: "12px" }}>Quarterly business reviews and OKR tracking will be available in a future update.</p>
        </div>
      )}
    </div>
  );
}
