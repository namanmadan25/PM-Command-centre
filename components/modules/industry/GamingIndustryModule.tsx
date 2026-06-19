"use client";

import React, { useMemo, useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  BookOpen, Film, Globe, Newspaper, ExternalLink, Monitor,
  Smartphone, BriefcaseBusiness, Code2, Users, RefreshCw,
  Loader2, AlertCircle, Youtube, Plus, X, Check, Tag,
  Rss, ChevronLeft, ChevronRight, ThumbsUp, ThumbsDown,
  Shield, SortAsc, Eye, EyeOff, Bug,
} from "lucide-react";
import { useIndustryFeed } from "@/hooks/useIndustryFeed";
import { useYouTubeGaming } from "@/hooks/useYouTubeGaming";
import type { AdjustedYouTubeVideo } from "@/hooks/useYouTubeGaming";
import type { Article, RSSSourceDef, SourceCategory, SourceFormat } from "@/app/api/industry-feed/route";
import type { VideoFilterChip } from "@/lib/yt-types";

type ViewTab = "coverage" | "videos" | "sources";
type CoverageFilter = "all" | SourceCategory | string;
type VideoSort = "relevance" | "latest" | "most_viewed";

const NOT_RELEVANT_REASONS = [
  "Not gaming",
  "Not useful for PM",
  "Non-English",
  "Clickbait",
  "Too entertainment-focused",
  "Not reliable source",
  "Wrong category",
  "Low quality",
  "Already seen",
];

const VIDEO_FILTER_CHIPS: { id: VideoFilterChip; label: string; isLegacy?: boolean }[] = [
  { id: "main_feed",         label: "Main Feed" },
  { id: "game_announcements",label: "Game Announcements" },
  { id: "deep_dives",        label: "Deep Dives" },
  { id: "game_design",       label: "Game Design" },
  { id: "live_ops",          label: "Live Ops" },
  { id: "industry_news",     label: "Industry News" },
  { id: "mobile_gaming",     label: "Mobile Gaming",      isLegacy: true },
  { id: "business",          label: "Business / Strategy",isLegacy: true },
  { id: "monetization",      label: "Monetization",       isLegacy: true },
  { id: "tech",              label: "Tech / Graphics",    isLegacy: true },
];

const CARD: React.CSSProperties = {
  background: "var(--surface-1)",
  border: "1px solid var(--border)",
  borderRadius: 10,
};

const CATEGORY_META: Record<SourceCategory, { label: string; accent: string }> = {
  mobile:      { label: "Mobile",          accent: "#34D399" },
  console_pc:  { label: "Console / PC",    accent: "#60A5FA" },
  business:    { label: "Business",        accent: "#F59E0B" },
  development: { label: "Development",     accent: "#A78BFA" },
  community:   { label: "Community",       accent: "#FB7185" },
};

const TAG_COLORS: Record<string, string> = {
  // Article tags
  "Mobile":           "#34D399",
  "New Release":      "#60A5FA",
  "Update":           "#818CF8",
  "Layoffs":          "#F87171",
  "PC / Console":     "#60A5FA",
  "Esports":          "#FBBF24",
  "Monetization":     "#F59E0B",
  "Business":         "#F59E0B",
  "AI":               "#C084FC",
  "Industry":         "#94A3B8",
  "Announcement":     "#34D399",
  "Deep Dive":        "#A78BFA",
  "News":             "#64748B",
  "Gaming":           "#64748B",
  // VideoTag types
  "Game Design":      "#818CF8",
  "Mobile Gaming":    "#34D399",
  "Business / Strategy": "#F59E0B",
  "Live Ops":         "#60A5FA",
  "Game Announcements": "#34D399",
  "Deep Dives":       "#A78BFA",
  "Tech / Graphics":  "#22D3EE",
  "Industry News":    "#94A3B8",
  "Game Economy":     "#F59E0B",
  "UA / Marketing":   "#FBBF24",
  "Player Behavior":  "#F472B6",
  "Production":       "#A3E635",
};

const FORMAT_META: Record<SourceFormat, { label: string; icon: React.ReactNode }> = {
  site:       { label: "Site",       icon: <Globe       style={{ width: 10, height: 10 }} /> },
  newsletter: { label: "Newsletter", icon: <BookOpen    style={{ width: 10, height: 10 }} /> },
  podcast:    { label: "Podcast",    icon: <Rss         style={{ width: 10, height: 10 }} /> },
  forum:      { label: "Forum",      icon: <Users       style={{ width: 10, height: 10 }} /> },
};

const ARTICLES_PER_PAGE = 20;

function btnStyle(active: boolean): React.CSSProperties {
  return {
    padding: "4px 10px",
    borderRadius: 6,
    fontSize: "11px",
    cursor: "pointer",
    background: active ? "var(--surface-3)" : "transparent",
    border: `1px solid ${active ? "var(--border-strong)" : "var(--border)"}`,
    color: active ? "var(--text-1)" : "var(--text-3)",
    fontWeight: active ? 600 : 400,
  };
}

function TagBadge({ tag }: { tag: string }) {
  const color = TAG_COLORS[tag] ?? "#64748B";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: "10px", color, background: `${color}18`, border: `1px solid ${color}44`, borderRadius: 999, padding: "2px 7px", flexShrink: 0 }}>
      <Tag style={{ width: 8, height: 8 }} />
      {tag}
    </span>
  );
}

function FormatBadge({ format }: { format: SourceFormat }) {
  const m = FORMAT_META[format];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: "10px", color: "var(--text-3)", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 999, padding: "2px 7px" }}>
      {m.icon}{m.label}
    </span>
  );
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString();
}

function ArticleCard({ article }: { article: Article }) {
  return (
    <a
      href={article.url}
      target="_blank"
      rel="noreferrer"
      style={{ ...CARD, padding: 14, display: "flex", gap: 12, textDecoration: "none", cursor: "pointer", transition: "border-color 0.15s" }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--border-strong)")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--border)")}
    >
      {article.imageUrl && (
        <div style={{ width: 80, height: 80, flexShrink: 0, borderRadius: 8, overflow: "hidden", background: "var(--surface-2)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={article.imageUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
        </div>
      )}
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span style={{ fontSize: "10px", color: "var(--accent)", fontWeight: 600 }}>{article.sourceName}</span>
          <span style={{ fontSize: "10px", color: "var(--text-3)" }}>·</span>
          <span style={{ fontSize: "10px", color: "var(--text-3)" }}>{timeAgo(article.pubDate)}</span>
        </div>
        <p style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-1)", margin: 0, lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          {article.title}
        </p>
        {article.description && (
          <p style={{ fontSize: "11px", color: "var(--text-3)", margin: 0, lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {article.description}
          </p>
        )}
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: "auto" }}>
          {article.tags.map((t) => <TagBadge key={t} tag={t} />)}
          <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 4, fontSize: "10px", color: "var(--text-3)" }}>
            Read article <ExternalLink style={{ width: 9, height: 9 }} />
          </span>
        </div>
      </div>
    </a>
  );
}

function VideoCard({
  video,
  onRelevant,
  onNotRelevant,
  showDebug = false,
}: {
  video: AdjustedYouTubeVideo;
  onRelevant: () => void;
  onNotRelevant: (reason?: string) => void;
  showDebug?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [showReasonPicker, setShowReasonPicker] = useState(false);

  const scoreColor = video.adjustedScore >= 80 ? "#34D399" : video.adjustedScore >= 60 ? "#60A5FA" : "#94A3B8";
  const trustColor = video.trustLevel === "primary" ? "#34D399" : video.trustLevel === "secondary" ? "#60A5FA" : "#94A3B8";

  return (
    <div style={{ ...CARD, overflow: "hidden", display: "flex", flexDirection: "column" }}>
      {expanded ? (
        <div style={{ position: "relative", paddingBottom: "56.25%", height: 0 }}>
          <iframe
            src={video.embedUrl}
            title={video.title}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
          />
        </div>
      ) : (
        <div
          style={{ position: "relative", cursor: "pointer", background: "#000", borderRadius: "10px 10px 0 0", overflow: "hidden" }}
          onClick={() => setExpanded(true)}
        >
          {video.thumbnailUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={video.thumbnailUrl} alt="" style={{ width: "100%", display: "block", objectFit: "cover", maxHeight: 180 }} />
          )}
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.3)" }}>
            <div style={{ width: 48, height: 48, borderRadius: "50%", background: "rgba(255,255,255,0.9)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Youtube style={{ width: 22, height: 22, color: "#FF0000" }} />
            </div>
          </div>
          {/* Score badge */}
          <div style={{ position: "absolute", top: 8, right: 8, background: "rgba(0,0,0,0.75)", borderRadius: 6, padding: "2px 7px", display: "flex", alignItems: "center", gap: 4 }}>
            {video.isTrustedSource && <Shield style={{ width: 9, height: 9, color: "#34D399" }} />}
            <span style={{ fontSize: "10px", fontWeight: 700, color: scoreColor }}>{video.adjustedScore}</span>
          </div>
          {/* Trust level badge */}
          {video.isTrustedSource && (
            <div style={{ position: "absolute", top: 8, left: 8, background: "rgba(0,0,0,0.75)", borderRadius: 6, padding: "2px 7px" }}>
              <span style={{ fontSize: "9px", fontWeight: 700, color: trustColor, textTransform: "uppercase" }}>{video.trustLevel}</span>
            </div>
          )}
        </div>
      )}

      <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: "11px", color: "var(--accent)", fontWeight: 600, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {video.isTrustedSource && <Shield style={{ width: 9, height: 9, color: "#34D399", display: "inline", marginRight: 3 }} />}
            {video.channelTitle}
          </span>
          <span style={{ fontSize: "10px", color: "var(--text-3)" }}>{timeAgo(video.publishedAt)}</span>
        </div>
        <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", margin: 0, lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          {video.title}
        </p>
        {video.viewCount && video.viewCount !== "0" && (
          <span style={{ fontSize: "10px", color: "var(--text-3)" }}>{Number(video.viewCount).toLocaleString()} views</span>
        )}
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {video.tags.slice(0, 4).map((t) => <TagBadge key={t} tag={t} />)}
        </div>

        {/* Debug info */}
        {showDebug && (
          <div style={{ padding: "6px 8px", borderRadius: 6, background: "var(--surface-2)", border: "1px solid var(--border)", fontSize: "9px", color: "var(--text-3)", lineHeight: 1.5 }}>
            <div><span style={{ color: scoreColor, fontWeight: 700 }}>Score {video.relevanceScore}</span> · <span style={{ color: trustColor }}>{video.trustLevel}</span></div>
            <div style={{ marginTop: 2, wordBreak: "break-word" }}>{video.scoreReason}</div>
          </div>
        )}

        {/* Feedback buttons */}
        <div style={{ marginTop: "auto", paddingTop: 8, borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 6 }}>
          {video.userFeedback === "relevant" ? (
            <span style={{ fontSize: "10px", color: "#34D399", display: "flex", alignItems: "center", gap: 4 }}><ThumbsUp style={{ width: 11, height: 11 }} /> Marked relevant</span>
          ) : video.userFeedback === "not_relevant" ? (
            <span style={{ fontSize: "10px", color: "#F87174", display: "flex", alignItems: "center", gap: 4 }}><ThumbsDown style={{ width: 11, height: 11 }} /> Marked not relevant</span>
          ) : (
            <>
              <button
                onClick={onRelevant}
                style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "10px", color: "#34D399", background: "#34D39918", border: "1px solid #34D39944", borderRadius: 6, padding: "3px 8px", cursor: "pointer" }}
              >
                <ThumbsUp style={{ width: 10, height: 10 }} /> Relevant
              </button>
              <div style={{ position: "relative" }}>
                <button
                  onClick={() => setShowReasonPicker((v) => !v)}
                  style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "10px", color: "#F87174", background: "#F8717418", border: "1px solid #F8717444", borderRadius: 6, padding: "3px 8px", cursor: "pointer" }}
                >
                  <ThumbsDown style={{ width: 10, height: 10 }} /> Not Relevant
                </button>
                {showReasonPicker && (
                  <div style={{ position: "absolute", bottom: "100%", left: 0, marginBottom: 4, zIndex: 100, background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8, padding: 6, minWidth: 200, boxShadow: "0 4px 16px rgba(0,0,0,0.4)" }}>
                    {NOT_RELEVANT_REASONS.map((reason) => (
                      <button
                        key={reason}
                        onClick={() => { setShowReasonPicker(false); onNotRelevant(reason); }}
                        style={{ display: "block", width: "100%", textAlign: "left", padding: "5px 8px", fontSize: "11px", color: "var(--text-2)", background: "none", border: "none", cursor: "pointer", borderRadius: 4 }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-3)")}
                        onMouseLeave={(e) => (e.currentTarget.style.background = "none")}
                      >
                        {reason}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
          {expanded && (
            <button onClick={() => setExpanded(false)} style={{ marginLeft: "auto", fontSize: "10px", color: "var(--text-3)", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
              Collapse ↑
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function SourceRow({ source, onToggle }: { source: RSSSourceDef; onToggle?: (id: string, enabled: boolean) => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 8, background: "var(--surface-2)", border: "1px solid var(--border)" }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-1)", margin: 0 }}>{source.name}</p>
        <p style={{ fontSize: "10px", color: "var(--text-3)", margin: "2px 0 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{source.rss}</p>
      </div>
      <div style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
        {source.categories.slice(0, 2).map((c) => (
          <span key={c} style={{ fontSize: "10px", color: CATEGORY_META[c]?.accent ?? "#94A3B8", background: `${CATEGORY_META[c]?.accent ?? "#94A3B8"}18`, border: `1px solid ${CATEGORY_META[c]?.accent ?? "#94A3B8"}44`, borderRadius: 999, padding: "2px 6px" }}>
            {CATEGORY_META[c]?.label ?? c}
          </span>
        ))}
        <FormatBadge format={source.format} />
        {onToggle && (
          <button
            onClick={() => onToggle(source.id, !source.enabled)}
            style={{ width: 26, height: 26, borderRadius: 6, border: "1px solid var(--border)", background: source.enabled ? "var(--accent)" : "var(--surface-3)", color: source.enabled ? "#fff" : "var(--text-3)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
            title={source.enabled ? "Disable source" : "Enable source"}
          >
            {source.enabled ? <Check style={{ width: 12, height: 12 }} /> : <Plus style={{ width: 12, height: 12 }} />}
          </button>
        )}
        <a href={source.site} target="_blank" rel="noreferrer" style={{ color: "var(--text-3)", display: "flex", alignItems: "center" }}>
          <ExternalLink style={{ width: 12, height: 12 }} />
        </a>
      </div>
    </div>
  );
}

export function GamingIndustryModule() {
  const [customSources, setCustomSources] = useState<RSSSourceDef[]>([]);
  const { articles, sources, suggestedSources, totalSources, sourcesWithData, loading, error, fetchedAt, refresh } = useIndustryFeed(customSources);
  const [viewTab, setViewTab] = useState<ViewTab>("coverage");
  const [coverageFilter, setCoverageFilter] = useState<CoverageFilter>("all");
  const [videoFilter, setVideoFilter] = useState<VideoFilterChip>("main_feed");
  const [videoSort, setVideoSort] = useState<VideoSort>("relevance");
  const [hideLowConf, setHideLowConf] = useState(true);
  const [trustedOnly, setTrustedOnly] = useState(false); // false = curated + discovered
  const [articlePage, setArticlePage] = useState(0);
  const [showDebug, setShowDebug] = useState(false);
  const [addName, setAddName] = useState("");
  const [addUrl, setAddUrl] = useState("");
  const [enabledOverrides, setEnabledOverrides] = useState<Record<string, boolean>>({});

  const { adjustedVideos, loading: vLoading, error: vError, noKey, quotaExceeded, quotaMessage, feedStats, markRelevant, markNotRelevant, getVideosForCategory, librarySize } = useYouTubeGaming(viewTab === "videos");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("industry_custom_sources");
      if (saved) setCustomSources(JSON.parse(saved));
      const overrides = localStorage.getItem("industry_source_overrides");
      if (overrides) setEnabledOverrides(JSON.parse(overrides));
    } catch { /* */ }
  }, []);

  function saveOverrides(next: Record<string, boolean>) {
    setEnabledOverrides(next);
    localStorage.setItem("industry_source_overrides", JSON.stringify(next));
  }

  function handleToggleSource(id: string, enabled: boolean) {
    saveOverrides({ ...enabledOverrides, [id]: enabled });
  }

  function handleAddSource() {
    if (!addName.trim() || !addUrl.trim()) return;
    const newSrc: RSSSourceDef = {
      id: `custom_${Date.now()}`,
      name: addName.trim(),
      rss: addUrl.trim(),
      site: addUrl.trim(),
      categories: ["business"],
      format: "site",
      enabled: true,
    };
    const updated = [...customSources, newSrc];
    setCustomSources(updated);
    localStorage.setItem("industry_custom_sources", JSON.stringify(updated));
    setAddName("");
    setAddUrl("");
  }

  function handleRemoveCustom(id: string) {
    const updated = customSources.filter((s) => s.id !== id);
    setCustomSources(updated);
    localStorage.setItem("industry_custom_sources", JSON.stringify(updated));
  }

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    articles.forEach((a) => a.tags.forEach((t) => tagSet.add(t)));
    return Array.from(tagSet).sort();
  }, [articles]);

  // Suggested sources that haven't been added yet (filter by id or RSS URL match)
  const availableSuggested = useMemo(
    () => suggestedSources.filter((s) => !customSources.some((c) => c.id === s.id || c.rss === s.rss)),
    [suggestedSources, customSources]
  );

  const filteredArticles = useMemo(() => {
    const CATS: SourceCategory[] = ["mobile", "console_pc", "business", "development", "community"];
    if (coverageFilter === "all") return articles;
    if (CATS.includes(coverageFilter as SourceCategory)) {
      return articles.filter((a) => a.categories.includes(coverageFilter as SourceCategory));
    }
    return articles.filter((a) => a.tags.includes(coverageFilter));
  }, [articles, coverageFilter]);

  const pagedArticles = useMemo(() => {
    const start = articlePage * ARTICLES_PER_PAGE;
    return filteredArticles.slice(start, start + ARTICLES_PER_PAGE);
  }, [filteredArticles, articlePage]);

  const filteredVideos = useMemo(() => {
    let list: AdjustedYouTubeVideo[];

    if (videoFilter === "main_feed") {
      // Main Feed: show only high-quality curated videos
      list = adjustedVideos.filter((v) => {
        if (v.userFeedback === "not_relevant") return false;
        if (trustedOnly && v.trustLevel === "unknown" && v.adjustedScore < 80) return false;
        // Main Feed: only "main" feedPlacement and trusted sources, or very high score
        return (v.feedPlacement === "main" && v.adjustedScore >= 60) ||
               (v.isTrustedSource && v.adjustedScore >= 55);
      });
    } else {
      // Category tabs: use library-backed videos for legacy, fresh for active
      list = getVideosForCategory(videoFilter).filter((v) => {
        if (v.userFeedback === "not_relevant") return false;
        if (trustedOnly && v.trustLevel === "unknown" && v.adjustedScore < 75) return false;
        if (hideLowConf) {
          const threshold = v.isTrustedSource ? 45 : 75;
          if (v.adjustedScore < threshold) return false;
        }
        return true;
      });
    }

    if (videoSort === "relevance") list = [...list].sort((a, b) => b.adjustedScore - a.adjustedScore);
    else if (videoSort === "latest") list = [...list].sort((a, b) => b.publishedAt - a.publishedAt);
    else if (videoSort === "most_viewed") list = [...list].sort((a, b) => Number(b.viewCount || 0) - Number(a.viewCount || 0));

    return list;
  }, [adjustedVideos, videoFilter, videoSort, hideLowConf, trustedOnly, getVideosForCategory]);

  const totalPages = Math.ceil(filteredArticles.length / ARTICLES_PER_PAGE);

  const newsletterCount = sources.filter((s) => s.format === "newsletter").length;
  const mobileCount = sources.filter((s) => s.categories.includes("mobile")).length;

  return (
    <DashboardLayout title="Gaming Industry" subtitle="Live feed from curated gaming outlets, YouTube, and newsletters">
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

        {/* KPI row — changes based on active tab */}
        {viewTab !== "videos" ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
            {[
              { label: "Active Sources", value: loading ? "…" : String(totalSources), sub: `${sourcesWithData} with articles today` },
              { label: "Articles Loaded", value: loading ? "…" : String(articles.length), sub: "sorted newest first" },
              { label: "Mobile Sources", value: loading ? "…" : String(mobileCount), sub: "Naavik, DoF, Alinea, GamesBeat" },
              { label: "Newsletters / Blogs", value: loading ? "…" : String(newsletterCount), sub: "long-form analysis feeds" },
            ].map(({ label, value, sub }) => (
              <div key={label} style={{ ...CARD, padding: "12px 14px" }}>
                <p style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", margin: 0 }}>{label}</p>
                <p style={{ fontSize: "24px", fontWeight: 700, color: "var(--text-1)", margin: "6px 0 2px" }}>{value}</p>
                <p style={{ fontSize: "10px", color: "var(--text-3)", margin: 0 }}>{sub}</p>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
            {[
              { label: "Videos in Feed", value: vLoading ? "…" : String(filteredVideos.length), sub: "after scoring + filters", color: "var(--text-1)" },
              { label: "Trusted Sources", value: vLoading ? "…" : String(adjustedVideos.filter(v => v.isTrustedSource).length), sub: "primary or secondary tier", color: "#34D399" },
              { label: "Candidates Fetched", value: vLoading ? "…" : feedStats ? (feedStats.usedExtendedQueries ? String(feedStats.afterDedupe) + " (ext)" : String(feedStats.afterDedupe)) : "…", sub: feedStats?.usedExtendedQueries ? "after dedupe (extended)" : "after dedupe", color: "var(--text-1)" },
              { label: "Library", value: vLoading ? "…" : String(librarySize), sub: "saved quality videos", color: "#A78BFA" },
            ].map(({ label, value, sub, color }) => (
              <div key={label} style={{ ...CARD, padding: "12px 14px" }}>
                <p style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", margin: 0 }}>{label}</p>
                <p style={{ fontSize: "24px", fontWeight: 700, color, margin: "6px 0 2px" }}>{value}</p>
                <p style={{ fontSize: "10px", color: "var(--text-3)", margin: 0 }}>{sub}</p>
              </div>
            ))}
          </div>
        )}

        {/* Tab bar */}
        <div style={{ ...CARD, padding: 12, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 6 }}>
            {([["coverage", "Coverage", Newspaper], ["videos", "Videos", Film], ["sources", "Sources", Globe]] as const).map(([id, label, Icon]) => (
              <button key={id} style={btnStyle(viewTab === id)} onClick={() => setViewTab(id)}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Icon style={{ width: 12, height: 12 }} />{label}
                </span>
              </button>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {fetchedAt && !loading && (
              <span style={{ fontSize: "10px", color: "var(--text-3)" }}>Updated {timeAgo(fetchedAt)}</span>
            )}
            <button onClick={refresh} disabled={loading} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "11px", color: "var(--text-3)", background: "none", border: "1px solid var(--border)", borderRadius: 6, padding: "4px 10px", cursor: "pointer" }}>
              {loading ? <Loader2 style={{ width: 12, height: 12, animation: "spin 1s linear infinite" }} /> : <RefreshCw style={{ width: 12, height: 12 }} />}
              Refresh
            </button>
          </div>
        </div>

        {/* COVERAGE TAB */}
        {viewTab === "coverage" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {/* Filters */}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <button style={btnStyle(coverageFilter === "all")} onClick={() => { setCoverageFilter("all"); setArticlePage(0); }}>All</button>
              {(["mobile", "console_pc", "business", "development", "community"] as SourceCategory[]).map((cat) => (
                <button key={cat} style={btnStyle(coverageFilter === cat)} onClick={() => { setCoverageFilter(cat); setArticlePage(0); }}>
                  {CATEGORY_META[cat].label}
                </button>
              ))}
              <span style={{ width: 1, height: 18, background: "var(--border)", margin: "0 4px", display: "inline-block" }} />
              {allTags.map((tag) => (
                <button key={tag} style={btnStyle(coverageFilter === tag)} onClick={() => { setCoverageFilter(tag); setArticlePage(0); }}>
                  {tag}
                </button>
              ))}
            </div>

            {loading && (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, padding: 40, color: "var(--text-3)" }}>
                <Loader2 style={{ width: 20, height: 20, animation: "spin 1s linear infinite" }} />
                <span style={{ fontSize: "13px" }}>Fetching articles from {totalSources} sources…</span>
              </div>
            )}
            {error && !loading && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: 16, borderRadius: 8, background: "#F871741A", border: "1px solid #F87174" }}>
                <AlertCircle style={{ width: 16, height: 16, color: "#F87174" }} />
                <span style={{ fontSize: "12px", color: "#F87174" }}>{error}</span>
              </div>
            )}
            {!loading && !error && filteredArticles.length === 0 && (
              <div style={{ textAlign: "center", padding: 40, color: "var(--text-3)", fontSize: "13px" }}>
                No articles found for this filter.
              </div>
            )}

            {!loading && pagedArticles.length > 0 && (
              <>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {pagedArticles.map((article) => <ArticleCard key={article.id} article={article} />)}
                </div>

                {totalPages > 1 && (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "8px 0" }}>
                    <button onClick={() => setArticlePage((p) => Math.max(0, p - 1))} disabled={articlePage === 0} style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "none", color: articlePage === 0 ? "var(--text-3)" : "var(--text-1)", cursor: articlePage === 0 ? "default" : "pointer", fontSize: "11px" }}>
                      <ChevronLeft style={{ width: 12, height: 12 }} /> Prev
                    </button>
                    <span style={{ fontSize: "11px", color: "var(--text-3)" }}>
                      {articlePage + 1} / {totalPages} ({filteredArticles.length} articles)
                    </span>
                    <button onClick={() => setArticlePage((p) => Math.min(totalPages - 1, p + 1))} disabled={articlePage === totalPages - 1} style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "none", color: articlePage === totalPages - 1 ? "var(--text-3)" : "var(--text-1)", cursor: articlePage === totalPages - 1 ? "default" : "pointer", fontSize: "11px" }}>
                      Next <ChevronRight style={{ width: 12, height: 12 }} />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* VIDEOS TAB */}
        {viewTab === "videos" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

            {/* Filter chips */}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              {VIDEO_FILTER_CHIPS.map(({ id, label, isLegacy }) => (
                <button
                  key={id}
                  style={{
                    ...btnStyle(videoFilter === id),
                    ...(isLegacy ? { opacity: videoFilter === id ? 1 : 0.65 } : {}),
                  }}
                  onClick={() => setVideoFilter(id)}
                  title={isLegacy ? "History feed — may include saved quality videos from previous loads" : undefined}
                >
                  {label}
                  {isLegacy && <span style={{ marginLeft: 4, fontSize: "9px", color: "var(--text-3)" }}>◷</span>}
                </button>
              ))}
            </div>

            {/* Sort + toggles row */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <SortAsc style={{ width: 12, height: 12, color: "var(--text-3)" }} />
                <span style={{ fontSize: "11px", color: "var(--text-3)" }}>Sort:</span>
                {([["relevance", "Relevance"], ["latest", "Latest"], ["most_viewed", "Most Viewed"]] as const).map(([val, lbl]) => (
                  <button key={val} style={btnStyle(videoSort === val)} onClick={() => setVideoSort(val)}>{lbl}</button>
                ))}
              </div>
              <div style={{ height: 18, width: 1, background: "var(--border)" }} />
              <button
                onClick={() => setHideLowConf((v) => !v)}
                style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "11px", padding: "4px 10px", borderRadius: 6, border: `1px solid ${hideLowConf ? "var(--accent)" : "var(--border)"}`, background: hideLowConf ? "var(--surface-3)" : "transparent", color: hideLowConf ? "var(--accent)" : "var(--text-3)", cursor: "pointer" }}
              >
                {hideLowConf ? <Eye style={{ width: 12, height: 12 }} /> : <EyeOff style={{ width: 12, height: 12 }} />}
                Hide low-confidence
              </button>
              <button
                onClick={() => setTrustedOnly((v) => !v)}
                style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "11px", padding: "4px 10px", borderRadius: 6, border: `1px solid ${trustedOnly ? "#34D399" : "var(--border)"}`, background: trustedOnly ? "#34D39918" : "transparent", color: trustedOnly ? "#34D399" : "var(--text-3)", cursor: "pointer" }}
                title="Curated only: show only known gaming channels. Off = also show discovered content with high score."
              >
                <Shield style={{ width: 12, height: 12 }} />
                {trustedOnly ? "Curated only" : "Curated + discovered"}
              </button>
              <button
                onClick={() => setShowDebug((v) => !v)}
                style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "11px", padding: "4px 10px", borderRadius: 6, border: `1px solid ${showDebug ? "#C084FC" : "var(--border)"}`, background: showDebug ? "#C084FC18" : "transparent", color: showDebug ? "#C084FC" : "var(--text-3)", cursor: "pointer" }}
                title="Show score/reason debug info on cards"
              >
                <Bug style={{ width: 12, height: 12 }} />
                Debug
              </button>
              {!vLoading && adjustedVideos.length > 0 && (
                <span style={{ marginLeft: "auto", fontSize: "10px", color: "var(--text-3)" }}>{filteredVideos.length} / {adjustedVideos.length} videos</span>
              )}
            </div>

            {/* Feed health stats — shown when debug is ON */}
            {showDebug && feedStats && (
              <div style={{ ...CARD, padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Bug style={{ width: 12, height: 12, color: "#C084FC" }} />
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#C084FC" }}>Feed Pipeline Debug</span>
                </div>
                {/* Pipeline stages */}
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {[
                    { label: "Fetched", value: feedStats.totalFetched, color: "var(--text-3)" },
                    { label: "After dedupe", value: feedStats.afterDedupe, color: "var(--text-2)" },
                    { label: "After hard block", value: feedStats.afterHardBlock, color: "#FBBF24" },
                    { label: "After score floor", value: feedStats.afterScoreFloor, color: "#60A5FA" },
                    { label: "Trusted channels", value: feedStats.trustedChannelsFound, color: "#34D399" },
                    { label: "Shown", value: filteredVideos.length, color: "#A78BFA" },
                    { label: "Hard blocked", value: feedStats.hardBlockedCount, color: "#F87174" },
                    { label: "Below floor", value: feedStats.scoredBelowFloor, color: "#F87174" },
                    { label: "Main Feed", value: feedStats.mainFeedCount, color: "#34D399" },
                    { label: "Category History", value: feedStats.categoryHistoryCount, color: "#60A5FA" },
                  ].map(({ label, value, color }) => (
                    <div key={label} style={{ background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 6, padding: "4px 10px", display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
                      <span style={{ fontSize: "14px", fontWeight: 700, color }}>{value}</span>
                      <span style={{ fontSize: "9px", color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</span>
                    </div>
                  ))}
                </div>
                {/* Top rejection reasons */}
                {feedStats.topRejectionReasons.length > 0 && (
                  <div>
                    <p style={{ fontSize: "10px", fontWeight: 600, color: "var(--text-3)", margin: "0 0 4px", textTransform: "uppercase", letterSpacing: "0.06em" }}>Top rejection reasons</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      {feedStats.topRejectionReasons.map(({ reason, count }) => (
                        <div key={reason} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: "10px", color: "var(--text-3)" }}>
                          <span style={{ color: "#F87174", fontWeight: 700, minWidth: 24 }}>×{count}</span>
                          <span>{reason}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {noKey && (
              <div style={{ ...CARD, padding: 20, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                <Youtube style={{ width: 32, height: 32, color: "#FF0000", opacity: 0.6 }} />
                <p style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-1)", margin: 0 }}>YouTube API key not configured</p>
                <p style={{ fontSize: "12px", color: "var(--text-3)", margin: 0, maxWidth: 400 }}>
                  Add <code style={{ background: "var(--surface-2)", padding: "1px 5px", borderRadius: 4 }}>YOUTUBE_API_KEY</code> to your <code style={{ background: "var(--surface-2)", padding: "1px 5px", borderRadius: 4 }}>.env.local</code> to load live YouTube gaming videos.
                </p>
              </div>
            )}

            {!noKey && quotaExceeded && !vLoading && (
              <div style={{ ...CARD, padding: 20, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                <Youtube style={{ width: 32, height: 32, color: "#F59E0B", opacity: 0.8 }} />
                <p style={{ fontSize: "14px", fontWeight: 600, color: "#F59E0B", margin: 0 }}>YouTube API Quota Exceeded</p>
                <p style={{ fontSize: "12px", color: "var(--text-3)", margin: 0, maxWidth: 500, lineHeight: 1.6 }}>
                  {quotaMessage ?? "Daily YouTube API quota has been reached. The feed will recover automatically after midnight Pacific Time (PT)."}
                </p>
                <p style={{ fontSize: "11px", color: "var(--text-3)", margin: 0, opacity: 0.7 }}>
                  Tip: The feed is now cached for 4 hours to minimize quota usage. Avoid refreshing frequently.
                </p>
              </div>
            )}

            {!noKey && !quotaExceeded && vLoading && (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, padding: 40, color: "var(--text-3)" }}>
                <Loader2 style={{ width: 20, height: 20, animation: "spin 1s linear infinite" }} />
                <span style={{ fontSize: "13px" }}>Searching YouTube for gaming content…</span>
              </div>
            )}

            {!noKey && !quotaExceeded && vError && !vLoading && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: 16, borderRadius: 8, background: "#F871741A", border: "1px solid #F87174" }}>
                <AlertCircle style={{ width: 16, height: 16, color: "#F87174" }} />
                <span style={{ fontSize: "12px", color: "#F87174" }}>{vError}</span>
              </div>
            )}

            {!noKey && !quotaExceeded && !vLoading && !vError && filteredVideos.length === 0 && (
              <div style={{ textAlign: "center", padding: 40, color: "var(--text-3)", fontSize: "13px" }}>
                {adjustedVideos.length === 0
                  ? (quotaExceeded ? "Showing library cache." : "No videos found.")
                  : videoFilter !== "main_feed" && ["mobile_gaming", "business", "monetization", "tech"].includes(videoFilter)
                    ? "No strong new videos found for this category. Showing saved high-quality history instead."
                    : "No videos match current filters — try turning off toggles or changing the filter chip."}
              </div>
            )}

            {!noKey && !quotaExceeded && !vLoading && filteredVideos.length > 0 && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
                {filteredVideos.map((video) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    showDebug={showDebug}
                    onRelevant={() => markRelevant(video)}
                    onNotRelevant={(reason) => markNotRelevant(video, reason)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* SOURCES TAB */}
        {viewTab === "sources" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            {/* Current sources */}
            <div style={{ ...CARD, padding: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <Rss style={{ width: 14, height: 14, color: "var(--accent)" }} />
                <p style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-1)", margin: 0 }}>Current Sources</p>
                <span style={{ marginLeft: "auto", fontSize: "10px", color: "var(--text-3)" }}>{sources.length} sources — toggle to include / exclude from feed</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {sources.map((src) => {
                  const effectiveEnabled = enabledOverrides[src.id] !== undefined ? enabledOverrides[src.id] : src.enabled;
                  return <SourceRow key={src.id} source={{ ...src, enabled: effectiveEnabled }} onToggle={handleToggleSource} />;
                })}
              </div>
            </div>

            {/* Custom sources */}
            {customSources.length > 0 && (
              <div style={{ ...CARD, padding: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <Plus style={{ width: 14, height: 14, color: "#34D399" }} />
                  <p style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-1)", margin: 0 }}>Custom Sources</p>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {customSources.map((src) => (
                    <div key={src.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <div style={{ flex: 1 }}><SourceRow source={src} /></div>
                      <button onClick={() => handleRemoveCustom(src.id)} style={{ flexShrink: 0, width: 26, height: 26, border: "1px solid var(--border)", borderRadius: 6, background: "none", color: "#F87174", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <X style={{ width: 12, height: 12 }} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Add new source */}
            <div style={{ ...CARD, padding: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <Plus style={{ width: 14, height: 14, color: "var(--accent)" }} />
                <p style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-1)", margin: 0 }}>Add New Source</p>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  placeholder="Source name"
                  style={{ flex: "0 0 160px", padding: "7px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--text-1)", fontSize: "12px" }}
                />
                <input
                  value={addUrl}
                  onChange={(e) => setAddUrl(e.target.value)}
                  placeholder="RSS feed URL (https://…/feed)"
                  style={{ flex: 1, padding: "7px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--text-1)", fontSize: "12px" }}
                  onKeyDown={(e) => e.key === "Enter" && handleAddSource()}
                />
                <button onClick={handleAddSource} disabled={!addName.trim() || !addUrl.trim()} style={{ padding: "7px 14px", borderRadius: 6, border: "none", background: "var(--accent)", color: "#fff", fontSize: "12px", fontWeight: 600, cursor: "pointer", opacity: !addName.trim() || !addUrl.trim() ? 0.4 : 1 }}>
                  Add
                </button>
              </div>
              <p style={{ fontSize: "10px", color: "var(--text-3)", marginTop: 8 }}>
                Tip: Most sites have RSS at <code>/feed</code>, <code>/rss</code>, or <code>/rss.xml</code>. Substack newsletters use <code>https://name.substack.com/feed</code>.
              </p>
            </div>

            {/* Suggested sources */}
            <div style={{ ...CARD, padding: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <Globe style={{ width: 14, height: 14, color: "#F59E0B" }} />
                <p style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-1)", margin: 0 }}>Suggested Sources</p>
                <span style={{ marginLeft: "auto", fontSize: "10px", color: "var(--text-3)" }}>{availableSuggested.length} not yet added</span>
              </div>
              {availableSuggested.length === 0 ? (
                <p style={{ fontSize: "12px", color: "var(--text-3)", margin: 0, textAlign: "center", padding: "12px 0" }}>
                  ✓ All suggested sources have been added to your feed.
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {availableSuggested.map((src) => (
                    <SourceRow key={src.id} source={src} onToggle={(id) => {
                      const found = suggestedSources.find((s) => s.id === id);
                      if (found) {
                        const updated = [...customSources, { ...found, enabled: true }];
                        setCustomSources(updated);
                        localStorage.setItem("industry_custom_sources", JSON.stringify(updated));
                      }
                    }} />
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

      </div>
    </DashboardLayout>
  );
}
