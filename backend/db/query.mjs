import readline from "node:readline";
import { DB_PATH, execute, formatNepalDateTime, initDb, isPostgres, queryAll } from "./index.mjs";

await initDb();

async function showUsers() {
  const rows = (
    await queryAll(
      `SELECT id, first_name, last_name, email, account_number, balance_paisa, created_at
       FROM users ORDER BY id ASC`
    )
  ).map((r) => ({
    id: Number(r.id),
    name: `${r.first_name} ${r.last_name}`,
    email: r.email,
    account_number: r.account_number,
    balance_rs: Number((Number(r.balance_paisa) / 100).toFixed(2)),
    created_npt: formatNepalDateTime(r.created_at),
  }));
  console.log("\n=== USERS (with account creation date & time) ===");
  console.table(rows);
}

async function showTransactions() {
  const rows = (
    await queryAll(
      `SELECT t.id, u.email AS account, t.merchant, t.category, t.amount_paisa, t.created_at
       FROM transactions t
       JOIN users u ON u.id = t.user_id
       ORDER BY t.id DESC LIMIT 20`
    )
  ).map((r) => ({
    id: Number(r.id),
    account: r.account,
    merchant: r.merchant,
    category: r.category,
    amount_rs: Number((Number(r.amount_paisa) / 100).toFixed(2)),
    time_npt: formatNepalDateTime(r.created_at),
  }));
  console.log("\n=== TRANSACTIONS (with Nepal date & time) ===");
  console.table(rows);
}

async function showSessions() {
  const rows = (
    await queryAll(
      `SELECT u.email, s.token, s.created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       ORDER BY s.created_at DESC`
    )
  ).map((r) => ({
    email: r.email,
    token: `${String(r.token).slice(0, 14)}...`,
    logged_in_npt: formatNepalDateTime(r.created_at),
  }));
  console.log("\n=== ACTIVE LOGIN SESSIONS ===");
  console.table(rows);
}

async function runRawSql(sql) {
  try {
    if (/^\s*(SELECT|PRAGMA|EXPLAIN|WITH|SHOW)\b/i.test(sql)) {
      const rows = await queryAll(sql);
      console.table(rows);
      console.log(`(${rows.length} row${rows.length === 1 ? "" : "s"})`);
    } else {
      const info = await execute(sql);
      console.log("Done:", info);
    }
  } catch (err) {
    console.error("SQL error:", err.message);
  }
}

const argSql = process.argv.slice(2).join(" ").trim();
if (argSql) {
  await runRawSql(argSql);
  process.exit(0);
}

console.log(isPostgres ? "Connected to PostgreSQL (DATABASE_URL)" : `SQLite DB: ${DB_PATH}`);
await showUsers();
await showTransactions();

console.log("\nType a shortcut or any SQL query directly (no quotes needed):");
console.log("  1 = Users   2 = Transactions   3 = Sessions   exit = Quit\n");

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: "sql> " });
rl.prompt();

rl.on("line", async (line) => {
  const cmd = line.trim();
  if (!cmd) return rl.prompt();
  if (cmd === "exit" || cmd === "quit" || cmd === "q") {
    rl.close();
    return;
  }
  if (cmd === "1") await showUsers();
  else if (cmd === "2") await showTransactions();
  else if (cmd === "3") await showSessions();
  else await runRawSql(cmd);
  rl.prompt();
});

rl.on("close", () => process.exit(0));
