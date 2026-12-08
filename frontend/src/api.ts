import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";

export interface WalletUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  accountNumber: string;
  balance: number;
  accountType: string;
  createdAt?: string;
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

function getApiBase(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl) return envUrl.replace(/\/+$/, "");
  if (Platform.OS === "web") {
    const host = typeof window !== "undefined" ? window.location.hostname : "127.0.0.1";
    return `http://${host}:4000`;
  }
  const hostUri = Constants.expoConfig?.hostUri || "";
  const lanIp = hostUri.split(":")[0];
  return lanIp ? `http://${lanIp}:4000` : "http://127.0.0.1:4000";
}

export const API_BASE = getApiBase();

export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function setToken(token: string): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Request failed");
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
  await setToken(data.token);
  return data;
}

export async function loginAccount(email: string, password: string) {
  const data = await request<{ token: string; user: WalletUser; transactions: WalletTx[] }>(
    "/api/auth/login",
    { method: "POST", body: JSON.stringify({ email, password }) }
  );
  await setToken(data.token);
  return data;
}

export async function fetchSession() {
  return request<{ user: WalletUser; transactions: WalletTx[] }>("/api/auth/me");
}

export async function logoutAccount() {
  try {
    await request("/api/auth/logout", { method: "POST" });
  } catch {
    // ignore network error on logout
  } finally {
    await clearToken();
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
