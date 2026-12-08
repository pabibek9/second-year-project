import { useState, type CSSProperties } from "react";
import { ArrowUpRight, Eye, EyeOff, Lock, QrCode, Shield, ShieldCheck } from "lucide-react";
import { loginAccount, registerAccount } from "../api";

const BRAND_BACKGROUND =
  "radial-gradient(640px 480px at 12% 8%, rgba(251,113,133,0.55), transparent 62%)," +
  "radial-gradient(560px 560px at 92% 92%, rgba(251,146,60,0.42), transparent 60%)," +
  "radial-gradient(420px 420px at 70% 30%, rgba(255,255,255,0.10), transparent 70%)," +
  "linear-gradient(148deg, #2a0509 0%, #6b0f18 24%, #b91c1c 58%, #ef4444 100%)";
const CARD_BACKGROUND = "linear-gradient(135deg, #180507 0%, #4a0a10 45%, #9f1d28 100%)";

const features = [
  { Icon: ArrowUpRight, title: "Send money", text: "to anyone by email or account ID" },
  { Icon: QrCode, title: "Scan and pay", text: "a shop QR, or approve a website payment" },
  { Icon: ShieldCheck, title: "Pay online", text: "with your Rato Pay debit card" },
];

export default function SignInScreen({ onEnter }: { onEnter: () => void }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const switchMode = (next: "signin" | "signup") => {
    setMode(next);
    setErrorMsg("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (mode === "signup" && (!firstName.trim() || !lastName.trim())) {
      return setErrorMsg("Please enter your first and last name");
    }
    if (!email.trim() || !email.includes("@")) {
      return setErrorMsg("Please enter a valid email address");
    }
    if (password.length < 6) {
      return setErrorMsg("Password must be at least 6 characters");
    }

    setLoading(true);
    try {
      if (mode === "signin") {
        await loginAccount(email.trim(), password);
      } else {
        await registerAccount({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          password,
        });
      }
      onEnter();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={S.page}>
      <section className="wide-only" style={S.brandPanel}>
        <div style={{ ...S.ring, width: 560, height: 560, right: -190, top: -170 }} />
        <div style={{ ...S.ring, width: 360, height: 360, right: -80, top: -70, borderColor: "rgba(255,255,255,0.10)" }} />

        <div style={S.brandTop}>
          <div style={S.logo}>रु</div>
          <span style={S.brandName}>Rato Pay</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18, position: "relative" }}>
          <h1 style={S.headline}>Your wallet and debit card, now on the web.</h1>
          <p style={S.subhead}>
            Send money, pay bills and approve website payments from any browser, with the same account you use on your phone.
          </p>

          <div style={S.cardStage}>
            <div style={S.sampleCard}>
              <div style={S.sampleTop}>
                <span style={S.sampleBrand}>RATO <span style={{ color: "#fff" }}>PAY</span></span>
                <span style={S.samplePill}>TITANIUM</span>
              </div>
              <div style={S.sampleChip} />
              <div style={S.sampleNumber}>{"••••\u00A0\u00A0••••\u00A0\u00A0••••\u00A0\u00A02026"}</div>
              <div style={S.sampleBottom}>
                <div>
                  <div style={S.sampleLabel}>CARDHOLDER</div>
                  <div style={S.sampleValue}>YOUR NAME</div>
                </div>
                <div>
                  <div style={S.sampleLabel}>EXPIRES</div>
                  <div style={S.sampleValue}>12/30</div>
                </div>
              </div>
            </div>
            <div style={S.glass}>Sample card</div>
          </div>
        </div>

        <div style={{ position: "relative" }}>
          <div style={S.featureRow}>
            {features.map(({ Icon, title, text }) => (
              <div key={title} style={S.feature}>
                <div style={S.featureIcon}><Icon size={17} color="#fff" /></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={S.featureTitle}>{title}</div>
                  <div style={S.featureSub}>{text}</div>
                </div>
              </div>
            ))}
          </div>
          <p style={S.note}>A sandbox for learning how payments work. The money is not real.</p>
        </div>
      </section>

      <section style={S.formPanel}>
        <form onSubmit={submit} style={S.form} noValidate>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
            <div style={S.iconBox}><Shield size={28} color="#dc2626" strokeWidth={2.2} /></div>
          </div>

          <div style={{ textAlign: "center", marginBottom: 24 }}>
            <h2 style={S.heading}>{mode === "signin" ? "Welcome back" : "Create your account"}</h2>
            <p style={S.subheading}>
              {mode === "signin"
                ? "Sign in to access your Rato Pay account"
                : "Open a local RatoPay sandbox wallet"}
            </p>
          </div>

          <div style={S.tabContainer}>
            <button
              type="button"
              onClick={() => switchMode("signin")}
              style={{
                ...S.tab,
                borderBottom: mode === "signin" ? "2px solid #dc2626" : "2px solid transparent",
                color: mode === "signin" ? "#dc2626" : "#64748b",
                fontWeight: mode === "signin" ? 700 : 500,
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => switchMode("signup")}
              style={{
                ...S.tab,
                borderBottom: mode === "signup" ? "2px solid #dc2626" : "2px solid transparent",
                color: mode === "signup" ? "#dc2626" : "#64748b",
                fontWeight: mode === "signup" ? 700 : 500,
              }}
            >
              Create account
            </button>
          </div>

          {errorMsg && <div style={S.errorBox}>{errorMsg}</div>}

          {mode === "signup" && (
            <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
              <div style={{ flex: 1 }}>
                <label htmlFor="rp-fn" style={S.fieldLabel}>First name</label>
                <input id="rp-fn" style={S.input} placeholder="Bibek" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              </div>
              <div style={{ flex: 1 }}>
                <label htmlFor="rp-ln" style={S.fieldLabel}>Last name</label>
                <input id="rp-ln" style={S.input} placeholder="Parajuli" value={lastName} onChange={(e) => setLastName(e.target.value)} />
              </div>
            </div>
          )}

          <div style={{ marginBottom: 16 }}>
            <label htmlFor="rp-id" style={S.fieldLabel}>Email</label>
            <input
              id="rp-id"
              type="email"
              style={S.input}
              placeholder="bibek@ratopay.pay"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>

          <div style={{ marginBottom: 16 }}>
            <div style={S.labelRow}>
              <label htmlFor="rp-pw" style={{ ...S.fieldLabel, marginBottom: 0 }}>Password</label>
            </div>
            <div style={S.passwordWrapper}>
              <input
                id="rp-pw"
                style={S.passwordInput}
                placeholder={mode === "signin" ? "Enter your password" : "At least 6 characters"}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
              />
              <button type="button" style={S.eyeBtn} onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? <EyeOff size={20} color="#dc2626" /> : <Eye size={20} color="#64748b" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} style={S.primaryBtn}>
            {loading ? "Please wait..." : mode === "signin" ? "Sign in with Password" : "Create Account"}
          </button>

          <div style={S.footerRow}>
            <span style={{ fontSize: 13, color: "#64748b" }}>
              {mode === "signin" ? "Don't have an account?" : "Already have an account?"}
            </span>
            <button type="button" style={S.signUpLink} onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}>
              &nbsp;{mode === "signin" ? "Create account" : "Sign in"}
            </button>
          </div>

          <div style={S.trustNote}>
            <Lock size={14} color="#94a3b8" />
            <span style={{ fontSize: 11, color: "#64748b" }}>Rato Pay Sandbox</span>
          </div>
        </form>
      </section>
    </div>
  );
}

const S: Record<string, CSSProperties> = {
  page: { display: "flex", minHeight: "100vh", background: "#fff" },
  brandPanel: { flex: 1.15, position: "relative", padding: "44px 56px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 32, overflow: "hidden", backgroundColor: "#7f1219", backgroundImage: BRAND_BACKGROUND },
  ring: { position: "absolute", borderRadius: 999, border: "1px solid rgba(255,255,255,0.14)" },
  brandTop: { display: "flex", alignItems: "center", gap: 12, position: "relative" },
  logo: { width: 44, height: 44, borderRadius: 13, background: "rgba(255,255,255,0.18)", border: "1px solid rgba(255,255,255,0.25)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 22, fontWeight: 800 },
  brandName: { color: "#fff", fontSize: 22, fontWeight: 800, letterSpacing: 0.3 },
  headline: { color: "#fff", fontSize: 46, fontWeight: 800, lineHeight: "52px", letterSpacing: -1.2, maxWidth: 560, margin: 0 },
  subhead: { color: "rgba(255,255,255,0.78)", fontSize: 17, lineHeight: "26px", maxWidth: 500 },
  cardStage: { position: "relative", marginTop: 18, height: 230, display: "flex", alignItems: "center" },
  sampleCard: { width: 370, height: 220, borderRadius: 22, padding: 22, display: "flex", flexDirection: "column", justifyContent: "space-between", border: "1px solid rgba(255,255,255,0.16)", backgroundColor: "#4a0a10", backgroundImage: CARD_BACKGROUND, boxShadow: "0 24px 40px rgba(0,0,0,0.45)", transform: "rotate(-5deg)" },
  sampleTop: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  sampleBrand: { color: "#fca5a5", fontWeight: 800, letterSpacing: 1.4, fontSize: 14 },
  samplePill: { background: "rgba(255,255,255,0.14)", borderRadius: 6, padding: "3px 8px", color: "#fff", fontSize: 10, fontWeight: 700, letterSpacing: 1 },
  sampleChip: { width: 42, height: 32, borderRadius: 7, background: "rgba(255,255,255,0.28)", border: "1px solid rgba(255,255,255,0.35)" },
  sampleNumber: { color: "#fff", fontSize: 20, fontWeight: 700, letterSpacing: 2 },
  sampleBottom: { display: "flex", justifyContent: "space-between" },
  sampleLabel: { color: "rgba(255,255,255,0.55)", fontSize: 9, fontWeight: 700, letterSpacing: 1 },
  sampleValue: { color: "#fff", fontSize: 13, fontWeight: 700, marginTop: 2 },
  glass: { position: "absolute", left: 330, bottom: 18, background: "rgba(255,255,255,0.16)", borderRadius: 999, border: "1px solid rgba(255,255,255,0.28)", padding: "7px 14px", color: "#fff", fontSize: 12, fontWeight: 700, backdropFilter: "blur(6px)" },
  featureRow: { display: "flex", gap: 22 },
  feature: { flex: 1, display: "flex", gap: 12, alignItems: "flex-start" },
  featureIcon: { width: 36, height: 36, borderRadius: 11, background: "rgba(255,255,255,0.16)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  featureTitle: { color: "#fff", fontSize: 14, fontWeight: 700 },
  featureSub: { color: "rgba(255,255,255,0.7)", fontSize: 12.5, lineHeight: "18px", marginTop: 2 },
  note: { color: "rgba(255,255,255,0.55)", fontSize: 12.5, marginTop: 24 },
  formPanel: { flex: 1, minWidth: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "#fff", padding: "0 32px" },
  form: { width: "100%", maxWidth: 500, padding: "48px 24px 28px" },
  iconBox: { width: 48, height: 48, borderRadius: 12, background: "#fef2f2", border: "1px solid #fee2e2", display: "flex", alignItems: "center", justifyContent: "center" },
  heading: { fontSize: 26, fontWeight: 700, color: "#0a0a0c", letterSpacing: -0.5, margin: 0 },
  subheading: { fontSize: 14, color: "#64748b", marginTop: 6 },
  tabContainer: { display: "flex", borderBottom: "1px solid #e4e4e7", marginBottom: 24 },
  tab: { flex: 1, paddingBottom: 12, fontSize: 14, textAlign: "center", marginBottom: -1, borderBottom: "2px solid transparent" },
  errorBox: { background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: 10, marginBottom: 16, color: "#dc2626", fontSize: 13, fontWeight: 600, textAlign: "center" },
  fieldLabel: { display: "block", fontSize: 13, fontWeight: 600, color: "#09090b", marginBottom: 6 },
  labelRow: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  input: { width: "100%", height: 44, padding: "0 14px", borderRadius: 8, border: "1px solid #e4e4e7", background: "#fafafa", color: "#09090b", fontSize: 14 },
  passwordWrapper: { display: "flex", alignItems: "center", border: "1px solid #e4e4e7", background: "#fafafa", borderRadius: 8 },
  passwordInput: { flex: 1, height: 44, padding: "0 14px", color: "#09090b", fontSize: 14, border: 0, background: "transparent" },
  eyeBtn: { padding: "10px 12px", display: "flex" },
  primaryBtn: { width: "100%", height: 48, background: "#dc2626", borderRadius: 8, marginTop: 8, color: "#fff", fontSize: 14, fontWeight: 700, boxShadow: "0 2px 4px rgba(220,38,38,0.2)" },
  footerRow: { display: "flex", justifyContent: "center", alignItems: "center", marginTop: 20 },
  signUpLink: { fontSize: 13, fontWeight: 600, color: "#dc2626" },
  trustNote: { display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 24 },
};
