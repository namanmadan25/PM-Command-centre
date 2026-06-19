"use client";

import { useState, useEffect, useRef } from "react";
import { Sparkles, X, Send, RefreshCw, AlertCircle, Settings, Lock, Clock } from "lucide-react";
import { useAppSettings } from "@/hooks/useAppSettings";
import Link from "next/link";

// ── Context builders ──────────────────────────────────────────────────────────

function buildSystemPrompt(addendum: string): string {
  const base = `You are PM Copilot, an AI assistant embedded in the PvZ2 (Plants vs Zombies 2) PM Command Center.
You help Product Managers analyze game KPIs, live ops performance, community sentiment, and forecast tracking.
Be concise, insightful, and actionable. Use bullet points for multi-item answers.
Always cite data if provided in the context. If data is missing, say so clearly.
${addendum ? `\nAdditional instructions: ${addendum}` : ""}`.trim();
  return base;
}

// ── Rate-limit parsing ────────────────────────────────────────────────────────

function parseRetrySeconds(errorText: string): number | null {
  // "Please retry in 39.6s" / "retry in 39s" / "Retry-After: 60"
  const m = errorText.match(/retry[- ](?:after:?\s*)?(\d+(?:\.\d+)?)\s*s/i)
         ?? errorText.match(/retry in (\d+(?:\.\d+)?)/i)
         ?? errorText.match(/(\d+(?:\.\d+)?)\s*s(?:econds?)? ?(?:later|before)/i);
  if (m) return Math.ceil(parseFloat(m[1]));
  if (/quota exceeded|rate.?limit|429/i.test(errorText)) return 60; // default 60s
  return null;
}

// ── Types ──────────────────────────────────────────────────────────────────────

interface Message { role: "user" | "ai"; text: string; }

interface PMCopilotPanelProps {
  open: boolean;
  onClose: () => void;
  kpiContext?: string;
  redditContext?: string;
  forecastContext?: string;
  coverageContext?: string;
}

// ── Component ──────────────────────────────────────────────────────────────────

export function PMCopilotPanel({
  open, onClose,
  kpiContext, redditContext, forecastContext, coverageContext,
}: PMCopilotPanelProps) {
  const { settings } = useAppSettings();
  const cfg = settings.copilot;

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [rateLimitSecs, setRateLimitSecs] = useState<number | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef  = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Rate-limit countdown
  useEffect(() => {
    if (rateLimitSecs === null || rateLimitSecs <= 0) return;
    const t = setTimeout(() => setRateLimitSecs(s => (s != null && s > 1 ? s - 1 : null)), 1000);
    return () => clearTimeout(t);
  }, [rateLimitSecs]);

  const suggestions = cfg.suggestedPrompts ?? [];
  const rateLimited = rateLimitSecs != null && rateLimitSecs > 0;

  function buildContextBlock(): string {
    const parts: string[] = [];
    if (cfg.includeKPIs && kpiContext) parts.push(`## KPI Data\n${kpiContext}`);
    if (cfg.includeReddit && redditContext) parts.push(`## Reddit Community\n${redditContext}`);
    if (cfg.includeForecast && forecastContext) parts.push(`## Forecast vs Actuals\n${forecastContext}`);
    if (cfg.includeCoverage && coverageContext) parts.push(`## Industry Coverage\n${coverageContext}`);
    return parts.join("\n\n");
  }

  async function send(text: string) {
    if (!text.trim() || loading || rateLimited) return;

    const userMsg: Message = { role: "user", text };
    const nextMsgs = [...messages, userMsg];
    setMessages(nextMsgs);
    setInput("");
    setLoading(true);
    setError("");

    // Inject context into the first user message if available
    const contextBlock = buildContextBlock();
    const apiMessages = nextMsgs.map((m, i) => {
      if (i === 0 && contextBlock) {
        return { role: m.role, text: `${contextBlock}\n\n---\n\n${m.text}` };
      }
      return m;
    });

    try {
      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages:     apiMessages,
          provider:     cfg.provider,
          model:        cfg.model,
          maxTokens:    cfg.maxTokens,
          temperature:  cfg.temperature,
          systemPrompt: buildSystemPrompt(cfg.systemPromptAddendum),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "API error");
      setMessages(prev => [...prev, { role: "ai", text: data.reply }]);
    } catch (e) {
      const msg = String(e);
      setError(msg);
      const secs = parseRetrySeconds(msg);
      if (secs) setRateLimitSecs(secs);
    } finally {
      setLoading(false);
      // Re-focus input so Enter key doesn't drift to other buttons
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }

  if (!open) return null;

  const notConfigured = !cfg.enabled || !cfg.apiKey;
  // Don't disable input during loading — if we do, browser shifts focus to the X button
  // and the Enter keyup event triggers a click on it, closing the panel.
  const inputDisabled = notConfigured || rateLimited;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40"
        style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(2px)" }}
        onClick={onClose}
      />

      {/* Panel */}
      <aside
        className="fixed right-0 top-0 z-50 flex h-full flex-col"
        style={{
          width: "min(420px, 100vw)",
          background: "var(--surface-1)",
          borderLeft: "1px solid var(--border-strong)",
          boxShadow: "-16px 0 48px rgba(0,0,0,0.4)",
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", borderBottom: "1px solid var(--border)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 28, height: 28, borderRadius: 6, background: "rgba(91,92,246,0.12)", border: "1px solid rgba(91,92,246,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Sparkles style={{ width: 13, height: 13, color: "var(--accent)" }} />
            </div>
            <div>
              <p style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-1)" }}>PM Copilot</p>
              <p style={{ fontSize: "11px", color: "var(--text-3)" }}>
                {cfg.enabled ? `${cfg.provider} · ${cfg.model}` : "AI product insights"}
              </p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            <Link href="/settings" onClick={onClose} title="Configure Copilot"
              style={{ width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 6, color: "var(--text-3)", textDecoration: "none" }}>
              <Settings style={{ width: 13, height: 13 }} />
            </Link>
            <button onClick={onClose} style={{ width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 6, background: "transparent", border: "1px solid transparent", cursor: "pointer", color: "var(--text-3)" }}>
              <X style={{ width: 14, height: 14 }} />
            </button>
          </div>
        </div>

        {/* Not-configured banner */}
        {notConfigured && (
          <div style={{ padding: "10px 16px", background: "rgba(251,191,36,0.08)", borderBottom: "1px solid rgba(251,191,36,0.2)", display: "flex", alignItems: "center", gap: 8 }}>
            <AlertCircle style={{ width: 13, height: 13, color: "#f59e0b", flexShrink: 0 }} />
            <p style={{ fontSize: "11px", color: "#f59e0b", flex: 1 }}>
              {!cfg.enabled ? "PM Copilot is disabled." : "No API key set."}{" "}
              <Link href="/settings" onClick={onClose} style={{ color: "var(--accent)", textDecoration: "underline" }}>Configure in Control Center → PM Copilot</Link>
            </p>
          </div>
        )}

        {/* Rate-limit banner */}
        {rateLimited && (
          <div style={{ padding: "10px 16px", background: "rgba(239,68,68,0.08)", borderBottom: "1px solid rgba(239,68,68,0.2)", display: "flex", alignItems: "center", gap: 8 }}>
            <Lock style={{ width: 13, height: 13, color: "#f87171", flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: "11px", color: "#f87171", fontWeight: 600 }}>Rate limit reached</p>
              <p style={{ fontSize: "11px", color: "var(--text-3)", marginTop: 2 }}>
                Chat unlocks in{" "}
                <span style={{ color: "#f87171", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                  {Math.floor((rateLimitSecs ?? 0) / 60)}:{String((rateLimitSecs ?? 0) % 60).padStart(2, "0")}
                </span>
              </p>
            </div>
            <Clock style={{ width: 13, height: 13, color: "#f87171" }} />
          </div>
        )}

        {/* Suggestions */}
        {suggestions.length > 0 && (
          <div style={{ padding: "10px 16px", borderBottom: "1px solid var(--border)" }}>
            <p style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--text-3)", marginBottom: 7 }}>Suggested</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
              {suggestions.map(s => (
                <button key={s} onClick={() => send(s)} disabled={inputDisabled}
                  style={{ padding: "4px 9px", borderRadius: 5, background: "var(--surface-2)", border: "1px solid var(--border)", fontSize: "11px", color: "var(--text-2)", cursor: "pointer", opacity: inputDisabled ? 0.5 : 1 }}
                  onMouseEnter={e => { if (!inputDisabled) { (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)"; (e.currentTarget as HTMLElement).style.color = "var(--accent)"; } }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-2)"; }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px", display: "flex", flexDirection: "column", gap: 10 }}>
          {messages.length === 0 && (
            <p style={{ fontSize: "12px", color: "var(--text-3)", textAlign: "center", marginTop: 32 }}>
              {notConfigured
                ? "Set up your API key in Control Center to start chatting."
                : "Ask anything about PvZ2 metrics, trends, or community."}
            </p>
          )}
          {messages.map((m, i) => (
            <div key={i} style={{
              padding: "10px 12px", borderRadius: 8, fontSize: "12px", lineHeight: "1.65", whiteSpace: "pre-wrap",
              background: m.role === "user" ? "rgba(91,92,246,0.08)" : "var(--surface-2)",
              border: `1px solid ${m.role === "user" ? "rgba(91,92,246,0.2)" : "var(--border)"}`,
              color: m.role === "user" ? "var(--accent)" : "var(--text-2)",
              alignSelf: m.role === "user" ? "flex-end" : "flex-start",
              maxWidth: "92%",
            }}>
              {m.text}
            </div>
          ))}
          {loading && (
            <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "10px 12px", borderRadius: 8, background: "var(--surface-2)", border: "1px solid var(--border)", alignSelf: "flex-start" }}>
              <RefreshCw style={{ width: 11, height: 11, color: "var(--accent)", animation: "spin 1s linear infinite" }} />
              <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Thinking…</span>
            </div>
          )}
          {error && !rateLimited && (
            <div style={{ padding: "8px 12px", borderRadius: 8, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", fontSize: "11px", color: "#f87171", alignSelf: "stretch" }}>
              <strong>Error:</strong> {error}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)", display: "flex", gap: 8 }}>
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.stopPropagation();
                send(input);
              }
            }}
            placeholder={
              rateLimited
                ? `Rate limited — unlocks in ${rateLimitSecs}s…`
                : notConfigured
                  ? "Configure API key first…"
                  : "Ask about metrics, trends, community…"
            }
            disabled={inputDisabled}
            autoComplete="off"
            style={{ flex: 1, background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 6, padding: "8px 12px", fontSize: "12px", color: "var(--text-1)", outline: "none", opacity: inputDisabled ? 0.5 : 1 }}
            onFocus={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)"; }}
            onBlur={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; }}
          />
          <button onClick={() => send(input)} disabled={inputDisabled || loading || !input.trim()}
            style={{ width: 34, height: 34, borderRadius: 6, background: rateLimited ? "rgba(239,68,68,0.3)" : "var(--accent)", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0, opacity: (inputDisabled || loading || !input.trim()) ? 0.5 : 1 }}>
            {rateLimited
              ? <Lock style={{ width: 13, height: 13, color: "white" }} />
              : <Send style={{ width: 13, height: 13, color: "white" }} />
            }
          </button>
        </div>

      </aside>
    </>
  );
}


