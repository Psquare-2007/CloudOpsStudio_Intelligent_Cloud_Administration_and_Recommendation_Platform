import React, { useEffect, useMemo, useState } from "react";
import BackButton from "../components/BackButton";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  HardDrive,
  MemoryStick,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Wifi,
  XCircle,
} from "lucide-react";

import "../styles/Telemetry.css";

const clampPercentage = (value) => {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return 0;
  }

  return Math.max(0, Math.min(100, number));
};

const getStatus = (value) => {
  if (value >= 90) {
    return "critical";
  }

  if (value >= 70) {
    return "warning";
  }

  return "healthy";
};

const getHealthStatus = (resource) => {
  const highestUsage = Math.max(
    resource.cpu,
    resource.memory,
    resource.disk
  );

  if (highestUsage >= 90) {
    return "Critical";
  }

  if (highestUsage >= 70) {
    return "Warning";
  }

  return "Healthy";
};

const initialResources = [
  {
    id: 1,
    name: "cloudops-master-01",
    source: "Kubernetes",
    cpu: 38,
    memory: 62,
    disk: 45,
  },
  {
    id: 2,
    name: "cloudops-worker-01",
    source: "Kubernetes",
    cpu: 57,
    memory: 68,
    disk: 51,
  },
  {
    id: 3,
    name: "cloudops-worker-02",
    source: "Kubernetes",
    cpu: 82,
    memory: 76,
    disk: 64,
  },
  {
    id: 4,
    name: "database-service",
    source: "Database",
    cpu: 45,
    memory: 91,
    disk: 72,
  },
  {
    id: 5,
    name: "api-gateway",
    source: "Application",
    cpu: 28,
    memory: 43,
    disk: 36,
  },
  {
    id: 6,
    name: "storage-node-01",
    source: "Storage",
    cpu: 22,
    memory: 48,
    disk: 94,
  },
];

export default function Telemetry() {
  const [resources, setResources] = useState(initialResources);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const calculateMetrics = (data) => {
    if (!data.length) {
      return {
        cpu: 0,
        memory: 0,
        disk: 0,
      };
    }

    const total = data.length;

    const cpu =
      data.reduce((sum, item) => sum + item.cpu, 0) / total;

    const memory =
      data.reduce((sum, item) => sum + item.memory, 0) / total;

    const disk =
      data.reduce((sum, item) => sum + item.disk, 0) / total;

    return {
      cpu: clampPercentage(Math.round(cpu)),
      memory: clampPercentage(Math.round(memory)),
      disk: clampPercentage(Math.round(disk)),
    };
  };

  const metrics = useMemo(() => {
    return calculateMetrics(resources);
  }, [resources]);

  const resourceSummary = useMemo(() => {
    const healthy = resources.filter(
      (resource) =>
        getHealthStatus(resource) === "Healthy"
    ).length;

    const warning = resources.filter(
      (resource) =>
        getHealthStatus(resource) === "Warning"
    ).length;

    const critical = resources.filter(
      (resource) =>
        getHealthStatus(resource) === "Critical"
    ).length;

    const overallHealth = resources.length
      ? Math.round(
          ((healthy * 100) +
            (warning * 55) +
            (critical * 15)) /
            resources.length
        )
      : 0;

    return {
      total: resources.length,
      healthy,
      warning,
      critical,
      attention: warning + critical,
      overallHealth: clampPercentage(overallHealth),
    };
  }, [resources]);

  const filteredResources = useMemo(() => {
    return resources.filter((resource) => {
      const resourceStatus = getHealthStatus(resource);

      const matchesSearch = resource.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" ||
        resourceStatus === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [resources, search, statusFilter]);

  const refreshTelemetry = () => {
    setRefreshing(true);

    setTimeout(() => {
      setResources((previousResources) =>
        previousResources.map((resource) => ({
          ...resource,

          cpu: clampPercentage(
            resource.cpu +
              Math.floor(Math.random() * 17) -
              8
          ),

          memory: clampPercentage(
            resource.memory +
              Math.floor(Math.random() * 13) -
              6
          ),

          disk: clampPercentage(
            resource.disk +
              Math.floor(Math.random() * 9) -
              4
          ),
        }))
      );

      setRefreshing(false);
    }, 700);
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setResources((previousResources) =>
        previousResources.map((resource) => ({
          ...resource,

          cpu: clampPercentage(
            resource.cpu +
              Math.floor(Math.random() * 7) -
              3
          ),

          memory: clampPercentage(
            resource.memory +
              Math.floor(Math.random() * 5) -
              2
          ),
        }))
      );
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const CircularProgress = ({
    value,
    type,
    label,
  }) => {
    const safeValue = clampPercentage(value);

    return (
      <div
        className={`telemetry-circle ${type}`}
        style={{
          "--progress": `${safeValue * 3.6}deg`,
        }}
      >
        <div className="telemetry-circle-inner">
          <strong>{safeValue}%</strong>

          <span>{label}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="telemetry-page">
      {/* HEADER */}
      <BackButton/>
      <div className="telemetry-header">
        <div>
          <div className="telemetry-eyebrow">
            REAL-TIME INFRASTRUCTURE MONITORING
          </div>

          <h1>Telemetry</h1>

          <p>
            Monitor live infrastructure performance,
            resource utilization, and system health across
            your environment.
          </p>
        </div>

        <div className="telemetry-header-actions">
          <div className="telemetry-live-status">
            <span />

            Live Monitoring
          </div>

          <button
            type="button"
            className="telemetry-refresh-button"
            onClick={refreshTelemetry}
            disabled={refreshing}
          >
            <RefreshCw
              size={18}
              className={
                refreshing
                  ? "telemetry-spin"
                  : ""
              }
            />

            {refreshing
              ? "Refreshing..."
              : "Refresh Data"}
          </button>
        </div>
      </div>

      {/* SUMMARY */}

      <div className="telemetry-stats">
        <div className="telemetry-stat-card cyan-card">
          <div className="telemetry-icon cyan">
            <Server size={23} />
          </div>

          <div>
            <span>Monitored Resources</span>

            <h2>{resourceSummary.total}</h2>

            <small>
              Active telemetry sources
            </small>
          </div>
        </div>

        <div className="telemetry-stat-card green-card">
          <div className="telemetry-icon green">
            <CheckCircle2 size={23} />
          </div>

          <div>
            <span>Healthy Resources</span>

            <h2>{resourceSummary.healthy}</h2>

            <small>
              Operating normally
            </small>
          </div>
        </div>

        <div className="telemetry-stat-card warning-card">
          <div className="telemetry-icon yellow">
            <AlertTriangle size={23} />
          </div>

          <div>
            <span>Attention Required</span>

            <h2>{resourceSummary.attention}</h2>

            <small>
              {resourceSummary.critical} critical ·{" "}
              {resourceSummary.warning} warning
            </small>
          </div>
        </div>

        <div className="telemetry-stat-card purple-card">
          <div className="telemetry-icon purple">
            <Activity size={23} />
          </div>

          <div>
            <span>System Health</span>

            <h2>
              {resourceSummary.overallHealth}%
            </h2>

            <small>
              Infrastructure health score
            </small>
          </div>
        </div>
      </div>

      {/* UTILIZATION */}

      <div className="telemetry-overview">
        <div className="telemetry-overview-card">
          <div className="telemetry-card-top">
            <div className="overview-title">
              <Cpu size={19} />

              CPU Utilization
            </div>

            <div className="telemetry-live-label">
              <span />

              LIVE
            </div>
          </div>

          <div className="telemetry-utilization-content">
            <CircularProgress
              value={metrics.cpu}
              type={getStatus(metrics.cpu)}
              label="Average"
            />

            <div className="telemetry-utilization-info">
              <h2>CPU Performance</h2>

              <p>
                Average processor utilization across
                all monitored infrastructure resources.
              </p>

              <div className="utilization-bar">
                <div
                  className={`utilization-fill ${getStatus(
                    metrics.cpu
                  )}`}
                  style={{
                    width: `${metrics.cpu}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="telemetry-overview-card">
          <div className="telemetry-card-top">
            <div className="overview-title">
              <MemoryStick size={19} />

              Memory Utilization
            </div>

            <div className="telemetry-live-label">
              <span />

              LIVE
            </div>
          </div>

          <div className="telemetry-utilization-content">
            <CircularProgress
              value={metrics.memory}
              type={getStatus(metrics.memory)}
              label="Average"
            />

            <div className="telemetry-utilization-info">
              <h2>Memory Consumption</h2>

              <p>
                Current memory allocation and consumption
                across monitored workloads.
              </p>

              <div className="utilization-bar">
                <div
                  className={`utilization-fill memory ${getStatus(
                    metrics.memory
                  )}`}
                  style={{
                    width: `${metrics.memory}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* STORAGE */}

      <div className="telemetry-storage-card">
        <div className="telemetry-icon yellow">
          <HardDrive size={22} />
        </div>

        <div className="storage-main">
          <span>Storage Utilization</span>

          <strong>{metrics.disk}%</strong>

          <small>
            Average disk consumption across infrastructure
            resources
          </small>
        </div>

        <div className="storage-progress-area">
          <div className="utilization-bar storage-bar">
            <div
              className={`utilization-fill ${getStatus(
                metrics.disk
              )}`}
              style={{
                width: `${metrics.disk}%`,
              }}
            />
          </div>

          <div className="storage-scale">
            <span>0%</span>

            <span>50%</span>

            <span>100%</span>
          </div>
        </div>
      </div>

      {/* RESOURCES */}

      <section className="telemetry-panel">
        <div className="telemetry-panel-header">
          <div>
            <h2>
              <Database size={20} />

              Infrastructure Resources
            </h2>

            <p>
              Live telemetry data collected from monitored
              infrastructure.
            </p>
          </div>

          <div className="telemetry-table-actions">
            <div className="telemetry-search">
              <Search size={17} />

              <input
                type="text"
                placeholder="Search resources..."
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="All">
                All Status
              </option>

              <option value="Healthy">
                Healthy
              </option>

              <option value="Warning">
                Warning
              </option>

              <option value="Critical">
                Critical
              </option>
            </select>
          </div>
        </div>

        <div className="telemetry-table-wrapper">
          <table className="telemetry-table">
            <thead>
              <tr>
                <th>Resource</th>

                <th>Source</th>

                <th>CPU</th>

                <th>Memory</th>

                <th>Disk</th>

                <th>Health</th>
              </tr>
            </thead>

            <tbody>
              {filteredResources.length === 0 ? (
                <tr>
                  <td
                    colSpan="6"
                    className="telemetry-empty"
                  >
                    No matching resources found.
                  </td>
                </tr>
              ) : (
                filteredResources.map(
                  (resource) => {
                    const health =
                      getHealthStatus(resource);

                    return (
                      <tr key={resource.id}>
                        <td>
                          <div className="telemetry-resource">
                            <Server size={17} />

                            <span>
                              {resource.name}
                            </span>
                          </div>
                        </td>

                        <td>
                          <span className="source-badge">
                            {resource.source}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`usage-value ${getStatus(
                              resource.cpu
                            )}`}
                          >
                            {resource.cpu}%
                          </span>
                        </td>

                        <td>
                          <span
                            className={`usage-value ${getStatus(
                              resource.memory
                            )}`}
                          >
                            {resource.memory}%
                          </span>
                        </td>

                        <td>
                          <span
                            className={`usage-value ${getStatus(
                              resource.disk
                            )}`}
                          >
                            {resource.disk}%
                          </span>
                        </td>

                        <td>
                          <span
                            className={`telemetry-status ${health.toLowerCase()}`}
                          >
                            <span />

                            {health}
                          </span>
                        </td>
                      </tr>
                    );
                  }
                )
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* FOOTER */}

      <div className="telemetry-footer">
        <span>
          <Wifi size={14} />

          Connected to cloudops-cluster
        </span>

        <span>
          <span className="telemetry-live-dot" />

          Telemetry updates every 5 seconds
        </span>
      </div>
    </div>
  );
}