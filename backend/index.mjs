import cors from "cors";
import express from "express";
import {
  createSession,
  DB_PATH,
  execute,
  formatUser,
  generateAccountNumber,
  hashPassword,
  initDb,
  isPostgres,
  listTransactions,
  queryGet,
  verifyPassword,
  withTransaction,
} from "./db/index.mjs";

await initDb();

const app = express();
const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || "0.0.0.0";

app.use(cors());
app.use(express.json());

async function getAuthUser(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;
  const row = await queryGet(
    `SELECT u.* FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = ?`,
    [token]
  );
  return row ? { user: row, token } : null;
}

async function requireAuth(req, res, next) {
  try {
    const auth = await getAuthUser(req);
    if (!auth) return res.status(401).json({ error: "Please sign in first" });
    req.user = auth.user;
    req.token = auth.token;
    next();
  } catch {
    res.status(500).json({ error: "Authentication check failed" });
  }
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, database: isPostgres ? "postgres" : "sqlite" });
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const firstName = String(req.body?.firstName || "").trim();
    const lastName = String(req.body?.lastName || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!firstName || !lastName) {
      return res.status(400).json({ error: "Please enter your first and last name" });
    }
    if (!email || !email.includes("@")) {
      return res.status(400).json({ error: "Please enter a valid email address" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const existing = await queryGet("SELECT id FROM users WHERE lower(email) = lower(?)", [email]);
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    let accountNumber = generateAccountNumber();
    while (await queryGet("SELECT id FROM users WHERE account_number = ?", [accountNumber])) {
      accountNumber = generateAccountNumber();
    }
    const last4 = accountNumber.slice(-4);

    await execute(
      `INSERT INTO users (first_name, last_name, email, account_number, password_hash, balance_paisa, card_last4)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [firstName, lastName, email, accountNumber, hashPassword(password), 0, last4]
    );

    const userRow = await queryGet("SELECT * FROM users WHERE lower(email) = lower(?)", [email]);
    const token = await createSession(userRow.id);

    res.status(201).json({
      token,
      user: formatUser(userRow),
      transactions: await listTransactions(userRow.id),
    });
  } catch {
    res.status(500).json({ error: "Registration failed" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!email || !password) {
      return res.status(400).json({ error: "Please enter both email and password" });
    }

    const userRow = await queryGet("SELECT * FROM users WHERE lower(email) = lower(?)", [email]);
    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = await createSession(userRow.id);
    res.json({
      token,
      user: formatUser(userRow),
      transactions: await listTransactions(userRow.id),
    });
  } catch {
    res.status(500).json({ error: "Login failed" });
  }
});

app.get("/api/auth/me", requireAuth, async (req, res) => {
  try {
    res.json({
      user: formatUser(req.user),
      transactions: await listTransactions(req.user.id),
    });
  } catch {
    res.status(500).json({ error: "Could not load account" });
  }
});

app.post("/api/auth/logout", requireAuth, async (req, res) => {
  try {
    await execute("DELETE FROM sessions WHERE token = ?", [req.token]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Logout failed" });
  }
});

async function findRecipient(query) {
  const q = String(query || "").trim();
  if (!q) return null;
  const normalizedDigits = q.replace(/\s+/g, "");
  return queryGet(
    `SELECT id, first_name, last_name, email, account_number
     FROM users
     WHERE lower(email) = lower(?)
        OR replace(account_number, ' ', '') = ?`,
    [q, normalizedDigits]
  );
}

app.get("/api/users/lookup", requireAuth, async (req, res) => {
  try {
    const recipient = await findRecipient(req.query.q);
    if (!recipient) {
      return res.status(404).json({ error: "No RatoPay account found for that email or account number" });
    }
    if (Number(recipient.id) === Number(req.user.id)) {
      return res.status(400).json({ error: "You cannot send money to your own account" });
    }
    res.json({
      recipient: {
        name: `${recipient.first_name} ${recipient.last_name}`,
        email: recipient.email,
        accountNumber: recipient.account_number,
      },
    });
  } catch {
    res.status(500).json({ error: "Lookup failed" });
  }
});

app.post("/api/transfers", requireAuth, async (req, res) => {
  const recipientQuery = String(req.body?.recipient || "").trim();
  const amountNum = Number(req.body?.amount);
  const note = String(req.body?.note || "").trim();

  if (!recipientQuery) {
    return res.status(400).json({ error: "Please enter a recipient email or account number" });
  }
  if (!Number.isFinite(amountNum) || amountNum <= 0) {
    return res.status(400).json({ error: "Please enter a valid amount greater than 0" });
  }

  const amountPaisa = Math.round(amountNum * 100);
  if (amountPaisa <= 0) {
    return res.status(400).json({ error: "Amount is too small" });
  }

  try {
    const recipient = await findRecipient(recipientQuery);
    if (!recipient) {
      return res.status(404).json({ error: "Recipient account not found" });
    }
    if (Number(recipient.id) === Number(req.user.id)) {
      return res.status(400).json({ error: "You cannot send money to your own account" });
    }

    const updatedSender = await withTransaction(async (client) => {
      const sender = await queryGet("SELECT * FROM users WHERE id = ?", [req.user.id], client);
      if (Number(sender.balance_paisa) < amountPaisa) {
        const err = new Error("Insufficient balance for this transfer");
        err.status = 400;
        throw err;
      }

      await execute("UPDATE users SET balance_paisa = balance_paisa - ? WHERE id = ?", [amountPaisa, sender.id], client);
      await execute("UPDATE users SET balance_paisa = balance_paisa + ? WHERE id = ?", [amountPaisa, recipient.id], client);

      const outLabel = note
        ? `To ${recipient.first_name} ${recipient.last_name} (${note})`
        : `To ${recipient.first_name} ${recipient.last_name}`;
      const inLabel = note
        ? `From ${sender.first_name} ${sender.last_name} (${note})`
        : `From ${sender.first_name} ${sender.last_name}`;

      await execute(
        "INSERT INTO transactions (user_id, merchant, category, amount_paisa) VALUES (?, ?, ?, ?)",
        [sender.id, outLabel, "Transfer out", -amountPaisa],
        client
      );
      await execute(
        "INSERT INTO transactions (user_id, merchant, category, amount_paisa) VALUES (?, ?, ?, ?)",
        [recipient.id, inLabel, "Transfer in", amountPaisa],
        client
      );

      return queryGet("SELECT * FROM users WHERE id = ?", [sender.id], client);
    });

    res.json({
      user: formatUser(updatedSender),
      transactions: await listTransactions(req.user.id),
      sentTo: `${recipient.first_name} ${recipient.last_name}`,
      amount: amountPaisa / 100,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.status ? err.message : "Transfer failed, please try again" });
  }
});

app.listen(PORT, HOST, () => {
  console.log(`RatoPay backend running on http://${HOST}:${PORT}`);
  console.log(isPostgres ? "Database: PostgreSQL (Neon / DATABASE_URL)" : `Database: SQLite (${DB_PATH})`);
});
