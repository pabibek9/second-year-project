import { useState, type CSSProperties } from "react";
import { ArrowUpRight, CheckCircle2, Search, X } from "lucide-react";
import { lookupRecipient, sendMoney, type WalletTx, type WalletUser } from "../api";

export default function SendMoneyModal({
  balance,
  onClose,
  onSuccess,
}: {
  balance: number;
  onClose: () => void;
  onSuccess: (user: WalletUser, transactions: WalletTx[], message: string) => void;
}) {
  const [recipient, setRecipient] = useState("");
  const [verified, setVerified] = useState<{ name: string; email: string; accountNumber: string } | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);

  const handleLookup = async () => {
    setError("");
    setVerified(null);
    if (!recipient.trim()) return setError("Enter a recipient email or account number first");
    setChecking(true);
    try {
      const data = await lookupRecipient(recipient.trim());
      setVerified(data.recipient);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not find recipient");
    } finally {
      setChecking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const num = Number(amount);
    if (!recipient.trim()) return setError("Please enter a recipient email or account number");
    if (!Number.isFinite(num) || num <= 0) return setError("Please enter a valid amount");
    if (num > balance) return setError("Amount exceeds your available balance");

    setSending(true);
    try {
      const res = await sendMoney({ recipient: recipient.trim(), amount: num, note: note.trim() });
      onSuccess(res.user, res.transactions, `Sent Rs. ${res.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })} to ${res.sentTo}`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transfer failed");
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={S.backdrop} onClick={onClose}>
      <div style={S.modal} onClick={(e) => e.stopPropagation()}>
        <div style={S.header}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={S.iconCircle}><ArrowUpRight size={18} color="#dc2626" /></div>
            <div>
              <h3 style={S.title}>Send money</h3>
              <p style={S.subtitle}>
                Available: Rs. {balance.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} style={S.closeBtn} aria-label="Close">
            <X size={18} color="#52525b" />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {error && <div style={S.errorBox}>{error}</div>}

          <div>
            <label htmlFor="sm-recipient" style={S.label}>Recipient email or account number</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                id="sm-recipient"
                style={{ ...S.input, flex: 1 }}
                placeholder="Email or account number"
                value={recipient}
                onChange={(e) => {
                  setRecipient(e.target.value);
                  setVerified(null);
                }}
              />
              <button type="button" onClick={handleLookup} disabled={checking} style={S.checkBtn}>
                <Search size={14} />
                <span>{checking ? "..." : "Check"}</span>
              </button>
            </div>
            {verified && (
              <div style={S.verifiedBox}>
                <CheckCircle2 size={15} color="#059669" />
                <span><strong>{verified.name}</strong> ({verified.accountNumber})</span>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="sm-amount" style={S.label}>Amount (Rs.)</label>
            <input
              id="sm-amount"
              type="number"
              step="0.01"
              min="1"
              style={S.input}
              placeholder="500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="sm-note" style={S.label}>Note (optional)</label>
            <input
              id="sm-note"
              style={S.input}
              placeholder="Lunch, rent, books..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div style={S.actions}>
            <button type="button" onClick={onClose} style={S.cancelBtn}>Cancel</button>
            <button type="submit" disabled={sending} style={S.submitBtn}>
              {sending ? "Sending..." : "Send money"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const S: Record<string, CSSProperties> = {
  backdrop: { position: "fixed", inset: 0, background: "rgba(9,9,11,0.52)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, zIndex: 50 },
  modal: { width: "100%", maxWidth: 440, background: "#fff", borderRadius: 20, padding: 24, boxShadow: "0 24px 48px rgba(0,0,0,0.22)", border: "1px solid #e5e7eb" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 },
  iconCircle: { width: 38, height: 38, borderRadius: 12, background: "#fef2f2", border: "1px solid #fee2e2", display: "flex", alignItems: "center", justifyContent: "center" },
  title: { margin: 0, fontSize: 17, fontWeight: 800, color: "#09090b" },
  subtitle: { margin: "2px 0 0", fontSize: 12.5, color: "#71717a" },
  closeBtn: { width: 32, height: 32, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", background: "#f4f4f5" },
  errorBox: { background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: "10px 12px", color: "#dc2626", fontSize: 13, fontWeight: 600 },
  label: { display: "block", fontSize: 13, fontWeight: 600, color: "#09090b", marginBottom: 6 },
  input: { width: "100%", height: 42, padding: "0 12px", borderRadius: 10, border: "1px solid #e4e4e7", background: "#fafafa", color: "#09090b", fontSize: 14 },
  checkBtn: { display: "flex", alignItems: "center", gap: 6, padding: "0 14px", height: 42, borderRadius: 10, border: "1px solid #e4e4e7", background: "#fff", fontSize: 13, fontWeight: 700, color: "#27272a" },
  verifiedBox: { display: "flex", alignItems: "center", gap: 7, marginTop: 8, padding: "8px 10px", borderRadius: 8, background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", fontSize: 12.5 },
  actions: { display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 },
  cancelBtn: { height: 42, padding: "0 16px", borderRadius: 10, background: "#f4f4f5", color: "#27272a", fontSize: 13.5, fontWeight: 700 },
  submitBtn: { height: 42, padding: "0 20px", borderRadius: 10, background: "#dc2626", color: "#fff", fontSize: 13.5, fontWeight: 700 },
};
