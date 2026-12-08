import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ArrowUpRight, CheckCircle2, Search, X } from "lucide-react-native";
import { lookupRecipient, sendMoney, type WalletTx, type WalletUser } from "../api";

export default function SendMoneyModal({
  visible,
  balance,
  onClose,
  onSuccess,
}: {
  visible: boolean;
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

  const resetAndClose = () => {
    setError("");
    setVerified(null);
    setRecipient("");
    setAmount("");
    setNote("");
    onClose();
  };

  const handleLookup = async () => {
    setError("");
    setVerified(null);
    if (!recipient.trim()) return setError("Enter a recipient email or account number");
    setChecking(true);
    try {
      const data = await lookupRecipient(recipient.trim());
      setVerified(data.recipient);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Account not found");
    } finally {
      setChecking(false);
    }
  };

  const handleSubmit = async () => {
    setError("");
    const num = Number(amount);
    if (!recipient.trim()) return setError("Enter a recipient email or account number");
    if (!Number.isFinite(num) || num <= 0) return setError("Enter a valid amount");
    if (num > balance) return setError("Insufficient balance");

    setSending(true);
    try {
      const res = await sendMoney({ recipient: recipient.trim(), amount: num, note: note.trim() });
      onSuccess(
        res.user,
        res.transactions,
        `Sent Rs. ${res.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })} to ${res.sentTo}`
      );
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transfer failed");
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={resetAndClose}>
      <Pressable style={S.overlay} onPress={resetAndClose}>
        <Pressable style={S.modal} onPress={(e) => e.stopPropagation()}>
          <View style={S.header}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={S.iconCircle}>
                <ArrowUpRight size={18} color="#dc2626" />
              </View>
              <View>
                <Text style={S.title}>Send money</Text>
                <Text style={S.subtitle}>
                  Available: Rs. {balance.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Text>
              </View>
            </View>
            <Pressable onPress={resetAndClose} style={S.closeBtn}>
              <X size={18} color="#52525b" />
            </Pressable>
          </View>

          {error ? <Text style={S.errorBox}>{error}</Text> : null}

          <View style={{ gap: 14 }}>
            <View>
              <Text style={S.label}>Recipient email or account</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput
                  style={[S.input, { flex: 1 }]}
                  placeholder="Email or account number"
                  placeholderTextColor="#a1a1aa"
                  autoCapitalize="none"
                  value={recipient}
                  onChangeText={(v) => {
                    setRecipient(v);
                    setVerified(null);
                  }}
                />
                <Pressable onPress={handleLookup} disabled={checking} style={S.checkBtn}>
                  <Search size={14} color="#27272a" />
                  <Text style={S.checkText}>{checking ? "..." : "Check"}</Text>
                </Pressable>
              </View>
              {verified && (
                <View style={S.verifiedBox}>
                  <CheckCircle2 size={15} color="#059669" />
                  <Text style={S.verifiedText}>
                    {verified.name} ({verified.accountNumber})
                  </Text>
                </View>
              )}
            </View>

            <View>
              <Text style={S.label}>Amount (Rs.)</Text>
              <TextInput
                style={S.input}
                placeholder="500"
                placeholderTextColor="#a1a1aa"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />
            </View>

            <View>
              <Text style={S.label}>Note (optional)</Text>
              <TextInput
                style={S.input}
                placeholder="Coffee, books..."
                placeholderTextColor="#a1a1aa"
                value={note}
                onChangeText={setNote}
              />
            </View>

            <View style={S.actions}>
              <Pressable onPress={resetAndClose} style={S.cancelBtn}>
                <Text style={S.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSubmit} disabled={sending} style={S.submitBtn}>
                <Text style={S.submitText}>{sending ? "Sending..." : "Send money"}</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const S = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(9,9,11,0.52)", justifyContent: "center", alignItems: "center", padding: 20 },
  modal: { width: "100%", maxWidth: 440, backgroundColor: "#fff", borderRadius: 20, padding: 22 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  iconCircle: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#fef2f2", borderWidth: 1, borderColor: "#fee2e2", alignItems: "center", justifyContent: "center" },
  title: { fontSize: 17, fontWeight: "800", color: "#09090b" },
  subtitle: { fontSize: 12, color: "#71717a", marginTop: 2 },
  closeBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: "#f4f4f5", alignItems: "center", justifyContent: "center" },
  errorBox: { backgroundColor: "#fef2f2", borderWidth: 1, borderColor: "#fecaca", borderRadius: 10, padding: 10, color: "#dc2626", fontSize: 13, fontWeight: "600", marginBottom: 12 },
  label: { fontSize: 13, fontWeight: "600", color: "#09090b", marginBottom: 6 },
  input: { height: 44, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: "#e4e4e7", backgroundColor: "#fafafa", color: "#09090b", fontSize: 14 },
  checkBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, height: 44, borderRadius: 10, borderWidth: 1, borderColor: "#e4e4e7", backgroundColor: "#fff" },
  checkText: { fontSize: 13, fontWeight: "700", color: "#27272a" },
  verifiedBox: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 8, padding: 8, borderRadius: 8, backgroundColor: "#ecfdf5", borderWidth: 1, borderColor: "#a7f3d0" },
  verifiedText: { color: "#065f46", fontSize: 12.5, fontWeight: "600" },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 6 },
  cancelBtn: { height: 44, paddingHorizontal: 16, borderRadius: 10, backgroundColor: "#f4f4f5", alignItems: "center", justifyContent: "center" },
  cancelText: { color: "#27272a", fontSize: 13.5, fontWeight: "700" },
  submitBtn: { height: 44, paddingHorizontal: 20, borderRadius: 10, backgroundColor: "#dc2626", alignItems: "center", justifyContent: "center" },
  submitText: { color: "#fff", fontSize: 13.5, fontWeight: "700" },
});
