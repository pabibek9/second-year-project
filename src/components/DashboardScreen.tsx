import { navigate } from "../nav";
import { useState, type CSSProperties } from "react";
import {
  ArrowDownLeft, ArrowRight, ArrowUpRight, Check, Copy, CreditCard, Eye, EyeOff, FileText, Info,
  LayoutDashboard, LineChart, Lock, LogOut, PieChart, QrCode, ReceiptText, Settings, Sliders, Store,
} from "lucide-react";
import CardDetailsSheet from "./CardDetailsSheet";

/*
 * Pure UI copy of the real web app's Home screen at desktop width:
 * app/src/components/DashboardScreen.tsx + DesktopSidebar.tsx + DesktopHome.tsx. Sample data, no Firebase, no API.
 */

const user = { firstName: "Bibek", lastName: "Parajuli", email: "bibek@example.com", accountNumber: "1002 4827 3015", balance: 48250.75, monthlySpend: 6420, accountType: "Individual" };
const card = { last4: "3015", expiry: "12/30" };
const monthlyCap = 10000;
const transactions = [
  { id: "t1", merchant: "Himalayan Java Coffee", category: "Card payment", date: "02 Dec 2026", amount: -450 },
  { id: "t2", merchant: "From Sita Sharma", category: "Transfer in", date: "01 Dec 2026", amount: 5000 },
  { id: "t3", merchant: "NEA Electricity", category: "Bill payment", date: "30 Nov 2026", amount: -1820 },
  { id: "t4", merchant: "RatoPay Demo Store", category: "Online payment", date: "29 Nov 2026", amount: -3500 },
  { id: "t5", merchant: "Test credits approved", category: "Fund request", date: "28 Nov 2026", amount: 50000 },
  { id: "t6", merchant: "Worldlink Internet", category: "Bill payment", date: "27 Nov 2026", amount: -650 },
];

const money = (n: number) => `Rs. ${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const HERO_BACKGROUND =
  "radial-gradient(520px 320px at 8% 0%, rgba(251,113,133,0.55), transparent 62%)," +
  "radial-gradient(460px 360px at 100% 100%, rgba(251,146,60,0.45), transparent 60%)," +
  "linear-gradient(135deg, #3a0709 0%, #7f1219 32%, #c81e1e 70%, #ef4444 100%)";
const CARD_BACKGROUND = "linear-gradient(135deg, #180507 0%, #3f090d 33%, #7f1219 66%, #0d0d0f 100%)";

const navItems = [
  { label: "Home", Icon: LayoutDashboard },
  { label: "Cards", Icon: CreditCard },
  { label: "Analytics", Icon: LineChart },
  { label: "Settings", Icon: Settings },
];
const sideActions = [
  { label: "Send money", Icon: ArrowUpRight },
  { label: "Scan QR", Icon: QrCode },
  { label: "Request funds", Icon: FileText },
  { label: "Pay bills", Icon: ReceiptText },
];
const homeActions = [
  { label: "Send money", text: "To a phone number or account", Icon: ArrowUpRight, accent: true },
  { label: "Scan QR", text: "Pay a shop or website", Icon: QrCode },
  { label: "Request funds", text: "Ask for test credits", Icon: FileText },
  { label: "Pay bills", text: "Power, internet, phone", Icon: ReceiptText },
  { label: "Your cards", text: "Freeze and limits", Icon: CreditCard },
];

export default function DashboardScreen() {
  const [hideBalance, setHideBalance] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const moneyIn = transactions.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const moneyOut = transactions.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
  const spendPercent = Math.min(100, Math.round((user.monthlySpend / monthlyCap) * 100));
  const name = `${user.firstName} ${user.lastName}`;

  return (
    <div style={S.root}>
      {/* ---------- DesktopSidebar ---------- */}
      <aside style={S.sidebar}>
        <div style={S.brandRow}>
          <div style={S.logo}>रु</div>
          <span style={S.brandName}>
            RATO <span style={{ color: "#09090b" }}>PAY</span>
          </span>
        </div>
        <div style={S.group}>
          {navItems.map(({ label, Icon }, i) => (
            <button key={label} style={{ ...S.navItem, ...(i === 0 ? S.navItemActive : null) }}>
              <Icon size={19} color={i === 0 ? "#dc2626" : "#52525b"} />
              <span style={{ ...S.navLabel, ...(i === 0 ? S.navLabelActive : null) }}>{label}</span>
            </button>
          ))}
        </div>
        <div style={S.groupTitle}>QUICK ACTIONS</div>
        <div style={S.group}>
          {sideActions.map(({ label, Icon }) => (
            <button key={label} style={S.navItem}>
              <Icon size={19} color="#52525b" />
              <span style={S.navLabel}>{label}</span>
            </button>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        <div style={S.userBox}>
          <div style={S.avatar}>{user.firstName[0]}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={S.userName}>{name}</div>
            <div style={S.userEmail}>{user.email}</div>
          </div>
        </div>
        <button style={S.signOut} onClick={() => navigate("/login")}>
          <LogOut size={17} color="#71717a" />
          <span style={S.signOutText}>Sign out</span>
        </button>
      </aside>

      {/* ---------- DesktopHome ---------- */}
      <main style={S.main}>
        <div style={S.wrap}>
          <div style={S.header}>
            <div>
              <div style={S.hello}>Good day, {user.firstName}</div>
              <div style={S.helloSub}>Here is what is happening with your wallet.</div>
            </div>
            <div style={S.typePill}>{user.accountType} account</div>
          </div>

          {/* Balance banner */}
          <div style={S.hero}>
            <div style={S.heroRing} />
            <div style={S.heroLeft}>
              <div style={S.balanceLabelRow}>
                <span style={S.balanceLabel}>AVAILABLE BALANCE</span>
                <button onClick={() => setHideBalance(!hideBalance)} style={S.eye} aria-label="Show or hide balance">
                  {hideBalance ? <EyeOff size={14} color="#fff" /> : <Eye size={14} color="#fff" />}
                  <span style={S.eyeText}>{hideBalance ? "Show" : "Hide"}</span>
                </button>
              </div>
              <div style={S.balance}>{hideBalance ? "Rs. ••••••••" : money(user.balance)}</div>
              <button
                onClick={() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                style={S.accountChip}
                aria-label="Copy account number"
              >
                <span style={S.accountLabel}>ACCOUNT</span>
                <span style={S.accountNumber}>{user.accountNumber}</span>
                {copied ? <Check size={14} color="#fff" /> : <Copy size={14} color="rgba(255,255,255,0.8)" />}
                <span style={S.accountCopy}>{copied ? "Copied" : "Copy"}</span>
              </button>
              <div style={S.heroButtons}>
                <button style={S.primaryBtn}>
                  <ArrowUpRight size={17} color="#b91c1c" />
                  <span style={S.primaryBtnText}>Send money</span>
                </button>
                <button style={S.ghostBtn}>
                  <QrCode size={17} color="#fff" />
                  <span style={S.ghostBtnText}>Scan QR</span>
                </button>
              </div>
            </div>
            <div style={S.heroRight}>
              <div style={S.glassTile}>
                <div style={{ ...S.glassIcon, background: "rgba(16,185,129,0.28)" }}><ArrowDownLeft size={16} color="#d1fae5" /></div>
                <div style={S.glassLabel}>Money in</div>
                <div style={S.glassValue}>{hideBalance ? "Rs. ••••" : money(moneyIn)}</div>
              </div>
              <div style={S.glassTile}>
                <div style={{ ...S.glassIcon, background: "rgba(255,255,255,0.2)" }}><ArrowUpRight size={16} color="#fff" /></div>
                <div style={S.glassLabel}>Money out</div>
                <div style={S.glassValue}>{hideBalance ? "Rs. ••••" : money(moneyOut)}</div>
              </div>
            </div>
          </div>

          {/* Quick actions */}
          <div>
            <div style={S.sectionTitle}>Quick actions</div>
            <div style={S.actionGrid}>
              {homeActions.map(({ label, text, Icon, accent }) => (
                <button key={label} style={S.actionTile}>
                  <div style={{ ...S.actionIcon, ...(accent ? { background: "#fee2e2" } : null) }}>
                    <Icon size={19} color={accent ? "#dc2626" : "#27272a"} />
                  </div>
                  <div style={S.actionLabel}>{label}</div>
                  <div style={S.actionText}>{text}</div>
                </button>
              ))}
            </div>
          </div>

          <div style={S.columns}>
            {/* Activity table */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={S.tableHeader}>
                <div style={S.sectionTitle}>Recent activity</div>
                <button style={S.seeAll}>
                  <span style={S.seeAllText}>See all</span>
                  <ArrowRight size={13} color="#dc2626" />
                </button>
              </div>
              <div style={S.table}>
                <div style={S.tr}>
                  <span style={{ ...S.th, ...S.colMain }}>TRANSACTION</span>
                  <span style={{ ...S.th, ...S.colDate }}>DATE</span>
                  <span style={{ ...S.th, ...S.colStatus }}>STATUS</span>
                  <span style={{ ...S.th, ...S.colAmount }}>AMOUNT</span>
                </div>
                {transactions.map((tx) => {
                  const credit = tx.amount > 0;
                  return (
                    <div key={tx.id} style={{ ...S.tr, ...S.trBody }}>
                      <div style={{ ...S.colMain, display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ ...S.txIcon, background: credit ? "#ecfdf5" : "#fef2f2" }}>
                          {credit ? <ArrowDownLeft size={17} color="#059669" /> : <Store size={17} color="#dc2626" />}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={S.txMerchant}>{tx.merchant}</div>
                          <div style={S.txCategory}>{tx.category}</div>
                        </div>
                      </div>
                      <span style={{ ...S.cell, ...S.colDate }}>{tx.date}</span>
                      <div style={S.colStatus}><span style={S.statusPill}>Cleared</span></div>
                      <span style={{ ...S.amount, ...S.colAmount, color: credit ? "#059669" : "#09090b" }}>
                        {credit ? "+" : "-"}{money(Math.abs(tx.amount))}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Debit card + monthly limit */}
            <div style={{ width: 360, flexShrink: 0 }}>
              <div style={S.sectionTitle}>Your debit card</div>
              <div style={S.titaniumCard}>
                <div style={S.cardTopRow}>
                  <span style={S.cardBrandText}>RATO <span style={{ color: "#fff" }}>PAY</span></span>
                  <span style={S.titaniumBadge}>TITANIUM</span>
                </div>
                <div style={{ margin: "14px 0" }}>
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
                    <span style={S.cardNumberText}>{"•••• •••• •••• "}{card.last4}</span>
                    <button onClick={() => setShowDetails(true)} style={{ padding: 4, display: "flex" }} aria-label="Show card details">
                      <Info size={18} color="#fca5a5" />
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
                    <div style={S.cardMetaValue}>{card.expiry}</div>
                  </div>
                </div>
              </div>

              <div style={S.limitCard}>
                <div style={S.limitHeader}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
                    <div style={S.pieIconCircle}><PieChart size={16} color="#dc2626" /></div>
                    <div>
                      <div style={S.limitTitle}>Monthly Velocity Limit</div>
                      <div style={S.limitSubtitle}>
                        Rs. {user.monthlySpend.toLocaleString("en-IN", { minimumFractionDigits: 2 })} spent of Rs.{" "}
                        {monthlyCap.toLocaleString("en-IN", { minimumFractionDigits: 2 })} cap
                      </div>
                    </div>
                  </div>
                  <span style={S.percentBadge}>{spendPercent}%</span>
                </div>
                <div style={S.progressBarTrack}>
                  <div style={{ height: "100%", width: `${spendPercent}%`, background: "#dc2626", borderRadius: 4 }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <Lock size={14} color="#dc2626" />
                    <span style={{ fontSize: 11, color: "#71717a" }}>Auto-resets in 12 days</span>
                  </div>
                  <button style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <Sliders size={12} color="#dc2626" />
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#dc2626" }}>Configure Limit</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {showDetails && <CardDetailsSheet onClose={() => setShowDetails(false)} />}
    </div>
  );
}

const S: Record<string, CSSProperties> = {
  root: { display: "flex", minHeight: "100vh", background: "#f4f5f8", color: "#09090b" },

  // DesktopSidebar
  sidebar: { width: 264, flexShrink: 0, background: "#fff", borderRight: "1px solid #e5e7eb", padding: "24px 16px 20px", display: "flex", flexDirection: "column", position: "sticky", top: 0, height: "100vh" },
  brandRow: { display: "flex", alignItems: "center", gap: 10, padding: "0 8px", marginBottom: 28 },
  logo: { width: 38, height: 38, borderRadius: 11, background: "#dc2626", color: "#fff", fontSize: 19, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" },
  brandName: { fontSize: 18, fontWeight: 800, color: "#dc2626", letterSpacing: 1 },
  group: { display: "flex", flexDirection: "column", gap: 2 },
  groupTitle: { fontSize: 11, fontWeight: 700, color: "#a1a1aa", letterSpacing: 0.9, padding: "0 10px", marginTop: 26, marginBottom: 8 },
  navItem: { display: "flex", alignItems: "center", gap: 12, padding: "11px 12px", borderRadius: 12, textAlign: "left" },
  navItemActive: { background: "#fef2f2" },
  navLabel: { fontSize: 14, fontWeight: 600, color: "#3f3f46" },
  navLabelActive: { color: "#dc2626", fontWeight: 700 },
  userBox: { display: "flex", alignItems: "center", gap: 10, padding: 10, borderRadius: 14, background: "#f9f9fb", border: "1px solid #e5e7eb" },
  avatar: { width: 36, height: 36, borderRadius: 18, background: "#fee2e2", color: "#dc2626", fontWeight: 800, fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center" },
  userName: { fontSize: 13, fontWeight: 700, color: "#09090b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  userEmail: { fontSize: 11, color: "#71717a", marginTop: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  signOut: { display: "flex", alignItems: "center", gap: 10, padding: "11px 12px", marginTop: 6 },
  signOutText: { fontSize: 13, fontWeight: 600, color: "#71717a" },

  // DesktopHome (contentHome: max 1180, padding 24)
  main: { flex: 1, minWidth: 0 },
  wrap: { width: "100%", maxWidth: 1180, margin: "0 auto", padding: "28px 40px 48px", display: "flex", flexDirection: "column", gap: 22 },
  header: { display: "flex", justifyContent: "space-between", alignItems: "flex-end" },
  hello: { fontSize: 28, fontWeight: 800, color: "#09090b", letterSpacing: -0.6 },
  helloSub: { fontSize: 14, color: "#71717a", marginTop: 4 },
  typePill: { background: "#fee2e2", borderRadius: 999, padding: "6px 12px", color: "#b91c1c", fontSize: 12, fontWeight: 700 },

  hero: { position: "relative", display: "flex", gap: 24, borderRadius: 26, padding: 32, overflow: "hidden", backgroundColor: "#7f1219", backgroundImage: HERO_BACKGROUND, boxShadow: "0 18px 36px rgba(127,29,29,0.28)" },
  heroRing: { position: "absolute", width: 420, height: 420, borderRadius: 999, border: "1px solid rgba(255,255,255,0.13)", right: -130, top: -190 },
  heroLeft: { flex: 1.5, display: "flex", flexDirection: "column", gap: 14, position: "relative" },
  balanceLabelRow: { display: "flex", alignItems: "center", gap: 12 },
  balanceLabel: { color: "rgba(255,255,255,0.72)", fontSize: 12, fontWeight: 700, letterSpacing: 1.2 },
  eye: { display: "flex", alignItems: "center", gap: 5, background: "rgba(255,255,255,0.16)", borderRadius: 8, padding: "5px 9px" },
  eyeText: { color: "#fff", fontSize: 11, fontWeight: 700 },
  balance: { color: "#fff", fontSize: 48, fontWeight: 800, letterSpacing: -1.4, lineHeight: 1.15 },
  accountChip: { alignSelf: "flex-start", display: "flex", alignItems: "center", gap: 10, background: "rgba(255,255,255,0.14)", borderRadius: 12, padding: "9px 14px", border: "1px solid rgba(255,255,255,0.18)" },
  accountLabel: { color: "rgba(255,255,255,0.6)", fontSize: 10, fontWeight: 700, letterSpacing: 1 },
  accountNumber: { color: "#fff", fontSize: 14, fontWeight: 700, letterSpacing: 0.8 },
  accountCopy: { color: "rgba(255,255,255,0.8)", fontSize: 12, fontWeight: 600 },
  heroButtons: { display: "flex", gap: 12, marginTop: 6 },
  primaryBtn: { display: "flex", alignItems: "center", gap: 8, background: "#fff", borderRadius: 12, padding: "13px 20px" },
  primaryBtnText: { color: "#b91c1c", fontWeight: 800, fontSize: 14 },
  ghostBtn: { display: "flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.16)", borderRadius: 12, padding: "13px 20px", border: "1px solid rgba(255,255,255,0.28)" },
  ghostBtnText: { color: "#fff", fontWeight: 700, fontSize: 14 },
  heroRight: { flex: 1, display: "flex", flexDirection: "column", gap: 14, justifyContent: "center", position: "relative" },
  glassTile: { background: "rgba(255,255,255,0.13)", borderRadius: 18, padding: 18, border: "1px solid rgba(255,255,255,0.2)" },
  glassIcon: { width: 32, height: 32, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 10 },
  glassLabel: { color: "rgba(255,255,255,0.72)", fontSize: 12.5, fontWeight: 600 },
  glassValue: { color: "#fff", fontSize: 22, fontWeight: 800, marginTop: 3, letterSpacing: -0.4 },

  sectionTitle: { fontSize: 16, fontWeight: 800, color: "#09090b", marginBottom: 12 },
  actionGrid: { display: "flex", flexWrap: "wrap", gap: 12 },
  actionTile: { flexGrow: 1, flexBasis: 150, background: "#fff", borderRadius: 16, border: "1px solid #e5e7eb", padding: 16, textAlign: "left" },
  actionIcon: { width: 38, height: 38, borderRadius: 11, background: "#f4f4f5", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12 },
  actionLabel: { fontSize: 14, fontWeight: 700, color: "#09090b" },
  actionText: { fontSize: 12, color: "#71717a", marginTop: 3, lineHeight: "17px" },

  columns: { display: "flex", alignItems: "flex-start", gap: 24 },
  tableHeader: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  seeAll: { display: "flex", alignItems: "center", gap: 4, marginBottom: 12 },
  seeAllText: { color: "#dc2626", fontWeight: 700, fontSize: 13 },
  table: { background: "#fff", borderRadius: 18, border: "1px solid #e5e7eb", overflow: "hidden" },
  tr: { display: "flex", alignItems: "center", padding: "12px 20px", gap: 12 },
  trBody: { borderTop: "1px solid #f4f4f5", paddingTop: 14, paddingBottom: 14 },
  th: { fontSize: 10.5, fontWeight: 700, color: "#a1a1aa", letterSpacing: 0.9 },
  colMain: { flex: 2.2, minWidth: 0 },
  colDate: { flex: 1.1 },
  colStatus: { flex: 0.9 },
  colAmount: { flex: 1.5, minWidth: 118, textAlign: "right" },
  cell: { fontSize: 13, color: "#52525b", whiteSpace: "nowrap" },
  txIcon: { width: 38, height: 38, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  txMerchant: { fontSize: 14, fontWeight: 700, color: "#09090b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  txCategory: { fontSize: 12, color: "#71717a", marginTop: 2 },
  statusPill: { display: "inline-block", background: "#ecfdf5", borderRadius: 999, padding: "4px 10px", color: "#047857", fontSize: 11.5, fontWeight: 700 },
  amount: { fontSize: 14, fontWeight: 800, whiteSpace: "nowrap" },

  // renderTitaniumCard()
  titaniumCard: { borderRadius: 20, padding: 20, border: "1px solid #27272a", background: CARD_BACKGROUND, boxShadow: "0 8px 16px rgba(0,0,0,0.35)" },
  cardTopRow: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  cardBrandText: { fontSize: 14, fontWeight: 900, color: "#dc2626", letterSpacing: 2 },
  titaniumBadge: { background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)", padding: "2px 8px", borderRadius: 4, color: "#d4d4d8", fontSize: 10, fontWeight: 700, letterSpacing: 1.5 },
  balanceHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  cardBalanceLabel: { fontSize: 10, fontWeight: 700, color: "#a1a1aa", letterSpacing: 1.5 },
  eyeToggleBtn: { display: "flex", alignItems: "center", gap: 4, background: "rgba(24,24,27,0.9)", border: "1px solid rgba(63,63,70,0.7)", padding: "3px 8px", borderRadius: 6 },
  eyeToggleText: { color: "#d4d4d8", fontSize: 11, fontWeight: 600 },
  balanceText: { fontSize: 28, fontWeight: 700, color: "#fff", letterSpacing: -0.5 },
  chipRow: { display: "flex", alignItems: "center", gap: 12, margin: "8px 0" },
  chipFrame: { width: 44, height: 32, borderRadius: 6, background: "#9ca3af", padding: 2, flexShrink: 0 },
  chipInner: { width: "100%", height: "100%", background: "rgba(24,24,27,0.5)", borderRadius: 3, display: "flex", flexWrap: "wrap", gap: 2, padding: 2 },
  chipPad: { width: "30%", height: "42%", background: "rgba(255,255,255,0.7)", borderRadius: 1 },
  cardNumberText: { color: "#e4e4e7", fontSize: 14, fontWeight: 700, letterSpacing: 2 },
  cardFooter: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", paddingTop: 12, borderTop: "1px solid rgba(63,63,70,0.8)", marginTop: 4 },
  cardMetaLabel: { fontSize: 10, fontWeight: 600, color: "#a1a1aa", letterSpacing: 0.5, marginBottom: 2 },
  cardMetaValue: { fontSize: 12, fontWeight: 700, color: "#fff" },

  // homeLimit
  limitCard: { marginTop: 16, background: "#fff", borderRadius: 16, border: "1px solid #e5e7eb", padding: 16, boxShadow: "0 1px 2px rgba(0,0,0,0.04)" },
  limitHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  pieIconCircle: { width: 32, height: 32, borderRadius: 16, background: "#fef2f2", border: "1px solid #fee2e2", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  limitTitle: { fontSize: 13, fontWeight: 700, color: "#09090b" },
  limitSubtitle: { fontSize: 11, color: "#71717a", marginTop: 1 },
  percentBadge: { background: "#f4f4f5", padding: "2px 8px", borderRadius: 6, fontSize: 11, fontWeight: 700, color: "#09090b" },
  progressBarTrack: { height: 8, background: "#f4f4f5", borderRadius: 4, overflow: "hidden", border: "1px solid #e5e7eb", marginBottom: 10 },
};
