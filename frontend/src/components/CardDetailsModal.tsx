import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { CreditCard, Eye, Lock, X } from "lucide-react-native";

// auto-hide card details after 30s
const VISIBLE_SECONDS = 30;

export default function CardDetailsModal({
  visible,
  holderName = "CARDHOLDER",
  cardNumber = "9100 0000 0000 0000",
  expiry = "12/30",
  onClose,
}: {
  visible: boolean;
  holderName?: string;
  cardNumber?: string;
  expiry?: string;
  onClose: () => void;
}) {
  const [shown, setShown] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(VISIBLE_SECONDS);

  useEffect(() => {
    if (!visible) {
      setShown(false);
      setSecondsLeft(VISIBLE_SECONDS);
    }
  }, [visible]);

  useEffect(() => {
    if (!visible || !shown) return;
    if (secondsLeft <= 0) {
      onClose();
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [visible, shown, secondsLeft, onClose]);

  const safeNumber = String(cardNumber || "9100 0000 0000 0000");
  const cvc = safeNumber.replace(/\s+/g, "").slice(-3) || "000";

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={S.overlay} onPress={onClose}>
        <Pressable style={S.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={S.header}>
            <View style={S.headerLeft}>
              <CreditCard size={18} color="#09090b" />
              <Text style={S.title}>Card details</Text>
            </View>
            <Pressable onPress={onClose} style={S.closeBtn}>
              <X size={18} color="#52525b" />
            </Pressable>
          </View>

          {shown ? (
            <View>
              <LinearGradient
                colors={["#180507", "#3f090d", "#7f1219", "#0d0d0f"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={S.face}
              >
                <Text style={S.brand}>
                  RATO <Text style={{ color: "#fff" }}>PAY</Text>
                </Text>
                <Text style={S.number}>{safeNumber}</Text>
                <View style={S.row}>
                  <View>
                    <Text style={S.label}>EXPIRES</Text>
                    <Text style={S.value}>{expiry}</Text>
                  </View>
                  <View>
                    <Text style={S.label}>CVC</Text>
                    <Text style={S.value}>{cvc}</Text>
                  </View>
                  <View style={{ flex: 1, alignItems: "flex-end" }}>
                    <Text style={S.label}>NAME</Text>
                    <Text style={S.value} numberOfLines={1}>{holderName}</Text>
                  </View>
                </View>
              </LinearGradient>
              <View style={S.timerRow}>
                <Lock size={14} color="#6b7280" />
                <Text style={S.timerText}>Hides in {secondsLeft}s</Text>
              </View>
            </View>
          ) : (
            <Pressable style={S.center} onPress={() => setShown(true)}>
              <Eye size={30} color="#09090b" />
              <Text style={S.waitText}>Tap to view card</Text>
            </Pressable>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const S = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", alignItems: "center", padding: 20 },
  sheet: { width: "100%", maxWidth: 460, backgroundColor: "#fff", borderRadius: 22, padding: 20 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 17, fontWeight: "800", color: "#09090b" },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#f4f4f5", alignItems: "center", justifyContent: "center" },
  face: { borderRadius: 18, padding: 20, gap: 18 },
  brand: { color: "#fca5a5", fontSize: 14, fontWeight: "900", letterSpacing: 2 },
  number: { color: "#fff", fontSize: 20, fontWeight: "700", letterSpacing: 2 },
  row: { flexDirection: "row", alignItems: "flex-end", gap: 22 },
  label: { color: "#d4d4d8", fontSize: 9, fontWeight: "700", letterSpacing: 1.2, marginBottom: 3 },
  value: { color: "#fff", fontSize: 14, fontWeight: "700" },
  timerRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 14 },
  timerText: { color: "#6b7280", fontSize: 12, fontWeight: "600" },
  center: { paddingVertical: 38, alignItems: "center", gap: 12 },
  waitText: { color: "#27272a", fontSize: 14, fontWeight: "600" },
});
