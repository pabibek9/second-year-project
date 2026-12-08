import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Eye, EyeOff, Lock } from "lucide-react-native";
import { loginAccount, registerAccount } from "../api";

export default function SignInScreen({ onEnter }: { onEnter: () => void }) {
  const { width } = useWindowDimensions();
  const wide = width >= 960;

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

  const submit = async () => {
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
    <KeyboardAvoidingView style={S.page} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[S.row, wide && S.rowWide]}>
        {wide && (
          <LinearGradient colors={["#2a0509", "#7f1219", "#dc2626"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={S.brandPanel}>
            <View style={S.brandTop}>
              <View style={S.logoBox}>
                <Text style={S.logoText}>रु</Text>
              </View>
              <Text style={S.brandName}>Rato Pay</Text>
            </View>

            <View style={{ gap: 14 }}>
              <Text style={S.headline}>Simple digital wallet for everyday transfers.</Text>
              <Text style={S.subhead}>Sign in or create an account to send and receive money.</Text>
            </View>

            <Text style={S.brandNote}>Rato Pay Sandbox</Text>
          </LinearGradient>
        )}

        <ScrollView contentContainerStyle={S.formScroll} keyboardShouldPersistTaps="handled">
          <View style={S.form}>
            {!wide && (
              <View style={S.mobileBrand}>
                <View style={S.mobileLogo}>
                  <Text style={{ color: "#fff", fontSize: 18, fontWeight: "800" }}>रु</Text>
                </View>
                <Text style={S.mobileBrandName}>
                  RATO <Text style={{ color: "#09090b" }}>PAY</Text>
                </Text>
              </View>
            )}

            <Text style={S.heading}>{mode === "signin" ? "Welcome back" : "Create account"}</Text>
            <Text style={S.subheading}>
              {mode === "signin" ? "Sign in to your Rato Pay wallet" : "Open a Rato Pay sandbox wallet"}
            </Text>

            <View style={S.tabs}>
              <Pressable onPress={() => switchMode("signin")} style={[S.tab, mode === "signin" && S.tabActive]}>
                <Text style={[S.tabText, mode === "signin" && S.tabTextActive]}>Sign in</Text>
              </Pressable>
              <Pressable onPress={() => switchMode("signup")} style={[S.tab, mode === "signup" && S.tabActive]}>
                <Text style={[S.tabText, mode === "signup" && S.tabTextActive]}>Create account</Text>
              </Pressable>
            </View>

            {errorMsg ? <Text style={S.errorBox}>{errorMsg}</Text> : null}

            {mode === "signup" && (
              <View style={{ flexDirection: "row", gap: 10, marginBottom: 14 }}>
                <View style={{ flex: 1 }}>
                  <Text style={S.label}>First name</Text>
                  <TextInput style={S.input} placeholder="Bibek" placeholderTextColor="#a1a1aa" value={firstName} onChangeText={setFirstName} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={S.label}>Last name</Text>
                  <TextInput style={S.input} placeholder="Parajuli" placeholderTextColor="#a1a1aa" value={lastName} onChangeText={setLastName} />
                </View>
              </View>
            )}

            <View style={{ marginBottom: 14 }}>
              <Text style={S.label}>Email</Text>
              <TextInput
                style={S.input}
                placeholder="bibek@ratopay.pay"
                placeholderTextColor="#a1a1aa"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View style={{ marginBottom: 18 }}>
              <Text style={S.label}>Password</Text>
              <View style={S.pwWrap}>
                <TextInput
                  style={S.pwInput}
                  placeholder={mode === "signin" ? "Enter your password" : "At least 6 characters"}
                  placeholderTextColor="#a1a1aa"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                  onSubmitEditing={submit}
                />
                <Pressable onPress={() => setShowPassword(!showPassword)} style={S.eyeBtn}>
                  {showPassword ? <EyeOff size={18} color="#dc2626" /> : <Eye size={18} color="#64748b" />}
                </Pressable>
              </View>
            </View>

            <Pressable onPress={submit} disabled={loading} style={S.primaryBtn}>
              <Text style={S.primaryText}>{loading ? "Please wait..." : mode === "signin" ? "Sign in" : "Create account"}</Text>
            </Pressable>

            <View style={S.trustRow}>
              <Lock size={13} color="#94a3b8" />
              <Text style={S.trustText}>Rato Pay Sandbox</Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const S = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#fff" },
  row: { flex: 1 },
  rowWide: { flexDirection: "row" },
  brandPanel: { flex: 1.05, padding: 48, justifyContent: "space-between" },
  brandTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  logoBox: { width: 42, height: 42, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" },
  logoText: { color: "#fff", fontSize: 20, fontWeight: "800" },
  brandName: { color: "#fff", fontSize: 21, fontWeight: "800" },
  headline: { color: "#fff", fontSize: 38, fontWeight: "800", lineHeight: 46, maxWidth: 460 },
  subhead: { color: "rgba(255,255,255,0.78)", fontSize: 16, lineHeight: 24, maxWidth: 420 },
  brandNote: { color: "rgba(255,255,255,0.55)", fontSize: 12 },
  formScroll: { flexGrow: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  form: { width: "100%", maxWidth: 420 },
  mobileBrand: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 24 },
  mobileLogo: { width: 38, height: 38, borderRadius: 11, backgroundColor: "#dc2626", alignItems: "center", justifyContent: "center" },
  mobileBrandName: { fontSize: 18, fontWeight: "800", color: "#dc2626", letterSpacing: 1 },
  heading: { fontSize: 25, fontWeight: "800", color: "#09090b", textAlign: "center" },
  subheading: { fontSize: 13.5, color: "#64748b", textAlign: "center", marginTop: 6, marginBottom: 22 },
  tabs: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#e4e4e7", marginBottom: 20 },
  tab: { flex: 1, paddingBottom: 11, alignItems: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabActive: { borderBottomColor: "#dc2626" },
  tabText: { fontSize: 14, fontWeight: "500", color: "#64748b" },
  tabTextActive: { fontWeight: "700", color: "#dc2626" },
  errorBox: { backgroundColor: "#fef2f2", borderWidth: 1, borderColor: "#fecaca", borderRadius: 8, padding: 10, marginBottom: 14, color: "#dc2626", fontSize: 13, fontWeight: "600", textAlign: "center" },
  label: { fontSize: 13, fontWeight: "600", color: "#09090b", marginBottom: 6 },
  input: { height: 44, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: "#e4e4e7", backgroundColor: "#fafafa", color: "#09090b", fontSize: 14 },
  pwWrap: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#e4e4e7", backgroundColor: "#fafafa", borderRadius: 10 },
  pwInput: { flex: 1, height: 44, paddingHorizontal: 14, color: "#09090b", fontSize: 14 },
  eyeBtn: { paddingHorizontal: 12, paddingVertical: 10 },
  primaryBtn: { height: 48, backgroundColor: "#dc2626", borderRadius: 10, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#fff", fontSize: 14.5, fontWeight: "700" },
  trustRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 22 },
  trustText: { fontSize: 11.5, color: "#64748b" },
});
