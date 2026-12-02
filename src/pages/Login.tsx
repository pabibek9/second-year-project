import { useState, type CSSProperties } from "react";
import { ArrowRight, Lock, Mail } from "lucide-react";

/*
 * Pure UI copy of das/src/routes/login.tsx (the developer dashboard sign-in), with the colours from
 * das/src/styles.css: primary #176B45, primary-dark #0F5135, background #FAFBF7. No Firebase.
 */

const SLOGAN_NE = "सिक्दै, सिकाउँदै अनि अगाडि बढ्दै";
const SLOGAN_EN = "Learning, teaching and moving forward";

const steps = [
  ["1", "Add your website", "Give it a name and get your keys."],
  ["2", "Customers pay on it", "Card, QR or the Rato Pay app."],
  ["3", "Send the money on", "To your own Rato Pay account, in a few taps."],
];

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <div className="das" style={S.page}>
      {/* Left: branding (lg and up, like the real page) */}
      <section className="wide-only" style={S.left}>
        <div className="dhaka" style={{ right: -64, top: -64, width: 288, height: 288, opacity: 0.15 * 0.06 }} />
        <div className="dhaka" style={{ left: -80, bottom: -80, width: 384, height: 384, opacity: 0.1 * 0.06 }} />

        <div style={{ position: "relative" }}>
          <div style={S.pill}>
            <span className="pulse" style={S.dot} />
            <span>DEVELOPER DASHBOARD</span>
          </div>
          <h1 className="display" style={S.title}>RatoPay</h1>
          <p style={S.lead}>Take payments on your website, and send the money to any Rato Pay account.</p>
        </div>

        <ol style={S.steps}>
          {steps.map(([n, title, text]) => (
            <li key={n} style={S.step}>
              <span style={S.stepNum}>{n}</span>
              <div>
                <div style={S.stepTitle}>{title}</div>
                <p style={S.stepText}>{text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div style={{ position: "relative" }}>
          <p className="deva" style={S.sloganNe}>{SLOGAN_NE}</p>
          <p style={S.sloganEn}>{SLOGAN_EN}</p>
        </div>
      </section>

      {/* Right: sign-in form */}
      <section style={S.right}>
        <form style={S.form} onSubmit={(e) => { e.preventDefault(); setBusy(true); setTimeout(() => setBusy(false), 1200); }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="deva" style={S.namaste}>नमस्ते</span>
              <span style={S.badge}>For developers</span>
            </div>
            <h2 className="display" style={S.h2}>Sign in</h2>
            <p style={S.sub}>Sign in to see your websites and payments.</p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={S.field}>
            <label htmlFor="email" style={S.label}>Email</label>
            <div style={{ position: "relative" }}>
              <Mail size={16} color="#6E7A72" style={S.icon} />
              <input id="email" type="email" className="das-input" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>

          <div style={S.field}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <label htmlFor="password" style={S.label}>Password</label>
              <button type="button" style={S.link}>Forgot password?</button>
            </div>
            <div style={{ position: "relative" }}>
              <Lock size={16} color="#6E7A72" style={S.icon} />
              <input id="password" type="password" className="das-input" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          </div>

          <button type="submit" style={S.button}>
            {busy ? "Signing in…" : <>Sign in <ArrowRight size={16} /></>}
          </button>
          </div>

          <div style={{ textAlign: "center", fontSize: 12, color: "#6E7A72" }}>
            New developer? <button type="button" style={S.link}>Create an account</button>
          </div>
        </form>
      </section>
    </div>
  );
}

const S: Record<string, CSSProperties> = {
  page: { display: "flex", minHeight: "100vh", background: "#FAFBF7" },

  left: { position: "relative", width: "50%", padding: 48, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 32, overflow: "hidden", background: "#176B45", color: "#fff" },
  pill: { display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 999, border: "1px solid rgba(255,255,255,0.2)", background: "rgba(255,255,255,0.1)", padding: "4px 14px", fontSize: 12, fontWeight: 600, backdropFilter: "blur(4px)" },
  dot: { width: 8, height: 8, borderRadius: 999, background: "#6ee7b7" },
  title: { marginTop: 32, fontSize: 36, lineHeight: "40px", fontWeight: 700, letterSpacing: "-0.025em", color: "#fff" },
  lead: { marginTop: 12, fontSize: 16, lineHeight: 1.625, color: "rgba(255,255,255,0.8)", maxWidth: 448 },
  steps: { position: "relative", listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 12 },
  step: { display: "flex", alignItems: "flex-start", gap: 12, borderRadius: 16, border: "1px solid rgba(255,255,255,0.15)", background: "rgba(255,255,255,0.1)", padding: 16, backdropFilter: "blur(4px)" },
  stepNum: { display: "flex", width: 24, height: 24, flexShrink: 0, alignItems: "center", justifyContent: "center", borderRadius: 999, background: "#fff", fontSize: 12, fontWeight: 700, color: "#176B45" },
  stepTitle: { fontSize: 14, fontWeight: 600, color: "#fff" },
  stepText: { marginTop: 2, fontSize: 12, color: "rgba(255,255,255,0.8)" },
  sloganNe: { fontSize: 18, fontWeight: 500, color: "#fff" },
  sloganEn: { marginTop: 2, fontSize: 12, color: "rgba(255,255,255,0.7)" },

  right: { flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "48px 64px" },
  form: { width: "100%", maxWidth: 448, margin: "0 auto", display: "flex", flexDirection: "column", gap: 24 },
  namaste: { fontSize: 18, fontWeight: 600, color: "#176B45" },
  badge: { borderRadius: 10, background: "#EAF6EF", padding: "2px 8px", fontSize: 12, fontWeight: 600, color: "#0F5135" },
  h2: { marginTop: 8, fontSize: 30, lineHeight: "36px", fontWeight: 700, letterSpacing: "-0.025em", color: "#18231D" },
  sub: { marginTop: 6, fontSize: 14, color: "#6E7A72" },
  field: { display: "flex", flexDirection: "column", gap: 6 },
  label: { fontSize: 14, fontWeight: 500, color: "#18231D" },
  icon: { position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" },
  link: { fontSize: 12, fontWeight: 600, color: "#176B45" },
  button: { display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", height: 36, borderRadius: 10, background: "#176B45", color: "#fff", fontSize: 14, fontWeight: 500, boxShadow: "0 1px 2px rgba(0,0,0,0.05)" },
};
