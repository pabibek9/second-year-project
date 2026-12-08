import { useEffect, useState, type CSSProperties } from "react";
import { CreditCard, Eye, Lock, X } from "lucide-react";

// auto-hide card details after 30s
const VISIBLE_SECONDS = 30;

type Phase = "checking" | "shown";

export default function CardDetailsSheet({
  holderName = "CARDHOLDER",
  cardNumber = "9100 0000 0000 0000",
  expiry = "12/30",
  onClose,
}: {
  holderName?: string;
  cardNumber?: string;
  expiry?: string;
  onClose: () => void;
}) {
  const safeNumber = String(cardNumber || "9100 0000 0000 0000");
  const cvc = safeNumber.replace(/\s+/g, "").slice(-3) || "000";
  const [phase, setPhase] = useState<Phase>("checking");
  const [secondsLeft, setSecondsLeft] = useState(VISIBLE_SECONDS);

  useEffect(() => {
    if (phase !== "shown") return;
    if (secondsLeft <= 0) return onClose();
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, secondsLeft, onClose]);

  return (
    <div style={S.overlay} onClick={onClose} role="dialog" aria-modal="true">
      <div style={S.sheet} onClick={(e) => e.stopPropagation()}>
        <div style={S.header}>
          <div style={S.headerLeft}>
            <CreditCard size={18} color="#09090b" />
            <span style={S.title}>Card details</span>
          </div>
          <button onClick={onClose} style={S.closeBtn} aria-label="Close">
            <X size={20} color="#9ca3af" />
          </button>
        </div>

        {phase === "shown" ? (
          <div>
            <div style={S.face}>
              <span style={S.brand}>
                RATO <span style={{ color: "#fff" }}>PAY</span>
              </span>
              <span style={S.number}>{safeNumber}</span>
              <div style={S.row}>
                <div>
                  <div style={S.label}>EXPIRES</div>
                  <div style={S.value}>{expiry}</div>
                </div>
                <div>
                  <div style={S.label}>CVC</div>
                  <div style={S.value}>{cvc}</div>
                </div>
                <div style={{ flex: 1, textAlign: "right", minWidth: 0 }}>
                  <div style={S.label}>NAME</div>
                  <div style={{ ...S.value, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {holderName}
                  </div>
                </div>
              </div>
            </div>
            <div style={S.timerRow}>
              <Lock size={14} color="#6b7280" />
              <span style={S.timerText}>Hides in {secondsLeft}s</span>
            </div>
          </div>
        ) : (
          <button style={S.center} onClick={() => setPhase("shown")}>
            <Eye size={30} color="#09090b" />
            <span style={S.waitText}>Tap to view card</span>
          </button>
        )}
      </div>
    </div>
  );
}

const S: Record<string, CSSProperties> = {
  overlay: { position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 },
  sheet: { width: "100%", maxWidth: 520, background: "#fff", borderRadius: 24, padding: "20px 20px 32px", minHeight: 280, boxShadow: "0 24px 70px rgba(15,23,42,0.28)" },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  headerLeft: { display: "flex", alignItems: "center", gap: 8 },
  title: { fontSize: 17, fontWeight: 800, color: "#111827" },
  closeBtn: { width: 32, height: 32, borderRadius: 16, background: "#f3f4f6", display: "flex", alignItems: "center", justifyContent: "center" },
  face: { borderRadius: 18, padding: 20, display: "flex", flexDirection: "column", gap: 18, background: "linear-gradient(135deg, #180507 0%, #3f090d 33%, #7f1219 66%, #0d0d0f 100%)" },
  brand: { color: "#fca5a5", fontSize: 15, fontWeight: 900, letterSpacing: 2 },
  number: { color: "#fff", fontSize: 22, fontWeight: 700, letterSpacing: 2, fontVariantNumeric: "tabular-nums" },
  row: { display: "flex", alignItems: "flex-end", gap: 24 },
  label: { color: "#d4d4d8", fontSize: 9, fontWeight: 700, letterSpacing: 1.2, marginBottom: 3 },
  value: { color: "#fff", fontSize: 15, fontWeight: 700, letterSpacing: 1 },
  timerRow: { display: "flex", alignItems: "center", gap: 6, marginTop: 14 },
  timerText: { color: "#6b7280", fontSize: 12, fontWeight: 600 },
  hint: { color: "#6b7280", fontSize: 12, lineHeight: "18px", marginTop: 8 },
  center: { width: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "36px 0", gap: 14 },
  waitText: { color: "#374151", fontSize: 14, fontWeight: 600, textAlign: "center" },
  tapHint: { color: "#9ca3af", fontSize: 11 },
};
