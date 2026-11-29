import { useEffect, useState } from "react";
import BackButton from "../components/BackButton";

import {
  Settings as SettingsIcon,
  RefreshCw,
  Bell,
  Activity,
  Database,
  Save,
  CheckCircle2,
  Radio,
  Server,
  CircleAlert,
  Wifi,
  WifiOff,
  LoaderCircle,
} from "lucide-react";

import { getHealth } from "../services/api";

import "../styles/settings.css";

export default function Settings() {
  const [refreshInterval, setRefreshInterval] = useState("10");
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [telemetryEnabled, setTelemetryEnabled] = useState(true);

  const [saved, setSaved] = useState(false);

  const [platformStatus, setPlatformStatus] = useState("checking");
  const [serviceName, setServiceName] = useState(
    "cloudops-studio-backend"
  );
  const [lastChecked, setLastChecked] = useState("");

  const checkPlatformHealth = async () => {
    setPlatformStatus("checking");

    try {
      const data = await getHealth();

      if (
        data &&
        String(data.status).toLowerCase() === "ok"
      ) {
        setPlatformStatus("online");
      } else {
        setPlatformStatus("offline");
      }

      if (data?.service) {
        setServiceName(data.service);
      }
    } catch (error) {
      console.error(
        "Failed to check platform health:",
        error
      );

      setPlatformStatus("offline");
    } finally {
      setLastChecked(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    }
  };

  useEffect(() => {
    checkPlatformHealth();
  }, []);

  const handleSave = () => {
    setSaved(true);

    setTimeout(() => {
      setSaved(false);
    }, 3000);
  };

  const getPlatformStatusText = () => {
    if (platformStatus === "checking") {
      return "Checking";
    }

    if (platformStatus === "online") {
      return "Operational";
    }

    return "Unavailable";
  };

  return (
    <div className="settings-page">
      <BackButton />

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="settings-topbar">
        <div>
          <p className="settings-eyebrow">
            PLATFORM CONFIGURATION
          </p>

          <h1>Settings</h1>

          <p className="settings-description">
            Configure monitoring, telemetry, alerts, and
            platform preferences.
          </p>
        </div>

        <div className="settings-header-actions">
          <button
            className="platform-refresh-button"
            onClick={checkPlatformHealth}
            disabled={platformStatus === "checking"}
            title="Check platform status"
          >
            <RefreshCw
              size={17}
              className={
                platformStatus === "checking"
                  ? "refresh-spin"
                  : ""
              }
            />

            Check Status
          </button>

          <button
            className="settings-save-button"
            onClick={handleSave}
          >
            <Save size={17} />

            Save Changes
          </button>
        </div>
      </div>

      {/* =====================================================
          LIVE PLATFORM STATUS
      ===================================================== */}

      <section className="settings-status-card">
        <div className="settings-status-main">
          <div
            className={`platform-status-icon ${platformStatus}`}
          >
            {platformStatus === "checking" && (
              <LoaderCircle
                size={23}
                className="refresh-spin"
              />
            )}

            {platformStatus === "online" && (
              <Wifi size={23} />
            )}

            {platformStatus === "offline" && (
              <WifiOff size={23} />
            )}
          </div>

          <div>
            <span className="platform-status-label">
              Backend Platform Status
            </span>

            <strong>
              {getPlatformStatusText()}
            </strong>

            <p>
              {platformStatus === "online"
                ? "CloudOps Studio backend is responding normally."
                : platformStatus === "checking"
                ? "Verifying connection with the CloudOps Studio backend."
                : "Unable to connect to the CloudOps Studio backend."}
            </p>
          </div>
        </div>

        <div className="settings-status-meta">
          <div>
            <span>Service</span>

            <strong>
              {serviceName}
            </strong>
          </div>

          <div>
            <span>Last Checked</span>

            <strong>
              {lastChecked || "Checking..."}
            </strong>
          </div>

          <div
            className={`status-pill ${platformStatus}`}
          >
            <i />

            {getPlatformStatusText()}
          </div>
        </div>
      </section>

      {/* =====================================================
          SETTINGS GRID
      ===================================================== */}

      <div className="settings-main-grid">
        {/* MONITORING */}

        <section className="settings-card">
          <div className="settings-card-header">
            <div className="settings-header-icon cyan">
              <RefreshCw size={20} />
            </div>

            <div>
              <h2>
                Monitoring Configuration
              </h2>

              <p>
                Configure how infrastructure data is
                collected.
              </p>
            </div>
          </div>

          <div className="settings-card-content">
            {/* REFRESH INTERVAL */}

            <div className="settings-row">
              <div className="settings-row-info">
                <h3>
                  Refresh Interval
                </h3>

                <p>
                  Controls how frequently infrastructure
                  metrics are refreshed.
                </p>
              </div>

              <select
                className="settings-select"
                value={refreshInterval}
                onChange={(e) =>
                  setRefreshInterval(e.target.value)
                }
              >
                <option value="5">
                  5 seconds
                </option>

                <option value="10">
                  10 seconds
                </option>

                <option value="30">
                  30 seconds
                </option>

                <option value="60">
                  1 minute
                </option>
              </select>
            </div>

            {/* TELEMETRY */}

            <div className="settings-row">
              <div className="settings-row-info">
                <h3>
                  Telemetry Collection
                </h3>

                <p>
                  Enable live infrastructure metric
                  collection.
                </p>
              </div>

              <button
                className={`settings-toggle ${
                  telemetryEnabled ? "active" : ""
                }`}
                onClick={() =>
                  setTelemetryEnabled(
                    !telemetryEnabled
                  )
                }
                aria-label="Toggle telemetry collection"
              >
                <span />
              </button>
            </div>

            <div className="settings-inline-status">
              <Activity size={16} />

              <span>
                Telemetry is currently{" "}
                <strong>
                  {telemetryEnabled
                    ? "enabled"
                    : "disabled"}
                </strong>
              </span>
            </div>
          </div>
        </section>

        {/* ALERTS */}

        <section className="settings-card">
          <div className="settings-card-header">
            <div className="settings-header-icon purple">
              <Bell size={20} />
            </div>

            <div>
              <h2>
                Alert Configuration
              </h2>

              <p>
                Manage notifications for infrastructure
                events.
              </p>
            </div>
          </div>

          <div className="settings-card-content">
            <div className="settings-row">
              <div className="settings-row-info">
                <h3>
                  System Alerts
                </h3>

                <p>
                  Receive notifications for critical
                  infrastructure events.
                </p>
              </div>

              <button
                className={`settings-toggle ${
                  alertsEnabled ? "active" : ""
                }`}
                onClick={() =>
                  setAlertsEnabled(!alertsEnabled)
                }
                aria-label="Toggle system alerts"
              >
                <span />
              </button>
            </div>

            <div
              className={`alert-info-box ${
                alertsEnabled ? "enabled" : "disabled"
              }`}
            >
              {alertsEnabled ? (
                <Radio size={18} />
              ) : (
                <CircleAlert size={18} />
              )}

              <div>
                <strong>
                  {alertsEnabled
                    ? "Alert Monitoring Active"
                    : "Alert Monitoring Disabled"}
                </strong>

                <span>
                  {alertsEnabled
                    ? "CloudOps Studio monitors your infrastructure for important events."
                    : "Infrastructure events will not trigger alert notifications."}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* =====================================================
          PLATFORM INFORMATION
      ===================================================== */}

      <section className="platform-info-card">
        <div className="platform-info-header">
          <div className="settings-header-icon green">
            <SettingsIcon size={20} />
          </div>

          <div>
            <h2>
              Platform Information
            </h2>

            <p>
              Current CloudOps Studio platform state.
            </p>
          </div>
        </div>

        <div className="platform-info-grid">
          {/* BACKEND */}

          <div className="platform-info-item">
            <div
              className={`platform-info-icon ${
                platformStatus === "online"
                  ? "green"
                  : platformStatus === "offline"
                  ? "red"
                  : "orange"
              }`}
            >
              <Server size={20} />
            </div>

            <div>
              <span>
                Backend Service
              </span>

              <strong>
                {getPlatformStatusText()}
              </strong>
            </div>
          </div>

          {/* MONITORING */}

          <div className="platform-info-item">
            <div className="platform-info-icon cyan">
              <Activity size={20} />
            </div>

            <div>
              <span>
                Monitoring
              </span>

              <strong>
                {telemetryEnabled
                  ? "Active"
                  : "Disabled"}
              </strong>
            </div>
          </div>

          {/* DATABASE */}

          <div className="platform-info-item">
            <div
              className={`platform-info-icon ${
                platformStatus === "online"
                  ? "green"
                  : "red"
              }`}
            >
              <Database size={20} />
            </div>

            <div>
              <span>
                Platform Connection
              </span>

              <strong>
                {platformStatus === "online"
                  ? "Connected"
                  : platformStatus === "checking"
                  ? "Checking"
                  : "Disconnected"}
              </strong>
            </div>
          </div>

          {/* REFRESH */}

          <div className="platform-info-item">
            <div className="platform-info-icon orange">
              <RefreshCw size={20} />
            </div>

            <div>
              <span>
                Refresh Rate
              </span>

              <strong>
                {refreshInterval}s
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          CURRENT CONFIGURATION SUMMARY
      ===================================================== */}

      <section className="settings-summary-card">
        <div className="settings-summary-header">
          <div>
            <p>
              CURRENT CONFIGURATION
            </p>

            <h2>
              Platform Preferences
            </h2>
          </div>

          <CheckCircle2 size={22} />
        </div>

        <div className="settings-summary-grid">
          <div>
            <span>
              Metric Refresh
            </span>

            <strong>
              Every {refreshInterval} seconds
            </strong>
          </div>

          <div>
            <span>
              Telemetry
            </span>

            <strong>
              {telemetryEnabled
                ? "Enabled"
                : "Disabled"}
            </strong>
          </div>

          <div>
            <span>
              System Alerts
            </span>

            <strong>
              {alertsEnabled
                ? "Enabled"
                : "Disabled"}
            </strong>
          </div>

          <div>
            <span>
              Backend
            </span>

            <strong>
              {getPlatformStatusText()}
            </strong>
          </div>
        </div>
      </section>

      {/* =====================================================
          SAVE SUCCESS
      ===================================================== */}

      {saved && (
        <div className="settings-toast">
          <CheckCircle2 size={20} />

          <div>
            <strong>
              Settings Saved
            </strong>

            <span>
              Your platform configuration has been updated.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}