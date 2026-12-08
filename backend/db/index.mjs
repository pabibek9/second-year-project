import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DB_PATH = path.join(__dirname, "ratopay.db");
export const isPostgres = Boolean(process.env.DATABASE_URL);

let pgPool = null;
let sqliteDb = null;

function toPgSql(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

export async function initDb() {
  if (isPostgres) {
    const { Pool } = await import("pg");
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    });

    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        account_number TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        balance_paisa BIGINT NOT NULL DEFAULT 0,
        card_last4 TEXT NOT NULL,
        card_expiry TEXT NOT NULL DEFAULT '12/30',
        account_type TEXT NOT NULL DEFAULT 'Individual',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        merchant TEXT NOT NULL,
        category TEXT NOT NULL,
        amount_paisa BIGINT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  } else {
    const { DatabaseSync } = await import("node:sqlite");
    sqliteDb = new DatabaseSync(DB_PATH);
    sqliteDb.exec("PRAGMA foreign_keys = ON;");
    sqliteDb.exec("PRAGMA journal_mode = WAL;");
    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        account_number TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        balance_paisa INTEGER NOT NULL DEFAULT 0,
        card_last4 TEXT NOT NULL,
        card_expiry TEXT NOT NULL DEFAULT '12/30',
        account_type TEXT NOT NULL DEFAULT 'Individual',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        merchant TEXT NOT NULL,
        category TEXT NOT NULL,
        amount_paisa INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `);
  }

  // create starter account on first run
  const countRow = await queryGet("SELECT COUNT(*) AS c FROM users");
  if (Number(countRow?.c || 0) === 0) {
    await execute(
      `INSERT INTO users (first_name, last_name, email, account_number, password_hash, balance_paisa, card_last4)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ["Bibek", "Parajuli", "bibek@ratopay.pay", "1002 4827 3015", hashPassword("12345678"), 5000000, "3015"]
    );
  }
}

export async function queryAll(sql, params = [], client = null) {
  if (isPostgres) {
    const runner = client || pgPool;
    const res = await runner.query(toPgSql(sql), params);
    return res.rows;
  }
  return sqliteDb.prepare(sql).all(...params);
}

export async function queryGet(sql, params = [], client = null) {
  const rows = await queryAll(sql, params, client);
  return rows[0] || null;
}

export async function execute(sql, params = [], client = null) {
  if (isPostgres) {
    const runner = client || pgPool;
    const res = await runner.query(toPgSql(sql), params);
    return { changes: res.rowCount ?? 0, rows: res.rows };
  }
  const info = sqliteDb.prepare(sql).run(...params);
  return { changes: info.changes, lastInsertRowid: info.lastInsertRowid };
}

export async function withTransaction(fn) {
  if (isPostgres) {
    const client = await pgPool.connect();
    try {
      await client.query("BEGIN");
      const result = await fn(client);
      await client.query("COMMIT");
      return result;
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }
  sqliteDb.exec("BEGIN IMMEDIATE");
  try {
    const result = await fn(null);
    sqliteDb.exec("COMMIT");
    return result;
  } catch (err) {
    try {
      sqliteDb.exec("ROLLBACK");
    } catch {}
    throw err;
  }
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const key = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${key}`;
}

export function verifyPassword(password, stored) {
  const [salt, keyHex] = String(stored || "").split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const saved = Buffer.from(keyHex, "hex");
  return derived.length === saved.length && crypto.timingSafeEqual(derived, saved);
}

export function generateAccountNumber() {
  const a = String(crypto.randomInt(1000, 9999));
  const b = String(crypto.randomInt(1000, 9999));
  return `1002 ${a} ${b}`;
}

export async function createSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  await execute("INSERT INTO sessions (token, user_id) VALUES (?, ?)", [token, userId]);
  return token;
}

export function formatNepalDateTime(val) {
  if (!val) return "";
  const d = val instanceof Date ? val : new Date(String(val).includes("T") ? String(val) : String(val).replace(" ", "T") + "Z");
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString("en-GB", {
    timeZone: "Asia/Kathmandu",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatUser(row) {
  return {
    id: Number(row.id),
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    accountNumber: row.account_number,
    balance: Number(row.balance_paisa) / 100,
    accountType: row.account_type,
    createdAt: formatNepalDateTime(row.created_at),
    card: {
      last4: row.card_last4,
      expiry: row.card_expiry,
    },
  };
}

export async function listTransactions(userId) {
  const rows = await queryAll(
    `SELECT id, merchant, category, amount_paisa, created_at
     FROM transactions
     WHERE user_id = ?
     ORDER BY id DESC
     LIMIT 30`,
    [userId]
  );

  return rows.map((r) => ({
    id: `t${r.id}`,
    merchant: r.merchant,
    category: r.category,
    date: formatNepalDateTime(r.created_at),
    amount: Number(r.amount_paisa) / 100,
  }));
}
