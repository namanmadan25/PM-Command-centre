import { NextResponse } from "next/server";
import { readFile, writeFile } from "fs/promises";
import { join } from "path";

const SETTINGS_PATH = join(process.cwd(), "settings.json");
const MAX_BODY_SIZE  = 2 * 1024 * 1024; // 2 MB
const REDACTED = "[CONFIGURED]";

/**
 * Redact secrets from settings before sending to the client.
 * The client receives a sentinel "[CONFIGURED]" so it knows the value is set
 * without ever seeing the actual key.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function redactSecrets(data: Record<string, any>): Record<string, any> {
  const out = { ...data };
  if (out.googleSheets?.serviceAccountKey) {
    out.googleSheets = { ...out.googleSheets, serviceAccountKey: REDACTED };
  }
  if (out.copilot?.apiKey) {
    out.copilot = { ...out.copilot, apiKey: REDACTED };
  }
  return out;
}

/**
 * Merge incoming settings with existing file, preserving stored secrets when
 * the client sends back the sentinel value instead of the real key.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function preserveSecrets(incoming: Record<string, any>, existing: Record<string, any>): Record<string, any> {
  const out = { ...incoming };
  if (out.googleSheets?.serviceAccountKey === REDACTED) {
    out.googleSheets = {
      ...out.googleSheets,
      serviceAccountKey: existing.googleSheets?.serviceAccountKey ?? "",
    };
  }
  if (out.copilot?.apiKey === REDACTED) {
    out.copilot = {
      ...out.copilot,
      apiKey: existing.copilot?.apiKey ?? "",
    };
  }
  return out;
}

export async function GET() {
  try {
    const raw  = await readFile(SETTINGS_PATH, "utf-8");
    const data = JSON.parse(raw) as Record<string, unknown>;
    return NextResponse.json({ ok: true, settings: redactSecrets(data) });
  } catch {
    return NextResponse.json({ ok: true, settings: null });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
    }

    // Size guard
    if (JSON.stringify(body).length > MAX_BODY_SIZE) {
      return NextResponse.json({ ok: false, error: "Payload too large" }, { status: 413 });
    }

    // Read existing file to preserve secrets the client can't see
    let existing: Record<string, unknown> = {};
    try {
      existing = JSON.parse(await readFile(SETTINGS_PATH, "utf-8"));
    } catch { /* file may not exist yet */ }

    const toSave = preserveSecrets(body as Record<string, unknown>, existing);
    await writeFile(SETTINGS_PATH, JSON.stringify(toSave, null, 2), "utf-8");
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[settings] write error:", e);
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
