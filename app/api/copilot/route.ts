import { NextRequest, NextResponse } from "next/server";
import { getServerSettings } from "@/lib/serverSettings";

export async function POST(req: NextRequest) {
  const { provider, model, temperature, maxTokens, systemPrompt, messages } =
    await req.json();

  // Read API key server-side — never accept it from the client
  const settings = await getServerSettings();
  const apiKey   = settings.copilot?.apiKey;

  if (!apiKey || apiKey === "[CONFIGURED]") {
    return NextResponse.json(
      { error: "No API key configured. Set it in Settings → PM Copilot." },
      { status: 400 }
    );
  }

  // Normalise messages: PMCopilotPanel uses role "ai", APIs expect "assistant"
  const normalised = (messages as { role: string; text?: string; content?: string }[]).map((m) => ({
    role: m.role === "ai" ? "assistant" : m.role,
    content: m.text ?? m.content ?? "",
  }));

  try {
    // ── OpenAI ──────────────────────────────────────────────────────────────
    if (provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: model || "gpt-4o",
          max_tokens: maxTokens || 1024,
          temperature: temperature ?? 0.7,
          messages: [{ role: "system", content: systemPrompt }, ...normalised],
        }),
      });
      const data = await res.json();
      if (!res.ok)
        return NextResponse.json(
          { error: data.error?.message || "OpenAI error" },
          { status: res.status }
        );
      return NextResponse.json({ reply: data.choices[0].message.content });
    }

    // ── Anthropic ───────────────────────────────────────────────────────────
    if (provider === "anthropic") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: model || "claude-3-5-sonnet-20241022",
          max_tokens: maxTokens || 1024,
          system: systemPrompt,
          messages: normalised,
        }),
      });
      const data = await res.json();
      if (!res.ok)
        return NextResponse.json(
          { error: data.error?.message || "Anthropic error" },
          { status: res.status }
        );
      return NextResponse.json({ reply: data.content[0].text });
    }

    // ── Gemini ──────────────────────────────────────────────────────────────
    if (provider === "gemini") {
      // Gemini has no system role — prepend as first user/model exchange
      const geminiMessages = [
        { role: "user", parts: [{ text: `[System context]: ${systemPrompt}` }] },
        { role: "model", parts: [{ text: "Understood. I am ready to assist." }] },
        ...normalised.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
      ];
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1/models/${
          model || "gemini-2.5-flash"
        }:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: geminiMessages }),
        }
      );
      const data = await res.json();
      if (!res.ok)
        return NextResponse.json(
          { error: data.error?.message || "Gemini error" },
          { status: res.status }
        );
      return NextResponse.json({ reply: data.candidates[0].content.parts[0].text });
    }

    return NextResponse.json({ error: "Unknown provider" }, { status: 400 });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Unexpected error" },
      { status: 500 }
    );
  }
}

// Also handle GET for the Test Connection ping from Control Center
export async function GET() {
  return NextResponse.json({ status: "ok", message: "Copilot API route is active." });
}
