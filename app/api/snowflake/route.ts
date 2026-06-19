import { NextRequest, NextResponse } from "next/server";
import { runQuery } from "@/lib/snowflake";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { sql, binds = [], schema } = body as {
      sql: string;
      binds?: unknown[];
      schema?: string;
    };

    if (!sql || typeof sql !== "string") {
      return NextResponse.json({ error: "Missing or invalid sql field" }, { status: 400 });
    }

    // Safety: block write/DDL operations — check first 5 tokens to catch CTEs like
    // "WITH foo AS (UPDATE ...)" that bypass a simple startsWith check.
    const trimmed = sql.trim().toUpperCase();
    const DISALLOWED = new Set([
      "INSERT", "UPDATE", "DELETE", "DROP", "TRUNCATE",
      "ALTER", "CREATE", "MERGE", "GRANT", "REVOKE", "EXECUTE", "EXEC",
    ]);
    const tokens = trimmed.split(/[\s(]+/);
    for (let i = 0; i < Math.min(5, tokens.length); i++) {
      if (DISALLOWED.has(tokens[i])) {
        return NextResponse.json({ error: "Write/DDL operations are not allowed" }, { status: 403 });
      }
    }

    const result = await runQuery(sql, binds, schema);

    return NextResponse.json({
      rows:     result.rows,
      columns:  result.columns,
      rowCount: result.rowCount,
      cachedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[Snowflake API]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// Health-check / connection test — hit GET /api/snowflake in the browser
export async function GET(req: NextRequest) {
  // Debug mode: GET /api/snowflake?debug=1 — shows key diagnostics without connecting
  const { searchParams } = new URL(req.url);
  if (searchParams.get("debug") === "1") {
    const keyContent = process.env.SNOWFLAKE_PRIVATE_KEY ?? "";
    const keyPath    = process.env.SNOWFLAKE_PRIVATE_KEY_PATH ?? "";
    let fileContent  = "";
    let fileError    = "";
    if (keyPath) {
      try {
        const fs = await import("fs");
        fileContent = fs.readFileSync(keyPath, "utf8").slice(0, 60) + "…";
      } catch (e) {
        fileError = e instanceof Error ? e.message : String(e);
      }
    }
    return NextResponse.json({
      SNOWFLAKE_ACCOUNT:   process.env.SNOWFLAKE_ACCOUNT,
      SNOWFLAKE_USERNAME:  process.env.SNOWFLAKE_USERNAME,
      SNOWFLAKE_DATABASE:  process.env.SNOWFLAKE_DATABASE,
      SNOWFLAKE_WAREHOUSE: process.env.SNOWFLAKE_WAREHOUSE,
      KEY_ENV_SET:         !!keyContent,
      KEY_ENV_FIRST60:     keyContent ? keyContent.slice(0, 60) : "(not set)",
      KEY_ENV_LENGTH:      keyContent.length,
      KEY_ENV_HAS_NEWLINES: keyContent.includes("\n"),
      KEY_ENV_HAS_LITERAL_N: keyContent.includes("\\n"),
      KEY_PATH:            keyPath || "(not set)",
      KEY_FILE_FIRST60:    fileContent || "(not read)",
      KEY_FILE_ERROR:      fileError || "(none)",
    });
  }

  try {
    const result = await runQuery(
      "SELECT CURRENT_USER() AS user, CURRENT_WAREHOUSE() AS warehouse, CURRENT_DATABASE() AS database, CURRENT_SCHEMA() AS schema"
    );
    return NextResponse.json({ ok: true, info: result.rows[0] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
