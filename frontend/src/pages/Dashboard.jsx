import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  getSystemMetrics,
  getNodes,
  getPods,
  getDeployments,
  getAnomalies,
  getKubernetesDigitalTwin,
  getKubernetesCandidates,
  optimizeKubernetesDigitalTwin,
  getForecast,
} from "../services/api";

import {
  Activity,
  AlertTriangle,
  BarChart3,
  Boxes,
  BrainCircuit,
  Cloud,
  Container,
  Database,
  HeartPulse,
  Layers3,
  Menu,
  Network,
  ShieldCheck,
  Target,
  TrendingUp,
  X,
  Zap,
} from "lucide-react";

import SidebarMenu from "../components/SidebarMenu";



/* =========================================================
   COLOR CALCULATION
========================================================= */

function getGaugeColor(value) {
  const stops = [
    {
      value: 0,
      color: [65, 255, 60],
    },
    {
      value: 70,
      color: [255, 225, 0],
    },
    {
      value: 85,
      color: [255, 150, 0],
    },
    {
      value: 100,
      color: [255, 45, 75],
    },
  ];

  const clamped = Math.max(
    0,
    Math.min(100, Number(value) || 0)
  );

  for (
    let i = 0;
    i < stops.length - 1;
    i++
  ) {
    const current =
      stops[i];

    const next =
      stops[i + 1];

    if (
      clamped >= current.value &&
      clamped <= next.value
    ) {
      const ratio =
        (clamped -
          current.value) /
        (next.value -
          current.value);

      const r =
        current.color[0] +
        (next.color[0] -
          current.color[0]) *
          ratio;

      const g =
        current.color[1] +
        (next.color[1] -
          current.color[1]) *
          ratio;

      const b =
        current.color[2] +
        (next.color[2] -
          current.color[2]) *
          ratio;

      return `rgb(
        ${Math.round(r)},
        ${Math.round(g)},
        ${Math.round(b)}
      )`;
    }
  }

  return "rgb(255, 45, 75)";
}


/* =========================================================
   MAIN GAUGE ANIMATION

   First page load:
   0 -> 100 -> actual value

   Backend refresh:
   current value -> new actual value
========================================================= */

function useGaugeAnimation(
  targetValue,
  refreshKey
) {
  const [displayValue, setDisplayValue] =
    useState(0);

  const previousTargetRef =
    React.useRef(null);

  const previousRefreshKeyRef =
    React.useRef(refreshKey);

  useEffect(() => {
    let animationFrame;
    let startTime = null;

    const numericTarget =
  Number(targetValue);

const hasTarget =
  Number.isFinite(
    numericTarget
  );

const safeTarget =
  hasTarget
    ? Math.max(
        0,
        Math.min(
          100,
          numericTarget
        )
      )
    : null;
     if (safeTarget === null) {

      return () => {};

    }
    /*
      IMPORTANT:

      If backend data is not available yet,
      do nothing.

      Gauge remains at 0.

      When actual backend value arrives,
      animation will start.
    */
    if (
      previousTargetRef.current === null &&
      safeTarget === 0
    ) {
      return;
    }

    const isManualRefresh =
      refreshKey !==
      previousRefreshKeyRef.current;

    const isFirstBackendValue =
      previousTargetRef.current === null &&
      safeTarget > 0;

    /*
      INITIAL LOAD OR MANUAL REFRESH

      Backend value has arrived.

      0 → 100 → ACTUAL VALUE
    */
    if (
      isFirstBackendValue ||
      isManualRefresh
    ) {
      previousRefreshKeyRef.current =
        refreshKey;

      previousTargetRef.current =
        safeTarget;

      setDisplayValue(0);

      const riseDuration = 700;
      const fallDuration = 1900;

      const riseToHundred =
        (timestamp) => {
          if (!startTime) {
            startTime = timestamp;
          }

          const elapsed =
            timestamp - startTime;

          const progress =
            Math.min(
              elapsed / riseDuration,
              1
            );

          const eased =
            1 -
            Math.pow(
              1 - progress,
              4
            );

          setDisplayValue(
            100 * eased
          );

          if (progress < 1) {
            animationFrame =
              requestAnimationFrame(
                riseToHundred
              );
          } else {
            startTime = null;

            animationFrame =
              requestAnimationFrame(
                moveToActualValue
              );
          }
        };

      const moveToActualValue =
        (timestamp) => {
          if (!startTime) {
            startTime = timestamp;
          }

          const elapsed =
            timestamp - startTime;

          const progress =
            Math.min(
              elapsed / fallDuration,
              1
            );

          const eased =
            1 -
            Math.pow(
              1 - progress,
              3
            );

          const current =
            100 -
            (
              (100 - safeTarget) *
              eased
            );

          setDisplayValue(current);

          if (progress < 1) {
            animationFrame =
              requestAnimationFrame(
                moveToActualValue
              );
          } else {
            setDisplayValue(
              safeTarget
            );
          }
        };

      animationFrame =
        requestAnimationFrame(
          riseToHundred
        );
    }

    /*
      AUTOMATIC BACKEND REFRESH

      Example:

      Current: 35
      New backend value: 42

      Smooth:

      35 → 42

      NO 0 → 100 animation.
    */
    else {
      const startValue =
        previousTargetRef.current ??
        displayValue;

      previousTargetRef.current =
        safeTarget;

      const duration = 1900;

      const smoothUpdate =
        (timestamp) => {
          if (!startTime) {
            startTime = timestamp;
          }

          const elapsed =
            timestamp - startTime;

          const progress =
            Math.min(
              elapsed / duration,
              1
            );

          const eased =
            1 -
            Math.pow(
              1 - progress,
              3
            );

          const current =
            startValue +
            (
              (safeTarget - startValue) *
              eased
            );

          setDisplayValue(current);

          if (progress < 1) {
            animationFrame =
              requestAnimationFrame(
                smoothUpdate
              );
          } else {
            setDisplayValue(
              safeTarget
            );
          }
        };

      animationFrame =
        requestAnimationFrame(
          smoothUpdate
        );
    }

    return () => {
      cancelAnimationFrame(
        animationFrame
      );
    };
  }, [
    targetValue,
    refreshKey,
  ]);

  return displayValue;
}


/* =========================================================
   PROVIDER GAUGE
========================================================= */

/* =========================================================
   PROVIDER GAUGE
========================================================= */

/* =========================================================
   PROVIDER GAUGE
========================================================= */

function ProviderGauge({
  value,
  color,
}) {
  const [
    displayValue,
    setDisplayValue,
  ] = useState(0);

  /*
    These values must remain outside useEffect
    because they are also used during rendering.
  */
  const numericValue = Number(value);

  const hasValue =
    value !== null &&
    value !== undefined &&
    value !== "" &&
    Number.isFinite(numericValue);

  const safeValue = hasValue
    ? Math.max(
        0,
        Math.min(
          100,
          numericValue
        )
      )
    : 0;

  useEffect(() => {
    /*
      Do not animate unavailable provider data
      as a fake 0%.
    */
    if (!hasValue) {
      setDisplayValue(0);
      return undefined;
    }

    let animationFrame = null;
    let startTime = null;

    const startValue = displayValue;
    const difference = safeValue - startValue;
    const duration = 900;

    const animate = (timestamp) => {
      if (startTime === null) {
        startTime = timestamp;
      }

      const elapsed = timestamp - startTime;

      const progress = Math.min(
        elapsed / duration,
        1
      );

      const eased =
        1 -
        Math.pow(
          1 - progress,
          3
        );

      const currentValue =
        startValue +
        difference * eased;

      setDisplayValue(currentValue);

      if (progress < 1) {
        animationFrame =
          requestAnimationFrame(
            animate
          );
      } else {
        setDisplayValue(safeValue);
      }
    };

    animationFrame =
      requestAnimationFrame(
        animate
      );

    return () => {
      if (animationFrame !== null) {
        cancelAnimationFrame(
          animationFrame
        );
      }
    };
  }, [
    hasValue,
    safeValue,
  ]);

  const radius = 52;

  const circumference =
    Math.PI * radius;

  const dashOffset =
    circumference -
    (
      circumference *
      displayValue
    ) /
      100;

  return (
    <svg
      className="provider-gauge"
      viewBox="0 0 130 80"
      role="img"
      aria-label={
        hasValue
          ? `Provider cost comparison: ${Math.round(
              numericValue
            )}%`
          : "Provider cost comparison unavailable"
      }
    >
      <path
        d="M 13 65 A 52 52 0 0 1 117 65"
        fill="none"
        stroke="#182326"
        strokeWidth="8"
        strokeLinecap="round"
      />

      {hasValue && (
        <path
          d="M 13 65 A 52 52 0 0 1 117 65"
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            filter: `drop-shadow(0 0 6px ${color})`,
          }}
        />
      )}

      <text
        x="65"
        y="55"
        textAnchor="middle"
        fill={hasValue ? color : "#7d898d"}
        fontSize="16"
        fontWeight="600"
      >
        {hasValue
          ? `${Math.round(displayValue)}%`
          : "—"}
      </text>
    </svg>
  );
}

/* =========================================================
   MINI CHART
========================================================= */

/* =========================================================
   MINI CHART
========================================================= */

function MiniChart({
  color,
  data = [],
  label = "Live history",
}) {
  const safeData =
    Array.isArray(data)
      ? data.filter((value) =>
          Number.isFinite(Number(value))
        )
      : [];

  const width = 240;
  const height = 60;
  const padding = 4;

  const maxValue = Math.max(
    ...safeData,
    1
  );

  const minValue = Math.min(
    ...safeData,
    0
  );

  const range = Math.max(
    maxValue - minValue,
    1
  );

  const points =
    safeData.length >= 2
      ? safeData
          .map((item, index) => {
            const x =
              (index / (safeData.length - 1)) *
              width;

            const normalized =
              (Number(item) - minValue) /
              range;

            const y =
              height -
              padding -
              normalized *
                (height - padding * 2);

            return `${x.toFixed(2)},${y.toFixed(2)}`;
          })
          .join(" ")
      : "";

  const gradientId =
    `chart-${String(color).replace(
      /[^a-zA-Z0-9]/g,
      ""
    )}`;

  const latestValue =
    safeData.length > 0
      ? Number(
          safeData[safeData.length - 1]
        ).toFixed(1)
      : "0.0";

  return (
    <div
      className="mini-chart"
      style={{
        "--mini-chart-color": color,
      }}
    >
      {/* GRAPH HEADER */}
      <div className="mini-chart-heading">
        <span className="mini-chart-dot" />

        <span className="mini-chart-title">
          {label}
        </span>

        <span className="mini-chart-current">
          {latestValue}
        </span>
      </div>

      {/* GRAPH DRAWING AREA */}
      <div className="mini-chart-canvas">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient
              id={gradientId}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor={color}
                stopOpacity="0.30"
              />

              <stop
                offset="100%"
                stopColor={color}
                stopOpacity="0"
              />
            </linearGradient>
          </defs>

          {/* THIN HORIZONTAL GRID LINES */}
          <line
            x1="0"
            y1="15"
            x2={width}
            y2="15"
            stroke="#71858e"
            strokeOpacity="0.16"
            strokeWidth="0.6"
            strokeDasharray="2 3"
          />

          <line
            x1="0"
            y1="30"
            x2={width}
            y2="30"
            stroke="#71858e"
            strokeOpacity="0.16"
            strokeWidth="0.6"
            strokeDasharray="2 3"
          />

          <line
            x1="0"
            y1="45"
            x2={width}
            y2="45"
            stroke="#71858e"
            strokeOpacity="0.16"
            strokeWidth="0.6"
            strokeDasharray="2 3"
          />

          {safeData.length >= 2 && (
            <>
              {/* AREA UNDER REAL DATA */}
              <polygon
                points={`${points} ${width},${height} 0,${height}`}
                fill={`url(#${gradientId})`}
              />

              {/* REAL DATA LINE */}
              <polyline
                points={points}
                fill="none"
                stroke={color}
                strokeWidth="1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}
        </svg>
      </div>

      {/* GRAPH AXIS LABELS */}
      <div className="mini-chart-axis">
        <span>Start</span>
        <span>Live history</span>
        <span>Now</span>
      </div>
    </div>
  );
}


/* =========================================================
   METRIC GAUGE
========================================================= */

function MetricGauge({
  value,
  detail,
  title,
  icon: Icon,
  history = [],
}) {

  const animatedValue =
    useGaugeAnimation(
      value
    );


  const color =
    getGaugeColor(
      animatedValue
    );


  const radius =
    100;


  const circumference =
    Math.PI *
    radius;


  const dashOffset =
    circumference -
    (
      circumference *
      animatedValue
    ) /
    100;


  return (

    <div
      className="metric-card"
    >

      <div
        className="metric-header"
      >

        <span>
          {title}
        </span>


        <Icon
          size={19}
          strokeWidth={1.8}
          style={{
            color,
            filter:
              `drop-shadow(0 0 5px ${color})`,
          }}
        />

      </div>


      <div
        className="gauge-wrapper"
      >

        <svg
          className="metric-gauge"
          viewBox="0 0 250 190"
          aria-label={
  Number.isFinite(
    Number(value)
  )
    ? `${title} ${Math.round(
        Number(value)
      )}%`
    : `${title} unavailable`
}
        >

          <defs>

            <filter
              id={`gaugeGlow-${title.replace(
                /\s/g,
                ""
              )}`}
              x="-50%"
              y="-50%"
              width="200%"
              height="200%"
            >

              <feGaussianBlur
                stdDeviation="4"
                result="blur"
              />

              <feMerge>

                <feMergeNode
                  in="blur"
                />

                <feMergeNode
                  in="SourceGraphic"
                />

              </feMerge>

            </filter>

          </defs>


          <path
            d="M 25 125 A 100 100 0 0 1 225 125"
            fill="none"
            stroke="#182326"
            strokeWidth="12"
            strokeLinecap="round"
          />


          <path
            d="M 25 125 A 100 100 0 0 1 225 125"
            fill="none"
            stroke={color}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            filter={`url(#gaugeGlow-${title.replace(
              /\s/g,
              ""
            )})`}
          />


                    <text
            x="125"
            y="117"
            textAnchor="middle"
            fill={color}
            fontSize="42"
            fontWeight="400"
            style={{
              filter:
                `drop-shadow(0 0 8px ${color})`,
            }}
          >

            {Number.isFinite(
              Number(value)
            )
              ? Math.round(
                  animatedValue
                )
              : "—"}

          </text>


          <text
            x="159"
            y="117"
            fill={color}
            fontSize="18"
          >
            {Number.isFinite(
              Number(value)
            )
              ? "%"
              : ""}
          </text>
        </svg>

      </div>


      <div
        className="gauge-scale"
      >

        <span>
          0%
        </span>

        <span>
          {detail}
        </span>

        <span>
          100%
        </span>

      </div>


      {/* REAL-TIME BACKEND GRAPH */}

      <MiniChart
        color={color}
        data={history}
        label={title}
      />

    </div>

  );

}


/* =========================================================
   HELPERS
========================================================= */

function unwrapData(response) {

  let value =
    response;

  for (
    let i = 0;
    i < 3;
    i++
  ) {

    if (
      value &&
      typeof value ===
        "object" &&
      !Array.isArray(
        value
      ) &&
      Object.prototype.hasOwnProperty.call(
        value,
        "data"
      )
    ) {

      value =
        value.data;

    } else {

      break;

    }

  }

  return value ??
    null;

}


function getProviderColor(
  provider
) {

  const value =
    String(
      provider ||
        ""
    ).toLowerCase();

  if (
    value === "aws"
  ) {

    return "#ffb000";

  }

  if (
    value === "azure"
  ) {

    return "#ff416c";

  }

  return "#00c8ff";

}


function formatCurrency(
  value
) {

  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(
      Number(value)
    )
  ) {

    return "—";

  }


  return `$${Number(
    value
  ).toFixed(2)}`;

}

function getRecommendationAction(
  candidate
) {

  if (!candidate) {

    return "Unavailable";

  }


  const action =
    String(
      candidate.action ||
        ""
    ).toLowerCase();


  if (
    action === "scale_up"
  ) {

    return "Scale Up";

  }


  if (
    action === "scale_down"
  ) {

    return "Scale Down";

  }


  if (
    action === "keep"
  ) {

    return "Keep";

  }


  return "Unavailable";

}


function getRiskLabel(
  risk
) {

  const value =
    Number(risk);

  if (
    !Number.isFinite(
      value
    )
  ) {

    return "Unavailable";

  }

  return `Score ${value.toFixed(
    2
  )}`;

}

function getRiskColor(
  risk
) {

  const value =
    Number(risk);

  if (
    !Number.isFinite(
      value
    )
  ) {

    return "#777";

  }

  if (
    value >= 0.7
  ) {

    return "#ff3154";

  }

  if (
    value >= 0.4
  ) {

    return "#ffb000";

  }

  return "#55ff33";

}

/* =========================================================
   NETWORK METRIC CARD
========================================================= */

/* =========================================================
   NETWORK SPARKLINE
========================================================= */

function NetworkSparkline({
  data = [],
  lineColor,
  fillColor,
  label,
}) {
  const safeData = Array.isArray(data)
    ? data
        .map((value) => Number(value))
        .filter((value) =>
          Number.isFinite(value)
        )
    : [];

  const width = 320;
  const height = 105;
  const paddingX = 8;
  const paddingY = 12;

 const hasData =
  safeData.length > 0;

const values =
  hasData
    ? safeData
    : [0];

  const minimum =
    Math.min(...values);

  const maximum =
    Math.max(...values);

  const range =
    maximum - minimum || 1;

  const points =
    values.length === 1
      ? `${paddingX},${height / 2} ${
          width - paddingX
        },${height / 2}`
      : values
          .map((value, index) => {
            const x =
              paddingX +
              (
                index /
                (values.length - 1)
              ) *
              (
                width -
                paddingX * 2
              );

            const y =
              height -
              paddingY -
              (
                (
                  value -
                  minimum
                ) /
                range
              ) *
              (
                height -
                paddingY * 2
              );

            return `${x.toFixed(2)},${y.toFixed(2)}`;
          })
          .join(" ");

  const areaPoints =
    values.length === 1
      ? `${paddingX},${height / 2} ${
          width - paddingX
        },${height / 2} ${
          width - paddingX
        },${height} ${paddingX},${height}`
      : `${paddingX},${height} ${points} ${
          width - paddingX
        },${height}`;

  const gradientId =
    `network-gradient-${label
      .replace(/\s/g, "")
      .toLowerCase()}`;

  return (
    <div className="network-graph-block">

      <div className="network-graph-heading">

        <span
          className="network-graph-dot"
          style={{
            background:
              lineColor,
            boxShadow:
              `0 0 8px ${lineColor}`,
          }}
        />

        <span>
          {label}
        </span>

        <span className="network-graph-current">
  {hasData
    ? `${values[values.length - 1].toFixed(1)} MB`
    : "—"}
</span>

      </div>

      <div className="network-graph-canvas">

        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`${label} network transfer graph`}
        >

          <defs>

            <linearGradient
              id={gradientId}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >

              <stop
                offset="0%"
                stopColor={fillColor}
                stopOpacity="0.34"
              />

              <stop
                offset="100%"
                stopColor={fillColor}
                stopOpacity="0.015"
              />

            </linearGradient>

          </defs>

          <line
            x1="0"
            y1="25"
            x2={width}
            y2="25"
            stroke="#233137"
            strokeWidth="0.8"
            strokeDasharray="4 5"
          />

          <line
            x1="0"
            y1="52"
            x2={width}
            y2="52"
            stroke="#233137"
            strokeWidth="0.8"
            strokeDasharray="4 5"
          />

          <line
            x1="0"
            y1="79"
            x2={width}
            y2="79"
            stroke="#233137"
            strokeWidth="0.8"
            strokeDasharray="4 5"
          />

          <polygon
            points={areaPoints}
            fill={`url(#${gradientId})`}
          />

          <polyline
            points={points}
            fill="none"
            stroke={lineColor}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              filter:
                `drop-shadow(0 0 5px ${lineColor})`,
            }}
          />

        </svg>

      </div>

      <div className="network-graph-axis">

        <span>
          Start
        </span>

        <span>
          Live history
        </span>

        <span>
          Now
        </span>

      </div>

    </div>
  );
}


/* =========================================================
   NETWORK METRIC CARD
========================================================= */

function NetworkMetricCard({
  value,
  detail,
  title,
  icon: Icon,
  networkSent,
  networkReceived,
  sentHistory = [],
  receivedHistory = [],
}) {
  return (
    <div className="metric-card network-metric-card">

      <div className="metric-header">

        <span>
          {title}
        </span>

        <Icon
          size={19}
          strokeWidth={1.8}
          style={{
            color: "#55ff33",
            filter:
              "drop-shadow(0 0 6px #55ff33)",
          }}
        />

      </div>


      <div className="network-metric-content">

        <div className="network-total-value">
          {value !== "—"
            ? `${value} MB`
            : "—"}
        </div>

        <div className="network-total-label">
          Total transferred
        </div>


        <div className="network-graphs">

          <NetworkSparkline
            data={sentHistory}
            lineColor="#00d9ff"
            fillColor="#00d9ff"
            label="Network Sent"
          />

          <NetworkSparkline
            data={receivedHistory}
            lineColor="#55ff33"
            fillColor="#55ff33"
            label="Network Received"
          />

        </div>


        <div className="network-breakdown">

          <div className="network-breakdown-item">

            <span>
              Sent
            </span>

            <strong>
              {networkSent !== undefined &&
              networkSent !== null &&
              networkSent !== "—"
                ? `${networkSent} MB`
                : "—"}
            </strong>

          </div>


          <div className="network-breakdown-item">

            <span>
              Received
            </span>

            <strong>
              {networkReceived !== undefined &&
              networkReceived !== null &&
              networkReceived !== "—"
                ? `${networkReceived} MB`
                : "—"}
            </strong>

          </div>

        </div>


        <div className="network-detail">
          {detail}
        </div>

      </div>

    </div>
  );
}
/* =========================================================
   DASHBOARD
========================================================= */

function Dashboard() {

  /* =======================================================
     MENU STATE
  ======================================================= */

  const [
    menuOpen,
    setMenuOpen,
  ] = useState(false);


  /* =======================================================
     LIVE DATA STATE
  ======================================================= */

  const [
    systemMetrics,
    setSystemMetrics,
  ] = useState([]);

  const [
    nodes,
    setNodes,
  ] = useState([]);

  const [
    pods,
    setPods,
  ] = useState([]);

  const [
    deployments,
    setDeployments,
  ] = useState([]);

  const [
  selectedNamespace,
  setSelectedNamespace,
] = useState("");

const [
  selectedDeployment,
  setSelectedDeployment,
] = useState("");

const [
  availableNamespaces,
  setAvailableNamespaces,
] = useState([]);
  const [
    anomalies,
    setAnomalies,
  ] = useState([]);

  const [
    digitalTwin,
    setDigitalTwin,
  ] = useState(null);

  const [
    candidates,
    setCandidates,
  ] = useState([]);

  const [
    optimization,
    setOptimization,
  ] = useState(null);

  const [
    cloudRecommendation,
    setCloudRecommendation,
  ] = useState(null);

  const [forecast, setForecast] = useState(null);
  

const [forecastStatus, setForecastStatus] = useState(
  "waiting"
);

const [forecastError, setForecastError] = useState("");

  const [
    dashboardLoading,
    setDashboardLoading,
  ] = useState(true);

  const [
    dashboardError,
    setDashboardError,
  ] = useState("");

  const [
  metricHistory,
  setMetricHistory,
] = useState({
  cpu: [],
  memory: [],
  disk: [],
  network: [],
  networkSent: [],
  networkReceived: [],
});

  const kubernetesMetrics =
    useMemo(
      () =>
        Array.isArray(
          systemMetrics
        )
          ? systemMetrics.filter(
              (item) =>
                item?.source ===
                "kubernetes"
            )
          : [],
      [
        systemMetrics,
      ]
    );


  const deploymentMetrics =
  useMemo(() => {

    if (
      !selectedNamespace ||
      !selectedDeployment
    ) {

      return [];

    }

    const deploymentPrefix =
      `${selectedNamespace}/${selectedDeployment}`;

    return kubernetesMetrics.filter(
      (item) =>
        String(
          item?.resource_id || ""
        ) === deploymentPrefix ||
        String(
          item?.resource_id || ""
        ).startsWith(
          `${deploymentPrefix}-`
        )
    );

  }, [
    kubernetesMetrics,
    selectedNamespace,
    selectedDeployment,
  ]);

  const forecastResourceId =
  useMemo(() => {
    const podMetric =
      deploymentMetrics.find(
        (item) =>
          item?.resource_type === "pod" &&
          item?.resource_id
      );

    return (
      podMetric?.resource_id ||
      null
    );
  }, [
    deploymentMetrics,
  ]);

  /* =======================================================
     LOAD LIVE DASHBOARD DATA
  ======================================================= */

  useEffect(() => {

  let mounted = true;

  const loadDashboard = async () => {

    try {

      /*
        LOAD LIVE CLUSTER DATA

        Namespace discovery is obtained from
        the live Kubernetes metrics instead of
        hardcoding "default".
      */

      const baseResults =
        await Promise.allSettled([
          getSystemMetrics(),
          getNodes(),
          getAnomalies(),
        ]);


      if (!mounted) {
        return;
      }


      const [
        systemResult,
        nodesResult,
        anomaliesResult,
      ] = baseResults;


      let liveMetrics = [];
      let liveNodes = [];


      /* =========================================
         SYSTEM METRICS
      ========================================= */

      if (
        systemResult.status ===
        "fulfilled"
      ) {

        liveMetrics =
          unwrapData(
            systemResult.value
          ) || [];

        setSystemMetrics(
          liveMetrics
        );


        /*
          LIVE METRIC HISTORY
        */

        const localMetric =
          liveMetrics.find(
            (item) =>
              String(
                item?.source || ""
              ).toLowerCase() ===
                "local" &&
              String(
                item?.resource_id || ""
              ).toLowerCase() ===
                "local-host"
          );


        if (localMetric) {

          const cpu =
            Number(
              localMetric.cpu_usage ??
              localMetric.cpu_utilization_percent ??
              0
            );


          const memory =
            Number(
              localMetric.memory_usage ??
              localMetric.memory_utilization_percent ??
              0
            );


          const disk =
            Number(
              localMetric.disk_usage ??
              localMetric.disk_utilization_percent ??
              0
            );

            const networkSentMB =
  Number(
    localMetric.network_sent ??
    localMetric.network_sent_bytes ??
    0
  ) / (1024 * 1024);

const networkReceivedMB =
  Number(
    localMetric.network_received ??
    localMetric.network_received_bytes ??
    0
  ) / (1024 * 1024);


          /*
            The backend currently provides
            network_sent/network_received
            byte counters, not a percentage.

            Therefore we DO NOT create a
            fake network percentage.
          */

         const networkSent =
  Number(
    localMetric.network_sent ??
    0
  );

const networkReceived =
  Number(
    localMetric.network_received ??
    0
  );

const networkTotalMB =
  (
    networkSent +
    networkReceived
  ) /
  (1024 * 1024);


setMetricHistory(
  (previousHistory) => {
    const MAX_POINTS = 20;

    return {
      cpu: [
        ...previousHistory.cpu,
        cpu,
      ].slice(-MAX_POINTS),

      memory: [
        ...previousHistory.memory,
        memory,
      ].slice(-MAX_POINTS),

      disk: [
        ...previousHistory.disk,
        disk,
      ].slice(-MAX_POINTS),

      network: [
        ...previousHistory.network,
        networkSentMB + networkReceivedMB,
      ].slice(-MAX_POINTS),

      networkSent: [
        ...previousHistory.networkSent,
        networkSentMB,
      ].slice(-MAX_POINTS),

      networkReceived: [
        ...previousHistory.networkReceived,
        networkReceivedMB,
      ].slice(-MAX_POINTS),
    };
  }
);        }

      }


      /* =========================================
         NODES
      ========================================= */

      if (
        nodesResult.status ===
        "fulfilled"
      ) {

        liveNodes =
          unwrapData(
            nodesResult.value
          ) || [];

        setNodes(
          liveNodes
        );

      }


      /* =========================================
         ANOMALIES
      ========================================= */

      if (
        anomaliesResult.status ===
        "fulfilled"
      ) {

        setAnomalies(
          unwrapData(
            anomaliesResult.value
          ) || []
        );

      }


      /* =========================================
         DISCOVER NAMESPACES FROM LIVE METRICS
      ========================================= */

      const namespaceSet =
        new Set();


      liveMetrics
        .filter(
          (item) =>
            String(
              item?.source || ""
            ).toLowerCase() ===
            "kubernetes"
        )
        .forEach(
          (item) => {

            const resourceId =
              String(
                item?.resource_id || ""
              );


            const separatorIndex =
              resourceId.indexOf("/");


            if (
              separatorIndex > 0
            ) {

              const namespace =
                resourceId.slice(
                  0,
                  separatorIndex
                );


              if (namespace) {

                namespaceSet.add(
                  namespace
                );

              }

            }

          }
        );


      const namespaceList =
        Array.from(
          namespaceSet
        ).sort();


      setAvailableNamespaces(
        namespaceList
      );


      /*
        Keep the currently selected
        namespace if it still exists.

        Otherwise select the first
        namespace returned by the
        backend.
      */

      setSelectedNamespace(
        (previousNamespace) => {

          if (
            previousNamespace &&
            namespaceList.includes(
              previousNamespace
            )
          ) {

            return previousNamespace;

          }

          return (
            namespaceList[0] ||
            ""
          );

        }
      );


      /* =========================================
         ERROR STATE
      ========================================= */

      const failed =
        baseResults.some(
          (result) =>
            result.status ===
            "rejected"
        );


      if (failed) {

        setDashboardError(
          "Some dashboard services are unavailable."
        );

      } else {

        setDashboardError(
          ""
        );

      }


    } catch (error) {

      if (!mounted) {
        return;
      }


      console.error(
        "Dashboard loading error:",
        error
      );


      setDashboardError(
        "Unable to load live dashboard data."
      );

    } finally {

      if (mounted) {

        setDashboardLoading(
          false
        );

      }

    }

  };


  loadDashboard();


  const interval =
    setInterval(
      loadDashboard,
      10000
    );


  return () => {

    mounted = false;

    clearInterval(
      interval
    );

  };

}, []);

useEffect(() => {
  let mounted = true;

  const loadForecastData = async () => {
    if (
      !selectedNamespace ||
      !selectedDeployment ||
      !forecastResourceId
    ) {
      setForecast(null);
      setForecastStatus("waiting");
      setForecastError("");
      return;
    }

    if (!mounted) {
      return;
    }

    setForecastStatus("loading");
    setForecastError("");

    try {
      console.log(
        "Forecast request:",
        {
          source: "kubernetes",
          resourceId: forecastResourceId,
          metric: "cpu",
          horizon: 6,
          interval: 10,
          history: 100,
        }
      );

      const result = await getForecast({
        source: "kubernetes",
        resourceId: forecastResourceId,
        metric: "cpu",
        horizon: 6,
        interval: 10,
        history: 100,
      });

      if (!mounted) {
        return;
      }

      const forecastData =
        unwrapData(result);

      if (
        !forecastData ||
        !Array.isArray(
          forecastData?.forecast
        )
      ) {
        setForecast(null);
        setForecastStatus("waiting");
        setForecastError(
          "Forecast data is not available yet."
        );
        return;
      }

      setForecast(
        forecastData
      );

      setForecastStatus("ready");
      setForecastError("");
    } catch (error) {
      if (!mounted) {
        return;
      }

      const responseData =
        error?.response?.data;

      const errorMessage =
        String(
          responseData?.error ||
          responseData?.message ||
          error?.message ||
          ""
        ).toLowerCase();

      const isInsufficientHistory =
        errorMessage.includes(
          "insufficient telemetry history"
        ) ||
        errorMessage.includes(
          "insufficient points"
        ) ||
        errorMessage.includes(
          "insufficient resampled points"
        );

      if (isInsufficientHistory) {
        setForecast(null);
        setForecastStatus(
          "insufficient_history"
        );

        setForecastError(
          "Collecting telemetry history for the selected workload."
        );

        return;
      }

      console.error(
        "Forecast API failed:",
        responseData ||
          error?.message ||
          error
      );

      setForecast(null);
      setForecastStatus("error");

      setForecastError(
        "Forecast service is temporarily unavailable."
      );
    }
  };

  loadForecastData();

  const interval = setInterval(
    loadForecastData,
    60000
  );

  return () => {
    mounted = false;
    clearInterval(interval);
  };
}, [
  selectedNamespace,
  selectedDeployment,
  forecastResourceId,
]);

useEffect(() => {

  let mounted = true;


  const loadNamespaceData =
    async () => {

      /*
        Do not call namespace-dependent
        APIs until a real namespace
        has been discovered.
      */

      if (!selectedNamespace) {

        setPods([]);
        setDeployments([]);
        setDigitalTwin(null);
        setCandidates([]);
        setOptimization(null);

        return;

      }


      try {

        const results =
          await Promise.allSettled([

            getPods(
              selectedNamespace
            ),

            getDeployments(
              selectedNamespace
            ),

          ]);


        if (!mounted) {
          return;
        }


        const [
          podsResult,
          deploymentsResult,
        ] = results;


        let livePods = [];
        let liveDeployments = [];


        /* =========================================
           PODS
        ========================================= */

        if (
          podsResult.status ===
          "fulfilled"
        ) {

          livePods =
            unwrapData(
              podsResult.value
            ) || [];

          setPods(
            livePods
          );

        } else {

          setPods([]);

        }


        /* =========================================
           DEPLOYMENTS
        ========================================= */

        if (
          deploymentsResult.status ===
          "fulfilled"
        ) {

          liveDeployments =
            unwrapData(
              deploymentsResult.value
            ) || [];

          setDeployments(
            liveDeployments
          );

        } else {

          setDeployments([]);

        }


        /*
          Find deployments belonging
          to the selected namespace.
        */

        const namespaceDeployments =
          liveDeployments.filter(
            (deployment) =>
              (
                deployment?.namespace ||
                deployment?.metadata?.namespace
              ) ===
              selectedNamespace
          );


        const deploymentNames =
          namespaceDeployments
            .map(
              (deployment) =>
                deployment?.name ||
                deployment?.metadata?.name
            )
            .filter(Boolean);


        /*
          Keep current deployment
          if it still exists.

          Otherwise select the first
          real deployment returned
          by the backend.
        */

        setSelectedDeployment(
          (previousDeployment) => {

            if (
              previousDeployment &&
              deploymentNames.includes(
                previousDeployment
              )
            ) {

              return previousDeployment;

            }

            return (
              deploymentNames[0] ||
              ""
            );

          }
        );


      } catch (error) {

        if (!mounted) {
          return;
        }


        console.error(
          "Namespace data loading error:",
          error
        );

      }

    };


  loadNamespaceData();


  return () => {

    mounted = false;

  };

}, [
  selectedNamespace,
]);

useEffect(() => {

  let mounted = true;

  const loadWorkloadData = async () => {

    if (
  !selectedNamespace ||
  !selectedDeployment
) {

  setDigitalTwin(null);
  setCandidates([]);
  setOptimization(null);

  return;
}
    try {

      const results =
        await Promise.allSettled([

          getKubernetesDigitalTwin({
            namespace:
              selectedNamespace,

            deployment:
              selectedDeployment,
          }),

          getKubernetesCandidates({
            namespace:
              selectedNamespace,

            deployment:
              selectedDeployment,
          }),

          optimizeKubernetesDigitalTwin({
            namespace:
              selectedNamespace,

            deployment:
              selectedDeployment,
          
}),

        ]);


      if (!mounted) {
        return;
      }


      const [
  twinResult,
  candidatesResult,
  optimizationResult,
] = results;


      /* =========================================
         DIGITAL TWIN
      ========================================= */

      if (
        twinResult.status ===
        "fulfilled"
      ) {

        setDigitalTwin(
          unwrapData(
            twinResult.value
          )
        );

      } else {

        setDigitalTwin(null);

      }


      /* =========================================
         CANDIDATES
      ========================================= */

      if (
        candidatesResult.status ===
        "fulfilled"
      ) {

        const candidateData =
          unwrapData(
            candidatesResult.value
          );

        setCandidates(
          candidateData?.candidates ||
          []
        );

      } else {

        setCandidates([]);

      }


      /* =========================================
         OPTIMIZATION
      ========================================= */

      if (
        optimizationResult.status ===
        "fulfilled"
      ) {

        setOptimization(
          unwrapData(
            optimizationResult.value
          )
        );

      } else {

        setOptimization(null);

      }


      /* =========================================
         FORECAST
      ========================================= */

      
      /* =========================================
         CLOUD RECOMMENDATION

         Read the actual recommendation generated
         by the Cloud Recommendation page.

         No hardcoded budget, CPU, memory,
         storage, region, etc.
      ========================================= */

      let storedCloudResult = null;

      try {

        const stored =
          sessionStorage.getItem(
            "cloudRecommendationResult"
          );

        if (stored) {

          const parsed =
            JSON.parse(stored);

          const groups =
            Object.values(
              parsed?.groups || {}
            );

          if (groups.length > 0) {

            const selectedGroup =
              groups[0];

            storedCloudResult =
              selectedGroup?.recommendation?.data ||
              selectedGroup?.recommendation ||
              null;

          } else {

            storedCloudResult =
              parsed;

          }

        }

      } catch (error) {

        console.error(
          "Failed to read cloud recommendation:",
          error
        );

      }


      if (
        storedCloudResult
      ) {

        setCloudRecommendation(
          storedCloudResult
        );

      } else {

        setCloudRecommendation(null);

      }

    } catch (error) {

      if (!mounted) {
        return;
      }

      console.error(
        "Workload data loading error:",
        error
      );

    }

  };


  loadWorkloadData();


  const interval =
    setInterval(
      loadWorkloadData,
      10000
    );


  return () => {

    mounted = false;

    clearInterval(
      interval
    );

  };

}, [
  selectedNamespace,
  selectedDeployment
]);



  /* =======================================================
     SYSTEM METRICS
  ======================================================= */

  const localHost =
    useMemo(() => {

      const metrics =
        Array.isArray(
          systemMetrics
        )
          ? systemMetrics
          : Array.isArray(
              systemMetrics?.data
            )
          ? systemMetrics.data
          : [];


      return (
        metrics.find(
          (item) =>
            String(
              item?.source ||
                ""
            ).toLowerCase() ===
              "local" &&
            String(
              item?.resource_id ||
                ""
            ).toLowerCase() ===
              "local-host"
        ) ||
        null
      );

    }, [
      systemMetrics,
    ]);


  

  

  const cpuUsage =
    Number(
      localHost?.cpu_usage ??
        localHost
          ?.cpu_utilization_percent ??
        0
    );


  const memoryUsage =
    Number(
      localHost
        ?.memory_usage ??
        localHost
          ?.memory_utilization_percent ??
        0
    );


  const diskUsage =
    Number(
      localHost?.disk_usage ??
        localHost
          ?.disk_utilization_percent ??
        0
    );


 const networkSentBytes =
  Number(
    localHost?.network_sent ??
      localHost?.network_sent_bytes ??
      localHost?.networkSent ??
      localHost?.networkSentBytes ??
      0
  );

const networkReceivedBytes =
  Number(
    localHost?.network_received ??
      localHost?.network_received_bytes ??
      localHost?.networkReceived ??
      localHost?.networkReceivedBytes ??
      0
  );

const networkSentMB =
  networkSentBytes / (1024 * 1024);

const networkReceivedMB =
  networkReceivedBytes / (1024 * 1024);

const networkTotalMB =
  networkSentMB + networkReceivedMB;

/*
  This variable is required by the metrics array.
  It represents total sent + received network traffic in MB.
*/
const networkUsage = Number(
  networkTotalMB.toFixed(1)
);

  /* =======================================================
     KUBERNETES VALUES
  ======================================================= */

  const twinResource =
    digitalTwin
      ?.resources?.[0] ||
    null;


  const currentReplicas =
  twinResource?.replicas ??
  deployments.find(
    (deployment) =>
      (
        deployment?.name ||
        deployment?.metadata?.name
      ) ===
      selectedDeployment
  )?.replicas ??
  null;


  const availableReplicas =
  twinResource?.available_replicas ??
  deployments.find(
    (deployment) =>
      (
        deployment?.name ||
        deployment?.metadata?.name
      ) ===
      selectedDeployment
  )?.available_replicas ??
  null;


  const kubernetesCPU =
    Number(
      twinResource
        ?.cpu_utilization_percent ??
        0
    );


  /* =======================================================
     OPTIMIZATION
  ======================================================= */

  const recommendation =
  optimization ||
  null;


const recommendedReplicas =
  recommendation?.recommended_replicas ??
  null;


const recommendationAction =
  recommendation &&
  Number.isFinite(
    Number(
      recommendation.recommended_replicas
    )
  ) &&
  Number.isFinite(
    Number(currentReplicas)
  )
    ? getRecommendationAction({
        action:
          Number(
            recommendation.recommended_replicas
          ) >
          Number(currentReplicas)
            ? "scale_up"
            : Number(
                recommendation.recommended_replicas
              ) <
              Number(currentReplicas)
            ? "scale_down"
            : "keep",
      })
    : "Unavailable";


const recommendationRisk =
  recommendation?.evidence?.risk_score ??
  null;


const riskLabel =
  recommendationRisk !== null
    ? getRiskLabel(
        Number(recommendationRisk)
      )
    : "Unavailable";


const riskColor =
  recommendationRisk !== null
    ? getRiskColor(
        Number(recommendationRisk)
      )
    : "#777";

  /* =======================================================
     CLOUD RECOMMENDATION
  ======================================================= */

  const cloudData =
  cloudRecommendation ||
  null;


const recommendedProvider =
  cloudData?.recommended_provider
    ? String(
        cloudData.recommended_provider
      ).toUpperCase()
    : null;


const recommendedService =
  cloudData?.recommended_service?.name ||
  null;


const cloudCost =
  cloudData?.cost_estimate_monthly_usd ??
  null;


const cloudConfidence =
  cloudData?.recommendation_confidence ||
  cloudData?.cost_estimate_confidence ||
  null;


const assessments =
  Array.isArray(
    cloudData?.assessments
  )
    ? cloudData.assessments
    : [];

  

  const recommendedProviderName =
  {
    AWS:
      "Amazon Web Services (AWS)",

    AZURE:
      "Microsoft Azure",

    GCP:
      "Google Cloud (GCP)",

  }[
    recommendedProvider
  ] ||
  "No provider recommendation";
  /* =======================================================
     PROVIDER COMPARISON
  ======================================================= */

  const providers =
  useMemo(() => {

    const defaults = [
      {
        name:
          "GCP",

        fullName:
          "Google Cloud",

        logo:
          "G",

        color:
          "#00c8ff",
      },

      {
        name:
          "AWS",

        fullName:
          "Amazon Web Services",

        logo:
          "aws",

        color:
          "#ffb000",
      },

      {
        name:
          "AZURE",

        fullName:
          "Microsoft Azure",

        logo:
          "A",

        color:
          "#ff416c",
      },
    ];


    const providerCosts =
      defaults.map(
        (provider) => {

          const assessment =
            assessments.find(
              (item) =>
                String(
                  item?.provider ||
                  ""
                ).toUpperCase() ===
                provider.name
            );

          const rawCost =
            assessment
              ?.cost_estimate_monthly_usd ??
            assessment
              ?.cost_breakdown
              ?.estimated_monthly_cost ??
            null;

          const numericCost =
            Number(rawCost);

          return {
            ...provider,

            cost:
              Number.isFinite(
                numericCost
              )
                ? numericCost
                : null,

            recommended:
              recommendedProvider ===
              provider.name,
          };

        }
      );


    const validCosts =
      providerCosts
        .map(
          (provider) =>
            provider.cost
        )
        .filter(
          (cost) =>
            Number.isFinite(
              cost
            ) &&
            cost >= 0
        );


    const maxCost =
      validCosts.length > 0
        ? Math.max(
            ...validCosts
          )
        : null;


    return providerCosts.map(
      (provider) => ({

        ...provider,

        value:
          provider.cost !== null &&
          maxCost !== null &&
          maxCost > 0
            ? Math.min(
                100,
                (
                  provider.cost /
                  maxCost
                ) *
                  100
              )
            : null,

      })
    );

  }, [
    assessments,
    recommendedProvider,
  ]);


  /* =======================================================
     SUMMARY CARDS
  ======================================================= */

  const summaryCards = [
    {
      title:
        "Nodes",

      value:
        nodes.length,

      status:
        nodes.length > 0
          ? "Healthy"
          : "Unavailable",

      icon:
        Boxes,

      color:
        "#55ff33",
    },

    {
      title:
        "Pods",

      value:
        pods.length,

      status:
        pods.length > 0
          ? "Running"
          : "Unavailable",

      icon:
        Container,

      color:
        "#00d9ff",
    },

    {
      title:
        "Deployments",

      value:
        deployments.length,

      status:
        deployments.length > 0
          ? "Active"
          : "Unavailable",

      icon:
        TrendingUp,

      color:
        "#a45cff",
    },

    {
  title:
    "Namespaces",

  value:
    availableNamespaces.length,

  status:
    availableNamespaces.length > 0
      ? "Active"
      : "Unavailable",

  icon:
    Layers3,

  color:
    "#ffd400",
},
    {
      title:
        "Services",

      value:
        "—",

      status:
        "API not exposed",

      icon:
        Network,

      color:
        "#00e5ff",
    },

    {
      title:
        "Active Anomalies",

      value:
        anomalies.length,

      status:
        anomalies.length > 0
          ? "Detected"
          : "None",

      icon:
        AlertTriangle,

      color:
        "#ff3154",

      danger:
        anomalies.length > 0,
    },
  ];


  /* =======================================================
     METRICS
  ======================================================= */

  const metrics = [

  {
    title: "CPU Usage",

    value:
      cpuUsage,

    detail:
      `${Number(
        localHost?.cpu_usage ?? 0
      ).toFixed(1)}% host`,

    icon:
      Zap,

    history:
      metricHistory.cpu,
  },


  {
    title: "Memory Usage",

    value:
      memoryUsage,

    detail:
      `${Number(
        localHost?.memory_usage ?? 0
      ).toFixed(1)}% host`,

    icon:
      Database,

    history:
      metricHistory.memory,
  },


  {
    title: "Disk Usage",

    value:
      diskUsage,

    detail:
      `${Number(
        localHost?.disk_usage ?? 0
      ).toFixed(1)}% host`,

    icon:
      Database,

    history:
      metricHistory.disk,
  },


  {
  title: "Network Usage",

  value: networkUsage,

  valueType: "network",

  detail:
    `${networkTotalMB.toFixed(1)} MB total`,

  icon: Network,

  networkSent:
    Number.isFinite(networkSentMB)
      ? networkSentMB.toFixed(1)
      : "—",

  networkReceived:
    Number.isFinite(networkReceivedMB)
      ? networkReceivedMB.toFixed(1)
      : "—",

  sentHistory:
    metricHistory.networkSent ?? [],

  receivedHistory:
    metricHistory.networkReceived ?? [],
},

];


  /* =======================================================
     FORECAST DISPLAY
  ======================================================= */

 const forecastValues = useMemo(() => {
  if (
    !forecast ||
    !Array.isArray(
      forecast?.forecast
    )
  ) {
    return [];
  }

  return forecast.forecast
    .map((item) =>
      Number(item?.value)
    )
    .filter((value) =>
      Number.isFinite(value)
    );
}, [
  forecast,
]);

const forecastPeak =
  forecastValues.length > 0
    ? Math.max(
        ...forecastValues
      )
    : null;

  /* =======================================================
     ACTIVITY
  ======================================================= */

  const activityData = [
    {
      title:
        "Kubernetes telemetry",

      description:
        `${deploymentMetrics.length} workload pods monitored`,

      time:
        "Live",

      color:
        "#00d9ff",
    },

    {
      title:
        "Digital Twin",

      description:
        currentReplicas !== null &&
availableReplicas !== null
  ? `${currentReplicas} replicas / ${availableReplicas} available`
  : "Replica data unavailable",

      time:
        "Live",

      color:
        "#55ff33",
    },

    {
      title:
        "Recommendation",

      description:
  recommendation &&
  recommendedReplicas !== null
    ? `${recommendationAction} at ${recommendedReplicas} replicas`
    : "Recommendation unavailable",

      time:
        "Live",

      color:
        "#ffb000",
    },

    {
      title:
        "Cloud recommendation",

      description:
  recommendedProvider
    ? `${recommendedProvider} selected`
    : "Cloud recommendation unavailable",

      time:
        "Live",

      color:
        "#a45cff",
    },

    {
      title:
        "Telemetry engine",

      description:
        dashboardLoading
          ? "Collecting..."
          : "Collecting continuously",

      time:
        "Live",

      color:
        "#55ff33",
    },
  ];


  /* =======================================================
     MAIN UI
  ======================================================= */

  return (

    <div className="dashboard-page">


      {/* ===============================================
          MENU BUTTON
      =============================================== */}

      <button
        type="button"
        className={`menu-toggle ${
          menuOpen
            ? "menu-open"
            : ""
        }`}
        onClick={() =>
          setMenuOpen(
            (previous) =>
              !previous
          )
        }
        aria-label={
          menuOpen
            ? "Close menu"
            : "Open menu"
        }
      >

        {menuOpen ? (

          <X
            size={23}
            strokeWidth={2}
          />

        ) : (

          <Menu
            size={23}
            strokeWidth={2}
          />

        )}

      </button>


      {/* ===============================================
          QUARTER CIRCLE MENU

          THIS REPLACES OLD <Sidebar />
      =============================================== */}

      <SidebarMenu
        isOpen={menuOpen}
        onClose={() =>
          setMenuOpen(false)
        }
      />


      {/* ===============================================
          DASHBOARD MAIN CONTENT
      =============================================== */}

      <main className="dashboard-main">


        {/* =============================================
            HEADER
        ============================================= */}

        <header className="dashboard-header">

          <div>

            <h1>
              Overview
            </h1>

            <p>
              Command Center
            </p>

          </div>


          <div className="header-controls">


            <div className="namespace-selector">

  <span>
    Namespace:
  </span>


  <select
    value={selectedNamespace}
    onChange={(event) => {

      const newNamespace =
        event.target.value;

      setSelectedNamespace(
        newNamespace
      );


      /*
        Reset deployment when
        namespace changes
      */

      const firstDeployment =
        deployments.find(
          (deployment) =>
            (
              deployment.namespace ||
              deployment.metadata?.namespace
            ) ===
            newNamespace
        );


      const deploymentName =
        firstDeployment
          ?.name ||
        firstDeployment
          ?.metadata
          ?.name ||
        "";


      setSelectedDeployment(
        deploymentName
      );

    }}
  >

    {availableNamespaces.length === 0 ? (

      <option value="">
        No namespaces found
      </option>

    ) : (

      availableNamespaces.map(
        (namespace) => (

          <option
            key={namespace}
            value={namespace}
          >
            {namespace}
          </option>

        )
      )

    )}

  </select>

</div>

<div className="namespace-selector">

  <span>
    Deployment:
  </span>


  <select
    value={selectedDeployment}
    onChange={(event) => {

      setSelectedDeployment(
        event.target.value
      );

    }}
  >

    <option value="">
      Select Deployment
    </option>


    {deployments
      .filter(
        (deployment) =>
          (
            deployment.namespace ||
            deployment.metadata?.namespace
          ) ===
          selectedNamespace
      )
      .map(
        (deployment) => {

          const deploymentName =
            deployment.name ||
            deployment.metadata?.name;

          if (!deploymentName) {
            return null;
          }

          return (

            <option
              key={deploymentName}
              value={deploymentName}
            >
              {deploymentName}
            </option>

          );

        }
      )}

  </select>

</div>


            


            <div className="system-health">

              <span>
                System Health
              </span>

              <ShieldCheck
                size={20}
              />

              <strong>

                {twinResource?.status ===
                "healthy"
                  ? "Healthy"
                  : "Monitoring"}

              </strong>

            </div>

          </div>

        </header>


        {dashboardError && (

          <div
            style={{
              marginBottom:
                "12px",

              padding:
                "8px 12px",

              fontSize:
                "12px",

              color:
                "#ffb000",
            }}
          >

            {dashboardError}

          </div>

        )}


        {/* =============================================
            SUMMARY
        ============================================= */}

        <section className="summary-grid">

          {summaryCards.map(
            (card) => {

              const Icon =
                card.icon;

              return (

                <div
                  className="summary-card"
                  key={
                    card.title
                  }
                >

                  <div className="summary-icon">

                    <Icon
                      size={29}
                      strokeWidth={1.8}
                      style={{
                        color:
                          card.color,

                        filter:
                          `drop-shadow(
                            0 0 6px ${card.color}
                          )`,
                      }}
                    />

                  </div>


                  <div className="summary-content">

                    <div className="summary-title">

                      {card.title}

                    </div>


                    <div className="summary-value">

                      {card.value}

                    </div>


                    <div
                      className={`summary-status ${
                        card.danger
                          ? "danger"
                          : ""
                      }`}
                    >

                      {card.status}

                    </div>

                  </div>

                </div>

              );

            }
          )}


          <div className="summary-card forecast-card">

  <div className="forecast-header">
    <div className="forecast-title">
      Forecast Status
    </div>

    <div className="forecast-time">
      {forecastStatus === "ready" &&
      forecastValues.length > 0
        ? "6-step forecast"
        : forecastStatus === "insufficient_history"
        ? "Collecting telemetry"
        : forecastStatus === "loading"
        ? "Loading forecast"
        : forecastStatus === "error"
        ? "Forecast unavailable"
        : "Waiting for telemetry"}
    </div>
  </div>


  <div className="forecast-summary">

    <div className="forecast-metric">
      <div className="forecast-label">
        CPU Peak
      </div>

      <div className="forecast-value">
        {forecastPeak !== null
          ? `${Math.round(forecastPeak)}%`
          : "—"}
      </div>
    </div>


    <div className="forecast-visual">

      {forecastStatus === "ready" &&
      forecastValues.length > 0 ? (

        <div className="forecast-bars">
          {forecastValues
            .slice(0, 6)
            .map((value, index) => {
              const numericValue =
                Number(value);

              const safeValue =
                Number.isFinite(numericValue)
                  ? Math.max(
                      0,
                      Math.min(
                        100,
                        numericValue
                      )
                    )
                  : 0;

              const barHeight =
                Math.max(
                  5,
                  (safeValue / 100) * 42
                );

              return (
                <div
                  key={index}
                  className="forecast-bar"
                  style={{
                    height:
                      `${barHeight}px`,
                  }}
                  title={`Step ${index + 1}: ${
                    Number.isFinite(numericValue)
                      ? `${numericValue.toFixed(1)}%`
                      : "Unavailable"
                  }`}
                />
              );
            })}
        </div>

      ) : (

        <div className="forecast-empty">
          {forecastStatus === "insufficient_history"
            ? "Collecting telemetry history"
            : forecastStatus === "loading"
            ? "Loading forecast data"
            : forecastStatus === "error"
            ? "Forecast data unavailable"
            : "Waiting for telemetry"}
        </div>

      )}

    </div>

  </div>


  {(forecastStatus === "insufficient_history" ||
    forecastStatus === "error") && (
    <div className="forecast-collection-message">
      {forecastError}
    </div>
  )}

</div>

        </section>


        {/* =============================================
            METRICS
        ============================================= */}

        <section className="metrics-layout">


          <div className="metrics-grid">

  {metrics.map(
    (metric) => (
      metric.valueType === "network" ? (
        <NetworkMetricCard
          key={metric.title}
          {...metric}
        />
      ) : (
        <MetricGauge
          key={metric.title}
          {...metric}
        />
      )
    )
  )}

</div>


          {/* ===========================================
              CURRENT RECOMMENDATION
          =========================================== */}

          <div className="recommendation-card">

            <div className="section-title">

              Current Recommendation

            </div>


            <div className="recommendation-main">

              <span>

                {recommendationAction}

              </span>


              {recommendationAction ===
              "Scale Down" ? (

                <TrendingUp
                  size={42}
                  strokeWidth={1.7}
                  style={{
                    transform:
                      "rotate(180deg)",
                  }}
                />

              ) : (

                <TrendingUp
                  size={42}
                  strokeWidth={1.7}
                />

              )}

            </div>


            <div className="recommendation-description">

              {recommendation?.reason ||
  recommendation?.evidence?.reason ||
  "No recommendation available"}

            </div>


            <div className="recommendation-divider" />


            <div className="replica-row">


              <div>

                <span>
                  Current Replicas
                </span>

                <strong>
                  {currentReplicas}
                </strong>

              </div>


              <div className="arrow">

                →

              </div>


              <div>

                <span>
                  Recommended
                </span>

                <strong>
  {recommendedReplicas ?? "—"}
</strong>

              </div>

            </div>


            <div className="recommendation-divider" />


            <div className="risk-label">

              Risk Level

            </div>


            <div className="risk-row">

  <strong
    style={{
      color:
        riskColor,
    }}
  >

    {riskLabel}

  </strong>


  {recommendationRisk !== null && (

    <div className="risk-dots">

      {[0, 1, 2, 3, 4].map(
        (index) => {

          const riskValue =
            Number(
              recommendationRisk
            );

          const activeCount =
            Math.max(
              0,
              Math.min(
                5,
                Math.ceil(
                  riskValue * 5
                )
              )
            );

          const active =
            index <
            activeCount;

          return (

            <span
              key={index}
              className="risk-dot"
              style={
                active
                  ? {
                      background:
                        riskColor,

                      boxShadow:
                        `0 0 7px ${riskColor}`,
                    }
                  : {}
              }
            />

          );

        }
      )}

    </div>

  )}

</div>

          </div>

        </section>


        {/* =============================================
            LOWER SECTION
        ============================================= */}

        <section className="lower-grid">


          {/* ===========================================
              CLOUD RECOMMENDATION
          =========================================== */}

          <div className="card cloud-recommendation">

            <div className="section-heading">

              Cloud Recommendation

            </div>


            <div className="cloud-recommendation-body">

              <Cloud
                className="cloud-logo"
                size={54}
                strokeWidth={1.5}
                style={{
                  color:
                    getProviderColor(
                      recommendedProvider
                    ),
                }}
              />


              <div>

                <div className="cloud-provider">

  {recommendedProviderName}

</div>


                <div className="cloud-service">

                  {recommendedService}

                </div>

              </div>

            </div>


            {cloudData && (
  <div className="recommended-pill">

    Recommended

  </div>
)} 


            <div className="cloud-bottom">


              <div>

                <span>
                  Confidence
                </span>

                <strong>
  {cloudConfidence
    ? String(
        cloudConfidence
      ).toUpperCase()
    : "—"}
</strong>

              </div>


              <div>

                <span>
                  Est. Monthly Cost
                </span>

                <strong>

                  {formatCurrency(
                    cloudCost
                  )}

                </strong>

                <small>
                  Indicative
                </small>

              </div>

            </div>

          </div>


          {/* ===========================================
              PROVIDER COMPARISON
          =========================================== */}

          <div className="card provider-section">

            <div className="section-heading">

              Provider Comparison{" "}

              <span>

                (Est. Monthly Cost)

              </span>

            </div>


            <div className="provider-grid">

              {providers.map(
                (provider) => (

                  <div
                    key={
                      provider.name
                    }
                    className={`provider-card ${
                      provider.recommended
                        ? "recommended"
                        : ""
                    }`}
                  >

                    {provider.recommended && (

                      <div className="provider-recommended">

                        RECOMMENDED

                      </div>

                    )}


                    <div
                      className="provider-logo"
                      style={{
                        color:
                          provider.color,
                      }}
                    >

                      {provider.logo}

                    </div>


                    <div className="provider-name">

                      {provider.name}

                    </div>


                    <ProviderGauge
                      value={
                        provider.value
                      }
                      color={
                        provider.color
                      }
                    />


                    <div className="provider-cost">

                      {formatCurrency(
                        provider.cost
                      )}

                    </div>

                  </div>

                )
              )}

            </div>

          </div>


          {/* ===========================================
              RECENT ACTIVITY
          =========================================== */}

          <div className="card activity-card">

            <div className="section-heading">

              Recent Activity

            </div>


            <div className="activity-list">

              {activityData.map(
                (activity) => (

                  <div
                    className="activity-item"
                    key={
                      activity.title
                    }
                  >

                    <span
                      className="activity-dot"
                      style={{
                        background:
                          activity.color,

                        boxShadow:
                          `0 0 8px ${activity.color}`,
                      }}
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

          </div>

        </section>


        {/* =============================================
            SYSTEM STATUS
        ============================================= */}

        <section className="system-status-grid">

          <SystemStatus
            icon={HeartPulse}
            title="Cluster Health"
            value={
              twinResource?.status ===
              "healthy"
                ? "Healthy"
                : "Monitoring"
            }
          />


          <SystemStatus
            icon={Boxes}
            title="Kubernetes Status"
            value={
              nodes.length > 0
                ? "Connected"
                : "Unavailable"
            }
          />


          <SystemStatus
            icon={Activity}
            title="Telemetry"
            value={
              systemMetrics.length > 0
                ? "Collecting"
                : "Unavailable"
            }
          />


          <SystemStatus
            icon={Target}
            title="Anomaly Detection"
            value="Active"
          />


          <SystemStatus
  icon={BarChart3}
  title="Forecast Engine"
  value={
    forecastStatus === "ready"
      ? "Ready"
      : forecastStatus ===
        "insufficient_history"
      ? "Collecting"
      : forecastStatus === "loading"
      ? "Loading"
      : forecastStatus === "error"
      ? "Unavailable"
      : "Waiting"
  }
/>


          <SystemStatus
            icon={BrainCircuit}
            title="Recommendation Engine"
            value={
              optimization
                ? "Ready"
                : "Loading"
            }
          />

        </section>

      </main>

    </div>

  );

}


/* =========================================================
   SYSTEM STATUS
========================================================= */

function SystemStatus({
  icon: Icon,
  title,
  value,
}) {

  return (

    <div className="system-status-card">

      <Icon
        size={29}
        strokeWidth={1.8}
      />


      <div>

        <span>

          {title}

        </span>

        <strong>

          {value}

        </strong>

      </div>

    </div>

  );

}


export default Dashboard;