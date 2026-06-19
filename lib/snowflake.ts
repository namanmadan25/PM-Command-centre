/**
 * Snowflake connection helper supporting two auth modes:
 *
 * 1. externalbrowser — SSO via browser (local dev). Set SNOWFLAKE_AUTHENTICATOR=externalbrowser.
 * 2. key-pair / JWT  — unattended auth. Set SNOWFLAKE_PRIVATE_KEY or SNOWFLAKE_PRIVATE_KEY_PATH.
 *
 * The schema in .env.local is the default session schema.
 * Use fully-qualified names in queries (DATABASE.SCHEMA.TABLE)
 * when querying across multiple schemas.
 */

import snowflake from "snowflake-sdk";
import fs from "fs";
import path from "path";

export interface SnowflakeQueryResult {
  rows: Record<string, unknown>[];
  columns: string[];
  rowCount: number;
}

function isExternalBrowserAuth(): boolean {
  return (process.env.SNOWFLAKE_AUTHENTICATOR ?? "").toLowerCase() === "externalbrowser";
}

function getPrivateKey(): string {
  let rawKey = "";

  const keyContent = process.env.SNOWFLAKE_PRIVATE_KEY;
  if (keyContent) {
    rawKey = keyContent.replace(/\\\\n/g, "\n").replace(/\\n/g, "\n");
  } else {
    const keyPath = process.env.SNOWFLAKE_PRIVATE_KEY_PATH;
    if (!keyPath) throw new Error("Set SNOWFLAKE_PRIVATE_KEY or SNOWFLAKE_PRIVATE_KEY_PATH in .env.local");
    const attempts = [keyPath, keyPath + ".txt", path.resolve(keyPath), path.resolve(keyPath + ".txt")];
    const found = attempts.find(p => fs.existsSync(p));
    if (!found) throw new Error(`Key file not found. Tried: ${attempts.join(", ")}`);
    rawKey = fs.readFileSync(found, "utf8");
  }

  // Use Node crypto to parse and re-export — normalizes format for Snowflake SDK
  const crypto = require("crypto") as typeof import("crypto");
  const passphrase = process.env.SNOWFLAKE_PRIVATE_KEY_PASSPHRASE;
  const keyObj = crypto.createPrivateKey({
    key: rawKey,
    format: "pem",
    ...(passphrase ? { passphrase } : {}),
  });
  return keyObj.export({ format: "pem", type: "pkcs8" }) as string;
}

function createConnection(schema?: string) {
  const connOptions: snowflake.ConnectionOptions = {
    account:          process.env.SNOWFLAKE_ACCOUNT!,
    username:         process.env.SNOWFLAKE_USERNAME!,
    warehouse:        process.env.SNOWFLAKE_WAREHOUSE,
    database:         process.env.SNOWFLAKE_DATABASE,
    schema:           schema ?? process.env.SNOWFLAKE_SCHEMA ?? "PUBLIC",
  };

  if (process.env.SNOWFLAKE_ROLE) {
    connOptions.role = process.env.SNOWFLAKE_ROLE;
  }

  if (isExternalBrowserAuth()) {
    // SSO — opens default browser for login; no private key needed
    connOptions.authenticator = "EXTERNALBROWSER";
  } else {
    // Key-pair / JWT auth
    connOptions.authenticator = "SNOWFLAKE_JWT";
    connOptions.privateKey = getPrivateKey();

    const passphrase = process.env.SNOWFLAKE_PRIVATE_KEY_PASSPHRASE;
    if (passphrase) {
      connOptions.privateKeyPass = passphrase;
    }
  }

  return snowflake.createConnection(connOptions);
}

export function runQuery(
  sql: string,
  binds: unknown[] = [],
  schema?: string
): Promise<SnowflakeQueryResult> {
  return new Promise((resolve, reject) => {
    const conn = createConnection(schema);

    conn.connect((connectErr) => {
      if (connectErr) {
        reject(new Error(`Snowflake connect error: ${connectErr.message}`));
        return;
      }

      conn.execute({
        sqlText: sql,
        binds: binds as snowflake.Binds,
        complete: (execErr, _stmt, rows) => {
          // Always destroy the connection after query
          conn.destroy(() => {});

          if (execErr) {
            reject(new Error(`Snowflake query error: ${execErr.message}`));
            return;
          }

          const resultRows = (rows ?? []) as Record<string, unknown>[];
          const columns = resultRows.length > 0 ? Object.keys(resultRows[0]) : [];

          resolve({
            rows: resultRows,
            columns,
            rowCount: resultRows.length,
          });
        },
      });
    });
  });
}
