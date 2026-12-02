import { useEffect, useState } from "react";
import DashboardScreen from "./components/DashboardScreen";
import SignInScreen from "./components/SignInScreen";
import Login from "./pages/Login";
import { navigate } from "./nav";

export default function App() {
  const [path, setPath] = useState(window.location.pathname.replace(/\/+$/, "") || "/");
  useEffect(() => {
    const on = () => setPath(window.location.pathname.replace(/\/+$/, "") || "/");
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);

  if (path === "/dashboard" || path === "/wallet") return <DashboardScreen />;
  if (path === "/developer" || path === "/developer/login") return <Login />;
  return <SignInScreen onEnter={() => navigate("/dashboard")} />;
}
