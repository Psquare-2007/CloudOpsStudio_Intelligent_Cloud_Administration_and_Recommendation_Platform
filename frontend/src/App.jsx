import {
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import AdminOperations from "./pages/AdminOperations";
import Dashboard from "./pages/Dashboard";
import Kubernetes from "./pages/Kubernetes";
import Telemetry from "./pages/Telemetry";
import Anomalies from "./pages/Anomalies";
import Forecasting from "./pages/Forecasting";
import DigitalTwin from "./pages/DigitalTwin";
import Optimization from "./pages/Optimization";
import CloudRecommendation from "./pages/CloudRecommendation";
import RecommendationDetails from "./pages/RecommendationDetails";
import CostAnalysis from "./pages/CostAnalysis";
import AlertsEvents from "./pages/AlertsEvents";
import ActionHistory from "./pages/ActionHistory";
import PlatformStatus from "./pages/PlatformStatus";
import Settings from "./pages/Settings";
import About from "./pages/About";


function AppContent() {

  const location = useLocation();

  const isDashboard =
    location.pathname === "/" ||
    location.pathname === "/dashboard";


  return (

    <div
      style={{
        width: "100%",
        minHeight: "100vh",
      }}
    >

      {/* 
        DASHBOARD IS ALWAYS MOUNTED.
        ONLY VISIBILITY CHANGES.
      */}

      <div
        style={{
          width: "100%",
          minHeight: "100vh",

          display: isDashboard
            ? "block"
            : "none",
        }}
      >

        <Dashboard />

      </div>


      {/* OTHER PAGES */}

      <div
        style={{
          display: isDashboard
            ? "none"
            : "block",

          width: "100%",
          minHeight: "100vh",
        }}
      >

        <Routes>

          <Route
            path="/kubernetes"
            element={<Kubernetes />}
          />

          <Route
            path="/admin-operations"
            element={<AdminOperations />}
          />

          <Route
            path="/telemetry"
            element={<Telemetry />}
          />

          <Route
            path="/anomalies"
            element={<Anomalies />}
          />

          <Route
            path="/forecasting"
            element={<Forecasting />}
          />

          <Route
            path="/digital-twin"
            element={<DigitalTwin />}
          />

          <Route
            path="/optimization"
            element={<Optimization />}
          />

          <Route
            path="/cloud-recommendation"
            element={<CloudRecommendation />}
          />

          <Route
            path="/recommendation-details"
            element={<RecommendationDetails />}
          />

          <Route
            path="/cost-analysis"
            element={<CostAnalysis />}
          />

          <Route
            path="/alerts-events"
            element={<AlertsEvents />}
          />

          <Route
            path="/action-history"
            element={<ActionHistory />}
          />

          <Route
            path="/platform-status"
            element={<PlatformStatus />}
          />

          <Route
            path="/settings"
            element={<Settings />}
          />

          <Route
            path="/about"
            element={<About />}
          />

          <Route
            path="*"
            element={
              <Navigate
                to="/dashboard"
                replace
              />
            }
          />

        </Routes>

      </div>

    </div>

  );

}


export default function App() {

  return (

    <Routes>

      <Route
        path="*"
        element={<AppContent />}
      />

    </Routes>

  );

}