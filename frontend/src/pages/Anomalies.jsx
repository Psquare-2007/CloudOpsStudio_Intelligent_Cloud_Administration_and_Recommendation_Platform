import { useEffect, useState } from "react";
import BackButton from "../components/BackButton";
import {
  RefreshCw,
  TriangleAlert,
  Activity,
  Server,
  Clock3,
  ShieldAlert,
} from "lucide-react";

import { getAnomalies } from "../services/api";
import "../styles/anomalies.css";

export default function Anomalies() {
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState("");

  const loadAnomalies = async () => {
    try {
      setLoading(true);

      const response = await getAnomalies();

      const data = response?.data || response || [];

      setAnomalies(Array.isArray(data) ? data : []);

      setLastUpdated(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    } catch (error) {
      console.error("Failed to load anomalies:", error);
      setAnomalies([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnomalies();

    const interval = setInterval(() => {
      loadAnomalies();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const criticalCount = anomalies.filter((item) => {
    const severity = String(
      item.severity || item.level || ""
    ).toLowerCase();

    return severity === "critical";
  }).length;

  const warningCount = anomalies.filter((item) => {
    const severity = String(
      item.severity || item.level || ""
    ).toLowerCase();

    return (
      severity === "warning" ||
      severity === "medium"
    );
  }).length;

  const getSeverity = (anomaly) => {
    const severity = String(
      anomaly.severity ||
        anomaly.level ||
        anomaly.status ||
        "warning"
    ).toLowerCase();

    if (
      severity.includes("critical") ||
      severity.includes("high")
    ) {
      return "critical";
    }

    if (
      severity.includes("low") ||
      severity.includes("info")
    ) {
      return "low";
    }

    return "warning";
  };

  const getResource = (anomaly) => {
    return (
      anomaly.resource_id ||
      anomaly.resource ||
      anomaly.resourceId ||
      anomaly.source ||
      "Unknown resource"
    );
  };

  const getMetric = (anomaly) => {
    return (
      anomaly.metric ||
      anomaly.metric_name ||
      anomaly.type ||
      anomaly.anomaly_type ||
      "System metric"
    );
  };

  const getMessage = (anomaly) => {
    return (
      anomaly.message ||
      anomaly.description ||
      anomaly.reason ||
      "An unusual system behavior was detected."
    );
  };

  const getTimestamp = (anomaly) => {
    const value =
      anomaly.timestamp ||
      anomaly.detected_at ||
      anomaly.created_at;

    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return String(value);
    }

    return date.toLocaleString([], {
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  return (
    <div className="anomalies-page">
      {/* HEADER */}
      <BackButton/>
      <div className="anomalies-header">
        <div>
          <h1>Anomalies</h1>
          <p>
            Detect unusual infrastructure and workload behavior
          </p>
        </div>

        <button
          className="anomalies-refresh-button"
          onClick={loadAnomalies}
          disabled={loading}
        >
          <RefreshCw
            size={17}
            className={
              loading ? "anomalies-spin" : ""
            }
          />

          Refresh
        </button>
      </div>

      {/* SUMMARY */}

      <div className="anomalies-stats">
        <div className="anomaly-stat-card">
          <div className="anomaly-icon cyan">
            <TriangleAlert size={24} />
          </div>

          <div>
            <span>Total Anomalies</span>
            <h2>{anomalies.length}</h2>
            <small>Detected events</small>
          </div>
        </div>

        <div className="anomaly-stat-card">
          <div className="anomaly-icon red">
            <ShieldAlert size={24} />
          </div>

          <div>
            <span>Critical</span>
            <h2>{criticalCount}</h2>
            <small>Require attention</small>
          </div>
        </div>

        <div className="anomaly-stat-card">
          <div className="anomaly-icon orange">
            <Activity size={24} />
          </div>

          <div>
            <span>Warnings</span>
            <h2>{warningCount}</h2>
            <small>Potential issues</small>
          </div>
        </div>

        <div className="anomaly-stat-card">
          <div className="anomaly-icon green">
            <Server size={24} />
          </div>

          <div>
            <span>Monitored Resources</span>
            <h2>
              {
                new Set(
                  anomalies.map((item) =>
                    getResource(item)
                  )
                ).size
              }
            </h2>
            <small>Resources affected</small>
          </div>
        </div>
      </div>

      {/* ANOMALY TABLE */}

      <section className="anomalies-panel">
        <div className="anomalies-panel-header">
          <div>
            <h2>
              <TriangleAlert size={20} />
              Detected Anomalies
            </h2>

            <p>
              Live anomaly events detected from monitored
              infrastructure
            </p>
          </div>

          <div className="anomalies-live">
            <span />
            Live Detection
          </div>
        </div>

        <div className="anomalies-table-wrapper">
          <table className="anomalies-table">
            <thead>
              <tr>
                <th>Severity</th>
                <th>Resource</th>
                <th>Metric</th>
                <th>Description</th>
                <th>Detected</th>
              </tr>
            </thead>

            <tbody>
              {anomalies.length === 0 ? (
                <tr>
                  <td
                    colSpan="5"
                    className="anomalies-empty"
                  >
                    {loading
                      ? "Checking infrastructure for anomalies..."
                      : "No anomalies detected"}
                  </td>
                </tr>
              ) : (
                anomalies.map((anomaly, index) => {
                  const severity =
                    getSeverity(anomaly);

                  return (
                    <tr
                      key={
                        anomaly.id ||
                        anomaly._id ||
                        `${getResource(
                          anomaly
                        )}-${index}`
                      }
                    >
                      <td>
                        <span
                          className={`severity-badge ${severity}`}
                        >
                          <span />
                          {severity}
                        </span>
                      </td>

                      <td>
                        <div className="anomaly-resource">
                          <Server size={16} />

                          {getResource(anomaly)}
                        </div>
                      </td>

                      <td>
                        <span className="metric-badge">
                          {getMetric(anomaly)}
                        </span>
                      </td>

                      <td className="anomaly-description">
                        {getMessage(anomaly)}
                      </td>

                      <td>
                        <div className="anomaly-time">
                          <Clock3 size={14} />

                          {getTimestamp(anomaly)}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* FOOTER */}

      <div className="anomalies-footer">
        <span>
          <span className="anomalies-live-dot" />
          Live anomaly monitoring
        </span>

        <span>
          Last updated:{" "}
          {lastUpdated || "Loading..."}
        </span>
      </div>
    </div>
  );
}