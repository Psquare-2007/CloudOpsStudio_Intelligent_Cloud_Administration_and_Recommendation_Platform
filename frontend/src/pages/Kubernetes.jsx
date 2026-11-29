import { useEffect, useState } from "react";
import BackButton from "../components/BackButton";

import {
  Activity,
  Box,
  Boxes,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Container,
  Cpu,
  Database,
  Layers3,
  RefreshCw,
  Server,
  ShieldCheck,
  Wifi,
  XCircle,
} from "lucide-react";

import {
  getNodes,
  getPods,
  getDeployments,
} from "../services/api";

import "../styles/kubernetes.css";


export default function Kubernetes() {
  const [namespace, setNamespace] = useState("default");

  const [nodes, setNodes] = useState([]);
  const [pods, setPods] = useState([]);
  const [deployments, setDeployments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [lastUpdated, setLastUpdated] = useState("");

  const loadKubernetesData = async (showRefresh = false) => {
    try {
      setError("");

      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const results = await Promise.allSettled([
        getNodes(),
        getPods(namespace),
        getDeployments(namespace),
      ]);

      const nodesResult = results[0];
      const podsResult = results[1];
      const deploymentsResult = results[2];

      if (nodesResult.status === "fulfilled") {
        setNodes(
          Array.isArray(nodesResult.value)
            ? nodesResult.value
            : []
        );
      } else {
        setNodes([]);
      }

      if (podsResult.status === "fulfilled") {
        setPods(
          Array.isArray(podsResult.value)
            ? podsResult.value
            : []
        );
      } else {
        setPods([]);
      }

      if (deploymentsResult.status === "fulfilled") {
        setDeployments(
          Array.isArray(deploymentsResult.value)
            ? deploymentsResult.value
            : []
        );
      } else {
        setDeployments([]);
      }

      const failedRequests = results.filter(
        (result) => result.status === "rejected"
      );

      if (failedRequests.length === 3) {
        throw new Error(
          "Unable to connect to the Kubernetes services."
        );
      }

      setLastUpdated(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    } catch (err) {
      console.error(
        "Failed to load Kubernetes data:",
        err
      );

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load Kubernetes data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };


  useEffect(() => {
    loadKubernetesData();
  }, [namespace]);


  const refreshData = () => {
    loadKubernetesData(true);
  };


  /* =========================================================
     NORMALIZE DATA
  ========================================================= */

  const getNodeName = (node, index) =>
    node?.name ||
    node?.node_name ||
    node?.metadata?.name ||
    `node-${index + 1}`;


  const getNodeStatus = (node) =>
    node?.status ||
    node?.phase ||
    node?.condition ||
    node?.state ||
    "Unknown";


  const getPodName = (pod, index) =>
    pod?.name ||
    pod?.pod_name ||
    pod?.metadata?.name ||
    `pod-${index + 1}`;


  const getPodNamespace = (pod) =>
    pod?.namespace ||
    pod?.metadata?.namespace ||
    namespace;


  const getPodStatus = (pod) =>
    pod?.status ||
    pod?.phase ||
    pod?.state ||
    "Unknown";


  const getDeploymentName = (
    deployment,
    index
  ) =>
    deployment?.name ||
    deployment?.deployment_name ||
    deployment?.metadata?.name ||
    `deployment-${index + 1}`;


  const getReplicas = (deployment) =>
    Number(
      deployment?.replicas ??
        deployment?.desired_replicas ??
        deployment?.spec?.replicas ??
        0
    );


  const getAvailableReplicas = (
    deployment
  ) =>
    Number(
      deployment?.available_replicas ??
        deployment?.ready_replicas ??
        deployment?.status?.availableReplicas ??
        0
    );


  /* =========================================================
     CALCULATIONS
  ========================================================= */

  const readyNodes = nodes.filter((node) => {
    const status = String(
      getNodeStatus(node)
    ).toLowerCase();

    return (
      status.includes("ready") ||
      status.includes("healthy")
    );
  }).length;


  const runningPods = pods.filter((pod) => {
    const status = String(
      getPodStatus(pod)
    ).toLowerCase();

    return (
      status === "running" ||
      status.includes("healthy")
    );
  }).length;


  const totalDesiredReplicas =
    deployments.reduce(
      (total, deployment) =>
        total + getReplicas(deployment),
      0
    );


  const totalAvailableReplicas =
    deployments.reduce(
      (total, deployment) =>
        total +
        getAvailableReplicas(deployment),
      0
    );


  const clusterHealthy =
    nodes.length > 0 &&
    pods.length > 0 &&
    readyNodes === nodes.length;


  const getStatusClass = (status) => {
    const value = String(status).toLowerCase();

    if (
      value.includes("running") ||
      value.includes("ready") ||
      value.includes("healthy") ||
      value.includes("active")
    ) {
      return "healthy";
    }

    if (
      value.includes("pending") ||
      value.includes("warning") ||
      value.includes("unknown")
    ) {
      return "warning";
    }

    return "danger";
  };


  if (loading) {
    return (
      <div className="kubernetes-page">
        <BackButton />

        <div className="kubernetes-loading">
          <div className="kubernetes-loader" />

          <h2>Connecting to Kubernetes</h2>

          <p>
            Loading cluster resources and workload data...
          </p>
        </div>
      </div>
    );
  }


  return (
    <div className="kubernetes-page">

      <BackButton />


      {/* =====================================================
          HEADER
      ====================================================== */}

      <header className="kubernetes-header">

        <div className="kubernetes-header-left">

          <div className="page-eyebrow">
            <Boxes size={15} />
            CONTAINER ORCHESTRATION
          </div>

          <h1>Kubernetes Management</h1>

          <p>
            Monitor cluster infrastructure, workloads,
            pods and deployment availability in real time.
          </p>

        </div>


        <div className="kubernetes-actions">

          <div className="namespace-selector">

            <span>Namespace</span>

            <div className="select-wrapper">

              <select
                value={namespace}
                onChange={(event) =>
                  setNamespace(
                    event.target.value
                  )
                }
              >
                <option value="default">
                  default
                </option>
              </select>

              <ChevronDown size={16} />

            </div>

          </div>


          <button
            className="refresh-button"
            onClick={refreshData}
            disabled={refreshing}
          >
            <RefreshCw
              size={18}
              className={
                refreshing
                  ? "refresh-spin"
                  : ""
              }
            />

            {refreshing
              ? "Refreshing..."
              : "Refresh Cluster"}

          </button>

        </div>

      </header>


      {/* =====================================================
          ERROR
      ====================================================== */}

      {error && (

        <div className="kubernetes-error">

          <CircleAlert size={19} />

          <div>

            <strong>
              Unable to load some cluster data
            </strong>

            <span>{error}</span>

          </div>

        </div>

      )}


      {/* =====================================================
          CLUSTER STATUS HERO
      ====================================================== */}

      <section className="cluster-overview">

        <div className="cluster-overview-main">

          <div
            className={
              clusterHealthy
                ? "cluster-status-icon healthy"
                : "cluster-status-icon warning"
            }
          >

            {clusterHealthy ? (
              <ShieldCheck size={28} />
            ) : (
              <Activity size={28} />
            )}

          </div>


          <div className="cluster-status-content">

            <span>Cluster Status</span>

            <h2>
              {clusterHealthy
                ? "Connected & Healthy"
                : "Connected"}
            </h2>

            <p>
              {readyNodes} of {nodes.length} nodes ready
              {" · "}
              {runningPods} of {pods.length} pods running
            </p>

          </div>

        </div>


        <div className="cluster-live-status">

          <span className="live-dot" />

          <span>LIVE CLUSTER</span>

        </div>

      </section>


      {/* =====================================================
          SUMMARY CARDS
      ====================================================== */}

      <section className="kubernetes-summary-grid">


        <div className="summary-card">

          <div className="summary-icon cyan">
            <Server size={23} />
          </div>

          <div>

            <span>Cluster Nodes</span>

            <h2>
              {nodes.length}
            </h2>

            <p>
              {readyNodes} ready
            </p>

          </div>

        </div>


        <div className="summary-card">

          <div className="summary-icon purple">
            <Box size={23} />
          </div>

          <div>

            <span>Total Pods</span>

            <h2>
              {pods.length}
            </h2>

            <p>
              {runningPods} running
            </p>

          </div>

        </div>


        <div className="summary-card">

          <div className="summary-icon green">
            <Layers3 size={23} />
          </div>

          <div>

            <span>Deployments</span>

            <h2>
              {deployments.length}
            </h2>

            <p>
              Namespace: {namespace}
            </p>

          </div>

        </div>


        <div className="summary-card">

          <div className="summary-icon orange">
            <Activity size={23} />
          </div>

          <div>

            <span>Available Replicas</span>

            <h2>
              {totalAvailableReplicas}
              <small>
                /{totalDesiredReplicas}
              </small>
            </h2>

            <p>
              Deployment availability
            </p>

          </div>

        </div>


      </section>


      {/* =====================================================
          CLUSTER NODES
      ====================================================== */}

      <section className="kubernetes-panel">

        <div className="panel-header">

          <div>

            <div className="panel-title">

              <div className="panel-icon cyan">
                <Server size={21} />
              </div>

              <div>

                <h2>Cluster Nodes</h2>

                <p>
                  Infrastructure nodes currently
                  connected to the cluster
                </p>

              </div>

            </div>

          </div>


          <div className="panel-count">

            <Database size={16} />

            {nodes.length} nodes

          </div>

        </div>


        {nodes.length === 0 ? (

          <div className="empty-state">

            <Server size={34} />

            <h3>No nodes found</h3>

            <p>
              No Kubernetes nodes are currently
              available.
            </p>

          </div>

        ) : (

          <div className="node-grid">

            {nodes.map((node, index) => {

              const status =
                getNodeStatus(node);

              return (

                <div
                  className="node-card"
                  key={
                    getNodeName(
                      node,
                      index
                    )
                  }
                >

                  <div className="node-card-top">

                    <div className="node-icon">
                      <Server size={20} />
                    </div>

                    <span
                      className={`status-badge ${getStatusClass(
                        status
                      )}`}
                    >
                      <span />

                      {status}

                    </span>

                  </div>


                  <h3>
                    {getNodeName(
                      node,
                      index
                    )}
                  </h3>


                  <div className="node-meta">

                    <span>
                      <Cpu size={14} />

                      Kubernetes Node
                    </span>

                    <span>
                      <Wifi size={14} />

                      Connected
                    </span>

                  </div>

                </div>

              );

            })}

          </div>

        )}

      </section>


      {/* =====================================================
          PODS
      ====================================================== */}

      <section className="kubernetes-panel">

        <div className="panel-header">

          <div className="panel-title">

            <div className="panel-icon purple">
              <Box size={21} />
            </div>

            <div>

              <h2>Pods</h2>

              <p>
                Active workloads running in the
                selected namespace
              </p>

            </div>

          </div>


          <div className="panel-count">

            <Container size={16} />

            {pods.length} pods

          </div>

        </div>


        {pods.length === 0 ? (

          <div className="empty-state">

            <Box size={34} />

            <h3>No pods found</h3>

            <p>
              No workloads are currently running
              in this namespace.
            </p>

          </div>

        ) : (

          <div className="pods-table-wrapper">

            <table className="pods-table">

              <thead>

                <tr>
                  <th>Pod</th>
                  <th>Namespace</th>
                  <th>Status</th>
                </tr>

              </thead>


              <tbody>

                {pods.map((pod, index) => {

                  const status =
                    getPodStatus(pod);

                  return (

                    <tr
                      key={
                        getPodName(
                          pod,
                          index
                        )
                      }
                    >

                      <td>

                        <div className="pod-name">

                          <div className="pod-icon">
                            <Box size={16} />
                          </div>

                          <span>
                            {getPodName(
                              pod,
                              index
                            )}
                          </span>

                        </div>

                      </td>


                      <td>

                        <span className="namespace-badge">
                          {getPodNamespace(
                            pod
                          )}
                        </span>

                      </td>


                      <td>

                        <span
                          className={`status-badge ${getStatusClass(
                            status
                          )}`}
                        >

                          <span />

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


      {/* =====================================================
          DEPLOYMENTS
      ====================================================== */}

      <section className="kubernetes-panel">

        <div className="panel-header">

          <div className="panel-title">

            <div className="panel-icon green">
              <Layers3 size={21} />
            </div>

            <div>

              <h2>Deployments</h2>

              <p>
                Monitor replica availability and
                workload health
              </p>

            </div>

          </div>


          <div className="panel-count">

            <Layers3 size={16} />

            {deployments.length} deployments

          </div>

        </div>


        {deployments.length === 0 ? (

          <div className="empty-state">

            <Layers3 size={34} />

            <h3>No deployments found</h3>

            <p>
              No deployments are available in this
              namespace.
            </p>

          </div>

        ) : (

          <div className="deployment-grid">

            {deployments.map(
              (deployment, index) => {

                const desired =
                  getReplicas(deployment);

                const available =
                  getAvailableReplicas(
                    deployment
                  );

                const percentage =
                  desired > 0
                    ? Math.min(
                        (
                          available /
                          desired
                        ) * 100,
                        100
                      )
                    : 0;

                const healthy =
                  desired > 0 &&
                  available >= desired;

                return (

                  <div
                    className="deployment-card"
                    key={
                      getDeploymentName(
                        deployment,
                        index
                      )
                    }
                  >

                    <div className="deployment-top">

                      <div className="deployment-name">

                        <div className="deployment-icon">
                          <Layers3 size={20} />
                        </div>

                        <div>

                          <h3>
                            {getDeploymentName(
                              deployment,
                              index
                            )}
                          </h3>

                          <span>
                            Namespace: {namespace}
                          </span>

                        </div>

                      </div>


                      {healthy ? (

                        <CheckCircle2
                          className="deployment-health healthy"
                          size={21}
                        />

                      ) : (

                        <XCircle
                          className="deployment-health warning"
                          size={21}
                        />

                      )}

                    </div>


                    <div className="replica-values">

                      <div>

                        <span>Available</span>

                        <strong>
                          {available}
                        </strong>

                      </div>


                      <div>

                        <span>Desired</span>

                        <strong>
                          {desired}
                        </strong>

                      </div>

                    </div>


                    <div className="replica-progress">

                      <div
                        className={
                          healthy
                            ? "replica-fill healthy"
                            : "replica-fill warning"
                        }
                        style={{
                          width: `${percentage}%`,
                        }}
                      />

                    </div>


                    <div className="deployment-footer">

                      <span>
                        {healthy
                          ? "Healthy"
                          : "Replica mismatch"}
                      </span>

                      <strong>
                        {available}/{desired} replicas
                      </strong>

                    </div>

                  </div>

                );

              }
            )}

          </div>

        )}

      </section>


      {/* =====================================================
          FOOTER
      ====================================================== */}

      <footer className="kubernetes-footer">

        <span>

          <span className="footer-live-dot" />

          Kubernetes monitoring active

        </span>


        <span>
          Last synchronized:{" "}
          {lastUpdated || "Not available"}
        </span>

      </footer>

    </div>
  );
}