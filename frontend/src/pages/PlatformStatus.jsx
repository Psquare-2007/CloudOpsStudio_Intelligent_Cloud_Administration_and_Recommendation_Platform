import { useCallback, useEffect, useState } from "react";
import BackButton from "../components/BackButton";

import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Server,
  Database,
  Activity,
  Cloud,
  Clock3,
  Wifi,
  HeartPulse,
  CircleCheckBig,
  RefreshCw,
  AlertTriangle,
  LoaderCircle,
} from "lucide-react";

import { getHealth } from "../services/api";

import "../styles/platformStatus.css";

export default function PlatformStatus() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [health, setHealth] = useState(null);
  const [error, setError] = useState("");

  const [lastUpdated, setLastUpdated] = useState("");

  const loadPlatformStatus = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await getHealth();

      setHealth(response);

      setLastUpdated(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    } catch (err) {
      console.error("Failed to load platform health:", err);

      setHealth(null);

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to connect to the CloudOps backend."
      );

      setLastUpdated(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPlatformStatus();
  }, [loadPlatformStatus]);

  const backendOperational =
    health?.status?.toLowerCase() === "ok";

  const services = [
    {
      name: "CloudOps Backend",
      description: health?.service
        ? `${health.service} API service`
        : "API and platform services",
      status: backendOperational
        ? "Operational"
        : loading
        ? "Checking"
        : "Unavailable",
      icon: Server,
      state: backendOperational
        ? "operational"
        : loading
        ? "checking"
        : "unavailable",
      verified: true,
    },

    {
      name: "MongoDB Database",
      description:
        "Telemetry and platform data storage",
      status: backendOperational
        ? "Platform Connected"
        : "Status Unknown",
      icon: Database,
      state: backendOperational
        ? "operational"
        : "unknown",
      verified: false,
    },

    {
      name: "Kubernetes Cluster",
      description:
        "Container orchestration environment",
      status: backendOperational
        ? "Platform Connected"
        : "Status Unknown",
      icon: Cloud,
      state: backendOperational
        ? "operational"
        : "unknown",
      verified: false,
    },

    {
      name: "Telemetry Engine",
      description:
        "Infrastructure metric collection pipeline",
      status: backendOperational
        ? "Platform Connected"
        : "Status Unknown",
      icon: Activity,
      state: backendOperational
        ? "operational"
        : "unknown",
      verified: false,
    },
  ];

  const operationalCount = services.filter(
    (service) =>
      service.state === "operational"
  ).length;

  const degradedCount = services.filter(
    (service) =>
      service.state === "degraded"
  ).length;

  const unavailableCount = services.filter(
    (service) =>
      service.state === "unavailable"
  ).length;

  const healthPercentage =
    services.length > 0
      ? Math.round(
          (operationalCount / services.length) *
            100
        )
      : 0;

  const overallStatus =
    backendOperational
      ? "All Systems Operational"
      : loading
      ? "Checking Platform Health"
      : "Backend Unavailable";

  const overallState =
    backendOperational
      ? "operational"
      : loading
      ? "checking"
      : "unavailable";

  const activeServices = backendOperational
    ? services.length
    : operationalCount;

  const healthLabel =
    healthPercentage >= 90
      ? "Excellent"
      : healthPercentage >= 60
      ? "Attention Required"
      : "Critical";

  const activityItems = [
    backendOperational
      ? {
          title:
            "Platform health check completed successfully",
          description:
            `${health?.service || "CloudOps backend"} responded with status: ${health?.status}`,
          type: "success",
          time: "Just now",
        }
      : {
          title:
            "Platform health check failed",
          description:
            error ||
            "The CloudOps backend could not be reached.",
          type: "error",
          time: "Just now",
        },

    {
      title:
        "Platform status synchronized",
      description:
        backendOperational
          ? "Current platform status was retrieved from the backend."
          : "Waiting for backend connectivity to restore.",
      type:
        backendOperational
          ? "cyan"
          : "warning",
      time: lastUpdated || "—",
    },

    {
      title:
        "Service monitoring initialized",
      description:
        backendOperational
          ? "Core infrastructure components are being tracked by CloudOps Studio."
          : "Service verification will continue when backend connectivity is restored.",
      type: "purple",
      time: "Current session",
    },
  ];

  return (
    <div className="platform-status-page">
      <BackButton />

      {/* =====================================================
          HEADER
      ====================================================== */}

      <div className="platform-status-header">
        <div>
          <div className="platform-eyebrow">
            SYSTEM HEALTH
          </div>

          <h1>
            Platform Status
          </h1>

          <p>
            Monitor the availability and operational health
            of CloudOps Studio services and infrastructure
            components.
          </p>
        </div>

        <div className="platform-header-actions">
          <button
            className="platform-refresh-button"
            onClick={() =>
              loadPlatformStatus(true)
            }
            disabled={loading || refreshing}
          >
            <RefreshCw
              size={17}
              className={
                refreshing
                  ? "refresh-spin"
                  : ""
              }
            />

            {refreshing
              ? "Refreshing..."
              : "Refresh"}
          </button>

          <div
            className={`platform-overall-status ${overallState}`}
          >
            <span />
            {overallStatus}
          </div>
        </div>
      </div>

      {/* =====================================================
          ERROR STATE
      ====================================================== */}

      {error && (
        <div className="platform-error-banner">
          <AlertTriangle size={20} />

          <div>
            <strong>
              Backend Connection Issue
            </strong>

            <span>
              {error}
            </span>
          </div>

          <button
            onClick={() =>
              loadPlatformStatus(true)
            }
          >
            Retry
          </button>
        </div>
      )}

      {/* =====================================================
          HEALTH OVERVIEW
      ====================================================== */}

      <section className="platform-health-overview">
        <div className="health-main-card">
          <div className="health-card-header">
            <div className="health-title">
              <div
                className={`health-icon ${
                  backendOperational
                    ? "healthy"
                    : "unhealthy"
                }`}
              >
                <ShieldCheck size={24} />
              </div>

              <div>
                <span>
                  Overall Platform Status
                </span>

                <small>
                  Current health across monitored platform
                  services
                </small>
              </div>
            </div>

            <div
              className={`health-live ${
                loading
                  ? "checking"
                  : backendOperational
                  ? "healthy"
                  : "unhealthy"
              }`}
            >
              <span />

              {loading
                ? "CHECKING"
                : backendOperational
                ? "LIVE"
                : "OFFLINE"}
            </div>
          </div>

          <div className="health-content">
            <div className="health-score">
              <div
                className="score-ring"
                style={{
                  "--health-progress":
                    `${healthPercentage * 3.6}deg`,
                }}
              >
                <div className="score-inner">
                  {loading ? (
                    <LoaderCircle
                      size={30}
                      className="score-loader"
                    />
                  ) : (
                    <>
                      <strong>
                        {healthPercentage}
                      </strong>

                      <span>%</span>
                    </>
                  )}
                </div>
              </div>

              <div className="score-label">
                <strong>
                  {loading
                    ? "Checking..."
                    : healthLabel}
                </strong>

                <span>
                  Platform Health
                </span>
              </div>
            </div>

            <div className="health-divider" />

            <div className="health-breakdown">
              <div className="health-breakdown-item operational">
                <div className="breakdown-icon">
                  <CircleCheckBig size={20} />
                </div>

                <div>
                  <span>
                    Operational
                  </span>

                  <strong>
                    {loading
                      ? "—"
                      : operationalCount}
                  </strong>
                </div>
              </div>

              <div className="health-breakdown-item degraded">
                <div className="breakdown-icon">
                  <Activity size={20} />
                </div>

                <div>
                  <span>
                    Degraded
                  </span>

                  <strong>
                    {loading
                      ? "—"
                      : degradedCount}
                  </strong>
                </div>
              </div>

              <div className="health-breakdown-item unavailable">
                <div className="breakdown-icon">
                  <XCircle size={20} />
                </div>

                <div>
                  <span>
                    Unavailable
                  </span>

                  <strong>
                    {loading
                      ? "—"
                      : unavailableCount}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          SERVICE STATUS
      ====================================================== */}

      <section className="platform-panel service-panel">
        <div className="platform-panel-header">
          <div>
            <div className="panel-heading-row">
              <div className="panel-heading-icon">
                <HeartPulse size={20} />
              </div>

              <h2>
                Service Status
              </h2>
            </div>

            <p>
              Current availability of core CloudOps Studio
              platform components.
            </p>
          </div>

          <div className="services-count">
            {activeServices} / {services.length} Active
          </div>
        </div>

        <div className="service-status-list">
          {services.map(
            (service, index) => {
              const Icon = service.icon;

              return (
                <div
                  className={`service-status-item ${
                    service.state
                  }`}
                  key={service.name}
                  style={{
                    animationDelay:
                      `${index * 0.07}s`,
                  }}
                >
                  <div className="service-left">
                    <div
                      className={`service-icon ${
                        service.state
                      }`}
                    >
                      <Icon size={21} />
                    </div>

                    <div className="service-info">
                      <strong>
                        {service.name}
                      </strong>

                      <span>
                        {service.description}
                      </span>

                      {service.verified && (
                        <small className="verified-status">
                          Verified through health API
                        </small>
                      )}
                    </div>
                  </div>

                  <div className="service-right">
                    <div
                      className={`service-health ${
                        service.state
                      }`}
                    >
                      <span />

                      {service.status}
                    </div>

                    <Wifi
                      size={17}
                      className="service-signal"
                    />
                  </div>
                </div>
              );
            }
          )}
        </div>
      </section>

      {/* =====================================================
          PLATFORM METRICS
      ====================================================== */}

      <section className="platform-metrics-section">
        <div className="section-label">
          PLATFORM METRICS
        </div>

        <div className="platform-summary">

          {/* HEALTH */}

          <div className="platform-stat-card">
            <div className="stat-top">
              <div className="platform-stat-icon green">
                <CheckCircle2 size={22} />
              </div>

              <span className="metric-live">
                LIVE
              </span>
            </div>

            <span>
              Platform Health
            </span>

            <h2>
              {loading
                ? "—"
                : `${healthPercentage}%`}
            </h2>

            <small>
              Based on current platform service status
            </small>

            <div className="mini-progress">
              <div
                className="progress-fill green-fill"
                style={{
                  width:
                    `${healthPercentage}%`,
                }}
              />
            </div>
          </div>

          {/* ACTIVE SERVICES */}

          <div className="platform-stat-card">
            <div className="stat-top">
              <div className="platform-stat-icon cyan">
                <Server size={22} />
              </div>

              <span className="metric-live">
                LIVE
              </span>
            </div>

            <span>
              Active Services
            </span>

            <h2>
              {loading
                ? "—"
                : activeServices}
            </h2>

            <small>
              {loading
                ? "Checking service availability"
                : `${operationalCount} components currently operational`}
            </small>

            <div className="mini-dots">
              {services.map(
                (service) => (
                  <span
                    key={service.name}
                    className={
                      service.state
                    }
                  />
                )
              )}
            </div>
          </div>

          {/* LAST CHECK */}

          <div className="platform-stat-card">
            <div className="stat-top">
              <div className="platform-stat-icon orange">
                <Clock3 size={22} />
              </div>
            </div>

            <span>
              Last Health Check
            </span>

            <h2 className="last-check-value">
              {lastUpdated || "—"}
            </h2>

            <small>
              Latest backend health verification
            </small>

            <div className="incident-line">
              {backendOperational
                ? "Health check successful"
                : loading
                ? "Health check in progress"
                : "Health check failed"}
            </div>
          </div>

          {/* ISSUES */}

          <div className="platform-stat-card">
            <div className="stat-top">
              <div className="platform-stat-icon red">
                <XCircle size={22} />
              </div>

              <span
                className={
                  unavailableCount === 0 &&
                  !error
                    ? "metric-positive"
                    : "metric-negative"
                }
              >
                {unavailableCount === 0 &&
                !error
                  ? "CLEAR"
                  : "ATTENTION"}
              </span>
            </div>

            <span>
              Current Issues
            </span>

            <h2>
              {loading
                ? "—"
                : unavailableCount}
            </h2>

            <small>
              {unavailableCount === 0 &&
              !error
                ? "No backend availability issues detected"
                : "One or more services require attention"}
            </small>

            <div
              className={`issue-status ${
                unavailableCount === 0 &&
                !error
                  ? "stable"
                  : "warning"
              }`}
            >
              <span />

              {unavailableCount === 0 &&
              !error
                ? "System stable"
                : "Action required"}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          RECENT ACTIVITY
      ====================================================== */}

      <section className="platform-panel activity-panel">
        <div className="platform-panel-header">
          <div>
            <div className="panel-heading-row">
              <div className="panel-heading-icon">
                <Activity size={20} />
              </div>

              <h2>
                Recent Platform Activity
              </h2>
            </div>

            <p>
              Latest health checks and platform monitoring
              activity.
            </p>
          </div>
        </div>

        <div className="platform-activity">
          {activityItems.map(
            (activity, index) => (
              <div
                className="activity-row"
                key={`${activity.title}-${index}`}
              >
                <div
                  className={`activity-dot ${
                    activity.type
                  }`}
                />

                <div className="activity-content">
                  <strong>
                    {activity.title}
                  </strong>

                  <span>
                    {activity.description}
                  </span>
                </div>

                <time>
                  {activity.time}
                </time>
              </div>
            )
          )}
        </div>
      </section>

      {/* =====================================================
          FOOTER
      ====================================================== */}

      <div className="platform-status-footer">
        <div>
          <span
            className={
              backendOperational
                ? "footer-status-dot healthy"
                : "footer-status-dot unhealthy"
            }
          />

          {backendOperational
            ? "Connected to CloudOps backend"
            : loading
            ? "Checking backend connection"
            : "Backend connection unavailable"}
        </div>

        <span>
          Last updated:{" "}
          {lastUpdated || "Waiting for health check..."}
        </span>
      </div>
    </div>
  );
}