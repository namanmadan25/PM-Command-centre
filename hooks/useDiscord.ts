"use client";

import { useState, useEffect } from "react";

export interface DiscordInfo {
  guildName: string;
  guildId: string;
  memberCount: number;
  onlineCount: number;
  iconUrl: string | null;
  inviteUrl: string;
  channels: { id: string; name: string; position: number }[];
  cached: boolean;
  fetchedAt: number | null;
}

export function useDiscord() {
  const [data, setData] = useState<DiscordInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetch("/api/discord")
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        if (json.error && !json.guildName) {
          setError(json.error);
        } else {
          setData(json);
          if (json.error) setError(json.error);
        }
      })
      .catch((e) => { if (!cancelled) setError(String(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, []);

  return { data, loading, error };
}
