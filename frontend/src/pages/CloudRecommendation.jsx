import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
const MONITORING_API_URL =
  "http://localhost:8080/api/monitoring/system";

const RECOMMENDATION_API_URL =
 "http://localhost:8080/api/recommendations/cloud-services";
import BackButton from "../components/BackButton";
import "../styles/cloudrecommendation.css";




const formatNumber = (value, decimals = 2) => {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "0";
  }

  return number.toFixed(decimals);
};

const formatBytes = (bytes) => {
  const value = Number(bytes) || 0;

  if (value === 0) return "0 B";

  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(
    Math.floor(Math.log(value) / Math.log(1024)),
    units.length - 1
  );

  return `${(value / Math.pow(1024, index)).toFixed(
    index === 0 ? 0 : 2
  )} ${units[index]}`;
};

const formatUptime = (seconds) => {
  const totalSeconds = Number(seconds) || 0;

  if (totalSeconds <= 0) return "N/A";

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  const parts = [];

  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0 || parts.length === 0) parts.push(`${minutes}m`);

  return parts.join(" ");
};

const formatTimestamp = (timestamp) => {
  if (!timestamp) return "N/A";

  try {
    return new Date(timestamp).toLocaleString();
  } catch {
    return timestamp;
  }
};

const getCpuValue = (resource) => {
  const utilization = Number(resource?.cpu_utilization_percent);

  if (Number.isFinite(utilization)) {
    return utilization;
  }

  return Number(resource?.cpu_usage) || 0;
}; 

const getMemoryValue = (resource) => {
  const utilization = Number(resource?.memory_utilization_percent);

  if (Number.isFinite(utilization)) {
    return utilization;
  }

  return 0;
};

const getResourceLabel = (resource) => {
  if (!resource) return "";

  if (resource.source === "local") {
    return `🖥️ ${resource.resource_id}`;
  }

  if (resource.source === "docker") {
    return `🐳 ${resource.resource_id}`;
  }

  if (resource.source === "kubernetes") {
    return `☸️ ${resource.resource_id}`;
  }

  return resource.resource_id;
};

const getStatus = (value) => {
  if (value >= 90) return "critical";
  if (value >= 75) return "warning";
  return "healthy";
};

const CloudRecommendation = () => {

  const navigate = useNavigate();

  const [resources, setResources] = useState([]);
  const [selectedResourceId, setSelectedResourceId] = useState("");
  const [loading, setLoading] = useState(false);
  const [monitoringError, setMonitoringError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [recommendation, setRecommendation] = useState(null);

  const fetchResources = useCallback(async () => {
    setLoading(true);
    setMonitoringError("");

    try {
      console.log("Fetching monitoring data from:", MONITORING_API_URL);

      const response = await axios.get(MONITORING_API_URL, {
        timeout: 30000,
      });

      console.log("Monitoring API response:", response.data);

      /*
        Backend response format:

        {
          success: true,
          data: [
            {...},
            {...}
          ]
        }

        Therefore the resources are response.data.data
      */

      const responseBody = response.data;

      let resourceData = [];

      if (Array.isArray(responseBody)) {
        resourceData = responseBody;
      } else if (Array.isArray(responseBody?.data)) {
        resourceData = responseBody.data;
      } else if (Array.isArray(responseBody?.resources)) {
        resourceData = responseBody.resources;
      }

      if (!Array.isArray(resourceData)) {
        throw new Error("Backend returned an invalid monitoring response");
      }

      setResources(resourceData);
      setLastUpdated(new Date());

      /*
        Automatically select the first resource if nothing
        is currently selected.
      */
      setSelectedResourceId((currentSelected) => {
        const stillExists = resourceData.some(
          (resource) => resource.resource_id === currentSelected
        );

        if (stillExists) {
          return currentSelected;
        }

        return resourceData.length > 0
          ? resourceData[0].resource_id
          : "";
      });
    } catch (error) {
      console.error("Monitoring request failed:", error);

      setResources([]);
      setSelectedResourceId("");

      if (error.code === "ECONNABORTED") {
        setMonitoringError(
          "Monitoring request timed out. Please check whether the backend is running."
        );
      } else if (error.response) {
        setMonitoringError(
          `Monitoring request failed with status ${error.response.status}`
        );
      } else {
        setMonitoringError(
          error.message || "Unable to connect to monitoring service"
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResources();
  }, [fetchResources]);

  const localResources = useMemo(() => {
    return resources.filter(
      (resource) =>
        resource.source === "local" ||
        resource.resource_type === "host"
    );
  }, [resources]);

  const dockerResources = useMemo(() => {
    return resources.filter(
      (resource) =>
        resource.source === "docker" ||
        resource.resource_type === "container"
    );
  }, [resources]);

  const kubernetesResources = useMemo(() => {
    return resources.filter(
      (resource) =>
        resource.source === "kubernetes" ||
        resource.resource_type === "pod"
    );
  }, [resources]);

  const selectedResource = useMemo(() => {
    return (
      resources.find(
        (resource) => resource.resource_id === selectedResourceId
      ) || null
    );
  }, [resources, selectedResourceId]);

  const summary = useMemo(() => {
    if (resources.length === 0) {
      return {
        total: 0,
        local: 0,
        docker: 0,
        kubernetes: 0,
        critical: 0,
        warning: 0,
      };
    }

    let critical = 0;
    let warning = 0;

    resources.forEach((resource) => {
      const highestMetric = Math.max(
        getCpuValue(resource),
        getMemoryValue(resource),
        Number(resource.disk_usage) || 0
      );

      if (highestMetric >= 90) {
        critical += 1;
      } else if (highestMetric >= 75) {
        warning += 1;
      }
    });

    return {
      total: resources.length,
      local: localResources.length,
      docker: dockerResources.length,
      kubernetes: kubernetesResources.length,
      critical,
      warning,
    };
  }, [resources, localResources, dockerResources, kubernetesResources]);

   

 const runCloudAnalysis = async () => {
  try {
    setAnalysisLoading(true);
    setAnalysisError("");
    setRecommendation(null);

    /*
      1. Get grouped infrastructure resources.

      groupResourcesForAnalysis() returns an object like:

      {
        compute: {...},
        database: {...},
        kubernetes: {...},
        storage: {...}
      }

      Convert it to an array so we can use for...of.
    */
    const groupedResources =
      groupResourcesForAnalysis();

    const groups = Object.values(
      groupedResources
    ).filter(
      (group) =>
        group &&
        group.resources &&
        group.resources.length > 0
    );

    /*
      Safety check
    */
    if (groups.length === 0) {
      setAnalysisError(
        "No infrastructure resources available for analysis."
      );
      return;
    }

    console.log(
      "Infrastructure groups:",
      groups
    );

    /*
      2. Store recommendation result
      for each infrastructure group.
    */
    const groupResults = {};

    /*
      3. Analyze every group
    */
    for (const group of groups) {
      try {
        /*
          Convert detected telemetry
          into the exact payload expected
          by the Go backend.
        */
        const requestPayload =
          createGroupWorkload(group);

        console.log(
          `Sending ${group.name} recommendation request:`,
          requestPayload
        );

        /*
          4. Call recommendation API

          IMPORTANT:
          Send requestPayload directly.

          DO NOT do:

          {
            workload: requestPayload
          }

          because the backend expects:

          workload: "kubernetes"

          not:

          workload: {
            workload: "kubernetes"
          }
        */
        const response = await axios.post(
          RECOMMENDATION_API_URL,
          requestPayload,
          {
            timeout: 60000,
          }
        );

        console.log(
          `${group.name} recommendation response:`,
          response.data
        );

        /*
          Store successful result
        */
        groupResults[group.id] = {
          id: group.id,

          name: group.name,

          resource_count:
            group.resources.length,

          recommendation:
            response.data,

          error: null,
        };

      } catch (error) {
        console.error(
          `${group.name} analysis failed:`,
          error
        );

        /*
          Extract backend error safely
        */
        const errorMessage =
          error.response?.data?.error ||
          error.response?.data?.message ||
          error.response?.data?.data?.error ||
          error.message ||
          "Recommendation request failed";

        /*
          Store failed result
          without stopping other groups.
        */
        groupResults[group.id] = {
          id: group.id,

          name: group.name,

          resource_count:
            group.resources.length,

          recommendation: null,

          error:
            errorMessage,
        };
      }
    }

    /*
      5. Save complete analysis
      result to React state.
    */
    const finalRecommendation = {
      success: true,

      generated_at:
        new Date().toISOString(),

      total_resources:
        resources.length,

      total_groups:
        groups.length,

      groups:
        groupResults,
    };

    console.log(
      "Final cloud analysis:",
      finalRecommendation
    );

    sessionStorage.setItem(
  "cloudRecommendationResult",
  JSON.stringify(finalRecommendation)
);

window.open(
  "/recommendation-details",
  "_blank"
);

  } catch (error) {
    console.error(
      "Cloud analysis failed:",
      error
    );

    setAnalysisError(
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      "Cloud analysis failed"
    );

  } finally {
    /*
      Always stop loading,
      even if an error occurs.
    */
    setAnalysisLoading(false);
  }
};

  /* =========================================================
   RESOURCE GROUP DETECTION
========================================================= */

const getResourceGroup = (resource) => {
  const source = String(
    resource?.source || ""
  ).toLowerCase();

  const type = String(
    resource?.resource_type || ""
  ).toLowerCase();

  const id = String(
    resource?.resource_id || ""
  ).toLowerCase();


  /* =========================
     DATABASE
  ========================= */

  if (
    type.includes("database") ||
    type.includes("mysql") ||
    type.includes("postgres") ||
    type.includes("postgresql") ||
    type.includes("mongodb") ||
    id.includes("mysql") ||
    id.includes("postgres") ||
    id.includes("mongo")
  ) {
    return {
      id: "database",
      name: "Database",
    };
  }


  /* =========================
     STORAGE
  ========================= */

  if (
    type.includes("storage") ||
    type.includes("volume") ||
    type.includes("disk") ||
    id.includes("storage") ||
    id.includes("volume")
  ) {
    return {
      id: "storage",
      name: "Storage",
    };
  }


  /* =========================
     NETWORKING
  ========================= */

  if (
    type.includes("network") ||
    type.includes("gateway") ||
    type.includes("loadbalancer") ||
    type.includes("load_balancer") ||
    id.includes("network") ||
    id.includes("gateway")
  ) {
    return {
      id: "networking",
      name: "Networking",
    };
  }


  /* =========================
     KUBERNETES
  ========================= */

  if (
    source.includes("kubernetes") ||
    type.includes("pod") ||
    type.includes("deployment") ||
    type.includes("node") ||
    type.includes("namespace")
  ) {
    return {
      id: "kubernetes",
      name: "Kubernetes",
    };
  }


  /* =========================
     COMPUTE
  ========================= */

  return {
    id: "compute",
    name: "Compute",
  };
};


/* =========================================================
   GROUP ALL MONITORED RESOURCES
========================================================= */

const groupResourcesForAnalysis = () => {
  const groups = {};

  resources.forEach((resource) => {
    const group = getResourceGroup(resource);

    if (!groups[group.id]) {
      groups[group.id] = {
        id: group.id,
        name: group.name,
        resources: [],
      };
    }

    groups[group.id].resources.push(resource);
  });

  return groups;
};


/* =========================================================
   CREATE ONE WORKLOAD FOR EACH GROUP
========================================================= */

const createGroupWorkload = (group) => {
  const groupResources = group.resources || [];


  /* =========================
     GET AVERAGE
  ========================= */

  const getAverage = (...fieldNames) => {
    const values = groupResources
      .map((resource) => {
        for (const field of fieldNames) {
          const value = Number(resource?.[field]);

          if (Number.isFinite(value)) {
            return value;
          }
        }

        return null;
      })
      .filter((value) => value !== null);

    if (values.length === 0) {
      return 0;
    }

    return (
      values.reduce(
        (sum, value) => sum + value,
        0
      ) / values.length
    );
  };


  /* =========================
     GET MAX
  ========================= */

  const getMax = (...fieldNames) => {
    const values = groupResources
      .map((resource) => {
        for (const field of fieldNames) {
          const value = Number(resource?.[field]);

          if (Number.isFinite(value)) {
            return value;
          }
        }

        return null;
      })
      .filter((value) => value !== null);

    if (values.length === 0) {
      return 0;
    }

    return Math.max(...values);
  };


  /* =========================
     GET TOTAL
  ========================= */

  const getTotal = (...fieldNames) => {
    return groupResources.reduce(
      (sum, resource) => {
        for (const field of fieldNames) {
          const value = Number(resource?.[field]);

          if (Number.isFinite(value)) {
            return sum + value;
          }
        }

        return sum;
      },
      0
    );
  };


  /* =========================
     GROUP → CLOUD WORKLOAD
  ========================= */

  let workload = "general_application";

  let requiredCategory = "compute";

  let managedServiceRequired = false;


  switch (group.id) {
    case "kubernetes":
      workload = "kubernetes";
      requiredCategory = "containers";
      managedServiceRequired = true;
      break;

    case "database":
      workload = "database";
      requiredCategory = "database";
      managedServiceRequired = true;
      break;

    case "storage":
      workload = "general_application";
      requiredCategory = "storage";
      managedServiceRequired = true;
      break;

    case "networking":
      workload = "general_application";
      requiredCategory = "networking";
      managedServiceRequired = true;
      break;

    case "compute":
    default:
      workload = "general_application";
      requiredCategory = "compute";
      managedServiceRequired = false;
      break;
  }


  /* =========================
     METRIC CONVERSION
  ========================= */

  const averageCPU =
    getAverage("cpu_utilization_percent");

  const maxCPU =
    getMax("cpu_utilization_percent");


  /*
    Backend expects CPU cores.

    If monitoring only gives percentage,
    we use a baseline conversion.

    Adjust DEFAULT_CPU_CORES later if
    your monitoring provides actual cores.
  */

  const DEFAULT_CPU_CORES = 4;

  const expectedCPU =
    Math.max(
      1,
      (maxCPU / 100) * DEFAULT_CPU_CORES
    );


  /*
    Backend expects memory in GB.

    If memory_usage is already in bytes,
    convert bytes → GB.
  */

  const averageMemoryUsage =
    getAverage("memory_usage");

  const expectedMemoryGB =
    averageMemoryUsage > 0
      ? averageMemoryUsage / (1024 ** 3)
      : 4;


  /*
    Disk/storage.

    Backend expects GB.

    If disk_usage is only a percentage,
    use a baseline capacity estimate.
  */

  const averageDisk =
    getAverage("disk_usage");

  const DEFAULT_STORAGE_GB = 100;

  const expectedStorageGB =
    averageDisk > 0
      ? Math.max(
          10,
          (averageDisk / 100) *
            DEFAULT_STORAGE_GB
        )
      : DEFAULT_STORAGE_GB;


  /*
    Network.

    Backend expects GB.

    Convert bytes → GB if telemetry
    values are byte counters.
  */

  const totalNetworkBytes =
    getTotal(
      "network_sent",
      "network_received"
    );

  const expectedNetworkGB =
    totalNetworkBytes > 0
      ? totalNetworkBytes / (1024 ** 3)
      : 50;


  /* =========================
     FINAL BACKEND REQUEST
  ========================= */

  return {
    workload,

    required_category:
      requiredCategory,

    region:
      "us-east-1",

    budget_monthly_usd:
      500,

    expected_cpu:
      Number(
        expectedCPU.toFixed(2)
      ),

    expected_memory_gb:
      Number(
        expectedMemoryGB.toFixed(2)
      ),

    expected_storage_gb:
      Number(
        expectedStorageGB.toFixed(2)
      ),

    expected_network_gb:
      Number(
        expectedNetworkGB.toFixed(2)
      ),

    availability_requirement:
      "high",

    latency_requirement:
      "low",

    compliance_requirements:
      [],

    existing_provider:
      "",

    portability_required:
      true,

    managed_service_required:
      managedServiceRequired,

    ai_required:
      false,
  };
};


  

  const renderResourceOption = (resource) => {
    const cpu = getCpuValue(resource);
    const memory = getMemoryValue(resource);
    const disk = Number(resource.disk_usage) || 0;

    return (
      <option
        key={`${resource.source}-${resource.resource_id}`}
        value={resource.resource_id}
      >
        [{resource.source.toUpperCase()}] {resource.resource_id}
        {" | CPU: "}
        {formatNumber(cpu)}%
        {" | Memory: "}
        {formatNumber(memory)}%
        {" | Disk: "}
        {formatNumber(disk)}%
      </option>
    );
  };

  const renderMetricBar = (label, value, suffix = "%") => {
    const numericValue = Math.max(0, Math.min(Number(value) || 0, 100));
    const status = getStatus(numericValue);

    return (
      <div className="metric-row">
        <div className="metric-header">
          <span>{label}</span>
          <strong>
            {formatNumber(numericValue)}
            {suffix}
          </strong>
        </div>

        <div className="metric-track">
          <div
            className={`metric-fill ${status}`}
            style={{ width: `${numericValue}%` }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="cloud-recommendation-page">
      <BackButton/>
    
      <div className="page-header">
        <div>
          <div className="eyebrow">CLOUD INTELLIGENCE ENGINE</div>

          <h1>Cloud Service Recommendation</h1>

          <p>
            Analyze live infrastructure telemetry, evaluate cloud deployment
            options and identify the most suitable provider for the selected
            workload.
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={fetchResources}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "↻ Refresh Resources"}
          </button>

          <button
  type="button"
  className="primary-button"
  onClick={runCloudAnalysis}
  disabled={resources.length === 0 || analysisLoading}
>
  {analysisLoading
    ? "Analyzing..."
    : "⚡ Analyze Infrastructure"}
</button>
        </div>
      </div>

      {monitoringError && (
        <div className="error-panel">
          <strong>Monitoring Data Error</strong>
          <span>{monitoringError}</span>

          <button type="button" onClick={fetchResources}>
            Try Again
          </button>
        </div>
      )}

      {/* =========================
          INFRASTRUCTURE SUMMARY
      ========================== */}

      <section className="section">
        <div className="section-label">LIVE INFRASTRUCTURE</div>

        <div className="section-heading">
          <div>
            <h2>Infrastructure Resources</h2>

            <p>
  Analyze detected local systems, Docker containers, and Kubernetes
  workloads to generate cloud service recommendations based on
  infrastructure resource groups.
</p>
          </div>

          <div className="connection-status">
            <span
              className={`status-dot ${
                monitoringError ? "offline" : "online"
              }`}
            />
            {monitoringError ? "Connection Error" : "System Connected"}
          </div>
        </div>

        <div className="summary-grid">
          <div className="summary-card">
            <span className="summary-label">Total Resources</span>
            <strong>{summary.total}</strong>
          </div>

          <div className="summary-card">
            <span className="summary-label">Local Systems</span>
            <strong>{summary.local}</strong>
          </div>

          <div className="summary-card">
            <span className="summary-label">Docker Containers</span>
            <strong>{summary.docker}</strong>
          </div>

          <div className="summary-card">
            <span className="summary-label">Kubernetes Pods</span>
            <strong>{summary.kubernetes}</strong>
          </div>

          <div className="summary-card warning-card">
            <span className="summary-label">Warning Resources</span>
            <strong>{summary.warning}</strong>
          </div>

          <div className="summary-card critical-card">
            <span className="summary-label">Critical Resources</span>
            <strong>{summary.critical}</strong>
          </div>
        </div>
      </section>

      {/* =========================
          RESOURCE SELECTION
      ========================== */}

      <section className="section resource-selection-section">
        <div className="section-label">WORKLOAD SELECTION</div>

        <h2>Select Infrastructure Resource</h2>

        <div className="resource-select-wrapper">
          <select
            value={selectedResourceId}
            onChange={(event) => {
              setSelectedResourceId(event.target.value);
              setRecommendation(null);
              setAnalysisError("");
            }}
            disabled={loading || resources.length === 0}
          >
            {resources.length === 0 && (
              <option value="">No infrastructure resources found</option>
            )}

            {localResources.length > 0 && (
              <optgroup label={`🖥️ Local Systems (${localResources.length})`}>
                {localResources.map(renderResourceOption)}
              </optgroup>
            )}

            {dockerResources.length > 0 && (
              <optgroup
                label={`🐳 Docker Containers (${dockerResources.length})`}
              >
                {dockerResources.map(renderResourceOption)}
              </optgroup>
            )}

            {kubernetesResources.length > 0 && (
              <optgroup
                label={`☸️ Kubernetes Pods (${kubernetesResources.length})`}
              >
                {kubernetesResources.map(renderResourceOption)}
              </optgroup>
            )}
          </select>

          <span className="resource-count">
            {resources.length} resource
            {resources.length !== 1 ? "s" : ""} available
          </span>
        </div>
      </section>

      {/* =========================
          ALL RESOURCES TABLE
      ========================== */}

      <section className="section">
        <div className="section-heading">
          <div>
            <div className="section-label">RESOURCE INVENTORY</div>
            <h2>All Detected Resources</h2>
          </div>

          {lastUpdated && (
            <span className="last-updated">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </span>
          )}
        </div>

        {loading ? (
          <div className="empty-state">Loading infrastructure resources...</div>
        ) : resources.length === 0 ? (
          <div className="empty-state">
            <h3>No Infrastructure Resources Found</h3>
            <p>
              No monitoring resources were returned by the backend. Refresh the
              monitoring data and try again.
            </p>

            <button type="button" onClick={fetchResources}>
              Refresh Resources
            </button>
          </div>
        ) : (
          <div className="resource-table-wrapper">
            <table className="resource-table">
              <thead>
                <tr>
                  <th>Source</th>
                  <th>Resource ID</th>
                  <th>Type</th>
                  <th>CPU</th>
                  <th>Memory</th>
                  <th>Disk</th>
                  <th>Network Sent</th>
                  <th>Network Received</th>
                  <th>Timestamp</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {resources.map((resource) => {
                  const cpu = getCpuValue(resource);
                  const memory = getMemoryValue(resource);
                  const disk = Number(resource.disk_usage) || 0;

                  const highestUsage = Math.max(cpu, memory, disk);
                  const status = getStatus(highestUsage);

                  return (
                    <tr
                      key={`${resource.source}-${resource.resource_id}`}
                      className={
                        selectedResourceId === resource.resource_id
                          ? "selected-row"
                          : ""
                      }
                      onClick={() => {
                        setSelectedResourceId(resource.resource_id);
                        setRecommendation(null);
                        setAnalysisError("");
                      }}
                    >
                      <td>
                        <span
                          className={`source-badge ${resource.source}`}
                        >
                          {resource.source === "local"
                            ? "🖥️ LOCAL"
                            : resource.source === "docker"
                            ? "🐳 DOCKER"
                            : "☸️ KUBERNETES"}
                        </span>
                      </td>

                      <td className="resource-id-cell">
                        {resource.resource_id}
                      </td>

                      <td>{resource.resource_type}</td>

                      <td>{formatNumber(cpu)}%</td>

                      <td>{formatNumber(memory)}%</td>

                      <td>
  {Number(resource.disk_usage) > 0
    ? `${formatNumber(resource.disk_usage)}%`
    : "N/A"}
</td>

                      <td>{formatBytes(resource.network_sent)}</td>

                      <td>{formatBytes(resource.network_received)}</td>

                      <td>{formatTimestamp(resource.timestamp)}</td>

                      <td>
                        <span className={`health-badge ${status}`}>
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* =========================
          SELECTED RESOURCE
      ========================== */}

      <section className="section selected-resource-section">
        <div className="section-label">SELECTED WORKLOAD</div>

        <h2>Current Infrastructure Snapshot</h2>

        {!selectedResource ? (
          <div className="empty-state">
            <h3>No Resource Selected</h3>
            <p>
              Select a local system, Docker container or Kubernetes pod to
              inspect its telemetry.
            </p>
          </div>
        ) : (
          <>
            <div className="selected-resource-header">
              <div>
                <span
                  className={`source-badge ${selectedResource.source}`}
                >
                  {selectedResource.source}
                </span>

                <h3>{getResourceLabel(selectedResource)}</h3>

                <p>
                  {selectedResource.resource_type} •{" "}
                  {selectedResource.source}
                </p>
              </div>

              <button
                type="button"
                className="primary-button"
                onClick={runCloudAnalysis}
                disabled={analysisLoading}
              >
                {analysisLoading
                  ? "Analyzing..."
                  : "Analyze This Workload"}
              </button>
            </div>

            <div className="metrics-grid">
              <div className="metric-card">
                {renderMetricBar(
                  "CPU Utilization",
                  getCpuValue(selectedResource)
                )}

                <div className="raw-value">
                  Raw CPU Usage:{" "}
                  {formatNumber(selectedResource.cpu_usage, 4)}
                </div>
              </div>

              <div className="metric-card">
                {renderMetricBar(
                  "Memory Utilization",
                  getMemoryValue(selectedResource)
                )}

                <div className="raw-value">
                  Raw Memory Value:{" "}
                  {selectedResource.source === "kubernetes"
                    ? formatBytes(selectedResource.memory_usage)
                    : `${formatNumber(
                        selectedResource.memory_usage
                      )}%`}
                </div>
              </div>

              <div className="metric-card">
                {renderMetricBar(
                  "Disk Utilization",
                  Number(selectedResource.disk_usage) || 0
                )}

                <div className="raw-value">
                  {Number(selectedResource.disk_usage) > 0
                    ? "Current monitored disk usage"
                    : "Disk metric not available for this resource"}
                </div>
              </div>
            </div>

            <div className="details-grid">
              <div className="detail-card">
                <span>Resource ID</span>
                <strong>{selectedResource.resource_id}</strong>
              </div>

              <div className="detail-card">
                <span>Resource Type</span>
                <strong>{selectedResource.resource_type}</strong>
              </div>

              <div className="detail-card">
                <span>Source</span>
                <strong>{selectedResource.source}</strong>
              </div>

              <div className="detail-card">
                <span>Memory Used</span>
                <strong>
                  {selectedResource.source === "kubernetes"
                    ? formatBytes(selectedResource.memory_usage)
                    : `${formatNumber(
                        selectedResource.memory_usage
                      )}%`}
                </strong>
              </div>

              <div className="detail-card">
                <span>Network Sent</span>
                <strong>
                  {formatBytes(selectedResource.network_sent)}
                </strong>
              </div>

              <div className="detail-card">
                <span>Network Received</span>
                <strong>
                  {formatBytes(selectedResource.network_received)}
                </strong>
              </div>

              <div className="detail-card">
                <span>System Uptime</span>
                <strong>{formatUptime(selectedResource.uptime)}</strong>
              </div>

              <div className="detail-card">
                <span>Last Updated</span>
                <strong>
                  {formatTimestamp(selectedResource.timestamp)}
                </strong>
              </div>
            </div>
          </>
        )}
      </section>

      {/* =========================
          CLOUD ANALYSIS ERROR
      ========================== */}

      {analysisError && (
        <div className="error-panel">
          <strong>Cloud Analysis Failed</strong>
          <span>{analysisError}</span>
        </div>
      )}

      {/* =========================
          RECOMMENDATION RESULT
      ========================== */}

      {recommendation && (
        <section className="section recommendation-section">
          <div className="section-label">CLOUD RECOMMENDATION RESULT</div>

          <h2>Recommended Deployment Option</h2>

          <div className="recommendation-result">

  {/* =========================
      ANALYSIS SUMMARY
  ========================= */}

  <div className="recommendation-summary">
    <div className="detail-card">
      <span>Total Resources</span>
      <strong>
        {recommendation.total_resources || 0}
      </strong>
    </div>

    <div className="detail-card">
      <span>Total Groups</span>
      <strong>
        {recommendation.total_groups || 0}
      </strong>
    </div>

    <div className="detail-card">
      <span>Generated At</span>
      <strong>
        {formatTimestamp(
          recommendation.generated_at
        )}
      </strong>
    </div>
  </div>


  {/* =========================
      GROUP RECOMMENDATIONS
  ========================= */}

  {recommendation.groups &&
    Object.values(
      recommendation.groups
    ).map((group) => {

      const result =
        group.recommendation?.data ||
        group.recommendation ||
        {};

      return (
        <div
          className="group-recommendation"
          key={group.id}
        >

          {/* GROUP HEADER */}

          <div className="group-recommendation-header">

            <div>
              <h3>
                {group.name}
              </h3>

              <p>
                {group.resource_count} resource
                {group.resource_count !== 1
                  ? "s"
                  : ""} analyzed
              </p>
            </div>

          </div>


          {/* ERROR */}

          {group.error ? (

            <div className="error-panel">

              <strong>
                Analysis Failed
              </strong>

              <span>
                {group.error}
              </span>

            </div>

          ) : (

            <>
              {/* =========================
                  PROVIDER
              ========================= */}

              {(result.provider ||
                result.recommended_provider) && (

                <div className="detail-card">

                  <span>
                    Recommended Provider
                  </span>

                  <strong>
                    {result.provider ||
                      result.recommended_provider}
                  </strong>

                </div>

              )}


              {/* =========================
                  SERVICE
              ========================= */}

              {(result.service ||
  result.recommended_service) && (
  <div className="detail-card">
    <span>Recommended Service</span>

    <strong>
      {result.service?.name ||
        result.recommended_service?.name ||
        "N/A"}
    </strong>
  </div>
)}


              {/* =========================
                  REASON
              ========================= */}

              {(result.reason ||
                result.explanation) && (

                <div className="recommendation-reason">

                  <h4>
                    Why this recommendation?
                  </h4>

                  <p>
                    {result.reason ||
                      result.explanation}
                  </p>

                </div>

              )}


              {/* =========================
                  FALLBACK
              ========================= */}

              {!result.provider &&
                !result.recommended_provider &&
                !result.service &&
                !result.recommended_service &&
                !result.reason &&
                !result.explanation && (

                  <pre>
                    {JSON.stringify(
                      result,
                      null,
                      2
                    )}
                  </pre>

                )}

            </>

          )}

        </div>
      );

    })}

</div>
        </section>
      )}
    </div>
  );
};

export default CloudRecommendation;