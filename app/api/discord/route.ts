import { NextResponse } from "next/server";

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

interface DiscordData {
  guildName: string;
  guildId: string;
  memberCount: number;
  onlineCount: number;
  iconUrl: string | null;
  inviteUrl: string;
  channels: { id: string; name: string; position: number }[];
}

let cache: { data: DiscordData; fetchedAt: number } | null = null;

// Resolve the Discord invite to get guild info + member counts (no auth needed)
async function fetchDiscordInfo(inviteCode: string): Promise<DiscordData> {
  // Step 1: Resolve invite for guild metadata + counts
  const inviteRes = await fetch(
    `https://discord.com/api/v10/invites/${inviteCode}?with_counts=true&with_expiration=true`,
    { headers: { "User-Agent": "PvZ2-PM-CommandCenter/1.0" }, next: { revalidate: 600 } }
  );
  if (!inviteRes.ok) throw new Error(`Discord invite resolve: HTTP ${inviteRes.status}`);
  const invite = await inviteRes.json();

  const guild = invite.guild;
  const guildId = guild.id;
  const iconHash = guild.icon;
  const iconUrl = iconHash
    ? `https://cdn.discordapp.com/icons/${guildId}/${iconHash}.${iconHash.startsWith("a_") ? "gif" : "png"}?size=128`
    : null;

  // Step 2: Try widget.json for channel info (only works if widget is enabled)
  let channels: { id: string; name: string; position: number }[] = [];
  try {
    const widgetRes = await fetch(
      `https://discord.com/api/guilds/${guildId}/widget.json`,
      { headers: { "User-Agent": "PvZ2-PM-CommandCenter/1.0" }, next: { revalidate: 600 } }
    );
    if (widgetRes.ok) {
      const widget = await widgetRes.json();
      channels = (widget.channels ?? []).map((ch: { id: string; name: string; position: number }) => ({
        id: ch.id,
        name: ch.name,
        position: ch.position,
      }));
    }
  } catch {
    // Widget not enabled — that's fine
  }

  return {
    guildName: guild.name,
    guildId,
    memberCount: invite.approximate_member_count ?? 0,
    onlineCount: invite.approximate_presence_count ?? 0,
    iconUrl,
    inviteUrl: `https://discord.gg/${inviteCode}`,
    channels,
  };
}

export async function GET() {
  const now = Date.now();
  if (cache && now - cache.fetchedAt < CACHE_TTL_MS) {
    return NextResponse.json({ ...cache.data, cached: true, fetchedAt: cache.fetchedAt });
  }

  // Extract invite code from the configured Discord URL
  const inviteCode = "plantsvszombies"; // from settings

  try {
    const data = await fetchDiscordInfo(inviteCode);
    cache = { data, fetchedAt: now };
    return NextResponse.json({ ...data, cached: false, fetchedAt: now });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (cache) {
      return NextResponse.json({ ...cache.data, cached: true, stale: true, error: msg, fetchedAt: cache.fetchedAt });
    }
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
