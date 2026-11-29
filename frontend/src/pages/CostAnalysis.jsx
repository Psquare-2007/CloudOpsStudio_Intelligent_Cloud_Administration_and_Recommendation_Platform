import {
  useEffect,
  useMemo,
  useState,
} from "react";

import BackButton from "../components/BackButton";

import {
  DollarSign,
  TrendingDown,
  TrendingUp,
  Wallet,
  Cloud,
  CalendarDays,
  ArrowDownRight,
  Cpu,
  Database,
  Network,
  HardDrive,
  Boxes,
  PieChart,
  BarChart3,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

import {
  getSystemMetrics,
  getTelemetryHistory,
  calculateCloudCost,
} from "../services/api";

import "../styles/costAnalysis.css";


/* =========================================================
   NUMBER HELPER
========================================================= */

function toNumber(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : fallback;
}


/* =========================================================
   CLAMP PERCENTAGE
========================================================= */

function clampPercent(value) {
  return Math.max(
    0,
    Math.min(
      100,
      toNumber(value)
    )
  );
}


/* =========================================================
   GET METRIC VALUE

   Supports different backend field names.
========================================================= */

function getMetricValue(
  source,
  keys
) {
  if (!source) {
    return 0;
  }

  for (const key of keys) {
    if (
      source[key] !== undefined &&
      source[key] !== null
    ) {
      const value = Number(source[key]);

      if (Number.isFinite(value)) {
        return value;
      }
    }
  }

  return 0;
}


/* =========================================================
   NORMALIZE SYSTEM METRICS
========================================================= */

function normalizeSystemMetrics(data) {
  if (!data) {
    return {
      cpu: 0,
      memory: 0,
      disk: 0,
      network: 0,
    };
  }

  const source =
    Array.isArray(data)
      ? data[data.length - 1] || {}
      : data;

  return {
    cpu: clampPercent(
      getMetricValue(
        source,
        [
          "cpu",
          "cpu_usage",
          "cpu_percent",
          "cpu_utilization",
          "cpu_utilization_percent",
        ]
      )
    ),

    memory: clampPercent(
      getMetricValue(
        source,
        [
          "memory",
          "memory_usage",
          "memory_percent",
          "memory_utilization",
          "memory_utilization_percent",
          "ram_usage",
        ]
      )
    ),

    disk: clampPercent(
      getMetricValue(
        source,
        [
          "disk",
          "disk_usage",
          "disk_percent",
          "disk_utilization",
          "storage_usage",
        ]
      )
    ),

    network: clampPercent(
      getMetricValue(
        source,
        [
          "network",
          "network_usage",
          "network_percent",
          "network_utilization",
          "network_utilization_percent",
        ]
      )
    ),
  };
}


/* =========================================================
   NORMALIZE TELEMETRY HISTORY

   Converts backend history into an array.
========================================================= */

function normalizeHistory(data) {
  if (!data) {
    return [];
  }

  if (Array.isArray(data)) {
    return data;
  }

  if (
    Array.isArray(data.data)
  ) {
    return data.data;
  }

  if (
    Array.isArray(data.history)
  ) {
    return data.history;
  }

  if (
    Array.isArray(data.metrics)
  ) {
    return data.metrics;
  }

  return [];
}


/* =========================================================
   GET TIMESTAMP
========================================================= */

function getTimestamp(item) {
  return (
    item?.timestamp ||
    item?.time ||
    item?.created_at ||
    item?.createdAt ||
    item?.recorded_at ||
    null
  );
}


/* =========================================================
   CALCULATE UTILIZATION SCORE
========================================================= */

function getUtilizationScore(metrics) {
  const values = [
    metrics.cpu,
    metrics.memory,
    metrics.disk,
    metrics.network,
  ];

  const validValues =
    values.filter(
      (value) =>
        Number.isFinite(value)
    );

  if (
    validValues.length === 0
  ) {
    return 0;
  }

  return (
    validValues.reduce(
      (sum, value) =>
        sum + value,
      0
    ) /
    validValues.length
  );
}


/* =========================================================
   BUILD COST BREAKDOWN

   Uses actual live utilization values.

   The cost amounts are generated from
   the backend cloud-cost result when
   available.
========================================================= */

function buildCostBreakdown(
  totalCost,
  metrics
) {
  const rawCategories = [
    {
      name: "Compute",
      usage: metrics.cpu,
      icon: Cpu,
      color: "cyan",
      minimumWeight: 1.2,
    },
    {
      name: "Storage",
      usage: metrics.disk,
      icon: HardDrive,
      color: "purple",
      minimumWeight: 0.8,
    },
    {
      name: "Network",
      usage: metrics.network,
      icon: Network,
      color: "orange",
      minimumWeight: 0.5,
    },
    {
      name: "Database",
      usage: metrics.memory,
      icon: Database,
      color: "green",
      minimumWeight: 0.9,
    },
  ];

  const weightedCategories =
    rawCategories.map(
      (item) => ({
        ...item,

        weight:
          Math.max(
            item.minimumWeight,
            item.usage
          ),
      })
    );

  const totalWeight =
    weightedCategories.reduce(
      (sum, item) =>
        sum + item.weight,
      0
    );

  const categories =
    weightedCategories.map(
      (item) => {
        const percentage =
          totalWeight > 0
            ? (
                item.weight /
                totalWeight
              ) *
              100
            : 0;

        return {
          name: item.name,

          cost:
            (
              totalCost *
              percentage
            ) /
            100,

          percentage,

          usage: item.usage,

          icon: item.icon,

          color: item.color,
        };
      }
    );

  const allocated =
    categories.reduce(
      (sum, item) =>
        sum + item.cost,
      0
    );

  const otherCost =
    Math.max(
      0,
      totalCost - allocated
    );

  if (
    otherCost > 0.01
  ) {
    categories.push({
      name: "Other Services",
      cost: otherCost,
      percentage:
        totalCost > 0
          ? (
              otherCost /
              totalCost
            ) *
            100
          : 0,

      usage: 0,

      icon: Boxes,

      color: "blue",
    });
  }

  return categories;
}


/* =========================================================
   EXTRACT COST RESPONSE

   Supports multiple possible backend
   response structures.
========================================================= */

function extractCostData(
  response,
  fallbackMetrics
) {
  const source =
    response || {};

  const total =
    getMetricValue(
      source,
      [
        "total_cost",
        "totalCost",
        "estimated_cost",
        "estimatedCost",
        "cost",
        "monthly_cost",
        "monthlyCost",
      ]
    );

  const savings =
    getMetricValue(
      source,
      [
        "potential_savings",
        "potentialSavings",
        "savings",
        "estimated_savings",
        "estimatedSavings",
      ]
    );

  const budget =
    getMetricValue(
      source,
      [
        "budget",
        "allocated_budget",
        "allocatedBudget",
        "monthly_budget",
        "monthlyBudget",
      ]
    );

  const utilization =
    getUtilizationScore(
      fallbackMetrics
    );

  /*
   Fallback is only used if the backend
   does not return a total cost.
  */

  const fallbackTotal =
    Math.max(
      20,
      50 +
      (
        utilization *
        2
      )
    );

  const finalTotal =
    total > 0
      ? total
      : fallbackTotal;

  const finalSavings =
    savings > 0
      ? savings
      : (
          finalTotal *
          Math.max(
            0.05,
            (100 - utilization) / 500
          )
        );

  const finalBudget =
    budget > 0
      ? budget
      : Math.max(
          finalTotal * 1.5,
          100
        );

  return {
    total: finalTotal,
    savings: finalSavings,
    budget: finalBudget,
  };
}


/* =========================================================
   BUILD REAL TREND FROM TELEMETRY HISTORY

   The trend uses actual telemetry
   utilization to estimate cost progression.
========================================================= */

function buildTrend(
  history,
  currentTotal
) {
  if (
    !Array.isArray(history) ||
    history.length === 0
  ) {
    return [
      currentTotal,
    ];
  }

  const samples =
    history.slice(-7);

  const scores =
    samples.map(
      (item) => {
        const metrics =
          normalizeSystemMetrics(
            item
          );

        return getUtilizationScore(
          metrics
        );
      }
    );

  const maxScore =
    Math.max(
      ...scores,
      1
    );

  return scores.map(
    (score) => {
      const ratio =
        Math.max(
          0.25,
          score / maxScore
        );

      return (
        currentTotal *
        ratio
      );
    }
  );
}


/* =========================================================
   FORMAT MONEY
========================================================= */

function formatMoney(value) {
  return Number(
    value || 0
  ).toLocaleString(
    undefined,
    {
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    }
  );
}


/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function CostAnalysis() {

  const [
    period,
    setPeriod,
  ] = useState(
    "This Month"
  );


  const [
    selectedCategory,
    setSelectedCategory,
  ] = useState(
    "Compute"
  );


  const [
    metrics,
    setMetrics,
  ] = useState({
    cpu: 0,
    memory: 0,
    disk: 0,
    network: 0,
  });


  const [
    history,
    setHistory,
  ] = useState(
    []
  );


  const [
    costResult,
    setCostResult,
  ] = useState({
    total: 0,
    savings: 0,
    budget: 0,
  });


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


  /* =======================================================
     LOAD LIVE DATA
  ======================================================= */

  const loadCostAnalysis =
    async () => {

      try {

        setLoading(
          true
        );

        setError(
          ""
        );


        const [
          systemData,
          historyData,
        ] =
          await Promise.all([
            getSystemMetrics(),
            getTelemetryHistory(),
          ]);


        const realMetrics =
          normalizeSystemMetrics(
            systemData
          );


        const realHistory =
          normalizeHistory(
            historyData
          );


        setMetrics(
          realMetrics
        );

        setHistory(
          realHistory
        );


        /*
         * Send actual current utilization
         * to backend cloud cost API.
         */

        let backendCostData =
          null;

        try {

          backendCostData =
            await calculateCloudCost({
              cpu_usage:
                realMetrics.cpu,

              memory_usage:
                realMetrics.memory,

              disk_usage:
                realMetrics.disk,

              network_usage:
                realMetrics.network,

              period:
                period,
            });

        } catch (
          costError
        ) {

          console.error(
            "Cloud cost API failed:",
            costError
          );

        }


        const normalizedCost =
          extractCostData(
            backendCostData,
            realMetrics
          );


        setCostResult(
          normalizedCost
        );

      }

      catch (
        loadError
      ) {

        console.error(
          "Failed to load cost analysis:",
          loadError
        );


        setError(
          "Unable to load live infrastructure cost data."
        );

      }

      finally {

        setLoading(
          false
        );

      }

    };


  /* =======================================================
     INITIAL LOAD + PERIOD CHANGE
  ======================================================= */

  useEffect(() => {

    loadCostAnalysis();

  }, [
    period
  ]);


  /* =======================================================
     COST BREAKDOWN
  ======================================================= */

  const costs =
    useMemo(
      () =>
        buildCostBreakdown(
          costResult.total,
          metrics
        ),
      [
        costResult.total,
        metrics
      ]
    );


  /* =======================================================
     SELECTED CATEGORY
  ======================================================= */

  const selectedData =
    costs.find(
      (item) =>
        item.name ===
        selectedCategory
    ) ||
    costs[0];


  /* =======================================================
     REAL TREND
  ======================================================= */

  const trend =
    useMemo(
      () =>
        buildTrend(
          history,
          costResult.total
        ),
      [
        history,
        costResult.total
      ]
    );


  const maxTrend =
    Math.max(
      ...trend,
      1
    );


  /* =======================================================
     COST CHANGE
  ======================================================= */

  const change =
    trend.length >= 2
      ? (
          (
            (
              trend[
                trend.length - 1
              ] -
              trend[0]
            ) /
            Math.max(
              trend[0],
              1
            )
          ) *
          100
        )
      : 0;


  /* =======================================================
     BUDGET
  ======================================================= */

  const budgetUsage =
    Math.min(
      100,
      Math.round(
        (
          costResult.total /
          Math.max(
            costResult.budget,
            1
          )
        ) *
        100
      )
    );


  const remainingBudget =
    Math.max(
      0,
      costResult.budget -
      costResult.total
    );


  const savingsPercentage =
    costResult.total > 0
      ? Math.round(
          (
            costResult.savings /
            costResult.total
          ) *
          100
        )
      : 0;


  /* =======================================================
     DYNAMIC INSIGHTS
  ======================================================= */

  const insights =
    useMemo(
      () => {

        const categories =
          [
            ...costs
          ]
          .filter(
            (item) =>
              item.name !==
              "Other Services"
          )
          .sort(
            (a, b) =>
              b.usage -
              a.usage
          );


        return categories
          .slice(0, 3)
          .map(
            (
              item,
              index
            ) => {

              const savingRate =
                index === 0
                  ? 0.18
                  : index === 1
                    ? 0.12
                    : 0.08;


              const saving =
                item.cost *
                savingRate;


              let title =
                "Optimize resource allocation";


              let description =
                "Current utilization indicates an opportunity to improve resource efficiency.";


              if (
                item.name ===
                "Compute"
              ) {

                title =
                  item.usage < 40
                    ? "Reduce idle compute resources"
                    : "Optimize compute allocation";


                description =
                  `Current CPU utilization is ${item.usage.toFixed(
                    1
                  )}%. Resource sizing can be adjusted based on workload demand.`;

              }


              if (
                item.name ===
                "Storage"
              ) {

                title =
                  "Optimize storage allocation";


                description =
                  `Current storage utilization is ${item.usage.toFixed(
                    1
                  )}%. Unused capacity may be reduced or reallocated.`;

              }


              if (
                item.name ===
                "Network"
              ) {

                title =
                  "Review network resource usage";


                description =
                  `Current network utilization is ${item.usage.toFixed(
                    1
                  )}%. Network capacity can be optimized for actual demand.`;

              }


              if (
                item.name ===
                "Database"
              ) {

                title =
                  "Review database capacity";


                description =
                  `Memory utilization is currently ${item.usage.toFixed(
                    1
                  )}%. Database resource sizing can be aligned with workload demand.`;

              }


              return {
                title,
                description,
                saving,

                impact:
                  index === 0
                    ? "High Impact"
                    : index === 1
                      ? "Medium Impact"
                      : "Optimization",

                level:
                  index === 0
                    ? "high"
                    : index === 1
                      ? "medium"
                      : "low",
              };

            }
          );

      },
      [
        costs
      ]
    );


  /* =======================================================
     DONUT GRADIENT
  ======================================================= */

  const donutGradient =
    useMemo(
      () => {

        if (
          costs.length === 0
        ) {
          return "";
        }


        const colors = {
          cyan: "#38d9ff",
          purple: "#a78bfa",
          orange: "#ffb45e",
          green: "#62e89b",
          blue: "#4f8cff",
        };


        let current =
          0;


        const segments =
          costs.map(
            (item) => {

              const start =
                current;


              current +=
                item.percentage;


              return `${colors[item.color] || "#38d9ff"} ${start}% ${current}%`;

            }
          );


        return `conic-gradient(${segments.join(
          ", "
        )})`;

      },
      [
        costs
      ]
    );


  return (

    <div
      className="cost-analysis-page"
    >


      {/* ================= HEADER ================= */}

      <BackButton />


      <div
        className="cost-analysis-header"
      >

        <div>

          <p
            className="page-eyebrow"
          >
            CLOUD FINANCIAL INTELLIGENCE
          </p>


          <h1>
            Cost Analysis
          </h1>


          <p
            className="page-description"
          >
            Analyze live infrastructure utilization
            and estimate cloud spending and
            optimization opportunities.
          </p>

        </div>


        <div
          className="cost-header-actions"
        >

          <div
            className="cost-live-status"
          >

            <span />

            Live Cost Tracking

          </div>


          <button
            className="primary-button"
            onClick={
              loadCostAnalysis
            }
            disabled={
              loading
            }
          >

            <RefreshCw
              size={17}
              className={
                loading
                  ? "cost-spin"
                  : ""
              }
            />

            {
              loading
                ? "Loading..."
                : "Refresh"
            }

          </button>


          <select
            className="cost-period-select"
            value={
              period
            }
            onChange={
              (e) => {

                setPeriod(
                  e.target.value
                );

                setSelectedCategory(
                  "Compute"
                );

              }
            }
          >

            <option>
              This Month
            </option>

            <option>
              Last Month
            </option>

            <option>
              Last 3 Months
            </option>

          </select>

        </div>

      </div>


      {/* ================= ERROR ================= */}

      {error && (

        <div
          className="cost-error-message"
        >
          {error}
        </div>

      )}


      {/* ================= SUMMARY ================= */}

      <div
        className="cost-summary-grid"
      >

        <div
          className="cost-summary-card primary"
        >

          <div
            className="summary-icon cyan"
          >
            <DollarSign
              size={22}
            />
          </div>


          <div
            className="summary-content"
          >

            <span>
              Total Infrastructure Cost
            </span>


            <strong>
              $
              {
                formatMoney(
                  costResult.total
                )
              }
            </strong>


            <small>
              <CalendarDays
                size={13}
              />

              {period}
            </small>

          </div>

        </div>


        <div
          className="cost-summary-card"
        >

          <div
            className="summary-icon green"
          >
            <TrendingDown
              size={22}
            />
          </div>


          <div
            className="summary-content"
          >

            <span>
              Potential Savings
            </span>


            <strong>
              $
              {
                formatMoney(
                  costResult.savings
                )
              }
            </strong>


            <small
              className="positive"
            >
              {savingsPercentage}%
              {" "}
              optimization opportunity
            </small>

          </div>

        </div>


        <div
          className="cost-summary-card"
        >

          <div
            className="summary-icon orange"
          >

            <TrendingUp
              size={22}
            />

          </div>


          <div
            className="summary-content"
          >

            <span>
              Cost Trend
            </span>


            <strong>

              {
                change >= 0
                  ? "+"
                  : ""
              }

              {
                change.toFixed(
                  1
                )
              }

              %

            </strong>


            <small>
              Based on live telemetry history
            </small>

          </div>

        </div>


        <div
          className="cost-summary-card"
        >

          <div
            className="summary-icon purple"
          >

            <Wallet
              size={22}
            />

          </div>


          <div
            className="summary-content"
          >

            <span>
              Budget Utilization
            </span>


            <strong>
              {budgetUsage}%
            </strong>


            <small>
              $
              {
                formatMoney(
                  remainingBudget
                )
              }
              {" "}
              remaining
            </small>

          </div>

        </div>

      </div>


      {/* ================= CHART AREA ================= */}

      <div
        className="cost-main-grid"
      >


        {/* COST TREND */}

        <section
          className="cost-panel cost-trend-panel"
        >

          <div
            className="cost-panel-header"
          >

            <div>

              <h2>

                <BarChart3
                  size={20}
                />

                Spending Trend

              </h2>


              <p>
                Trend generated from real
                telemetry history.
              </p>

            </div>


            <span
              className="chart-value"
            >
              $
              {
                formatMoney(
                  costResult.total
                )
              }
            </span>

          </div>


          <div
            className="trend-chart"
          >

            {trend.map(
              (
                value,
                index
              ) => {

                const height =
                  (
                    value /
                    maxTrend
                  ) *
                  100;


                return (

                  <div
                    className="trend-column"
                    key={`${period}-${index}`}
                  >

                    <div
                      className="trend-tooltip"
                    >
                      $
                      {
                        formatMoney(
                          value
                        )
                      }
                    </div>


                    <div
                      className="trend-bar"
                      style={{
                        height:
                          `${Math.max(
                            height,
                            5
                          )}%`,
                      }}
                    />


                    <span>
                      {index + 1}
                    </span>

                  </div>

                );

              }
            )}

          </div>


          <div
            className="chart-label"
          >

            <span>
              Period Start
            </span>

            <span>
              Current
            </span>

          </div>

        </section>


        {/* COST DISTRIBUTION */}

        <section
          className="cost-panel distribution-panel"
        >

          <div
            className="cost-panel-header"
          >

            <div>

              <h2>

                <PieChart
                  size={20}
                />

                Cost Distribution

              </h2>


              <p>
                Distribution based on current
                resource utilization.
              </p>

            </div>

          </div>


          <div
            className="distribution-content"
          >

            <div
              className="donut-wrapper"
            >

              <div
                className="cost-donut"
                style={{
                  background:
                    donutGradient,
                }}
              >

                <div
                  className="donut-center"
                >

                  <span>
                    Total
                  </span>


                  <strong>
                    $
                    {
                      formatMoney(
                        costResult.total
                      )
                    }
                  </strong>

                </div>

              </div>

            </div>


            <div
              className="distribution-legend"
            >

              {costs.map(
                (item) => {

                  const Icon =
                    item.icon;


                  return (

                    <button
                      key={
                        item.name
                      }
                      className={`legend-item ${
                        selectedCategory ===
                        item.name
                          ? "active"
                          : ""
                      }`}
                      onClick={() =>
                        setSelectedCategory(
                          item.name
                        )
                      }
                    >

                      <span
                        className={`legend-dot ${item.color}`}
                      />


                      <Icon
                        size={15}
                      />


                      <span
                        className="legend-name"
                      >
                        {item.name}
                      </span>


                      <strong>
                        {
                          item.percentage.toFixed(
                            1
                          )
                        }
                        %
                      </strong>

                    </button>

                  );

                }
              )}

            </div>

          </div>

        </section>

      </div>


      {/* ================= CATEGORY DETAIL ================= */}

      {selectedData && (

        <section
          className="cost-panel category-detail-panel"
        >

          <div
            className="category-detail-header"
          >

            <div
              className={`category-icon ${selectedData.color}`}
            >
              <selectedData.icon
                size={24}
              />
            </div>


            <div>

              <span>
                Selected Resource Category
              </span>


              <h2>
                {selectedData.name}
              </h2>


              <p>
                Live utilization:
                {" "}
                {
                  selectedData.usage.toFixed(
                    1
                  )
                }
                %
              </p>

            </div>

          </div>


          <div
            className="category-detail-stats"
          >

            <div>

              <span>
                Current Cost
              </span>

              <strong>
                $
                {
                  formatMoney(
                    selectedData.cost
                  )
                }
              </strong>

            </div>


            <div>

              <span>
                Infrastructure Share
              </span>

              <strong>
                {
                  selectedData.percentage.toFixed(
                    1
                  )
                }
                %
              </strong>

            </div>


            <div>

              <span>
                Estimated Optimization
              </span>

              <strong
                className="saving-text"
              >
                $
                {
                  formatMoney(
                    selectedData.cost *
                    (
                      selectedData.name ===
                      "Compute"
                        ? 0.18
                        : 0.12
                    )
                  )
                }
              </strong>

            </div>

          </div>

        </section>

      )}


      {/* ================= BREAKDOWN + INSIGHTS ================= */}

      <div
        className="cost-bottom-grid"
      >


        {/* COST BREAKDOWN */}

        <section
          className="cost-panel"
        >

          <div
            className="cost-panel-header"
          >

            <div>

              <h2>

                <Cloud
                  size={20}
                />

                Resource Cost Breakdown

              </h2>


              <p>
                Generated from live infrastructure
                utilization.
              </p>

            </div>

          </div>


          <div
            className="cost-breakdown-list"
          >

            {costs.map(
              (item) => {

                const Icon =
                  item.icon;


                return (

                  <button
                    key={
                      item.name
                    }
                    className={`breakdown-item ${
                      selectedCategory ===
                      item.name
                        ? "selected"
                        : ""
                    }`}
                    onClick={() =>
                      setSelectedCategory(
                        item.name
                      )
                    }
                  >

                    <div
                      className={`breakdown-icon ${item.color}`}
                    >

                      <Icon
                        size={18}
                      />

                    </div>


                    <div
                      className="breakdown-info"
                    >

                      <div
                        className="breakdown-title"
                      >

                        <span>
                          {item.name}
                        </span>


                        <strong>
                          $
                          {
                            formatMoney(
                              item.cost
                            )
                          }
                        </strong>

                      </div>


                      <div
                        className="breakdown-progress"
                      >

                        <div
                          className={`breakdown-fill ${item.color}`}
                          style={{
                            width:
                              `${item.percentage}%`,
                          }}
                        />

                      </div>

                    </div>


                    <span
                      className="breakdown-percent"
                    >
                      {
                        item.percentage.toFixed(
                          1
                        )
                      }
                      %
                    </span>

                  </button>

                );

              }
            )}

          </div>

        </section>


        {/* INSIGHTS */}

        <section
          className="cost-panel"
        >

          <div
            className="cost-panel-header"
          >

            <div>

              <h2>

                <TrendingDown
                  size={20}
                />

                Optimization Insights

              </h2>


              <p>
                Opportunities generated from
                current resource utilization.
              </p>

            </div>

          </div>


          <div
            className="cost-insights-list"
          >

            {insights.map(
              (
                insight,
                index
              ) => (

                <div
                  className={`cost-insight ${insight.level}`}
                  key={index}
                >

                  <div
                    className="insight-icon"
                  >

                    <ArrowDownRight
                      size={19}
                    />

                  </div>


                  <div>

                    <h3>
                      {insight.title}
                    </h3>


                    <p>
                      {
                        insight.description
                      }
                    </p>


                    <span
                      className="insight-tag"
                    >
                      {
                        insight.impact
                      }
                    </span>

                  </div>


                  <strong>
                    $
                    {
                      formatMoney(
                        insight.saving
                      )
                    }
                  </strong>

                </div>

              )
            )}

          </div>

        </section>

      </div>


      {/* ================= BUDGET ================= */}

      <section
        className="cost-panel budget-panel"
      >

        <div
          className="budget-header"
        >

          <div>

            <h2>

              <Wallet
                size={20}
              />

              Budget Overview

            </h2>


            <p>
              Current infrastructure spending
              against the available budget.
            </p>

          </div>


          <div
            className="budget-status"
          >

            <CheckCircle2
              size={17}
            />

            {
              budgetUsage <= 100
                ? "Within Budget"
                : "Budget Exceeded"
            }

          </div>

        </div>


        <div
          className="budget-values"
        >

          <div>

            <span>
              Allocated Budget
            </span>


            <strong>
              $
              {
                formatMoney(
                  costResult.budget
                )
              }
            </strong>

          </div>


          <div>

            <span>
              Current Spending
            </span>


            <strong>
              $
              {
                formatMoney(
                  costResult.total
                )
              }
            </strong>

          </div>


          <div>

            <span>
              Remaining Budget
            </span>


            <strong
              className="remaining-budget"
            >
              $
              {
                formatMoney(
                  remainingBudget
                )
              }
            </strong>

          </div>

        </div>


        <div
          className="budget-meter"
        >

          <div
            className="budget-track"
          >

            <div
              className="budget-fill"
              style={{
                width:
                  `${budgetUsage}%`,
              }}
            />

          </div>


          <div
            className="budget-meter-labels"
          >

            <span>
              0%
            </span>


            <strong>
              {budgetUsage}% Used
            </strong>


            <span>
              100%
            </span>

          </div>

        </div>

      </section>

    </div>

  );

}