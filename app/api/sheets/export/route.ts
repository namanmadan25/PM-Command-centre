import { NextRequest, NextResponse } from "next/server";
import { createSign } from "crypto";

interface WBRWeekRow {
  weekStart:    string;
  weekEnd:      string;
  installs:     number;
  dau:          number;
  grossRevenue: number;
  arpu:         number;
}

interface ExportBody {
  spreadsheetId:       string;
  sheetName:           string;
  serviceAccountEmail: string;
  serviceAccountKey:   string;
  weeks:               WBRWeekRow[];
}

function base64url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf.toString("base64").replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=/g, "");
}

async function getAccessToken(email: string, privateKeyPem: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header  = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64url(JSON.stringify({
    iss:   email,
    scope: "https://www.googleapis.com/auth/spreadsheets",
    aud:   "https://oauth2.googleapis.com/token",
    exp:   now + 3600,
    iat:   now,
  }));
  const toSign = `${header}.${payload}`;
  const pem = privateKeyPem.replace(/\\n/g, "\\n");
  const sign = createSign("SHA256");
  sign.update(toSign);
  const signature = base64url(sign.sign(pem));
  const jwt = `${toSign}.${signature}`;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
  });
  if (!res.ok) { const text = await res.text(); throw new Error(`OAuth error: ${text.slice(0, 300)}`); }
  const data = await res.json() as { access_token?: string };
  if (!data.access_token) throw new Error(`No access token: ${JSON.stringify(data)}`);
  return data.access_token;
}

function fmtD(weekStart: string) { const [y,m,d]=weekStart.split("-"); return `${d}/${m}/${y.slice(2)}`; }
function fmtN(v: number) { return Math.round(v).toLocaleString("en-US"); }
function fmtR(v: number) { return "$"+v.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}); }
function fmtA(v: number) { return "$"+v.toFixed(4); }
function fmtDelta(p: number, c: number) { if(p===0)return "N/A"; const d=(c-p)/p*100; return (d>=0?"+":"")+d.toFixed(2)+"%"; }

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as ExportBody;
    const { spreadsheetId, sheetName, serviceAccountEmail, serviceAccountKey, weeks } = body;
    if (!spreadsheetId || !serviceAccountEmail || !serviceAccountKey) {
      return NextResponse.json({ error: "Missing: spreadsheetId, serviceAccountEmail, serviceAccountKey" }, { status: 400 });
    }
    if (!weeks?.length) return NextResponse.json({ error: "No weeks data" }, { status: 400 });

    const token = await getAccessToken(serviceAccountEmail, serviceAccountKey);
    const last2 = weeks.slice(-2);
    const prev  = last2.length === 2 ? last2[0] : null;
    const curr  = last2[last2.length - 1];
    const prevLabel = prev ? `${fmtD(prev.weekStart)}–${fmtD(prev.weekEnd)}` : "";
    const currLabel = `${fmtD(curr.weekStart)}–${fmtD(curr.weekEnd)}`;

    const rows: (string|number)[][] = [
      // Row 1: Title spanning first cell
      ["Week on Week", "", "", ""],
      // Row 2: Column headers
      prev ? ["Metric", "Last Week", "This Week", "Delta"] : ["Metric", curr ? fmtD(curr.weekStart) : "This Week"],
      // Rows 3–6: Data
      ["Daily Installs",      ...(prev?[fmtN(prev.installs)]:[]),     fmtN(curr.installs),      ...(prev?[fmtDelta(prev.installs,curr.installs)]:[])],
      ["Average DAU",         ...(prev?[fmtN(prev.dau)]:[]),          fmtN(curr.dau),            ...(prev?[fmtDelta(prev.dau,curr.dau)]:[])],
      ["Daily Gross Revenue", ...(prev?[fmtR(prev.grossRevenue)]:[]), fmtR(curr.grossRevenue),   ...(prev?[fmtDelta(prev.grossRevenue,curr.grossRevenue)]:[])],
      ["ARPU",                ...(prev?[fmtA(prev.arpu)]:[]),         fmtA(curr.arpu),            ...(prev?[fmtDelta(prev.arpu,curr.arpu)]:[])],
      // Footer
      [],
      prev ? [`Last Week: ${prevLabel} | This Week: ${currLabel}`] : [`This Week: ${currLabel}`],
      [`Exported: ${new Date().toISOString()}`],
      ["Note: Only fully completed Sunday–Saturday weeks are included. Latest incomplete week is excluded."],
    ];

    const sheetRef = encodeURIComponent(sheetName + "!A1:Z100");
    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${sheetRef}:clear`, {
      method: "POST", headers: { Authorization: `Bearer ${token}` },
    });
    const writeRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName+"!A1")}?valueInputOption=USER_ENTERED`,
      { method: "PUT", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ values: rows }) }
    );
    if (!writeRes.ok) { const err = await writeRes.text(); return NextResponse.json({ error: `Sheets error: ${err.slice(0,300)}` }, { status: 502 }); }
    return NextResponse.json({ ok: true, url: `https://docs.google.com/spreadsheets/d/${spreadsheetId}`, rowsWritten: rows.length });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
