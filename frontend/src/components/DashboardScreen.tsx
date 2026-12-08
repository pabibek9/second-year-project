import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";
import { ArrowDownLeft, ArrowUpRight, Check, Copy, Eye, EyeOff, LogOut } from "lucide-react-native";
import { fetchSession, logoutAccount, type WalletTx, type WalletUser } from "../api";
import CardDetailsModal from "./CardDetailsModal";
import SendMoneyModal from "./SendMoneyModal";

const money = (n: number) => `Rs. ${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function DashboardScreen({ onSignOut }: { onSignOut: () => void }) {
  const { width } = useWindowDimensions();
  const wide = width >= 768;

  const [user, setUser] = useState<WalletUser | null>(null);
  const [transactions, setTransactions] = useState<WalletTx[]>([]);
  const [loading, setLoading] = useState(true);
  const [hideBalance, setHideBalance] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showSend, setShowSend] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    let active = true;
    const sync = (initial = false) => {
      fetchSession()
        .then((data) => {
          if (!active) return;
          setUser(data.user);
          setTransactions(data.transactions);
        })
        .catch(() => {
          if (active && initial) onSignOut();
        })
        .finally(() => {
          if (active && initial) setLoading(false);
        });
    };
    sync(true);
    const timer = setInterval(() => sync(false), 4000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [onSignOut]);

  const handleSignOut = async () => {
    await logoutAccount();
    onSignOut();
  };

  if (loading) {
    return (
      <View style={S.loadingWrap}>
        <ActivityIndicator size="large" color="#dc2626" />
      </View>
    );
  }
  if (!user) return null;

  const moneyIn = transactions.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const moneyOut = transactions.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
  const name = `${user.firstName} ${user.lastName}`;

  const copyAccount = async () => {
    await Clipboard.setStringAsync(user.accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <View style={S.page}>
      <View style={S.topBar}>
        <View style={S.topBarInner}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={S.logo}>
              <Text style={S.logoText}>रु</Text>
            </View>
            <View>
              <Text style={S.brand}>
                RATO <Text style={{ color: "#09090b" }}>PAY</Text>
              </Text>
              <Text style={S.userSub}>{wide ? `${name} · ${user.email}` : `Hi, ${user.firstName}`}</Text>
            </View>
          </View>
          <Pressable onPress={handleSignOut} style={S.signOutBtn}>
            <LogOut size={16} color="#52525b" />
            {wide && <Text style={S.signOutText}>Sign out</Text>}
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={S.scroll}>
        <View style={S.wrap}>
          {toast ? (
            <View style={S.toast}>
              <Text style={S.toastText}>{toast}</Text>
              <Pressable onPress={() => setToast("")}>
                <Text style={S.toastOk}>OK</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={[S.topGrid, wide && S.topGridWide]}>
            <LinearGradient
              colors={["#180507", "#3f090d", "#7f1219", "#0d0d0f"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[S.card, wide && { flex: 1.1 }]}
            >
              <View style={S.cardTopRow}>
                <Text style={S.cardBrand}>
                  RATO <Text style={{ color: "#fff" }}>PAY</Text>
                </Text>
                <View style={S.badge}>
                  <Text style={S.badgeText}>TITANIUM</Text>
                </View>
              </View>

              <View style={{ marginVertical: 14 }}>
                <View style={S.balHeader}>
                  <Text style={S.balLabel}>AVAILABLE BALANCE</Text>
                  <Pressable onPress={() => setHideBalance(!hideBalance)} style={S.eyePill}>
                    {hideBalance ? <EyeOff size={13} color="#d4d4d8" /> : <Eye size={13} color="#d4d4d8" />}
                    <Text style={S.eyeText}>{hideBalance ? "Show" : "Hide"}</Text>
                  </Pressable>
                </View>
                <Text style={S.balValue}>{hideBalance ? "Rs. ••••••••" : money(user.balance)}</Text>
              </View>

              <View style={S.chipRow}>
                <View style={S.chipFrame}>
                  <View style={S.chipInner}>
                    <View style={S.chipLine}>
                      <View style={S.chipPad} />
                      <View style={S.chipPad} />
                      <View style={S.chipPad} />
                    </View>
                    <View style={S.chipLine}>
                      <View style={S.chipPad} />
                      <View style={S.chipPad} />
                      <View style={S.chipPad} />
                    </View>
                  </View>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={S.cardNum}>{"•••• •••• •••• "}{user.card.last4}</Text>
                  <Pressable onPress={() => setShowDetails(true)} style={{ padding: 4 }}>
                    <Eye size={16} color="#e4e4e7" />
                  </Pressable>
                </View>
              </View>

              <View style={S.cardFooter}>
                <View>
                  <Text style={S.metaLabel}>CARDHOLDER</Text>
                  <Text style={S.metaValue}>{name}</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={S.metaLabel}>EXPIRES</Text>
                  <Text style={S.metaValue}>{user.card.expiry}</Text>
                </View>
              </View>
            </LinearGradient>

            <View style={[S.panel, wide && { flex: 1 }]}>
              <View>
                <Text style={S.panelLabel}>ACCOUNT NUMBER</Text>
                <Pressable onPress={copyAccount} style={S.acctBtn}>
                  <Text style={S.acctNum}>{user.accountNumber}</Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                    {copied ? <Check size={14} color="#059669" /> : <Copy size={14} color="#52525b" />}
                    <Text style={S.copyText}>{copied ? "Copied" : "Copy"}</Text>
                  </View>
                </Pressable>
              </View>

              <View style={S.statRow}>
                <View style={S.statBox}>
                  <Text style={S.statLabel}>Money in</Text>
                  <Text style={[S.statVal, { color: "#059669" }]}>{hideBalance ? "Rs. ••••" : money(moneyIn)}</Text>
                </View>
                <View style={S.statBox}>
                  <Text style={S.statLabel}>Money out</Text>
                  <Text style={S.statVal}>{hideBalance ? "Rs. ••••" : money(moneyOut)}</Text>
                </View>
              </View>

              <Pressable onPress={() => setShowSend(true)} style={S.sendBtn}>
                <ArrowUpRight size={18} color="#fff" />
                <Text style={S.sendText}>Send money</Text>
              </Pressable>
            </View>
          </View>

          <View>
            <Text style={S.sectionTitle}>Recent activity</Text>
            <View style={S.txCard}>
              {transactions.length === 0 ? (
                <Text style={S.emptyState}>No transactions yet</Text>
              ) : (
                transactions.map((tx, idx) => {
                  const credit = tx.amount > 0;
                  return (
                    <View key={tx.id} style={[S.txRow, idx > 0 && S.txBorder]}>
                      <View style={[S.txIcon, { backgroundColor: credit ? "#ecfdf5" : "#fef2f2" }]}>
                        {credit ? <ArrowDownLeft size={16} color="#059669" /> : <ArrowUpRight size={16} color="#dc2626" />}
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={S.txTitle} numberOfLines={1}>{tx.merchant}</Text>
                        <Text style={S.txDate}>{tx.category} · {tx.date}</Text>
                      </View>
                      <Text style={[S.txAmt, { color: credit ? "#059669" : "#09090b" }]}>
                        {credit ? "+" : "-"}{money(Math.abs(tx.amount))}
                      </Text>
                    </View>
                  );
                })
              )}
            </View>
          </View>
        </View>
      </ScrollView>

      <CardDetailsModal
        visible={showDetails}
        holderName={name.toUpperCase()}
        cardNumber={`9100 ${user.accountNumber}`}
        expiry={user.card.expiry}
        onClose={() => setShowDetails(false)}
      />

      <SendMoneyModal
        visible={showSend}
        balance={user.balance}
        onClose={() => setShowSend(false)}
        onSuccess={(updatedUser, updatedTxs, message) => {
          setUser(updatedUser);
          setTransactions(updatedTxs);
          setToast(message);
        }}
      />
    </View>
  );
}

const S = StyleSheet.create({
  loadingWrap: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#f4f5f8" },
  page: { flex: 1, backgroundColor: "#f4f5f8" },
  topBar: { backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#e5e7eb" },
  topBarInner: { width: "100%", maxWidth: 880, alignSelf: "center", paddingHorizontal: 18, paddingVertical: 13, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  logo: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#dc2626", alignItems: "center", justifyContent: "center" },
  logoText: { color: "#fff", fontSize: 18, fontWeight: "800" },
  brand: { fontSize: 15.5, fontWeight: "800", color: "#dc2626", letterSpacing: 0.8 },
  userSub: { fontSize: 12, color: "#71717a", marginTop: 1 },
  signOutBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 10, backgroundColor: "#f4f4f5" },
  signOutText: { fontSize: 13, fontWeight: "600", color: "#3f3f46" },

  scroll: { paddingVertical: 20, paddingHorizontal: 16, paddingBottom: 40 },
  wrap: { width: "100%", maxWidth: 880, alignSelf: "center", gap: 20 },
  toast: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "#ecfdf5", borderWidth: 1, borderColor: "#a7f3d0", padding: 12, borderRadius: 12 },
  toastText: { color: "#065f46", fontSize: 13, fontWeight: "600", flex: 1 },
  toastOk: { color: "#065f46", fontSize: 12, fontWeight: "800", marginLeft: 10 },

  topGrid: { gap: 16 },
  topGridWide: { flexDirection: "row", alignItems: "stretch" },

  card: { borderRadius: 20, padding: 20, borderWidth: 1, borderColor: "#27272a", justifyContent: "space-between" },
  cardTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardBrand: { fontSize: 14, fontWeight: "900", color: "#dc2626", letterSpacing: 2 },
  badge: { backgroundColor: "rgba(255,255,255,0.1)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  badgeText: { color: "#d4d4d8", fontSize: 10, fontWeight: "700", letterSpacing: 1.4 },
  balHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  balLabel: { fontSize: 10, fontWeight: "700", color: "#a1a1aa", letterSpacing: 1.4 },
  eyePill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(24,24,27,0.9)", borderWidth: 1, borderColor: "rgba(63,63,70,0.7)", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  eyeText: { color: "#d4d4d8", fontSize: 11, fontWeight: "600" },
  balValue: { fontSize: 28, fontWeight: "800", color: "#fff" },

  chipRow: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 6 },
  chipFrame: { width: 44, height: 30, borderRadius: 6, backgroundColor: "#9ca3af", padding: 2, overflow: "hidden" },
  chipInner: { flex: 1, backgroundColor: "rgba(24,24,27,0.5)", borderRadius: 4, padding: 2, gap: 2 },
  chipLine: { flex: 1, flexDirection: "row", gap: 2 },
  chipPad: { flex: 1, backgroundColor: "rgba(255,255,255,0.75)", borderRadius: 1 },
  cardNum: { color: "#e4e4e7", fontSize: 14, fontWeight: "700", letterSpacing: 1.8 },

  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", paddingTop: 12, borderTopWidth: 1, borderTopColor: "rgba(63,63,70,0.8)", marginTop: 8 },
  metaLabel: { fontSize: 10, fontWeight: "600", color: "#a1a1aa", marginBottom: 2 },
  metaValue: { fontSize: 12.5, fontWeight: "700", color: "#fff" },

  panel: { backgroundColor: "#fff", borderRadius: 20, borderWidth: 1, borderColor: "#e5e7eb", padding: 18, justifyContent: "space-between", gap: 14 },
  panelLabel: { fontSize: 10.5, fontWeight: "700", color: "#a1a1aa", letterSpacing: 0.9, marginBottom: 6 },
  acctBtn: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 11, borderRadius: 12, backgroundColor: "#f9f9fb", borderWidth: 1, borderColor: "#e5e7eb" },
  acctNum: { fontSize: 15, fontWeight: "800", color: "#09090b" },
  copyText: { fontSize: 12, fontWeight: "600", color: "#52525b" },
  statRow: { flexDirection: "row", gap: 10 },
  statBox: { flex: 1, backgroundColor: "#f9f9fb", borderRadius: 12, borderWidth: 1, borderColor: "#f4f4f5", padding: 12 },
  statLabel: { fontSize: 11.5, color: "#71717a", fontWeight: "600" },
  statVal: { fontSize: 15.5, fontWeight: "800", color: "#09090b", marginTop: 4 },
  sendBtn: { height: 46, borderRadius: 12, backgroundColor: "#dc2626", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  sendText: { color: "#fff", fontSize: 14.5, fontWeight: "700" },

  sectionTitle: { fontSize: 15.5, fontWeight: "800", color: "#09090b", marginBottom: 10 },
  txCard: { backgroundColor: "#fff", borderRadius: 18, borderWidth: 1, borderColor: "#e5e7eb", overflow: "hidden" },
  emptyState: { padding: 28, textAlign: "center", color: "#71717a", fontSize: 13.5 },
  txRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  txBorder: { borderTopWidth: 1, borderTopColor: "#f4f4f5" },
  txIcon: { width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  txTitle: { fontSize: 14, fontWeight: "700", color: "#09090b" },
  txDate: { fontSize: 11.5, color: "#71717a", marginTop: 2 },
  txAmt: { fontSize: 14, fontWeight: "800" },
});
