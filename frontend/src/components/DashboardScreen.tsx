import { useEffect, useState, type CSSProperties } from "react";
import { ArrowDownLeft, ArrowUpRight, Check, Copy, Eye, EyeOff, LogOut } from "lucide-react";
import { navigate } from "../nav";
import { fetchSession, logoutAccount, type WalletTx, type WalletUser } from "../api";
import CardDetailsSheet from "./CardDetailsSheet";
import SendMoneyModal from "./SendMoneyModal";

const money = (n: number) => `Rs. ${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const CARD_BACKGROUND = "linear-gradient(135deg, #180507 0%, #3f090d 33%, #7f1219 66%, #0d0d0f 100%)";

export default function DashboardScreen() {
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
          if (active && initial) navigate("/login");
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
  }, []);

  const handleSignOut = async () => {
    await logoutAccount();
    navigate("/login");
  };

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f4f5f8", color: "#52525b", fontWeight: 600 }}>
        Loading your RatoPay wallet...
      </div>
    );
  }
  if (!user) return null;

  const moneyIn = transactions.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const moneyOut = transactions.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
  const name = `${user.firstName} ${user.lastName}`;

  const copyAccount = () => {
    navigator.clipboard?.writeText(user.accountNumber).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div style={S.page}>
      <header style={S.topBar}>
        <div style={S.topBarInner}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={S.logo}>रु</div>
            <div>
              <div style={S.brand}>RATO <span style={{ color: "#09090b" }}>PAY</span></div>
              <div style={S.userSub}>{name} · {user.email}</div>
            </div>
          </div>
          <button onClick={handleSignOut} style={S.signOutBtn} aria-label="Sign out">
            <LogOut size={16} color="#52525b" />
            <span className="desktop-only" style={{ fontSize: 13, fontWeight: 600, color: "#3f3f46" }}>Sign out</span>
          </button>
        </div>
      </header>

      <main style={S.wrap}>
        {toast && (
          <div style={S.toast}>
            <span>{toast}</span>
            <button onClick={() => setToast("")} style={{ color: "#065f46", fontWeight: 700, fontSize: 12 }}>OK</button>
          </div>
        )}

        <div className="wallet-grid" style={S.topGrid}>
          {/* Titanium debit card */}
          <div style={S.titaniumCard}>
            <div style={S.cardTopRow}>
              <span style={S.cardBrandText}>RATO <span style={{ color: "#fff" }}>PAY</span></span>
              <span style={S.titaniumBadge}>TITANIUM</span>
            </div>
            <div style={{ margin: "16px 0" }}>
              <div style={S.balanceHeader}>
                <span style={S.cardBalanceLabel}>AVAILABLE BALANCE</span>
                <button style={S.eyeToggleBtn} onClick={() => setHideBalance(!hideBalance)}>
                  {hideBalance ? <EyeOff size={14} color="#d4d4d8" /> : <Eye size={14} color="#d4d4d8" />}
                  <span style={S.eyeToggleText}>{hideBalance ? "Show" : "Hide"}</span>
                </button>
              </div>
              <div style={S.balanceText}>{hideBalance ? "Rs. ••••••••" : money(user.balance)}</div>
            </div>
            <div style={S.chipRow}>
              <div style={S.chipFrame}>
                <div style={S.chipInner}>
                  {Array.from({ length: 6 }, (_, i) => <div key={i} style={S.chipPad} />)}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={S.cardNumberText}>{"•••• •••• •••• "}{user.card.last4}</span>
                <button onClick={() => setShowDetails(true)} style={{ padding: 4, display: "flex" }} aria-label="Show card details">
                  <Eye size={16} color="#e4e4e7" />
                </button>
              </div>
            </div>
            <div style={S.cardFooter}>
              <div>
                <div style={S.cardMetaLabel}>CARDHOLDER</div>
                <div style={S.cardMetaValue}>{name}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={S.cardMetaLabel}>EXPIRES</div>
                <div style={S.cardMetaValue}>{user.card.expiry}</div>
              </div>
            </div>
          </div>

          {/* Account actions + live totals */}
          <div style={S.panel}>
            <div>
              <div style={S.panelLabel}>ACCOUNT NUMBER</div>
              <button onClick={copyAccount} style={S.accountBtn}>
                <span style={S.accountNum}>{user.accountNumber}</span>
                <span style={S.copyBadge}>
                  {copied ? <Check size={14} color="#059669" /> : <Copy size={14} color="#52525b" />}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </span>
              </button>
            </div>

            <div style={S.statRow}>
              <div style={S.statBox}>
                <div style={S.statLabel}>Money in</div>
                <div style={{ ...S.statVal, color: "#059669" }}>{hideBalance ? "Rs. ••••" : money(moneyIn)}</div>
              </div>
              <div style={S.statBox}>
                <div style={S.statLabel}>Money out</div>
                <div style={S.statVal}>{hideBalance ? "Rs. ••••" : money(moneyOut)}</div>
              </div>
            </div>

            <button style={S.sendBtn} onClick={() => setShowSend(true)}>
              <ArrowUpRight size={18} color="#fff" />
              <span>Send money</span>
            </button>
          </div>
        </div>

        {/* Clean activity list */}
        <section>
          <div style={S.sectionTitle}>Recent activity</div>
          <div style={S.txCard}>
            {transactions.length === 0 ? (
              <div style={S.emptyState}>
                No transactions yet
              </div>
            ) : (
              transactions.map((tx, idx) => {
                const credit = tx.amount > 0;
                return (
                  <div key={tx.id} style={{ ...S.txRow, ...(idx > 0 ? { borderTop: "1px solid #f4f4f5" } : null) }}>
                    <div style={{ ...S.txIcon, background: credit ? "#ecfdf5" : "#fef2f2" }}>
                      {credit ? <ArrowDownLeft size={17} color="#059669" /> : <ArrowUpRight size={17} color="#dc2626" />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={S.txTitle}>{tx.merchant}</div>
                      <div style={S.txDate}>{tx.category} · {tx.date}</div>
                    </div>
                    <div style={{ ...S.txAmount, color: credit ? "#059669" : "#09090b" }}>
                      {credit ? "+" : "-"}{money(Math.abs(tx.amount))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </main>

      {showDetails && (
        <CardDetailsSheet
          holderName={name.toUpperCase()}
          cardNumber={`9100 ${user.accountNumber}`}
          expiry={user.card.expiry}
          onClose={() => setShowDetails(false)}
        />
      )}
      {showSend && (
        <SendMoneyModal
          balance={user.balance}
          onClose={() => setShowSend(false)}
          onSuccess={(updatedUser, updatedTxs, message) => {
            setUser(updatedUser);
            setTransactions(updatedTxs);
            setToast(message);
          }}
        />
      )}
    </div>
  );
}

const S: Record<string, CSSProperties> = {
  page: { minHeight: "100vh", background: "#f4f5f8", color: "#09090b", paddingBottom: 48 },
  topBar: { background: "#fff", borderBottom: "1px solid #e5e7eb", position: "sticky", top: 0, zIndex: 20 },
  topBarInner: { maxWidth: 880, margin: "0 auto", padding: "14px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 },
  logo: { width: 36, height: 36, borderRadius: 10, background: "#dc2626", color: "#fff", fontSize: 18, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  brand: { fontSize: 16, fontWeight: 800, color: "#dc2626", letterSpacing: 0.8, lineHeight: 1.1 },
  userSub: { fontSize: 12, color: "#71717a", marginTop: 2 },
  signOutBtn: { display: "flex", alignItems: "center", gap: 7, padding: "8px 12px", borderRadius: 10, background: "#f4f4f5" },
  wrap: { maxWidth: 880, margin: "0 auto", padding: "22px 20px 0", display: "flex", flexDirection: "column", gap: 22 },
  toast: { display: "flex", justifyContent: "space-between", alignItems: "center", background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", padding: "12px 16px", borderRadius: 12, fontSize: 13.5, fontWeight: 600 },
  topGrid: { display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: 18, alignItems: "stretch" },

  titaniumCard: { borderRadius: 20, padding: 22, border: "1px solid #27272a", background: CARD_BACKGROUND, boxShadow: "0 10px 24px rgba(0,0,0,0.22)", display: "flex", flexDirection: "column", justifyContent: "space-between" },
  cardTopRow: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  cardBrandText: { fontSize: 14, fontWeight: 900, color: "#dc2626", letterSpacing: 2 },
  titaniumBadge: { background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)", padding: "2px 8px", borderRadius: 4, color: "#d4d4d8", fontSize: 10, fontWeight: 700, letterSpacing: 1.5 },
  balanceHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  cardBalanceLabel: { fontSize: 10, fontWeight: 700, color: "#a1a1aa", letterSpacing: 1.5 },
  eyeToggleBtn: { display: "flex", alignItems: "center", gap: 4, background: "rgba(24,24,27,0.9)", border: "1px solid rgba(63,63,70,0.7)", padding: "3px 8px", borderRadius: 6 },
  eyeToggleText: { color: "#d4d4d8", fontSize: 11, fontWeight: 600 },
  balanceText: { fontSize: 30, fontWeight: 800, color: "#fff", letterSpacing: -0.6 },
  chipRow: { display: "flex", alignItems: "center", gap: 12, margin: "6px 0" },
  chipFrame: { width: 44, height: 32, borderRadius: 6, background: "#9ca3af", padding: 2, flexShrink: 0, overflow: "hidden" },
  chipInner: { width: "100%", height: "100%", background: "rgba(24,24,27,0.5)", borderRadius: 4, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gridTemplateRows: "repeat(2, 1fr)", gap: 2, padding: 2 },
  chipPad: { background: "rgba(255,255,255,0.72)", borderRadius: 1 },
  cardNumberText: { color: "#e4e4e7", fontSize: 14, fontWeight: 700, letterSpacing: 2 },
  cardFooter: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", paddingTop: 12, borderTop: "1px solid rgba(63,63,70,0.8)", marginTop: 8 },
  cardMetaLabel: { fontSize: 10, fontWeight: 600, color: "#a1a1aa", letterSpacing: 0.5, marginBottom: 2 },
  cardMetaValue: { fontSize: 12.5, fontWeight: 700, color: "#fff" },

  panel: { background: "#fff", borderRadius: 20, border: "1px solid #e5e7eb", padding: 20, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 16 },
  panelLabel: { fontSize: 10.5, fontWeight: 700, color: "#a1a1aa", letterSpacing: 0.9, marginBottom: 6 },
  accountBtn: { width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 12, background: "#f9f9fb", border: "1px solid #e5e7eb" },
  accountNum: { fontSize: 15, fontWeight: 800, color: "#09090b", letterSpacing: 0.6 },
  copyBadge: { display: "flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 600, color: "#52525b" },
  statRow: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  statBox: { background: "#f9f9fb", borderRadius: 12, border: "1px solid #f4f4f5", padding: "12px 14px" },
  statLabel: { fontSize: 11.5, color: "#71717a", fontWeight: 600 },
  statVal: { fontSize: 16, fontWeight: 800, color: "#09090b", marginTop: 4 },
  sendBtn: { width: "100%", height: 46, borderRadius: 12, background: "#dc2626", color: "#fff", fontSize: 14.5, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: "0 4px 12px rgba(220,38,38,0.2)" },

  sectionTitle: { fontSize: 15.5, fontWeight: 800, color: "#09090b", marginBottom: 10 },
  txCard: { background: "#fff", borderRadius: 18, border: "1px solid #e5e7eb", overflow: "hidden" },
  emptyState: { padding: "32px 20px", textAlign: "center", color: "#71717a", fontSize: 13.5 },
  txRow: { display: "flex", alignItems: "center", gap: 12, padding: "14px 18px" },
  txIcon: { width: 38, height: 38, borderRadius: 11, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  txTitle: { fontSize: 14, fontWeight: 700, color: "#09090b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  txDate: { fontSize: 12, color: "#71717a", marginTop: 2 },
  txAmount: { fontSize: 14.5, fontWeight: 800, whiteSpace: "nowrap" },
};
