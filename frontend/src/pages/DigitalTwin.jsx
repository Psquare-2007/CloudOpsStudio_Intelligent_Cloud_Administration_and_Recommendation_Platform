import {
  useEffect,
  useRef,
  useState,
} from "react";

import BackButton from "../components/BackButton";

import {
  GitBranch,
  Server,
  Box,
  Activity,
  Cpu,
  MemoryStick,
  RefreshCw,
  CircleDot,
  ArrowRightLeft,
  TriangleAlert,
} from "lucide-react";

import {
  getKubernetesDigitalTwin,
  simulateKubernetesDigitalTwin,
} from "../services/api";

import "../styles/digitalTwin.css";


export default function DigitalTwin() {

  /* =====================================================
     STATE
  ===================================================== */

  const [loading, setLoading] =
    useState(true);

  const [simulationLoading, setSimulationLoading] =
    useState(false);

  const [lastUpdated, setLastUpdated] =
    useState("");

  const [twin, setTwin] =
    useState(null);

  const [simulationResult, setSimulationResult] =
    useState(null);

  const [error, setError] =
    useState("");

  const controllerRef =
    useRef(null);


  /* =====================================================
     LOAD DIGITAL TWIN
  ===================================================== */

  const loadTwinData = async () => {

    /*
     * Cancel an existing request before
     * starting a new synchronization.
     */

    if (controllerRef.current) {
      controllerRef.current.abort();
    }

    const controller =
      new AbortController();

    controllerRef.current =
      controller;

    try {

      setLoading(true);
      setError("");

      const data =
        await getKubernetesDigitalTwin({
          namespace: "default",
          deployment: "cloudops-demo",
          signal: controller.signal,
        });


      /*
       * Ignore stale requests.
       */

      if (
        controllerRef.current !==
        controller
      ) {
        return;
      }


      /*
       * Backend response after extractData():
       *
       * {
       *   id: "...",
       *   resources: [...],
       *   created_at: "..."
       * }
       */

      setTwin(
        data || null
      );


      /* -----------------------------------------------
         LAST UPDATED
      ------------------------------------------------ */

      const timestamp =
        data?.resources?.[0]?.timestamp ||
        data?.created_at;


      if (timestamp) {

        const date =
          new Date(timestamp);

        setLastUpdated(
          date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );

      } else {

        setLastUpdated(
          new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
      }

    } catch (error) {

      /*
       * Abort errors are intentional when
       * Sync Twin is clicked again.
       */

      if (
        error?.name === "CanceledError" ||
        error?.code === "ERR_CANCELED" ||
        controller.signal.aborted
      ) {
        return;
      }


      console.error(
        "Failed to load digital twin:",
        error
      );


      /*
       * Backend may return errors in
       * different formats.
       */

      const backendMessage =
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        error?.response?.data?.data?.error;


      setError(
        backendMessage ||
        error?.message ||
        "Failed to synchronize Digital Twin."
      );

    } finally {

      /*
       * Only the latest request
       * should control loading state.
       */

      if (
        controllerRef.current ===
        controller
      ) {
        setLoading(false);
      }
    }
  };


  /* =====================================================
     INITIAL LOAD
  ===================================================== */

  useEffect(() => {

    loadTwinData();


    return () => {

      if (controllerRef.current) {
        controllerRef.current.abort();
      }

    };

  }, []);


  /* =====================================================
     RESOURCE DATA
  ===================================================== */

  const resource =
    twin?.resources?.[0] || {};


  const cpuUsage =
    Number(
      resource.cpu_utilization_percent
    ) || 0;


  const memoryUsage =
    Number(
      resource.memory_utilization_percent
    ) || 0;


  const cpuCores =
    Number(
      resource.cpu_usage_cores
    ) || 0;


  const memoryBytes =
    Number(
      resource.memory_usage_bytes
    ) || 0;


  const replicas =
    Number(
      resource.replicas
    ) || 0;


  const desiredReplicas =
    Number(
      resource.desired_replicas
    ) || 0;


  const availableReplicas =
    Number(
      resource.available_replicas
    ) || 0;


  const status =
    resource.status ||
    "Unknown";


  const resourceName =
    resource.resource_id ||
    "cloudops-demo";


  const resourceType =
    resource.resource_type ||
    "Kubernetes Resource";


  const source =
    resource.source ||
    "kubernetes";


  /* =====================================================
     UPDATED TIMESTAMP
  ===================================================== */

  const updatedTimestamp =
    resource.timestamp
      ? new Date(
          resource.timestamp
        ).toLocaleString([], {
          month: "short",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      : "N/A";


  /* =====================================================
     STATUS CLASS
  ===================================================== */

  const getStatusClass = () => {

    const value =
      String(status)
        .toLowerCase();

    if (
      value === "healthy" ||
      value === "ready" ||
      value === "running"
    ) {
      return "status-active";
    }

    if (
      value === "unknown"
    ) {
      return "status-warning";
    }

    return "status-warning";
  };


  /* =====================================================
     MEMORY FORMATTER
  ===================================================== */

  const formatBytes = (
    bytes
  ) => {

    if (!bytes) {
      return "0 B";
    }

    const units = [
      "B",
      "KB",
      "MB",
      "GB",
      "TB",
    ];

    let value =
      bytes;

    let index =
      0;

    while (
      value >= 1024 &&
      index <
        units.length - 1
    ) {

      value =
        value / 1024;

      index++;
    }

    return `${value.toFixed(2)} ${
      units[index]
    }`;
  };


  /* =====================================================
     RUN SIMULATION
  ===================================================== */

  const runSimulation = async () => {

    /*
     * Do not run if twin data
     * has not loaded.
     */

    if (!twin) {

      setError(
        "Digital Twin data is not available yet."
      );

      return;
    }

    try {

      setSimulationLoading(true);

      setError("");

      setSimulationResult(null);


      /*
       * Scale current replicas by +1.
       *
       * Example:
       * Current = 7
       * Target = 8
       */

      const targetReplicas =
        Math.max(
          replicas + 1,
          1
        );


      const result =
        await simulateKubernetesDigitalTwin({
          namespace: "default",
          deployment: "cloudops-demo",
          action: "scale_up",
          targetReplicas,
        });


      setSimulationResult(
        result || null
      );

    } catch (error) {

      console.error(
        "Failed to run simulation:",
        error
      );


      const backendMessage =
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        error?.response?.data?.data?.error;


      setError(
        backendMessage ||
        error?.message ||
        "Failed to run simulation."
      );

    } finally {

      setSimulationLoading(false);

    }
  };


  /* =====================================================
     UI
  ===================================================== */

  return (

    <div className="digital-twin-page">

      <BackButton />


      {/* ===============================================
          HEADER
      ================================================ */}

      <div className="digital-twin-header">

        <div>

          <p className="page-eyebrow">
            Virtual Infrastructure Model
          </p>

          <h1>
            Digital Twin
          </h1>

          <p className="page-description">
            A real-time virtual representation of your
            Kubernetes infrastructure.
          </p>

        </div>


        <button
          className="twin-refresh-button"
          onClick={loadTwinData}
          disabled={loading}
        >

          <RefreshCw
            size={17}
            className={
              loading
                ? "refresh-spin"
                : ""
            }
          />

          {loading
            ? "Syncing..."
            : "Sync Twin"}

        </button>

      </div>


      {/* ===============================================
          ERROR
      ================================================ */}

      {error && (

        <div className="twin-error-message">

          <TriangleAlert
            size={18}
          />

          <span>
            {error}
          </span>

        </div>

      )}


      {/* ===============================================
          STATUS BAR
      ================================================ */}

      <div className="twin-status-bar">


        {/* DIGITAL TWIN STATUS */}

        <div className="twin-status-item">

          <CircleDot
            size={18}
          />

          <div>

            <span>
              Digital Twin Status
            </span>

            <strong
              className={
                getStatusClass()
              }
            >

              <i />

              {loading
                ? "Synchronizing"
                : status}

            </strong>

          </div>

        </div>


        <div className="twin-status-divider" />


        {/* SOURCE */}

        <div className="twin-status-item">

          <ArrowRightLeft
            size={18}
          />

          <div>

            <span>
              Source
            </span>

            <strong>
              {source}
            </strong>

          </div>

        </div>


        <div className="twin-status-divider" />


        {/* LAST SYNC */}

        <div className="twin-status-item">

          <Activity
            size={18}
          />

          <div>

            <span>
              Last Sync
            </span>

            <strong>

              {loading
                ? "Synchronizing..."
                : (
                    lastUpdated ||
                    "N/A"
                  )}

            </strong>

          </div>

        </div>

      </div>


      {/* ===============================================
          MAIN GRID
      ================================================ */}

      <div className="twin-main-grid">


        {/* =============================================
            INFRASTRUCTURE TOPOLOGY
        ============================================== */}

        <section className="twin-visual-panel">

          <div className="panel-heading">

            <div>

              <h2>

                <GitBranch
                  size={20}
                />

                Infrastructure Twin

              </h2>

              <p>
                Live Kubernetes topology representation
              </p>

            </div>


            <span className="live-indicator">

              <i />

              LIVE

            </span>

          </div>


          <div className="twin-topology">


            {/* CLUSTER */}

            <div className="topology-cloud">

              <div className="cloud-node">

                <GitBranch
                  size={28}
                />

                <span>
                  cloudops-cluster
                </span>

                <small>
                  Kubernetes Cluster
                </small>

              </div>

            </div>


            <div className="topology-line vertical-line" />


            <div className="topology-row">

              <div className="topology-line horizontal-line" />


              <div className="node-group">


                {/* RESOURCE */}

                <div className="topology-node primary">

                  <Server
                    size={24}
                  />

                  <strong>
                    {resourceName}
                  </strong>

                  <small>
                    {resourceType}
                  </small>


                  <span className="node-online">

                    <i />

                    {loading
                      ? "Synchronizing"
                      : status}

                  </span>

                </div>


                {/* PODS */}

                <div className="pods-row">

                  {loading ? (

                    <div className="mini-pod">

                      <Box
                        size={15}
                      />

                      <span>
                        Loading...
                      </span>

                    </div>

                  ) : (

                    Array.from(

                      {
                        length:
                          Math.min(
                            Math.max(
                              replicas,
                              1
                            ),
                            8
                          ),
                      },

                      (_, index) => (

                        <div
                          className="mini-pod"
                          key={index}
                        >

                          <Box
                            size={15}
                          />

                          <span>
                            Pod {index + 1}
                          </span>

                        </div>

                      )

                    )

                  )}

                </div>

              </div>

            </div>

          </div>

        </section>


        {/* =============================================
            RESOURCE STATE
        ============================================== */}

        <section className="twin-resource-panel">

          <div className="panel-heading">

            <div>

              <h2>
                Current Twin State
              </h2>

              <p>
                Real-time infrastructure metrics
              </p>

            </div>

          </div>


          <div className="twin-resource-list">


            {/* CPU UTILIZATION */}

            <div className="twin-resource-item">

              <div className="resource-icon cpu">

                <Cpu
                  size={20}
                />

              </div>


              <div className="resource-info">

                <div>

                  <span>
                    CPU Utilization
                  </span>

                  <strong>
                    {cpuUsage.toFixed(2)}%
                  </strong>

                </div>


                <div className="resource-bar">

                  <div
                    className="resource-fill cpu-fill"
                    style={{
                      width: `${Math.min(
                        Math.max(
                          cpuUsage,
                          0
                        ),
                        100
                      )}%`,
                    }}
                  />

                </div>

              </div>

            </div>


            {/* MEMORY UTILIZATION */}

            <div className="twin-resource-item">

              <div className="resource-icon memory">

                <MemoryStick
                  size={20}
                />

              </div>


              <div className="resource-info">

                <div>

                  <span>
                    Memory Utilization
                  </span>

                  <strong>
                    {memoryUsage.toFixed(2)}%
                  </strong>

                </div>


                <div className="resource-bar">

                  <div
                    className="resource-fill memory-fill"
                    style={{
                      width: `${Math.min(
                        Math.max(
                          memoryUsage,
                          0
                        ),
                        100
                      )}%`,
                    }}
                  />

                </div>

              </div>

            </div>


            {/* CPU CORES */}

            <div className="twin-resource-item">

              <div className="resource-icon disk">

                <Activity
                  size={20}
                />

              </div>


              <div className="resource-info">

                <div>

                  <span>
                    CPU Usage
                  </span>

                  <strong>
                    {cpuCores.toFixed(4)} cores
                  </strong>

                </div>


                <div className="resource-bar">

                  <div
                    className="resource-fill disk-fill"
                    style={{
                      width: `${Math.min(
                        Math.max(
                          cpuUsage,
                          0
                        ),
                        100
                      )}%`,
                    }}
                  />

                </div>

              </div>

            </div>


            {/* MEMORY USAGE */}

            <div className="twin-resource-item">

              <div className="resource-icon memory">

                <MemoryStick
                  size={20}
                />

              </div>


              <div className="resource-info">

                <div>

                  <span>
                    Memory Usage
                  </span>

                  <strong>
                    {formatBytes(
                      memoryBytes
                    )}
                  </strong>

                </div>

              </div>

            </div>

          </div>

        </section>

      </div>


      {/* ===============================================
          SUMMARY
      ================================================ */}

      <div className="twin-summary-grid">


        <div className="twin-summary-card">

          <Server
            size={23}
          />

          <div>

            <span>
              Current Replicas
            </span>

            <strong>
              {replicas}
            </strong>

          </div>

        </div>


        <div className="twin-summary-card">

          <Box
            size={23}
          />

          <div>

            <span>
              Available Replicas
            </span>

            <strong>
              {availableReplicas}
            </strong>

          </div>

        </div>


        <div className="twin-summary-card">

          <Activity
            size={23}
          />

          <div>

            <span>
              Desired Replicas
            </span>

            <strong>
              {desiredReplicas}
            </strong>

          </div>

        </div>

      </div>


      {/* ===============================================
          SIMULATION
      ================================================ */}

      <section className="simulation-panel">

        <div className="panel-heading">

          <div>

            <h2>
              Simulation Environment
            </h2>

            <p>
              Test infrastructure scaling changes before
              deployment.
            </p>

          </div>


          <button
            className="simulation-button"
            onClick={runSimulation}
            disabled={
              simulationLoading ||
              loading ||
              !twin
            }
          >

            {simulationLoading
              ? "Running..."
              : "Run Simulation"}

          </button>

        </div>


        {!simulationResult ? (

          <div className="simulation-grid">


            <div>

              <span>
                Current Configuration
              </span>

              <strong>
                {replicas} Replicas
              </strong>

            </div>


            <div>

              <span>
                Simulation Scenario
              </span>

              <strong>
                Scale Up
              </strong>

            </div>


            <div>

              <span>
                Target Configuration
              </span>

              <strong>
                {Math.max(
                  replicas + 1,
                  1
                )} Replicas
              </strong>

            </div>


            <div>

              <span>
                Resource
              </span>

              <strong>
                {resourceName}
              </strong>

            </div>

          </div>

        ) : (

          <div className="simulation-grid">


            <div>

              <span>
                Current CPU
              </span>

              <strong>
                {Number(
                  simulationResult.current_cpu
                ).toFixed(2)}
              </strong>

            </div>


            <div>

              <span>
                Projected CPU
              </span>

              <strong>
                {Number(
                  simulationResult.projected_cpu
                ).toFixed(2)}
              </strong>

            </div>


            <div>

              <span>
                Projected Replicas
              </span>

              <strong>
                {Number(
                  simulationResult.projected_replicas
                ) || 0}
              </strong>

            </div>


            <div>

              <span>
                Risk Score
              </span>

              <strong
                className={
                  simulationResult.feasible
                    ? "impact-low"
                    : ""
                }
              >

                {Number(
                  simulationResult.risk_score
                ).toFixed(2)}

              </strong>

            </div>

          </div>

        )}


        {simulationResult?.message && (

          <div className="twin-timestamp">

            {simulationResult.message}

          </div>

        )}


        <div className="twin-timestamp">

          Last resource update:{" "}

          {updatedTimestamp}

        </div>

      </section>

    </div>
  );
}