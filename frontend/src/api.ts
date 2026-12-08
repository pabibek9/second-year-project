export interface WalletUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  accountNumber: string;
  balance: number;
  accountType: string;
  card: {
    last4: string;
    expiry: string;
  };
}

export interface WalletTx {
  id: string;
  merchant: string;
  category: string;
  date: string;
  amount: number;
}

const TOKEN_KEY = "ratopay_session_token";
const API_BASE = ((import.meta as unknown as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL || "").replace(/\/+$/, "");

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Something went wrong");
  }
  return data as T;
}

export async function registerAccount(payload: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}) {
  const data = await request<{ token: string; user: WalletUser; transactions: WalletTx[] }>(
    "/api/auth/register",
    { method: "POST", body: JSON.stringify(payload) }
  );
  setToken(data.token);
  return data;
}

export async function loginAccount(email: string, password: string) {
  const data = await request<{ token: string; user: WalletUser; transactions: WalletTx[] }>(
    "/api/auth/login",
    { method: "POST", body: JSON.stringify({ email, password }) }
  );
  setToken(data.token);
  return data;
}

export async function fetchSession() {
  return request<{ user: WalletUser; transactions: WalletTx[] }>("/api/auth/me");
}

export async function logoutAccount() {
  try {
    await request("/api/auth/logout", { method: "POST" });
  } finally {
    clearToken();
  }
}

export async function lookupRecipient(q: string) {
  return request<{ recipient: { name: string; email: string; accountNumber: string } }>(
    `/api/users/lookup?q=${encodeURIComponent(q)}`
  );
}

export async function sendMoney(payload: { recipient: string; amount: number; note: string }) {
  return request<{ user: WalletUser; transactions: WalletTx[]; sentTo: string; amount: number }>(
    "/api/transfers",
    { method: "POST", body: JSON.stringify(payload) }
  );
}
