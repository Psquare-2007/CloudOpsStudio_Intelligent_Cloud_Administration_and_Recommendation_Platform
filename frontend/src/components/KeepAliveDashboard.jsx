import { useLocation } from "react-router-dom";
import Dashboard from "../pages/Dashboard";

export default function KeepAliveDashboard() {
  const location = useLocation();

  const isDashboard =
    location.pathname === "/dashboard";

  return (
    <div
      style={{
        display: isDashboard ? "block" : "none",
        width: "100%",
        height: "100%",
      }}
    >
      <Dashboard />
    </div>
  );
}