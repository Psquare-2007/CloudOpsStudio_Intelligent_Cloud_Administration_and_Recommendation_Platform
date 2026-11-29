import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import BackButton from "../components/BackButton";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Database,
  Loader2,
  Play,
  RefreshCw,
  Server,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Zap,
  MemoryStick,
  Gauge,
} from "lucide-react";

import { Link } from "react-router-dom";

import {
  getKubernetesDigitalTwin,
  getKubernetesCandidates,
  optimizeKubernetesDigitalTwin,
  simulateKubernetesDigitalTwin,
} from "../services/api";

import "../styles/optimization.css";


function getErrorMessage(error) {
  return (
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong while loading optimization data."
  );
}


function formatNumber(value, digits = 2) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "—";
  }

  return number.toFixed(digits);
}


function formatPercent(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "—";
  }

  return `${number.toFixed(1)}%`;
}


function formatBytes(value) {
  const bytes = Number(value);

  if (!Number.isFinite(bytes) || bytes < 0) {
    return "—";
  }

  if (bytes < 1024) {
    return `${bytes.toFixed(0)} B`;
  }

  const units = [
    "KB",
    "MB",
    "GB",
    "TB",
  ];

  let size = bytes;
  let index = -1;

  do {
    size /= 1024;
    index += 1;
  } while (
    size >= 1024 &&
    index < units.length - 1
  );

  return `${size.toFixed(2)} ${units[index]}`;
}


function getCandidates(data) {
  if (!data) {
    return [];
  }

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data.candidates)) {
    return data.candidates;
  }

  if (Array.isArray(data.results)) {
    return data.results;
  }

  if (Array.isArray(data.data)) {
    return data.data;
  }

  return [];
}


function getOptimizationResult(data) {
  if (!data) {
    return null;
  }

  if (data.recommendation) {
    return data.recommendation;
  }

  if (data.result) {
    return data.result;
  }

  if (data.optimized) {
    return data.optimized;
  }

  return data;
}


function getReplicaCount(data) {
  if (!data) {
    return null;
  }

  const possibleValues = [
    data.target_replicas,
    data.targetReplicas,
    data.recommended_replicas,
    data.recommendedReplicas,
    data.projected_replicas,
    data.replicas,
    data.replica_count,
  ];

  for (const value of possibleValues) {
    const number = Number(value);

    if (
      Number.isFinite(number) &&
      number >= 0
    ) {
      return number;
    }
  }

  return null;
}


function getScore(data) {
  if (!data) {
    return null;
  }

  const possibleValues = [
    data.score,
    data.optimization_score,
    data.confidence,
    data.efficiency_score,
    data.rank_score,
    data.risk_score,
  ];

  for (const value of possibleValues) {
    const number = Number(value);

    if (Number.isFinite(number)) {
      return number;
    }
  }

  return null;
}


export default function Optimization() {
  const [namespace, setNamespace] =
    useState("default");

  const [deployment, setDeployment] =
    useState("cloudops-demo");

  const [twin, setTwin] =
    useState(null);

  const [candidates, setCandidates] =
    useState([]);

  const [optimization, setOptimization] =
    useState(null);

  const [simulation, setSimulation] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [optimizing, setOptimizing] =
    useState(false);

  const [simulating, setSimulating] =
    useState(false);

  const [error, setError] =
    useState("");

  const [showRawResult, setShowRawResult] =
    useState(false);


  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [
        twinData,
        candidatesData,
      ] = await Promise.all([
        getKubernetesDigitalTwin({
          namespace,
          deployment,
        }),

        getKubernetesCandidates({
          namespace,
          deployment,
        }),
      ]);

      setTwin(twinData);

      setCandidates(
        getCandidates(candidatesData)
      );

    } catch (err) {
      setError(
        getErrorMessage(err)
      );
    } finally {
      setLoading(false);
    }

  }, [
    namespace,
    deployment,
  ]);


  useEffect(() => {
    loadData();
  }, [loadData]);


  const currentResource = useMemo(() => {
    if (!twin) {
      return null;
    }

    if (
      Array.isArray(twin.resources)
    ) {
      return twin.resources[0] || null;
    }

    if (twin.resource) {
      return twin.resource;
    }

    if (twin.current_state) {
      return twin.current_state;
    }

    return twin;

  }, [twin]);


  const currentReplicas = useMemo(() => {
    if (!currentResource) {
      return null;
    }

    const values = [
      currentResource.replicas,
      currentResource.current_replicas,
      currentResource.desired_replicas,
      currentResource.ready_replicas,
    ];

    for (const value of values) {
      const number = Number(value);

      if (
        Number.isFinite(number) &&
        number >= 0
      ) {
        return number;
      }
    }

    return null;

  }, [currentResource]);


  const runOptimization = async () => {
    setOptimizing(true);
    setError("");
    setSimulation(null);

    try {
      const result =
        await optimizeKubernetesDigitalTwin({
          namespace,
          deployment,
        });

      setOptimization(
        getOptimizationResult(result)
      );

    } catch (err) {
      setError(
        getErrorMessage(err)
      );
    } finally {
      setOptimizing(false);
    }
  };


  const runSimulation = async (
    requestedReplicas
  ) => {
    setSimulating(true);
    setError("");
    setSimulation(null);

    try {
      const current =
        Number.isFinite(
          Number(currentReplicas)
        )
          ? Number(currentReplicas)
          : 1;

      let target =
        Number(requestedReplicas);

      /*
       * If candidate/recommendation has
       * no valid replica value, use +1.
       */
      if (
        !Number.isFinite(target) ||
        target < 0
      ) {
        target = current + 1;
      }

      /*
       * IMPORTANT:
       * Backend rejects target replicas
       * equal to current replicas.
       */
      if (target === current) {
        /*
         * Prefer scaling up.
         * If current is already large,
         * still use a different value.
         */
        target = current + 1;
      }

      /*
       * Never allow negative replicas.
       */
      if (target < 0) {
        target = 1;
      }

      let action;

      if (target > current) {
        action = "scale_up";
      } else if (target < current) {
        action = "scale_down";
      } else {
        /*
         * Final safety fallback.
         */
        target = current + 1;
        action = "scale_up";
      }

      const result =
        await simulateKubernetesDigitalTwin({
          namespace,
          deployment,
          action,
          targetReplicas: target,
        });

      setSimulation(result);

    } catch (err) {
      setError(
        getErrorMessage(err)
      );
    } finally {
      setSimulating(false);
    }
  };


  const recommendedReplicas =
    useMemo(() => {
      return getReplicaCount(
        optimization
      );
    }, [optimization]);


  const optimizationScore =
    useMemo(() => {
      return getScore(
        optimization
      );
    }, [optimization]);


  const cpuPercent =
    currentResource
      ?.cpu_utilization_percent ??
    currentResource
      ?.cpu_percent ??
    currentResource
      ?.cpu_utilization ??
    0;


  const cpuCores =
    currentResource
      ?.cpu_usage_cores ??
    currentResource
      ?.cpu_cores ??
    currentResource
      ?.cpu_usage ??
    0;


  const memoryPercent =
    currentResource
      ?.memory_utilization_percent ??
    currentResource
      ?.memory_percent ??
    currentResource
      ?.memory_utilization ??
    0;


  const memoryBytes =
    currentResource
      ?.memory_usage_bytes ??
    currentResource
      ?.memory_bytes ??
    currentResource
      ?.memory_usage ??
    0;


  const availableReplicas =
    currentResource
      ?.available_replicas ??
    currentResource
      ?.ready_replicas ??
    currentResource
      ?.healthy_replicas;


  const status =
    currentResource?.status ||
    twin?.status ||
    "unknown";


  const replicaDifference =
    recommendedReplicas !== null &&
    currentReplicas !== null
      ? recommendedReplicas -
        currentReplicas
      : null;


  return (
    <div className="optimization-page">
     
      <header className="optimization-topbar">

        <div className="optimization-topbar-inner">

          <BackButton/>


          <button
            className="optimization-refresh-button"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw
              size={17}
              className={
                loading
                  ? "spin"
                  : ""
              }
            />

            <span>
              Refresh Data
            </span>
          </button>

        </div>

      </header>


      <main className="optimization-container">

        <section className="optimization-header">

          <div className="optimization-eyebrow">

            <Sparkles size={16} />

            Intelligent Infrastructure Optimization

          </div>


          <h1>
            Kubernetes Optimization
          </h1>


          <p>
            Analyze live Kubernetes workload
            behavior, evaluate scaling
            candidates, simulate infrastructure
            changes, and generate an optimized
            recommendation before deployment.
          </p>

        </section>


        <section className="optimization-controls">

          <div className="control-group">

            <label>
              Namespace
            </label>

            <input
              value={namespace}
              onChange={(event) =>
                setNamespace(
                  event.target.value
                )
              }
              placeholder="default"
            />

          </div>


          <div className="control-group">

            <label>
              Deployment
            </label>

            <input
              value={deployment}
              onChange={(event) =>
                setDeployment(
                  event.target.value
                )
              }
              placeholder="cloudops-demo"
            />

          </div>


          <button
            className="run-optimization-button"
            onClick={runOptimization}
            disabled={
              optimizing ||
              loading
            }
          >

            {optimizing ? (
              <>
                <Loader2
                  size={18}
                  className="spin"
                />

                Optimizing...

              </>
            ) : (
              <>
                <Zap size={18} />

                Run Optimization
              </>
            )}

          </button>

        </section>


        {error && (

          <div className="optimization-error">

            <strong>
              API Error
            </strong>

            <span>
              {error}
            </span>

          </div>

        )}


        {loading && (

          <div className="optimization-loading">

            <Loader2
              size={38}
              className="spin"
            />

            <span>
              Loading Kubernetes optimization
              data...
            </span>

          </div>

        )}


        {!loading && (
          <>

            <section className="optimization-section">

              <div className="section-header">

                <div>

                  <h2>

                    <Activity size={21} />

                    Current Infrastructure State

                  </h2>


                  <p>
                    Live resource metrics used
                    as the optimization baseline.
                  </p>

                </div>


                <span
                  className={`status-badge ${
                    String(status)
                      .toLowerCase() ===
                    "healthy"
                      ? "healthy"
                      : "neutral"
                  }`}
                >

                  <span />

                  {String(status).toUpperCase()}

                </span>

              </div>


              <div className="metrics-grid">

                <MetricCard
                  icon={<Server size={21} />}
                  label="Current Replicas"
                  value={
                    currentReplicas ??
                    "—"
                  }
                  detail="Running workload replicas"
                  tone="cyan"
                />


                <MetricCard
                  icon={<Cpu size={21} />}
                  label="CPU Utilization"
                  value={formatPercent(cpuPercent)}
                  detail="Current utilization level"
                  tone="purple"
                />


                <MetricCard
                  icon={<Gauge size={21} />}
                  label="CPU Usage"
                  value={`${formatNumber(
                    cpuCores,
                    4
                  )} cores`}
                  detail="Actual CPU consumption"
                  tone="blue"
                />


                <MetricCard
                  icon={
                    <MemoryStick size={21} />
                  }
                  label="Memory Usage"
                  value={formatBytes(memoryBytes)}
                  detail="Current memory consumption"
                  tone="orange"
                />


                <MetricCard
                  icon={<Database size={21} />}
                  label="Memory Utilization"
                  value={formatPercent(memoryPercent)}
                  detail={
                    availableReplicas !==
                    undefined
                      ? `${availableReplicas} replicas available`
                      : "Current memory utilization"
                  }
                  tone="green"
                />

              </div>

            </section>


            {optimization && (

              <section className="optimization-result-section">

                <div className="optimization-result-header">

                  <div className="optimization-result-title">

                    <div className="result-icon">

                      <Target size={27} />

                    </div>


                    <div>

                      <span>
                        OPTIMIZATION RESULT
                      </span>

                      <h2>
                        Recommended Infrastructure
                        Configuration
                      </h2>

                      <p>
                        Generated using current
                        workload telemetry and
                        Kubernetes scaling
                        candidate analysis.
                      </p>

                    </div>

                  </div>


                  {optimizationScore !== null && (

                    <div className="score-card">

                      <span>
                        Optimization Score
                      </span>

                      <strong>
                        {formatNumber(
                          optimizationScore,
                          2
                        )}
                      </strong>

                    </div>

                  )}

                </div>


                <div className="recommendation-grid">

                  <div className="recommendation-card">

                    <span>
                      Current Replicas
                    </span>

                    <strong>
                      {currentReplicas ?? "—"}
                    </strong>

                  </div>


                  <div className="recommendation-card recommended">

                    <span>
                      Recommended Replicas
                    </span>


                    <div className="replica-result">

                      <strong>
                        {recommendedReplicas ?? "—"}
                      </strong>


                      {replicaDifference !== null && (

                        <>
                          {replicaDifference > 0 ? (

                            <TrendingUp className="trend-up" />

                          ) : replicaDifference < 0 ? (

                            <TrendingDown className="trend-down" />

                          ) : (

                            <CheckCircle2 className="trend-stable" />

                          )}
                        </>

                      )}

                    </div>


                    {replicaDifference !== null && (

                      <small>

                        {replicaDifference > 0
                          ? `Scale up by ${replicaDifference}`
                          : replicaDifference < 0
                            ? `Scale down by ${Math.abs(
                                replicaDifference
                              )}`
                            : "No scaling required"}

                      </small>

                    )}

                  </div>


                  <div className="recommendation-card">

                    <span>
                      Scaling Action
                    </span>

                    <strong className="action-text">

                      {optimization.action ||
                        optimization.decision ||
                        "Optimized"}

                    </strong>

                  </div>

                </div>


                {recommendedReplicas !== null && (

                  <button
                    className="simulate-recommendation-button"
                    onClick={() =>
                      runSimulation(
                        recommendedReplicas
                      )
                    }
                    disabled={simulating}
                  >

                    {simulating ? (
                      <>
                        <Loader2
                          size={17}
                          className="spin"
                        />

                        Simulating...

                      </>
                    ) : (
                      <>
                        <Play size={17} />

                        Simulate Recommendation
                      </>
                    )}

                  </button>

                )}

              </section>

            )}


            <section className="optimization-section candidates-section">

              <div className="section-header">

                <div>

                  <h2>

                    <BarChart3 size={21} />

                    Scaling Candidates

                  </h2>

                  <p>
                    Compare possible Kubernetes
                    configurations before
                    selecting the optimal
                    infrastructure state.
                  </p>

                </div>

              </div>


              {candidates.length === 0 ? (

                <div className="empty-candidates">

                  <Server size={38} />

                  <h3>
                    No optimization candidates
                    available
                  </h3>

                  <p>
                    Refresh Kubernetes telemetry
                    or run candidate evaluation
                    from the backend.
                  </p>

                </div>

              ) : (

                <div className="candidates-grid">

                  {candidates.map(
                    (candidate, index) => {

                      const replicas =
                        getReplicaCount(candidate);

                      const score =
                        getScore(candidate);

                      return (

                        <div
                          className="candidate-card"
                          key={
                            candidate.id ||
                            candidate.name ||
                            `${replicas}-${index}`
                          }
                        >

                          <div className="candidate-card-header">

                            <div className="candidate-icon">

                              <Server size={21} />

                            </div>


                            {score !== null && (

                              <span className="candidate-score">

                                Score{" "}

                                {formatNumber(
                                  score,
                                  2
                                )}

                              </span>

                            )}

                          </div>


                          <span className="candidate-label">

                            Candidate{" "}

                            {index + 1}

                          </span>


                          <div className="candidate-replicas">

                            <strong>
                              {replicas ?? "—"}
                            </strong>

                            <span>
                              replicas
                            </span>

                          </div>


                          <div className="candidate-details">

                            {candidate.action && (

                              <CandidateRow
                                label="Action"
                                value={
                                  candidate.action
                                }
                              />

                            )}


                            {candidate.cpu_utilization_percent !==
                              undefined && (

                              <CandidateRow
                                label="CPU"
                                value={
                                  formatPercent(
                                    candidate.cpu_utilization_percent
                                  )
                                }
                              />

                            )}


                            {candidate.memory_utilization_percent !==
                              undefined && (

                              <CandidateRow
                                label="Memory"
                                value={
                                  formatPercent(
                                    candidate.memory_utilization_percent
                                  )
                                }
                              />

                            )}


                            {candidate.status && (

                              <CandidateRow
                                label="Status"
                                value={
                                  candidate.status
                                }
                              />

                            )}

                          </div>


                          {replicas !== null && (

                            <button
                              className="candidate-simulate-button"
                              onClick={() =>
                                runSimulation(replicas)
                              }
                              disabled={simulating}
                            >

                              {simulating ? (
                                <>
                                  <Loader2
                                    size={15}
                                    className="spin"
                                  />

                                  Simulating...
                                </>
                              ) : (
                                <>
                                  <Play size={15} />

                                  Simulate Candidate
                                </>
                              )}

                            </button>

                          )}

                        </div>

                      );

                    }
                  )}

                </div>

              )}

            </section>


            {simulation && (

              <section className="simulation-result-section">

                <div className="simulation-header">

                  <div className="simulation-icon">

                    <Activity size={23} />

                  </div>


                  <div>

                    <h2>
                      Digital Twin Simulation
                    </h2>

                    <p>
                      Predicted infrastructure
                      state after applying the
                      selected configuration.
                    </p>

                  </div>

                </div>


                <div className="simulation-grid">

                  {Object.entries(simulation)
                    .filter(
                      ([, value]) =>
                        typeof value === "string" ||
                        typeof value === "number" ||
                        typeof value === "boolean"
                    )
                    .slice(0, 12)
                    .map(
                      ([key, value]) => (

                        <div
                          className="simulation-item"
                          key={key}
                        >

                          <span>

                            {key.replaceAll(
                              "_",
                              " "
                            )}

                          </span>

                          <strong>

                            {String(value)}

                          </strong>

                        </div>

                      )
                    )}

                </div>

              </section>

            )}


            {optimization && (

              <section className="raw-response-section">

                <button
                  className="raw-toggle-button"
                  onClick={() =>
                    setShowRawResult(
                      !showRawResult
                    )
                  }
                >

                  {showRawResult ? (
                    <ChevronUp size={17} />
                  ) : (
                    <ChevronDown size={17} />
                  )}

                  View Optimization Response

                </button>


                {showRawResult && (

                  <pre className="raw-response">

                    {JSON.stringify(
                      optimization,
                      null,
                      2
                    )}

                  </pre>

                )}

              </section>

            )}

          </>
        )}

      </main>

    </div>
  );
}


function MetricCard({
  icon,
  label,
  value,
  detail,
  tone,
}) {
  return (

    <div
      className={`metric-card ${tone}`}
    >

      <div className="metric-card-icon">

        {icon}

      </div>


      <span className="metric-label">

        {label}

      </span>


      <strong className="metric-value">

        {value}

      </strong>


      <small className="metric-detail">

        {detail}

      </small>

    </div>

  );
}


function CandidateRow({
  label,
  value,
}) {
  return (

    <div className="candidate-row">

      <span>
        {label}
      </span>

      <strong>
        {String(value)}
      </strong>

    </div>

  );
}