import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  RefreshCw,
  Cpu,
  Database,
  Activity,
  TrendingUp,
  Zap,
  Play,
  AlertCircle,
  BarChart3,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from "recharts";
import { useNavigate } from "react-router-dom";
import { getForecast, getMonitoringData } from "../services/api";
import "../styles/forecasting.css";

const getMetricValue = (item, metric) => {
  if (!item) return 0;

  if (metric === "cpu") {
    const values = [
      item.cpu_utilization_percent,
      item.cpu_usage,
      item.cpu,
      item.cpu_percent,
    ];

    const validValue = values.find(
      (value) =>
        value !== undefined &&
        value !== null &&
        Number.isFinite(Number(value)) &&
        Number(value) !== 0,
    );

    if (validValue !== undefined) {
      return Number(validValue);
    }

    return Number(item.cpu_usage || item.cpu_utilization_percent || 0);
  }

  const values = [
    item.memory_utilization_percent,
    item.memory_usage_percent,
    item.memory_usage,
    item.memory,
  ];

  const validValue = values.find(
    (value) =>
      value !== undefined &&
      value !== null &&
      Number.isFinite(Number(value)) &&
      Number(value) !== 0,
  );

  if (validValue !== undefined) {
    return Number(validValue);
  }

  return Number(
    item.memory_utilization_percent ||
      item.memory_usage_percent ||
      item.memory_usage ||
      0,
  );
};

const formatTime = (timestamp) => {
  if (!timestamp) return "";

  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

const formatValue = (value) => {
  if (!Number.isFinite(Number(value))) return "0.00";

  return Number(value).toFixed(2);
};

export default function Forecasting() {
  const navigate = useNavigate();

  const [resources, setResources] = useState([]);
  const [selectedResource, setSelectedResource] = useState("");
  const [selectedMetric, setSelectedMetric] = useState("cpu");

  const [telemetry, setTelemetry] = useState([]);
  const [forecastData, setForecastData] = useState(null);

  const [loadingResources, setLoadingResources] = useState(false);
  const [loadingForecast, setLoadingForecast] = useState(false);

  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadResources = async () => {
  try {
    setLoadingResources(true);
    setError("");

    const response = await getMonitoringData();

    console.log(
      "Normalized monitoring response:",
      response,
    );

    let data = [];

    if (Array.isArray(response)) {
      data = response;
    } else if (Array.isArray(response?.data)) {
      data = response.data;
    } else if (Array.isArray(response?.metrics)) {
      data = response.metrics;
    }

    if (data.length === 0) {
      setResources([]);
      setTelemetry([]);
      setSelectedResource("");
      setError(
        "No normalized telemetry data available yet.",
      );
      return;
    }

    const resourceMap = new Map();

    data.forEach((item) => {
      if (!item) return;

      const source = String(
        item.source ||
          item.Source ||
          "unknown",
      );

      const resourceID = String(
        item.resource_id ||
          item.resourceId ||
          item.ResourceID ||
          "",
      );

      if (!resourceID) return;

      const resourceType =
        item.resource_type ||
        item.resourceType ||
        item.ResourceType ||
        "unknown";

      const key = `${source}|${resourceID}`;

      if (!resourceMap.has(key)) {
        resourceMap.set(
          key,
          {
            ...item,
            source,
            resource_id: resourceID,
            resource_type: resourceType,
          },
        );
      }
    });

    const uniqueResources = Array.from(
      resourceMap.values(),
    );

    setResources(uniqueResources);
    setTelemetry(data);

    if (uniqueResources.length > 0) {
      setSelectedResource((current) => {
        const exists = uniqueResources.some(
          (item) =>
            `${item.source}|${item.resource_id}` ===
            current,
        );

        if (exists) {
          return current;
        }

        const preferredResource =
          uniqueResources.find(
            (item) =>
              item.source === "local" &&
              item.resource_type === "host",
          ) || uniqueResources[0];

        return `${preferredResource.source}|${preferredResource.resource_id}`;
      });
    }

    setLastUpdated(new Date());
  } catch (err) {
    console.error(
      "Monitoring loading error:",
      err,
    );

    setResources([]);
    setTelemetry([]);
    setSelectedResource("");

    const backendMessage =
      err?.response?.data?.error ||
      err?.message;

    setError(
      backendMessage ||
        "Unable to load monitoring resources.",
    );
  } finally {
    setLoadingResources(false);
  }
};

  useEffect(() => {
    loadResources();
  }, []);

  const selectedResourceObject = useMemo(() => {
    if (!selectedResource) return null;

    const [source, resourceID] = selectedResource.split("|");

    return (
      resources.find(
        (item) =>
          item.source === source &&
          item.resource_id === resourceID,
      ) || null
    );
  }, [resources, selectedResource]);

  const selectedSource = selectedResourceObject?.source || "";
  const selectedResourceID =
    selectedResourceObject?.resource_id || "";

  const liveMetricValue = useMemo(() => {
    if (!selectedResourceObject) return 0;

    return getMetricValue(
      selectedResourceObject,
      selectedMetric,
    );
  }, [selectedResourceObject, selectedMetric]);

  const historicalData = useMemo(() => {
    if (!selectedSource || !selectedResourceID) return [];

    return telemetry
      .filter(
        (item) =>
          item.source === selectedSource &&
          item.resource_id === selectedResourceID,
      )
      .map((item) => ({
        timestamp: item.timestamp,
        time: formatTime(item.timestamp),
        actual: getMetricValue(item, selectedMetric),
      }))
      .sort(
        (a, b) =>
          new Date(a.timestamp) -
          new Date(b.timestamp),
      );
  }, [
    telemetry,
    selectedSource,
    selectedResourceID,
    selectedMetric,
  ]);

  const chartData = useMemo(() => {
    const history = [...historicalData];

    const forecast =
      forecastData?.forecast ||
      forecastData?.data?.forecast ||
      [];

    const formattedForecast = forecast.map((item) => ({
      timestamp: item.timestamp,
      time: formatTime(item.timestamp),
      forecast: Number(item.value || 0),
    }));

    const combined = [...history, ...formattedForecast];

    if (
      history.length > 0 &&
      formattedForecast.length > 0
    ) {
      combined.push({
        timestamp: formattedForecast[0].timestamp,
        time: formattedForecast[0].time,
        actual:
          history[history.length - 1].actual,
        forecast:
          formattedForecast[0].forecast,
      });
    }

    return combined.sort(
      (a, b) =>
        new Date(a.timestamp) -
        new Date(b.timestamp),
    );
  }, [historicalData, forecastData]);

  const runForecast = async () => {
  if (!selectedResourceObject) {
    setError("Select a resource first.");
    return;
  }

  try {
    setLoadingForecast(true);
    setError("");

    const response = await getForecast({
      source: selectedResourceObject.source,
      resourceId:
        selectedResourceObject.resource_id,
      metric: selectedMetric,
      horizon: 12,
      interval: 10,
      history: 100,
    });

    console.log(
      "Forecast response:",
      response,
    );

    const result =
      response?.forecast
        ? response
        : response?.data?.forecast
          ? response.data
          : null;

    if (!result) {
      setError("No forecast data received.");
      return;
    }

    setForecastData(result);
    setLastUpdated(new Date());
  } catch (err) {
    console.error(
      "Forecast loading error:",
      err,
    );

    const backendMessage =
      err?.response?.data?.error;

    setError(
      backendMessage ||
        "Unable to generate forecast.",
    );
  } finally {
    setLoadingForecast(false);
  }
};

  const refreshAll = async () => {
    await loadResources();
  };

  useEffect(() => {
    if (
      selectedResourceObject &&
      selectedResourceID
    ) {
      runForecast();
    }
  }, [selectedResource, selectedMetric]);

  const forecastPoints =
    forecastData?.forecast ||
    forecastData?.data?.forecast ||
    [];

  const forecastValues = forecastPoints.map((item) =>
    Number(item.value || 0),
  );

  const forecastPeak =
    forecastValues.length > 0
      ? Math.max(...forecastValues)
      : 0;

  const latestForecast =
    forecastValues.length > 0
      ? forecastValues[forecastValues.length - 1]
      : 0;

  const averagePrediction =
    forecastValues.length > 0
      ? forecastValues.reduce(
          (sum, value) => sum + value,
          0,
        ) / forecastValues.length
      : 0;

  const resourceLabel = selectedResourceObject
    ? `${selectedResourceObject.source} • ${selectedResourceObject.resource_id}`
    : "No resource selected";

  const hasRealData =
    chartData.some(
      (item) =>
        Number(item.actual) !== 0 ||
        Number(item.forecast) !== 0,
    );

  return (
    <div className="forecasting-page">
      <div className="forecasting-topbar">
        <button
          className="back-button"
          onClick={() => navigate("/")}
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </button>

        <button
          className="refresh-button"
          onClick={refreshAll}
          disabled={loadingResources}
        >
          <RefreshCw
            size={17}
            className={
              loadingResources ? "spin" : ""
            }
          />
          Refresh Data
        </button>
      </div>

      <div className="forecasting-hero">
        <div>
          <p className="forecasting-eyebrow">
            PREDICTIVE MONITORING
          </p>

          <h1>Resource Forecasting</h1>

          <p>
            Analyze real telemetry history and predict
            upcoming infrastructure resource usage.
          </p>
        </div>

        <div className="live-status">
          <span className="live-dot" />
          LIVE TELEMETRY
        </div>
      </div>

      {error && (
        <div className="forecast-error">
          <AlertCircle size={19} />

          <div>
            <strong>Forecast issue</strong>
            <span>{error}</span>
          </div>
        </div>
      )}

      <div className="forecast-configuration-card">
        <div className="section-heading">
          <div className="section-icon cyan">
            <Cpu size={21} />
          </div>

          <div>
            <h2>Forecast Configuration</h2>
            <p>
              Select the infrastructure resource and
              metric to analyze.
            </p>
          </div>
        </div>

        <div className="configuration-grid">
          <div className="control-group">
            <label>Forecast Resource</label>

            <select
              value={selectedResource}
              onChange={(event) =>
                setSelectedResource(
                  event.target.value,
                )
              }
            >
              {resources.length === 0 && (
                <option value="">
                  No resources available
                </option>
              )}

              {resources.map((resource) => (
                <option
                  key={`${resource.source}-${resource.resource_id}`}
                  value={`${resource.source}|${resource.resource_id}`}
                >
                  {resource.source} •{" "}
                  {resource.resource_id}
                </option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <label>Forecast Metric</label>

            <div className="metric-toggle">
              <button
                className={
                  selectedMetric === "cpu"
                    ? "metric-button active"
                    : "metric-button"
                }
                onClick={() =>
                  setSelectedMetric("cpu")
                }
              >
                <Cpu size={16} />
                CPU
              </button>

              <button
                className={
                  selectedMetric === "memory"
                    ? "metric-button active"
                    : "metric-button"
                }
                onClick={() =>
                  setSelectedMetric("memory")
                }
              >
                <Database size={16} />
                Memory
              </button>
            </div>
          </div>

          <button
            className="run-forecast-button"
            onClick={runForecast}
            disabled={
              loadingForecast ||
              !selectedResourceObject
            }
          >
            {loadingForecast ? (
              <>
                <RefreshCw
                  size={18}
                  className="spin"
                />
                Running...
              </>
            ) : (
              <>
                <Play size={18} />
                Run Forecast
              </>
            )}
          </button>
        </div>
      </div>

      <div className="resource-strip">
        <Activity size={18} />

        <div>
          <span>FORECAST RESOURCE</span>
          <strong>{resourceLabel}</strong>
        </div>

        <div className="resource-meta">
          <span>
            {selectedResourceObject?.resource_type ||
              "unknown"}
          </span>
          <span>
            {lastUpdated
              ? `Updated ${lastUpdated.toLocaleTimeString()}`
              : "Waiting for telemetry"}
          </span>
        </div>
      </div>

      <div className="forecast-stat-grid">
        <div className="forecast-stat-card">
          <div className="stat-icon cyan">
            <Activity size={22} />
          </div>

          <div>
            <span>
              Current{" "}
              {selectedMetric === "cpu"
                ? "CPU"
                : "Memory"}
            </span>

            <strong>
              {formatValue(liveMetricValue)}
            </strong>
          </div>
        </div>

        <div className="forecast-stat-card">
          <div className="stat-icon purple">
            <TrendingUp size={22} />
          </div>

          <div>
            <span>Forecast Peak</span>

            <strong>
              {formatValue(forecastPeak)}
            </strong>
          </div>
        </div>

        <div className="forecast-stat-card">
          <div className="stat-icon orange">
            <BarChart3 size={22} />
          </div>

          <div>
            <span>Average Prediction</span>

            <strong>
              {formatValue(averagePrediction)}
            </strong>
          </div>
        </div>

        <div className="forecast-stat-card">
          <div className="stat-icon green">
            <Zap size={22} />
          </div>

          <div>
            <span>Latest Forecast</span>

            <strong>
              {formatValue(latestForecast)}
            </strong>
          </div>
        </div>
      </div>

      <div className="forecast-chart-card">
        <div className="chart-header">
          <div>
            <p className="chart-eyebrow">
              {selectedMetric.toUpperCase()} ANALYSIS
            </p>

            <h2>
              {selectedMetric === "cpu"
                ? "CPU Forecast"
                : "Memory Forecast"}
            </h2>

            <span>
              Historical telemetry combined with predicted
              future values.
            </span>
          </div>

          <div className="chart-badge">
            {forecastData?.method ||
              "moving_average"}
          </div>
        </div>

        <div className="chart-legend">
          <span>
            <i className="actual-dot" />
            Actual Telemetry
          </span>

          <span>
            <i className="forecast-dot" />
            Predicted Usage
          </span>
        </div>

        <div className="chart-container">
          {!hasRealData ? (
            <div className="no-chart-data">
              <Activity size={42} />

              <h3>No non-zero telemetry yet</h3>

              <p>
                The selected resource is currently reporting
                zero for this metric. Select another resource
                such as the local host, or wait for more
                telemetry samples.
              </p>
            </div>
          ) : (
            <ResponsiveContainer
              width="100%"
              height="100%"
            >
              <LineChart
                data={chartData}
                margin={{
                  top: 20,
                  right: 25,
                  left: 5,
                  bottom: 5,
                }}
              >
                <CartesianGrid
                  strokeDasharray="4 6"
                  vertical={false}
                />

                <XAxis
                  dataKey="time"
                  tickLine={false}
                  axisLine={false}
                  minTickGap={40}
                />

                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={55}
                />

                <Tooltip
                  formatter={(value) =>
                    formatValue(value)
                  }
                  labelFormatter={(label) =>
                    `Time: ${label}`
                  }
                />

                <Legend />

                {historicalData.length > 0 &&
                  forecastPoints.length > 0 && (
                    <ReferenceLine
                      x={
                        formatTime(
                          forecastPoints[0]
                            ?.timestamp,
                        )
                      }
                      strokeDasharray="5 5"
                      label="Forecast Start"
                    />
                  )}

                <Line
                  type="monotone"
                  dataKey="actual"
                  name="Actual"
                  stroke="#38d9ff"
                  strokeWidth={3}
                  dot={{
                    r: 3,
                  }}
                  activeDot={{
                    r: 6,
                  }}
                  connectNulls
                />

                <Line
                  type="monotone"
                  dataKey="forecast"
                  name="Forecast"
                  stroke="#b58cff"
                  strokeWidth={3}
                  strokeDasharray="8 5"
                  dot={{
                    r: 4,
                  }}
                  activeDot={{
                    r: 6,
                  }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="forecast-details">
          <div>
            <span>Forecast Horizon</span>
            <strong>
              {forecastData?.horizon ||
                forecastPoints.length ||
                0}{" "}
              points
            </strong>
          </div>

          <div>
            <span>Training Points</span>
            <strong>
              {forecastData?.training_points ||
                historicalData.length ||
                0}
            </strong>
          </div>

          <div>
            <span>Interval</span>
            <strong>
              {forecastData?.interval || "10s"}
            </strong>
          </div>

          <div>
            <span>Resource Type</span>
            <strong>
              {selectedResourceObject?.resource_type ||
                "unknown"}
            </strong>
          </div>
        </div>
      </div>

      <div className="forecast-history-card">
        <div className="chart-header">
          <div>
            <p className="chart-eyebrow">
              TREND OVERVIEW
            </p>

            <h2>Telemetry Trend</h2>

            <span>
              Recent actual usage before forecast generation.
            </span>
          </div>
        </div>

        <div className="history-chart">
          {historicalData.length === 0 ? (
            <div className="no-chart-data compact">
              <p>
                No historical telemetry available for this
                resource.
              </p>
            </div>
          ) : (
            <ResponsiveContainer
              width="100%"
              height="100%"
            >
              <AreaChart
                data={historicalData}
              >
                <defs>
                  <linearGradient
                    id="telemetryGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="#38d9ff"
                      stopOpacity={0.35}
                    />

                    <stop
                      offset="95%"
                      stopColor="#38d9ff"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="4 6"
                  vertical={false}
                />

                <XAxis
                  dataKey="time"
                  tickLine={false}
                  axisLine={false}
                  minTickGap={40}
                />

                <YAxis
                  tickLine={false}
                  axisLine={false}
                />

                <Tooltip
                  formatter={(value) =>
                    formatValue(value)
                  }
                />

                <Area
                  type="monotone"
                  dataKey="actual"
                  name="Telemetry"
                  stroke="#38d9ff"
                  strokeWidth={3}
                  fill="url(#telemetryGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}