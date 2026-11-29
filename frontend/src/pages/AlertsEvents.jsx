import {
  useEffect,
  useMemo,
  useState,
} from "react";

import BackButton from "../components/BackButton";

import {
  Bell,
  AlertTriangle,
  CircleAlert,
  Info,
  CheckCircle2,
  Clock3,
  Filter,
  Activity,
} from "lucide-react";

import {
  getSystemMetrics,
  getAnomalies,
} from "../services/api";

import "../styles/alertsEvents.css";


/* ==========================================
   CONFIGURATION
========================================== */

const CPU_WARNING_THRESHOLD = 70;

const CPU_CRITICAL_THRESHOLD = 90;

const MEMORY_WARNING_THRESHOLD = 75;

const MEMORY_CRITICAL_THRESHOLD = 90;

const DISK_WARNING_THRESHOLD = 80;

const DISK_CRITICAL_THRESHOLD = 95;


/* ==========================================
   TIME FORMATTER
========================================== */

function formatEventTime(timestamp) {

  if (!timestamp) {
    return "Unknown time";
  }

  const eventTime =
    new Date(timestamp);

  const now =
    new Date();

  const difference =
    now.getTime() -
    eventTime.getTime();

  const minutes =
    Math.floor(
      difference / 60000
    );

  const hours =
    Math.floor(
      difference / 3600000
    );

  const days =
    Math.floor(
      difference / 86400000
    );


  if (minutes < 1) {
    return "Just now";
  }

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  if (hours < 24) {
    return `${hours}h ago`;
  }

  if (days === 1) {
    return "Yesterday";
  }

  if (days < 7) {
    return `${days} days ago`;
  }

  return eventTime.toLocaleString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );

}


/* ==========================================
   RESPONSE UNWRAPPER

   Supports:
   []
   { data: [] }
   { results: [] }
========================================== */

function unwrapData(response) {

  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.results)) {
    return response.results;
  }

  if (Array.isArray(response?.items)) {
    return response.items;
  }

  return [];

}


/* ==========================================
   GET LATEST EVENT TIME
========================================== */

function getLatestEventTime(alerts) {

  if (!alerts.length) {
    return "—";
  }

  const latest =
    [...alerts]
      .sort(
        (a, b) =>
          new Date(
            b.timestamp
          ).getTime() -
          new Date(
            a.timestamp
          ).getTime()
      )[0];

  return formatEventTime(
    latest.timestamp
  );

}


/* ==========================================
   ICON
========================================== */

function getIcon(type) {

  switch (type) {

    case "critical":

      return (
        <CircleAlert
          size={21}
        />
      );


    case "warning":

      return (
        <AlertTriangle
          size={21}
        />
      );


    case "success":

      return (
        <CheckCircle2
          size={21}
        />
      );


    default:

      return (
        <Info
          size={21}
        />
      );

  }

}


/* ==========================================
   CREATE METRIC ALERT
========================================== */

function createMetricAlert({
  id,
  metricName,
  value,
  warningThreshold,
  criticalThreshold,
  timestamp,
}) {

  const numericValue =
    Number(value);


  if (
    !Number.isFinite(
      numericValue
    )
  ) {
    return null;
  }


  let severity =
    "Info";

  let type =
    "info";

  let status =
    "Resolved";

  let message =
    `${metricName} is operating within the configured threshold.`;


  if (
    numericValue >=
    criticalThreshold
  ) {

    severity =
      "Critical";

    type =
      "critical";

    status =
      "Active";

    message =
      `${metricName} reached ${numericValue.toFixed(
        1
      )}%, exceeding the critical threshold of ${criticalThreshold}%.`;

  }

  else if (
    numericValue >=
    warningThreshold
  ) {

    severity =
      "Warning";

    type =
      "warning";

    status =
      "Active";

    message =
      `${metricName} reached ${numericValue.toFixed(
        1
      )}%, exceeding the warning threshold of ${warningThreshold}%.`;

  }


  return {

    id,

    title:
      `${metricName} ${
        severity === "Critical"
          ? "Critical"
          : severity === "Warning"
            ? "Warning"
            : "Normal"
      }`,

    message,

    severity,

    type,

    status,

    timestamp,

  };

}


/* ==========================================
   COMPONENT
========================================== */

export default function AlertsEvents() {

  const [
    filter,
    setFilter,
  ] = useState(
    "All"
  );


  const [
    alerts,
    setAlerts,
  ] = useState(
    []
  );


  const [
    loading,
    setLoading,
  ] = useState(
    true
  );


  const [
    error,
    setError,
  ] = useState(
    ""
  );


  /* ========================================
     LOAD REAL BACKEND DATA
  ======================================== */

  useEffect(() => {

    let mounted =
      true;


    async function loadAlerts() {

      try {

        if (mounted) {

          setError(
            ""
          );

        }


        const [
          metricsResult,
          anomaliesResult,
        ] =
          await Promise.allSettled([
            getSystemMetrics(),
            getAnomalies(),
          ]);


        const generatedAlerts =
          [];


        /* ================================
           REAL SYSTEM METRICS
        ================================= */

        if (
          metricsResult.status ===
          "fulfilled"
        ) {

          const metrics =
            unwrapData(
              metricsResult.value
            );


          const localHost =
            metrics.find(
              (item) =>
                String(
                  item?.source || ""
                ).toLowerCase() ===
                  "local"
            ) ||
            metrics[0];


          if (localHost) {

            const timestamp =
              localHost.timestamp ||
              localHost.created_at ||
              new Date().toISOString();


            const cpuAlert =
              createMetricAlert({
                id:
                  `cpu-${timestamp}`,

                metricName:
                  "CPU Usage",

                value:
                  localHost.cpu_usage ??
                  localHost.cpu_utilization_percent,

                warningThreshold:
                  CPU_WARNING_THRESHOLD,

                criticalThreshold:
                  CPU_CRITICAL_THRESHOLD,

                timestamp,

              });


            if (
              cpuAlert &&
              cpuAlert.status ===
                "Active"
            ) {

              generatedAlerts.push(
                cpuAlert
              );

            }


            const memoryAlert =
              createMetricAlert({
                id:
                  `memory-${timestamp}`,

                metricName:
                  "Memory Usage",

                value:
                  localHost.memory_usage ??
                  localHost.memory_utilization_percent,

                warningThreshold:
                  MEMORY_WARNING_THRESHOLD,

                criticalThreshold:
                  MEMORY_CRITICAL_THRESHOLD,

                timestamp,

              });


            if (
              memoryAlert &&
              memoryAlert.status ===
                "Active"
            ) {

              generatedAlerts.push(
                memoryAlert
              );

            }


            const diskAlert =
              createMetricAlert({
                id:
                  `disk-${timestamp}`,

                metricName:
                  "Disk Usage",

                value:
                  localHost.disk_usage ??
                  localHost.disk_utilization_percent,

                warningThreshold:
                  DISK_WARNING_THRESHOLD,

                criticalThreshold:
                  DISK_CRITICAL_THRESHOLD,

                timestamp,

              });


            if (
              diskAlert &&
              diskAlert.status ===
                "Active"
            ) {

              generatedAlerts.push(
                diskAlert
              );

            }

          }

        }


        /* ================================
           REAL ANOMALIES
        ================================= */

        if (
          anomaliesResult.status ===
          "fulfilled"
        ) {

          const anomalies =
            unwrapData(
              anomaliesResult.value
            );


          anomalies.forEach(
            (
              anomaly,
              index
            ) => {

              const anomalyTimestamp =
                anomaly.timestamp ||
                anomaly.created_at ||
                anomaly.detected_at ||
                new Date().toISOString();


              const severity =
                String(
                  anomaly.severity ||
                  anomaly.level ||
                  "Warning"
                );


              const isCritical =
                severity.toLowerCase() ===
                "critical";


              generatedAlerts.push({

                id:
                  anomaly.id ||
                  anomaly.anomaly_id ||
                  `anomaly-${index}-${anomalyTimestamp}`,


                title:
                  anomaly.title ||
                  anomaly.anomaly_type ||
                  "Infrastructure Anomaly Detected",


                message:
                  anomaly.description ||
                  anomaly.message ||
                  "An unusual infrastructure pattern was detected by the anomaly detection engine.",


                severity:
                  isCritical
                    ? "Critical"
                    : "Warning",


                type:
                  isCritical
                    ? "critical"
                    : "warning",


                status:
                  anomaly.status ||
                  "Active",


                timestamp:
                  anomalyTimestamp,

              });

            }
          );

        }


        /* ================================
           SORT BY REAL TIMESTAMP
        ================================= */

        generatedAlerts.sort(
          (a, b) =>
            new Date(
              b.timestamp
            ).getTime() -
            new Date(
              a.timestamp
            ).getTime()
        );


        if (mounted) {

          setAlerts(
            generatedAlerts
          );

        }

      }

      catch (loadError) {

        console.error(
          "Unable to load alerts:",
          loadError
        );


        if (mounted) {

          setError(
            "Unable to load current infrastructure alerts."
          );

          setAlerts(
            []
          );

        }

      }

      finally {

        if (mounted) {

          setLoading(
            false
          );

        }

      }

    }


    loadAlerts();


    /* ====================================
       REAL-TIME REFRESH EVERY 10 SECONDS
    ==================================== */

    const interval =
      setInterval(
        loadAlerts,
        10000
      );


    return () => {

      mounted =
        false;

      clearInterval(
        interval
      );

    };

  }, []);


  /* ========================================
     FILTER
  ======================================== */

  const filteredAlerts =
    useMemo(
      () => {

        if (
          filter === "All"
        ) {
          return alerts;
        }


        return alerts.filter(
          (alert) =>
            String(
              alert.status
            ).toLowerCase() ===
            filter.toLowerCase()
        );

      },
      [
        alerts,
        filter,
      ]
    );


  /* ========================================
     REAL SUMMARY
  ======================================== */

  const activeAlerts =
    alerts.filter(
      (alert) =>
        String(
          alert.status
        ).toLowerCase() ===
        "active"
    ).length;


  const criticalAlerts =
    alerts.filter(
      (alert) =>
        String(
          alert.severity
        ).toLowerCase() ===
        "critical"
    ).length;


  const resolvedAlerts =
    alerts.filter(
      (alert) =>
        String(
          alert.status
        ).toLowerCase() ===
        "resolved"
    ).length;


  const latestEventTime =
    getLatestEventTime(
      alerts
    );


  /* ========================================
     UI
  ======================================== */

  return (

    <div
      className="page-container"
    >

      <BackButton />


      <div
        className="page-header"
      >

        <div>

          <p
            className="page-eyebrow"
          >
            SYSTEM MONITORING
          </p>


          <h1>
            Alerts & Events
          </h1>


          <p
            className="page-description"
          >
            Monitor real infrastructure
            alerts, anomaly events,
            and threshold violations
            across your environment.
          </p>

        </div>


        <div
          className="page-select-wrapper"
        >

          <Filter
            size={17}
          />


          <select
            className="page-select"
            value={filter}
            onChange={
              (event) =>
                setFilter(
                  event.target.value
                )
            }
          >

            <option>
              All
            </option>

            <option>
              Active
            </option>

            <option>
              Resolved
            </option>

          </select>

        </div>

      </div>


      {/* SUMMARY */}

      <div
        className="stats-grid"
      >

        <div
          className="stat-card"
        >

          <div
            className="stat-icon orange"
          >

            <Bell
              size={22}
            />

          </div>


          <div>

            <span>
              Active Alerts
            </span>

            <h2>
              {activeAlerts}
            </h2>

            <small>
              Require monitoring
            </small>

          </div>

        </div>


        <div
          className="stat-card"
        >

          <div
            className="stat-icon red"
          >

            <CircleAlert
              size={22}
            />

          </div>


          <div>

            <span>
              Critical
            </span>

            <h2>
              {criticalAlerts}
            </h2>

            <small>
              Immediate attention
            </small>

          </div>

        </div>


        <div
          className="stat-card"
        >

          <div
            className="stat-icon green"
          >

            <CheckCircle2
              size={22}
            />

          </div>


          <div>

            <span>
              Resolved
            </span>

            <h2>
              {resolvedAlerts}
            </h2>

            <small>
              Successfully handled
            </small>

          </div>

        </div>


        <div
          className="stat-card"
        >

          <div
            className="stat-icon cyan"
          >

            <Clock3
              size={22}
            />

          </div>


          <div>

            <span>
              Latest Event
            </span>

            <h2>
              {latestEventTime}
            </h2>

            <small>
              Since latest detected event
            </small>

          </div>

        </div>

      </div>


      {/* ALERT LIST */}

      <section
        className="panel"
      >

        <div
          className="panel-title"
        >

          <div>

            <h2>

              <Bell
                size={20}
              />

              Recent Alerts & Events

            </h2>


            <p>
              Latest activity detected
              from the CloudOps backend.
            </p>

          </div>


          <span
            className="pod-count"
          >

            {filteredAlerts.length} Events

          </span>

        </div>


        <div
          className="recommendation-list"
        >

          {loading && (

            <div
              className="action-empty-state"
            >

              Loading real alerts...

            </div>

          )}


          {!loading &&
            error && (

              <div
                className="action-empty-state"
              >

                <Activity
                  size={32}
                />

                <h3>
                  Alert Data Unavailable
                </h3>

                <p>
                  {error}
                </p>

              </div>

            )}


          {!loading &&
            !error &&
            filteredAlerts.length === 0 && (

              <div
                className="action-empty-state"
              >

                <CheckCircle2
                  size={32}
                />

                <h3>
                  No Current Alerts
                </h3>

                <p>
                  No active anomalies or
                  resource threshold violations
                  were detected from the latest
                  backend data.
                </p>

              </div>

            )}


          {!loading &&
            !error &&
            filteredAlerts.map(
              (alert) => (

                <div
                  className="recommendation-item"
                  key={alert.id}
                >

                  <div
                    className={`recommendation-icon ${alert.type}`}
                  >

                    {getIcon(
                      alert.type
                    )}

                  </div>


                  <div
                    className="recommendation-content"
                  >

                    <h3>
                      {alert.title}
                    </h3>


                    <p>
                      {alert.message}
                    </p>


                    <div
                      className="alert-meta"
                    >

                      <span>
                        {alert.severity}
                      </span>

                      <span>
                        •
                      </span>

                      <span>
                        {formatEventTime(
                          alert.timestamp
                        )}
                      </span>

                    </div>

                  </div>


                  <span
                    className={`status-badge ${
                      String(
                        alert.status
                      ).toLowerCase() ===
                      "active"
                        ? alert.type ===
                          "critical"
                          ? "failed"
                          : "warning"
                        : "healthy"
                    }`}
                  >

                    <span />

                    {alert.status}

                  </span>

                </div>

              )
            )}

        </div>

      </section>

    </div>

  );

}