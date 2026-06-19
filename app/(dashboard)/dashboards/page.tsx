"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  Star, StarOff, Plus, Pencil, Trash2, ExternalLink, Search,
  LayoutDashboard, Clock, X, ChevronRight, AlertCircle,
} from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────────
type Source = "Tableau" | "Redash" | "Looker" | "Other";

interface Dashboard {
  id:          string;
  name:        string;
  url:         string;
  source:      Source;
  category:    string;
  description: string;
  favorite:    boolean;
  createdAt:   string;
}

// ── Storage ───────────────────────────────────────────────────────────────────
const STORAGE_KEY    = "pm-cc-dashboards";
const RECENTS_KEY    = "pm-cc-dashboard-recents";
const MAX_RECENTS    = 5;

function loadDashboards(): Dashboard[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]"); } catch { return []; }
}
function saveDashboards(list: Dashboard[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}
function loadRecents(): string[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(RECENTS_KEY) ?? "[]"); } catch { return []; }
}
function saveRecents(ids: string[]) {
  localStorage.setItem(RECENTS_KEY, JSON.stringify(ids.slice(0, MAX_RECENTS)));
}

function uid() { return Math.random().toString(36).slice(2, 10); }

// ── Constants ─────────────────────────────────────────────────────────────────
const SOURCE_COLORS: Record<Source, string> = {
  Tableau: "#4B89DC",
  Redash:  "#E8515A",
  Looker:  "#34A853",
  Other:   "#8B8B9E",
};

const BLANK: Omit<Dashboard, "id" | "createdAt"> = {
  name: "", url: "", source: "Tableau", category: "", description: "", favorite: false,
};

// ── Styles ────────────────────────────────────────────────────────────────────
const CARD: React.CSSProperties = {
  background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 10,
};
const INPUT: React.CSSProperties = {
  width: "100%", padding: "7px 10px", borderRadius: 7, fontSize: "12px",
  background: "var(--surface-3)", border: "1px solid var(--border)",
  color: "var(--text-1)", outline: "none",
};
const BTN_PRIMARY: React.CSSProperties = {
  padding: "7px 16px", borderRadius: 7, fontSize: "12px", fontWeight: 600,
  background: "var(--accent)", color: "#fff", border: "none", cursor: "pointer",
};
const BTN_GHOST: React.CSSProperties = {
  padding: "7px 14px", borderRadius: 7, fontSize: "12px",
  background: "var(--surface-3)", border: "1px solid var(--border)",
  color: "var(--text-2)", cursor: "pointer",
};

// ── Modal ─────────────────────────────────────────────────────────────────────
function DashboardModal({
  initial, onSave, onClose,
}: {
  initial: Omit<Dashboard, "id" | "createdAt">;
  onSave:  (d: Omit<Dashboard, "id" | "createdAt">) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState(initial);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}
      onClick={onClose}>
      <div style={{ ...CARD, width: 480, padding: 24, display: "flex", flexDirection: "column", gap: 14 }}
        onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <p style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-1)" }}>
            {initial.name ? "Edit Dashboard" : "Add Dashboard"}
          </p>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-3)" }}><X size={16} /></button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div>
            <label style={{ fontSize: "11px", color: "var(--text-3)", display: "block", marginBottom: 4 }}>Name *</label>
            <input style={INPUT} value={form.name} onChange={set("name")} placeholder="e.g. Live Ops Health" />
          </div>
          <div>
            <label style={{ fontSize: "11px", color: "var(--text-3)", display: "block", marginBottom: 4 }}>URL *</label>
            <input style={INPUT} value={form.url} onChange={set("url")} placeholder="https://tableau.example.com/..." />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label style={{ fontSize: "11px", color: "var(--text-3)", display: "block", marginBottom: 4 }}>Source</label>
              <select style={{ ...INPUT }} value={form.source} onChange={set("source")}>
                {(["Tableau","Redash","Looker","Other"] as Source[]).map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontSize: "11px", color: "var(--text-3)", display: "block", marginBottom: 4 }}>Category</label>
              <input style={INPUT} value={form.category} onChange={set("category")} placeholder="e.g. Monetization" />
            </div>
          </div>
          <div>
            <label style={{ fontSize: "11px", color: "var(--text-3)", display: "block", marginBottom: 4 }}>Description</label>
            <textarea style={{ ...INPUT, resize: "vertical", minHeight: 60 } as React.CSSProperties}
              value={form.description} onChange={set("description")} placeholder="Optional short description" />
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button style={BTN_GHOST} onClick={onClose}>Cancel</button>
          <button style={{ ...BTN_PRIMARY, opacity: (!form.name || !form.url) ? 0.5 : 1 }}
            disabled={!form.name || !form.url}
            onClick={() => { onSave(form); onClose(); }}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function DashboardsPage() {
  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [recents,    setRecents]    = useState<string[]>([]);
  const [selected,   setSelected]   = useState<Dashboard | null>(null);
  const [search,     setSearch]     = useState("");
  const [modal,      setModal]      = useState<{ mode: "add" | "edit"; data: Omit<Dashboard,"id"|"createdAt"> } | null>(null);
  const [deleteId,   setDeleteId]   = useState<string | null>(null);
  const [iframeErr,  setIframeErr]  = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Load from localStorage on mount
  useEffect(() => {
    setDashboards(loadDashboards());
    setRecents(loadRecents());
  }, []);

  const persist = useCallback((list: Dashboard[]) => {
    setDashboards(list);
    saveDashboards(list);
  }, []);

  const select = useCallback((d: Dashboard) => {
    setSelected(d);
    setIframeErr(false);
    setRecents(prev => {
      const next = [d.id, ...prev.filter(id => id !== d.id)].slice(0, MAX_RECENTS);
      saveRecents(next);
      return next;
    });
  }, []);

  const addDashboard = (form: Omit<Dashboard, "id" | "createdAt">) => {
    const next = [...dashboards, { ...form, id: uid(), createdAt: new Date().toISOString() }];
    persist(next);
  };

  const editDashboard = (id: string, form: Omit<Dashboard, "id" | "createdAt">) => {
    const next = dashboards.map(d => d.id === id ? { ...d, ...form } : d);
    persist(next);
    if (selected?.id === id) setSelected(next.find(d => d.id === id) ?? null);
  };

  const deleteDashboard = (id: string) => {
    const next = dashboards.filter(d => d.id !== id);
    persist(next);
    if (selected?.id === id) setSelected(null);
    setDeleteId(null);
  };

  const toggleFavorite = (id: string) => {
    const next = dashboards.map(d => d.id === id ? { ...d, favorite: !d.favorite } : d);
    persist(next);
    if (selected?.id === id) setSelected(next.find(d => d.id === id) ?? null);
  };

  // Grouped + filtered list
  const filtered = dashboards.filter(d =>
    !search || d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.category.toLowerCase().includes(search.toLowerCase())
  );
  const favorites = filtered.filter(d => d.favorite);
  const recentDashboards = recents.map(id => dashboards.find(d => d.id === id)).filter(Boolean) as Dashboard[];
  const categories = [...new Set(filtered.map(d => d.category).filter(Boolean))].sort();
  const byCategory = (cat: string) => filtered.filter(d => d.category === cat && !d.favorite);
  const uncategorized = filtered.filter(d => !d.category && !d.favorite);

  return (
    <DashboardLayout title="Dashboard Hub" subtitle="Tableau · Redash · Looker embeds">
      <div style={{ display: "flex", gap: 16, height: "calc(100vh - 130px)", minHeight: 500 }}>

        {/* ── Sidebar ── */}
        <div style={{ width: 280, flexShrink: 0, display: "flex", flexDirection: "column", gap: 10 }}>

          {/* Search + Add */}
          <div style={{ display: "flex", gap: 8 }}>
            <div style={{ flex: 1, position: "relative" }}>
              <Search style={{ position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)", width: 13, height: 13, color: "var(--text-3)" }} />
              <input
                value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search dashboards…"
                style={{ ...INPUT, paddingLeft: 28 }}
              />
            </div>
            <button
              onClick={() => setModal({ mode: "add", data: { ...BLANK } })}
              style={{ ...BTN_PRIMARY, padding: "7px 12px", display: "flex", alignItems: "center", gap: 4, whiteSpace: "nowrap" }}>
              <Plus size={13} /> Add
            </button>
          </div>

          {/* List */}
          <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>

            {/* Recents */}
            {!search && recentDashboards.length > 0 && (
              <Section icon={<Clock size={12} />} label="Recent">
                {recentDashboards.map(d => (
                  <DashItem key={d.id} d={d} selected={selected?.id === d.id}
                    onSelect={() => select(d)}
                    onFavorite={() => toggleFavorite(d.id)}
                    onEdit={() => setModal({ mode: "edit", data: { name: d.name, url: d.url, source: d.source, category: d.category, description: d.description, favorite: d.favorite } })}
                    onDelete={() => setDeleteId(d.id)} />
                ))}
              </Section>
            )}

            {/* Favorites */}
            {favorites.length > 0 && (
              <Section icon={<Star size={12} />} label="Favorites">
                {favorites.map(d => (
                  <DashItem key={d.id} d={d} selected={selected?.id === d.id}
                    onSelect={() => select(d)}
                    onFavorite={() => toggleFavorite(d.id)}
                    onEdit={() => setModal({ mode: "edit", data: { name: d.name, url: d.url, source: d.source, category: d.category, description: d.description, favorite: d.favorite } })}
                    onDelete={() => setDeleteId(d.id)} />
                ))}
              </Section>
            )}

            {/* By category */}
            {categories.map(cat => {
              const items = byCategory(cat);
              if (!items.length) return null;
              return (
                <Section key={cat} icon={<LayoutDashboard size={12} />} label={cat}>
                  {items.map(d => (
                    <DashItem key={d.id} d={d} selected={selected?.id === d.id}
                      onSelect={() => select(d)}
                      onFavorite={() => toggleFavorite(d.id)}
                      onEdit={() => setModal({ mode: "edit", data: { name: d.name, url: d.url, source: d.source, category: d.category, description: d.description, favorite: d.favorite } })}
                      onDelete={() => setDeleteId(d.id)} />
                  ))}
                </Section>
              );
            })}

            {/* Uncategorized */}
            {uncategorized.length > 0 && (
              <Section icon={<LayoutDashboard size={12} />} label="Other">
                {uncategorized.map(d => (
                  <DashItem key={d.id} d={d} selected={selected?.id === d.id}
                    onSelect={() => select(d)}
                    onFavorite={() => toggleFavorite(d.id)}
                    onEdit={() => setModal({ mode: "edit", data: { name: d.name, url: d.url, source: d.source, category: d.category, description: d.description, favorite: d.favorite } })}
                    onDelete={() => setDeleteId(d.id)} />
                ))}
              </Section>
            )}

            {/* Empty state */}
            {dashboards.length === 0 && (
              <div style={{ ...CARD, padding: 24, textAlign: "center", marginTop: 8 }}>
                <LayoutDashboard style={{ width: 28, height: 28, color: "var(--text-3)", margin: "0 auto 10px" }} />
                <p style={{ fontSize: "12px", color: "var(--text-2)", fontWeight: 600 }}>No dashboards yet</p>
                <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 4 }}>Click <strong>Add</strong> to save your first Tableau or Redash dashboard.</p>
              </div>
            )}
          </div>
        </div>

        {/* ── Preview pane ── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
          {selected ? (
            <>
              {/* Header */}
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span style={{ fontSize: "9px", fontWeight: 700, padding: "2px 8px", borderRadius: 4,
                  background: SOURCE_COLORS[selected.source] + "22", color: SOURCE_COLORS[selected.source],
                  border: `1px solid ${SOURCE_COLORS[selected.source]}44`, letterSpacing: "0.06em", textTransform: "uppercase" }}>
                  {selected.source}
                </span>
                <p style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-1)" }}>{selected.name}</p>
                {selected.category && (
                  <span style={{ fontSize: "10px", color: "var(--text-3)", background: "var(--surface-3)", padding: "2px 8px", borderRadius: 4, border: "1px solid var(--border)" }}>
                    {selected.category}
                  </span>
                )}
                <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
                  <button onClick={() => toggleFavorite(selected.id)}
                    style={{ ...BTN_GHOST, padding: "5px 10px", display: "flex", alignItems: "center", gap: 4 }}>
                    {selected.favorite
                      ? <><Star size={12} style={{ color: "var(--amber)" }} /> Unfavorite</>
                      : <><StarOff size={12} /> Favorite</>}
                  </button>
                  <a href={selected.url} target="_blank" rel="noreferrer"
                    style={{ ...BTN_PRIMARY, padding: "5px 12px", display: "flex", alignItems: "center", gap: 4, textDecoration: "none" }}>
                    <ExternalLink size={12} /> Open
                  </a>
                  <button onClick={() => setModal({ mode: "edit", data: { name: selected.name, url: selected.url, source: selected.source, category: selected.category, description: selected.description, favorite: selected.favorite } })}
                    style={{ ...BTN_GHOST, padding: "5px 10px" }}><Pencil size={13} /></button>
                  <button onClick={() => setDeleteId(selected.id)}
                    style={{ ...BTN_GHOST, padding: "5px 10px", color: "var(--red-text)" }}><Trash2 size={13} /></button>
                </div>
              </div>
              {selected.description && (
                <p style={{ fontSize: "11px", color: "var(--text-3)" }}>{selected.description}</p>
              )}

              {/* iframe */}
              <div style={{ flex: 1, borderRadius: 10, overflow: "hidden", border: "1px solid var(--border)", position: "relative", background: "var(--surface-2)", minHeight: 400 }}>
                {iframeErr ? (
                  <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, padding: 32, textAlign: "center" }}>
                    <AlertCircle style={{ width: 32, height: 32, color: "var(--amber)" }} />
                    <p style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-1)" }}>Dashboard can&apos;t be embedded</p>
                    <p style={{ fontSize: "11px", color: "var(--text-3)", maxWidth: 360 }}>
                      This dashboard has X-Frame-Options or CSP restrictions that block iframe embedding. Open it directly in your browser.
                    </p>
                    <a href={selected.url} target="_blank" rel="noreferrer"
                      style={{ ...BTN_PRIMARY, display: "flex", alignItems: "center", gap: 6, textDecoration: "none" }}>
                      <ExternalLink size={13} /> Open in new tab
                    </a>
                  </div>
                ) : (
                  <iframe
                    ref={iframeRef}
                    key={selected.id}
                    src={selected.url}
                    style={{ width: "100%", height: "100%", border: "none" }}
                    title={selected.name}
                    onError={() => setIframeErr(true)}
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                  />
                )}
              </div>
            </>
          ) : (
            <div style={{ flex: 1, ...CARD, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, padding: 40, textAlign: "center" }}>
              <LayoutDashboard style={{ width: 40, height: 40, color: "var(--text-3)" }} />
              <p style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-2)" }}>Select a dashboard to preview</p>
              <p style={{ fontSize: "11px", color: "var(--text-3)", maxWidth: 320 }}>
                Add your Tableau, Redash, or Looker dashboard URLs using the <strong>Add</strong> button, then click any item to preview it here.
              </p>
              <button onClick={() => setModal({ mode: "add", data: { ...BLANK } })}
                style={{ ...BTN_PRIMARY, display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                <Plus size={13} /> Add your first dashboard
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Modals ── */}
      {modal && (
        <DashboardModal
          initial={modal.data}
          onSave={form => modal.mode === "add"
            ? addDashboard(form)
            : selected && editDashboard(selected.id, form)}
          onClose={() => setModal(null)}
        />
      )}

      {deleteId && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}
          onClick={() => setDeleteId(null)}>
          <div style={{ ...CARD, width: 360, padding: 24, display: "flex", flexDirection: "column", gap: 16 }}
            onClick={e => e.stopPropagation()}>
            <p style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-1)" }}>Delete dashboard?</p>
            <p style={{ fontSize: "12px", color: "var(--text-3)" }}>
              &ldquo;{dashboards.find(d => d.id === deleteId)?.name}&rdquo; will be permanently removed.
            </p>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button style={BTN_GHOST} onClick={() => setDeleteId(null)}>Cancel</button>
              <button style={{ ...BTN_PRIMARY, background: "var(--red-text)" }} onClick={() => deleteDashboard(deleteId)}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────
function Section({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 4, padding: "0 2px" }}>
        <span style={{ color: "var(--text-3)" }}>{icon}</span>
        <span style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--text-3)" }}>{label}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>{children}</div>
    </div>
  );
}

function DashItem({ d, selected, onSelect, onFavorite, onEdit, onDelete }: {
  d: Dashboard; selected: boolean;
  onSelect: () => void; onFavorite: () => void; onEdit: () => void; onDelete: () => void;
}) {
  const [hover, setHover] = useState(false);
  return (
    <div
      onClick={onSelect}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", borderRadius: 7, cursor: "pointer",
        background: selected ? "var(--accent)18" : hover ? "var(--surface-3)" : "transparent",
        border: `1px solid ${selected ? "var(--accent)44" : "transparent"}`,
        transition: "all 0.15s",
      }}>
      <span style={{ fontSize: "9px", fontWeight: 700, padding: "1px 5px", borderRadius: 3, flexShrink: 0,
        background: SOURCE_COLORS[d.source] + "22", color: SOURCE_COLORS[d.source] }}>
        {d.source.slice(0, 3).toUpperCase()}
      </span>
      <span style={{ flex: 1, fontSize: "12px", color: selected ? "var(--accent)" : "var(--text-1)", fontWeight: selected ? 600 : 400,
        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {d.name}
      </span>
      {d.favorite && <Star size={10} style={{ color: "var(--amber)", flexShrink: 0 }} />}
      {hover && (
        <div style={{ display: "flex", gap: 2, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
          <ActionBtn icon={<Star size={10} />}    title="Favorite" onClick={onFavorite} />
          <ActionBtn icon={<Pencil size={10} />}  title="Edit"     onClick={onEdit} />
          <ActionBtn icon={<Trash2 size={10} />}  title="Delete"   onClick={onDelete} danger />
        </div>
      )}
      <ChevronRight size={12} style={{ color: "var(--text-3)", flexShrink: 0, display: hover ? "none" : "block" }} />
    </div>
  );
}

function ActionBtn({ icon, title, onClick, danger }: { icon: React.ReactNode; title: string; onClick: () => void; danger?: boolean }) {
  return (
    <button title={title} onClick={onClick}
      style={{ padding: "2px 4px", borderRadius: 4, background: "var(--surface-2)", border: "1px solid var(--border)",
        color: danger ? "var(--red-text)" : "var(--text-3)", cursor: "pointer", display: "flex", alignItems: "center" }}>
      {icon}
    </button>
  );
}

