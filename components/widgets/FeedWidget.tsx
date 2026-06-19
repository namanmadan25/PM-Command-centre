"use client";

import { RedditPost, KeywordTrend, Sentiment } from "@/lib/types";
import { ArrowUp, MessageSquare } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const SENT_COLOR: Record<Sentiment, { color: string; bg: string }> = {
  positive: { color: "var(--green-text)",  bg: "var(--green-dim)"  },
  negative: { color: "var(--red-text)",    bg: "var(--red-dim)"    },
  neutral:  { color: "var(--text-3)",      bg: "rgba(255,255,255,0.05)" },
};

interface FeedWidgetProps {
  posts: RedditPost[];
  keywords?: KeywordTrend[];
  loading?: boolean;
  maxItems?: number;
}

export function FeedWidget({ posts, keywords, loading, maxItems = 5 }: FeedWidgetProps) {
  if (loading) {
    return (
      <div className="space-y-1.5 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-14 rounded-md" style={{ background: "var(--surface-3)", border: "1px solid var(--border)" }} />
        ))}
      </div>
    );
  }

  return (
    <div>
      {keywords && keywords.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {keywords.slice(0, 5).map((kw) => {
            const s = SENT_COLOR[kw.sentiment];
            return (
              <span
                key={kw.keyword}
                className="text-[11px] px-2 py-0.5 rounded font-medium"
                style={{ color: s.color, background: s.bg }}
              >
                {kw.keyword}
                <span className="ml-1 opacity-60">
                  {kw.delta > 0 ? "↑" : "↓"}{Math.abs(kw.delta)}%
                </span>
              </span>
            );
          })}
        </div>
      )}

      <div className="space-y-px">
        {posts.slice(0, maxItems).map((post) => {
          const s = SENT_COLOR[post.sentiment];
          return (
            <div
              key={post.id}
              className="flex items-start gap-3 px-3 py-2.5 rounded-md transition-colors duration-100 cursor-pointer group"
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--surface-hover)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}
            >
              <div className="flex flex-col items-center gap-px flex-shrink-0 pt-0.5" style={{ color: "var(--text-3)" }}>
                <ArrowUp className="w-3 h-3" />
                <span className="text-[10px] font-mono">{post.score > 999 ? `${(post.score/1000).toFixed(1)}k` : post.score}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p
                  className="text-[12px] font-medium line-clamp-1 transition-colors"
                  style={{ color: "var(--text-1)" }}
                >
                  {post.title}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px]" style={{ color: "var(--text-3)" }}>
                    {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                  </span>
                  <span
                    className="text-[10px] font-medium px-1.5 py-px rounded"
                    style={{ color: s.color, background: s.bg }}
                  >
                    {post.sentiment}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0" style={{ color: "var(--text-3)" }}>
                <MessageSquare className="w-3 h-3" />
                <span className="text-[10px]">{post.comments}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
