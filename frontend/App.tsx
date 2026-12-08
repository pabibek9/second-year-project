import { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { getToken } from "./src/api";
import DashboardScreen from "./src/components/DashboardScreen";
import SignInScreen from "./src/components/SignInScreen";

export default function App() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    getToken().then((t) => setSignedIn(Boolean(t)));
  }, []);

  if (signedIn === null) return null;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }} edges={["top"]}>
        <StatusBar style="dark" />
        {signedIn ? (
          <DashboardScreen onSignOut={() => setSignedIn(false)} />
        ) : (
          <SignInScreen onEnter={() => setSignedIn(true)} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
