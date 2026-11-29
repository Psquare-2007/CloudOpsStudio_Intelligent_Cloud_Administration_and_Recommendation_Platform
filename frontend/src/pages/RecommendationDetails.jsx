import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/RecommendationDetails.css";

export default function RecommendationDetails() {
  const navigate = useNavigate();

  const [recommendation, setRecommendation] =
    useState(null);

  const [selectedGroupId, setSelectedGroupId] =
    useState(null);

  const [activeSection, setActiveSection] =
    useState("overview");

  const [expandedProviders, setExpandedProviders] =
    useState({});

  const [expandedFactors, setExpandedFactors] =
    useState({});

  useEffect(() => {
    const storedResult =
      sessionStorage.getItem(
        "cloudRecommendationResult"
      );

    if (storedResult) {
      try {
        const parsedResult =
          JSON.parse(storedResult);

        setRecommendation(parsedResult);

        const groups =
          Object.values(
            parsedResult.groups || {}
          );

        if (groups.length > 0) {
          setSelectedGroupId(groups[0].id);
        }
      } catch (error) {
        console.error(
          "Failed to parse recommendation:",
          error
        );
      }
    }
  }, []);

  const groups = useMemo(() => {
    if (!recommendation?.groups) {
      return [];
    }

    return Object.values(
      recommendation.groups
    );
  }, [recommendation]);

  const selectedGroup = useMemo(() => {
    if (!groups.length) {
      return null;
    }

    return (
      groups.find(
        (group) =>
          group.id === selectedGroupId
      ) || groups[0]
    );
  }, [groups, selectedGroupId]);

  const result = useMemo(() => {
    if (!selectedGroup) {
      return null;
    }

    return (
      selectedGroup.recommendation?.data ||
      selectedGroup.recommendation ||
      null
    );
  }, [selectedGroup]);

  const formatLabel = (value) => {
    if (
      value === null ||
      value === undefined ||
      value === ""
    ) {
      return "Not available";
    }

    return String(value)
      .replaceAll("_", " ")
      .replace(
        /\b\w/g,
        (letter) =>
          letter.toUpperCase()
      );
  };

  const formatCurrency = (value) => {
    const number = Number(value);

    if (
      value === null ||
      value === undefined ||
      Number.isNaN(number)
    ) {
      return "N/A";
    }

    return new Intl.NumberFormat(
      "en-US",
      {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
      }
    ).format(number);
  };

  const formatNumber = (value) => {
    const number = Number(value);

    if (Number.isNaN(number)) {
      return "N/A";
    }

    return new Intl.NumberFormat(
      "en-US",
      {
        maximumFractionDigits: 2,
      }
    ).format(number);
  };

  const formatDate = (date) => {
    if (!date) {
      return "Not available";
    }

    try {
      return new Date(
        date
      ).toLocaleString();
    } catch {
      return date;
    }
  };

  const getProviderClass = (
    provider
  ) => {
    switch (
      String(provider || "")
        .toLowerCase()
    ) {
      case "aws":
        return "crd-provider-aws";

      case "azure":
        return "crd-provider-azure";

      case "gcp":
        return "crd-provider-gcp";

      default:
        return "crd-provider-default";
    }
  };

  const getProviderName = (
    provider
  ) => {
    switch (
      String(provider || "")
        .toLowerCase()
    ) {
      case "aws":
        return "Amazon Web Services";

      case "azure":
        return "Microsoft Azure";

      case "gcp":
        return "Google Cloud";

      default:
        return formatLabel(provider);
    }
  };

  const getProviderShortName = (
    provider
  ) => {
    switch (
      String(provider || "")
        .toLowerCase()
    ) {
      case "aws":
        return "AWS";

      case "azure":
        return "Azure";

      case "gcp":
        return "GCP";

      default:
        return String(provider || "N/A")
          .toUpperCase();
    }
  };

  const getProviderColor = (
    provider
  ) => {
    switch (
      String(provider || "")
        .toLowerCase()
    ) {
      case "aws":
        return "#ff9900";

      case "azure":
        return "#2196f3";

      case "gcp":
        return "#34a853";

      default:
        return "#8b5cf6";
    }
  };

  const getConfidenceClass = (
    confidence
  ) => {
    switch (
      String(confidence || "")
        .toLowerCase()
    ) {
      case "high":
        return "crd-confidence-high";

      case "medium":
        return "crd-confidence-medium";

      case "low":
        return "crd-confidence-low";

      default:
        return "crd-confidence-default";
    }
  };

  const getImportanceClass = (
    importance
  ) => {
    switch (
      String(importance || "")
        .toLowerCase()
    ) {
      case "mandatory":
        return "crd-importance-mandatory";

      case "important":
        return "crd-importance-important";

      case "consideration":
        return "crd-importance-consideration";

      default:
        return "crd-importance-default";
    }
  };

  const getGroupIcon = (
    group
  ) => {
    const name =
      String(
        group?.name ||
        group?.id ||
        ""
      ).toLowerCase();

    if (
      name.includes("compute")
    ) {
      return "⚡";
    }

    if (
      name.includes("database")
    ) {
      return "◈";
    }

    if (
      name.includes("kubernetes") ||
      name.includes("container")
    ) {
      return "⬡";
    }

    if (
      name.includes("storage")
    ) {
      return "▣";
    }

    if (
      name.includes("network")
    ) {
      return "⇄";
    }

    return "◉";
  };

  const renderTags = (
    items,
    type = "crd-tag-default"
  ) => {
    if (
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return (
        <span className="crd-empty-text">
          Not available
        </span>
      );
    }

    return (
      <div className="crd-tags-list">
        {items.map(
          (item, index) => (
            <span
              key={`${item}-${index}`}
              className={`crd-tag ${type}`}
            >
              {formatLabel(item)}
            </span>
          )
        )}
      </div>
    );
  };

  const renderServiceDetails = (
    service
  ) => {
    if (!service) {
      return (
        <div className="crd-empty-text">
          Service information unavailable.
        </div>
      );
    }

    const details = [
      {
        label: "Provider",
        value:
          getProviderName(
            service.provider
          ),
      },
      {
        label: "Category",
        value:
          formatLabel(
            service.category
          ),
      },
      {
        label: "Pricing Model",
        value:
          formatLabel(
            service.pricing_model
          ),
      },
      {
        label: "Managed Service",
        value:
          service.managed
            ? "Yes"
            : "No",
      },
      {
        label:
          "Kubernetes Support",
        value:
          service.kubernetes_support
            ? "Yes"
            : "No",
      },
      {
        label: "Source",
        value:
          service.source ||
          "Not available",
      },
    ];

    return (
      <div className="crd-service-layout">

        <div className="crd-service-description">
          <h4>
            {service.name ||
              "Service"}
          </h4>

          <p>
            {service.description ||
              "No description available."}
          </p>
        </div>

        <div className="crd-service-info-grid">
          {details.map(
            (detail) => (
              <div
                key={detail.label}
                className="crd-service-info-item"
              >
                <span>
                  {detail.label}
                </span>

                <strong>
                  {detail.value}
                </strong>
              </div>
            )
          )}
        </div>

        <div className="crd-service-tags-grid">

          <div className="crd-service-tag-panel">
            <h4>
              Supported Workloads
            </h4>

            {renderTags(
              service.workloads,
              "crd-tag-workload"
            )}
          </div>

          <div className="crd-service-tag-panel">
            <h4>
              Capabilities
            </h4>

            {renderTags(
              service.capabilities,
              "crd-tag-capability"
            )}
          </div>

          <div className="crd-service-tag-panel">
            <h4>
              Strengths
            </h4>

            {renderTags(
              service.strengths,
              "crd-tag-strength"
            )}
          </div>

          <div className="crd-service-tag-panel">
            <h4>
              Trade-offs
            </h4>

            {renderTags(
              service.tradeoffs,
              "crd-tag-tradeoff"
            )}
          </div>

        </div>

      </div>
    );
  };

  const renderCostBreakdown = (
    costBreakdown
  ) => {
    if (!costBreakdown) {
      return (
        <div className="crd-empty-text">
          Cost breakdown unavailable.
        </div>
      );
    }

    const costs = [
      {
        label: "Compute",
        value:
          costBreakdown.compute_cost,
      },
      {
        label: "Memory",
        value:
          costBreakdown.memory_cost,
      },
      {
        label: "Storage",
        value:
          costBreakdown.storage_cost,
      },
      {
        label: "Network",
        value:
          costBreakdown.network_cost,
      },
      {
        label: "Kubernetes",
        value:
          costBreakdown.kubernetes_cost,
      },
      {
        label: "High Availability",
        value:
          costBreakdown.high_availability_cost,
      },
    ];

    return (
      <div className="crd-cost-breakdown">

        <div className="crd-cost-grid">
          {costs.map(
            (item) => (
              <div
                key={item.label}
                className="crd-cost-item"
              >
                <span>
                  {item.label}
                </span>

                <strong>
                  {formatCurrency(
                    item.value
                  )}
                </strong>
              </div>
            )
          )}
        </div>

        <div className="crd-cost-total">
          <span>
            Estimated Monthly Cost
          </span>

          <strong>
            {formatCurrency(
              costBreakdown.estimated_monthly_cost
            )}
          </strong>
        </div>

        <div className="crd-cost-meta">

          <div>
            <span>
              Region
            </span>

            <strong>
              {costBreakdown.region ||
                "N/A"}
            </strong>
          </div>

          <div>
            <span>
              Pricing Model
            </span>

            <strong>
              {formatLabel(
                costBreakdown.pricing_model
              )}
            </strong>
          </div>

          <div>
            <span>
              Confidence
            </span>

            <strong
              className={getConfidenceClass(
                costBreakdown.confidence
              )}
            >
              {formatLabel(
                costBreakdown.confidence
              )}
            </strong>
          </div>

        </div>

        {costBreakdown.cost_drivers && (
          <div className="crd-cost-extra">
            <h5>
              Cost Drivers
            </h5>

            {renderTags(
              costBreakdown.cost_drivers,
              "crd-tag-capability"
            )}
          </div>
        )}

        {costBreakdown.assumptions && (
          <div className="crd-cost-extra">
            <h5>
              Assumptions
            </h5>

            {renderTags(
              costBreakdown.assumptions,
              "crd-tag-default"
            )}
          </div>
        )}

        <p className="crd-cost-source">
          {costBreakdown.source ||
            "No pricing source information available."}
        </p>

      </div>
    );
  };

  const renderAssessmentMetrics = (
    assessment
  ) => {
    const metrics = [
      {
        title: "Performance",
        value:
          assessment.performance_assessment,
        icon: "⚡",
      },
      {
        title: "Reliability",
        value:
          assessment.reliability_assessment,
        icon: "◈",
      },
      {
        title: "Scalability",
        value:
          assessment.scalability_assessment,
        icon: "↗",
      },
      {
        title: "Security",
        value:
          assessment.security_assessment,
        icon: "◉",
      },
      {
        title: "Portability",
        value:
          assessment.portability_assessment,
        icon: "⇄",
      },
      {
        title: "Operational",
        value:
          assessment.operational_assessment,
        icon: "⚙",
      },
    ];

    return (
      <div className="crd-assessment-metrics-grid">

        {metrics.map(
          (metric) => (
            <div
              key={metric.title}
              className="crd-assessment-metric-card"
            >

              <div className="crd-assessment-metric-icon">
                {metric.icon}
              </div>

              <div>
                <span>
                  {metric.title}
                </span>

                <p>
                  {metric.value ||
                    "Not available."}
                </p>
              </div>

            </div>
          )
        )}

      </div>
    );
  };

  const renderProviderAssessment = (
    assessment,
    index,
    mode = "assessment"
  ) => {
    if (!assessment) {
      return null;
    }

    const providerId =
      `${mode}-${assessment.provider}-${index}`;

    const isExpanded =
      expandedProviders[providerId];

    const isRecommended =
      assessment.provider ===
      result?.recommended_provider;

    return (
      <div
        key={providerId}
        className={`crd-provider-assessment-card ${
          isRecommended
            ? "crd-recommended-provider-card"
            : ""
        }`}
      >

        <button
          type="button"
          className="crd-provider-assessment-header"
          onClick={() =>
            setExpandedProviders(
              (previous) => ({
                ...previous,
                [providerId]:
                  !previous[
                    providerId
                  ],
              })
            )
          }
        >

          <div className="crd-provider-assessment-title">

            <div
              className={`crd-provider-logo-placeholder ${getProviderClass(
                assessment.provider
              )}`}
            >
              {String(
                assessment.provider ||
                  "?"
              )
                .slice(0, 1)
                .toUpperCase()}
            </div>

            <div>

              <div className="crd-provider-title-row">

                <h3>
                  {getProviderName(
                    assessment.provider
                  )}
                </h3>

                {isRecommended && (
                  <span className="crd-recommended-pill">
                    Recommended
                  </span>
                )}

              </div>

              <span>
                {
                  assessment.service
                    ?.name
                }
              </span>

            </div>

          </div>

          <div className="crd-provider-header-summary">

            <div>

              <span>
                Monthly Estimate
              </span>

              <strong>
                {formatCurrency(
                  assessment.cost_estimate_monthly_usd
                )}
              </strong>

            </div>

            <div>

              <span>
                Confidence
              </span>

              <strong
                className={getConfidenceClass(
                  assessment.cost_estimate_confidence
                )}
              >
                {formatLabel(
                  assessment.cost_estimate_confidence
                )}
              </strong>

            </div>

            <div className="crd-expand-indicator">
              {isExpanded
                ? "−"
                : "+"}
            </div>

          </div>

        </button>

        {isExpanded && (

          <div className="crd-provider-assessment-content">

            <div className="crd-assessment-two-column">

              <div className="crd-assessment-panel">

                <h4>
                  Service Details
                </h4>

                {renderServiceDetails(
                  assessment.service
                )}

              </div>

              <div className="crd-assessment-panel">

                <h4>
                  Cost Breakdown
                </h4>

                {renderCostBreakdown(
                  assessment.cost_breakdown
                )}

              </div>

            </div>

            <div className="crd-assessment-tags-grid">

              <div className="crd-assessment-panel">

                <h4>
                  Advantages
                </h4>

                {renderTags(
                  assessment.advantages,
                  "crd-tag-strength"
                )}

              </div>

              <div className="crd-assessment-panel">

                <h4>
                  Trade-offs
                </h4>

                {renderTags(
                  assessment.tradeoffs,
                  "crd-tag-tradeoff"
                )}

              </div>

              <div className="crd-assessment-panel crd-exclusion-panel">

                <h4>
                  Exclusion Reasons
                </h4>

                {renderTags(
                  assessment.exclusion_reasons,
                  "crd-tag-exclusion"
                )}

              </div>

            </div>

            <div className="crd-assessment-panel">

              <h4>
                Operational Assessment
              </h4>

              {renderAssessmentMetrics(
                assessment
              )}

            </div>

          </div>
        )}

      </div>
    );
  };

  const renderCostComparison = () => {
    const comparison =
      result?.decision
        ?.cost_comparison;

    if (
      !comparison ||
      typeof comparison !== "object"
    ) {
      return null;
    }

    const entries =
      Object.entries(comparison)
        .map(
          ([provider, cost]) => ({
            provider,
            cost: Number(cost) || 0,
          })
        )
        .sort(
          (a, b) =>
            a.cost - b.cost
        );

    if (!entries.length) {
      return null;
    }

    const maxCost =
      Math.max(
        ...entries.map(
          (item) =>
            item.cost
        ),
        1
      );

    return (
      <div className="crd-cost-comparison-card">

        <div className="crd-section-heading-row">

          <div>

            <div className="crd-section-label">
              PROVIDER COMPARISON
            </div>

            <h2>
              Estimated Monthly Cost
            </h2>

          </div>

        </div>

        <div className="crd-cost-comparison-list">

          {entries.map(
            (item) => {
              const percentage =
                (item.cost /
                  maxCost) *
                100;

              const isRecommended =
                String(
                  item.provider
                ).toLowerCase() ===
                String(
                  result.recommended_provider
                ).toLowerCase();

              return (
                <div
                  key={item.provider}
                  className={`crd-cost-comparison-row ${
                    isRecommended
                      ? "crd-cost-comparison-recommended"
                      : ""
                  }`}
                >

                  <div className="crd-cost-provider">

                    <span
                      className={`crd-provider-dot ${getProviderClass(
                        item.provider
                      )}`}
                    />

                    <strong>
                      {getProviderShortName(
                        item.provider
                      )}
                    </strong>

                  </div>

                  <div className="crd-cost-bar-area">

                    <div className="crd-cost-bar-track">

                      <div
                        className={`crd-cost-bar-fill ${getProviderClass(
                          item.provider
                        )}`}
                        style={{
                          width:
                            `${Math.max(
                              percentage,
                              6
                            )}%`,
                        }}
                      />

                    </div>

                  </div>

                  <strong className="crd-cost-value">
                    {formatCurrency(
                      item.cost
                    )}
                  </strong>

                </div>
              );
            }
          )}

        </div>

      </div>
    );
  };

  const scrollToSection = (
    section
  ) => {
    setActiveSection(section);

    const element =
      document.getElementById(
        section
      );

    if (element) {
      element.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  if (!recommendation) {
    return (
      <div className="crd-recommendation-page crd-empty-page">

        <div className="crd-no-result-card">

          <div className="crd-empty-icon">
            ◈
          </div>

          <h1>
            No Recommendation Results
            Available
          </h1>

          <p>
            Run the Cloud Analysis
            first to generate
            infrastructure
            recommendations.
          </p>

          <button
            className="crd-primary-button"
            onClick={() =>
              navigate(
                "/cloud-recommendation"
              )
            }
          >
            ← Back to Cloud
            Recommendation
          </button>

        </div>

      </div>
    );
  }

  if (!selectedGroup) {
    return (
      <div className="crd-recommendation-page crd-empty-page">

        <div className="crd-no-result-card">

          <h1>
            No Infrastructure Groups
          </h1>

          <p>
            No recommendation groups
            were found in the analysis
            result.
          </p>

          <button
            className="crd-primary-button"
            onClick={() =>
              navigate(
                "/cloud-recommendation"
              )
            }
          >
            ← Back
          </button>

        </div>

      </div>
    );
  }

  if (
    selectedGroup.error ||
    !result
  ) {
    return (
      <div className="crd-recommendation-page">

        <header className="crd-top-header">

          <button
            className="crd-back-button"
            onClick={() =>
              navigate(
                "/cloud-recommendation"
              )
            }
          >
            ←
            <span>
              Back to Cloud
              Recommendation
            </span>
          </button>

        </header>

        <main className="crd-main-container">

          <div className="crd-error-analysis-card">

            <div className="crd-error-icon">
              !
            </div>

            <h1>
              Analysis Result
              Unavailable
            </h1>

            <p>
              {selectedGroup.error ||
                "No recommendation data is available for this infrastructure group."}
            </p>

          </div>

        </main>

      </div>
    );
  }

  return (
    <div className="crd-recommendation-page">

      <header className="crd-top-header">

        <div className="crd-header-content">

          <div>

            <button
              className="crd-back-button"
              onClick={() =>
                navigate(
                  "/cloud-recommendation"
                )
              }
            >
              ←
              <span>
                Back to Cloud
                Recommendation
              </span>
            </button>

            <h1>
              Cloud Recommendation
              Analysis
            </h1>

            <p>
              Multi-provider infrastructure
              deployment assessment
            </p>

          </div>

          <div className="crd-generated-info">

            <span>
              Generated At
            </span>

            <strong>
              {formatDate(
                recommendation.generated_at
              )}
            </strong>

          </div>

        </div>

      </header>


      {/* GROUP SELECTOR */}

      <section className="crd-group-section">

        <div className="crd-main-container">

          <div className="crd-group-summary">

            <div>

              <span>
                Recommended Deployment
                Options
              </span>

              <h2>
                {groups.length} Groups
              </h2>

            </div>

            <div className="crd-resource-count">
              <span>
                Total Resources
              </span>

              <strong>
                {recommendation.total_resources ??
                  groups.reduce(
                    (total, group) =>
                      total +
                      Number(
                        group.resource_count ||
                        0
                      ),
                    0
                  )}
              </strong>
            </div>

          </div>

          <div className="crd-group-tabs">

            {groups.map(
              (group) => {
                const groupResult =
                  group.recommendation?.data ||
                  group.recommendation;

                const isSelected =
                  group.id ===
                  selectedGroupId;

                return (
                  <button
                    key={group.id}
                    type="button"
                    className={`crd-group-tab ${
                      isSelected
                        ? "crd-group-tab-active"
                        : ""
                    }`}
                    onClick={() => {
                      setSelectedGroupId(
                        group.id
                      );

                      setActiveSection(
                        "overview"
                      );

                      setExpandedProviders(
                        {}
                      );

                      setExpandedFactors(
                        {}
                      );

                      window.scrollTo({
                        top: 0,
                        behavior: "smooth",
                      });
                    }}
                  >

                    <div className="crd-group-tab-icon">
                      {getGroupIcon(
                        group
                      )}
                    </div>

                    <div className="crd-group-tab-content">

                      <strong>
                        {group.name}
                      </strong>

                      <span>
                        {
                          group.resource_count
                        } resources
                      </span>

                    </div>

                    <span
                      className={`crd-group-status ${
                        group.error
                          ? "crd-group-error"
                          : groupResult
                          ? "crd-group-success"
                          : "crd-group-pending"
                      }`}
                    />

                  </button>
                );
              }
            )}

          </div>

        </div>

      </section>


      <main className="crd-main-container crd-content-container">


        {/* GROUP HEADER */}

        <section
          id="overview"
          className="crd-selected-group-header"
        >

          <div>

            <div className="crd-selected-group-label">

              {getGroupIcon(
                selectedGroup
              )}

              ANALYSIS GROUP

            </div>

            <h2>
              {selectedGroup.name}
            </h2>

            <p>
              {
                selectedGroup.resource_count
              }{" "}
              infrastructure resources
              analyzed for cloud
              deployment suitability.
            </p>

          </div>

          <div className="crd-group-analysis-status">

            <span>
              Analysis Status
            </span>

            <strong>
              ✓ Complete
            </strong>

          </div>

        </section>


        {/* LOCAL NAVIGATION */}

        <div className="crd-local-navigation">

          <button
            className={
              activeSection ===
              "overview"
                ? "crd-active-nav"
                : ""
            }
            onClick={() =>
              scrollToSection(
                "overview"
              )
            }
          >
            Overview
          </button>

          <button
            className={
              activeSection ===
              "decision"
                ? "crd-active-nav"
                : ""
            }
            onClick={() =>
              scrollToSection(
                "decision"
              )
            }
          >
            Decision
          </button>

          <button
            className={
              activeSection ===
              "service"
                ? "crd-active-nav"
                : ""
            }
            onClick={() =>
              scrollToSection(
                "service"
              )
            }
          >
            Service
          </button>

          <button
            className={
              activeSection ===
              "alternatives"
                ? "crd-active-nav"
                : ""
            }
            onClick={() =>
              scrollToSection(
                "alternatives"
              )
            }
          >
            Alternatives
          </button>

          <button
            className={
              activeSection ===
              "providers"
                ? "crd-active-nav"
                : ""
            }
            onClick={() =>
              scrollToSection(
                "providers"
              )
            }
          >
            Providers
          </button>

        </div>


        {/* RECOMMENDATION HERO */}

        <section className="crd-recommendation-result-card">

          <div className="crd-result-main">

            <div className="crd-result-eyebrow">
              OPTIMAL DEPLOYMENT OPTION
            </div>

            <div className="crd-recommended-provider-row">

              <div
                className={`crd-main-provider-icon ${getProviderClass(
                  result.recommended_provider
                )}`}
              >
                {String(
                  result.recommended_provider ||
                    "?"
                )
                  .slice(0, 1)
                  .toUpperCase()}
              </div>

              <div>

                <span>
                  Recommended Provider
                </span>

                <h2>
                  {getProviderName(
                    result.recommended_provider
                  )}
                </h2>

              </div>

            </div>

            <div className="crd-recommended-service-name">

              <span>
                Recommended Service
              </span>

              <h3>
                {
                  result
                    .recommended_service
                    ?.name
                }
              </h3>

            </div>

          </div>

          <div className="crd-result-metrics">

            <div className="crd-result-metric">

              <span>
                Monthly Estimate
              </span>

              <strong>
                {formatCurrency(
                  result.cost_estimate_monthly_usd
                )}
              </strong>

            </div>

            <div className="crd-result-metric">

              <span>
                Recommendation Confidence
              </span>

              <strong
                className={getConfidenceClass(
                  result.recommendation_confidence
                )}
              >
                {formatLabel(
                  result.recommendation_confidence
                )}
              </strong>

            </div>

            <div className="crd-result-metric">

              <span>
                Cost Confidence
              </span>

              <strong>
                {formatLabel(
                  result.cost_estimate_confidence
                )}
              </strong>

            </div>

          </div>

        </section>


        {/* WHY */}

        <section className="crd-content-section">

          <div className="crd-section-heading-row">

            <div>

              <div className="crd-section-label">
                RECOMMENDATION RATIONALE
              </div>

              <h2>
                Why this recommendation?
              </h2>

            </div>

          </div>

          <div className="crd-reason-card">

            <div className="crd-reason-icon">
              ✦
            </div>

            <p>
              {result.reason ||
                "No recommendation reasoning is available."}
            </p>

          </div>

        </section>


        {/* COST COMPARISON */}

        <section className="crd-content-section">

          {renderCostComparison()}

        </section>


        {/* KEY FACTORS */}

        <section className="crd-content-section">

          <div className="crd-section-heading-row">

            <div>

              <div className="crd-section-label">
                KEY DECISION DRIVERS
              </div>

              <h2>
                Key Factors
              </h2>

            </div>

          </div>

          {renderTags(
            result.key_factors,
            "crd-tag-strength"
          )}

        </section>


        {/* TRADEOFFS */}

        <section className="crd-content-section">

          <div className="crd-section-heading-row">

            <div>

              <div className="crd-section-label">
                CONSIDERATIONS
              </div>

              <h2>
                Trade-offs
              </h2>

            </div>

          </div>

          {renderTags(
            result.tradeoffs,
            "crd-tag-tradeoff"
          )}

        </section>


        {/* DECISION */}

        <section
          id="decision"
          className="crd-content-section"
        >

          <div className="crd-section-heading-row">

            <div>

              <div className="crd-section-label">
                DECISION ENGINE
              </div>

              <h2>
                Decision Details
              </h2>

            </div>

          </div>

          {result.decision && (

            <div className="crd-decision-card">

              <div className="crd-decision-summary">

                <div>

                  <span>
                    Decision Type
                  </span>

                  <strong>
                    {formatLabel(
                      result.decision
                        .decision_type
                    )}
                  </strong>

                </div>

                <div>

                  <span>
                    Confidence
                  </span>

                  <strong
                    className={getConfidenceClass(
                      result.decision
                        .confidence
                    )}
                  >
                    {formatLabel(
                      result.decision
                        .confidence
                    )}
                  </strong>

                </div>

              </div>

              {result.decision.explanation && (

                <p className="crd-decision-explanation">
                  {
                    result.decision
                      .explanation
                  }
                </p>

              )}

              {Array.isArray(
                result.decision.factors
              ) && (

                <div className="crd-decision-factors">

                  <h3>
                    Decision Factors
                  </h3>

                  {result.decision.factors.map(
                    (
                      factor,
                      index
                    ) => {

                      const factorId =
                        `factor-${index}`;

                      const isExpanded =
                        expandedFactors[
                          factorId
                        ];

                      return (
                        <div
                          key={factorId}
                          className="crd-decision-factor-card"
                        >

                          <button
                            type="button"
                            className="crd-decision-factor-header"
                            onClick={() =>
                              setExpandedFactors(
                                (
                                  previous
                                ) => ({
                                  ...previous,
                                  [factorId]:
                                    !previous[
                                      factorId
                                    ],
                                })
                              )
                            }
                          >

                            <div>

                              <strong>
                                {formatLabel(
                                  factor.factor
                                )}
                              </strong>

                              <span
                                className={getImportanceClass(
                                  factor.importance
                                )}
                              >
                                {formatLabel(
                                  factor.importance
                                )}
                              </span>

                            </div>

                            <span className="crd-factor-toggle">
                              {isExpanded
                                ? "−"
                                : "+"}
                            </span>

                          </button>

                          {isExpanded && (

                            <div className="crd-decision-factor-content">

                              <p>
                                {
                                  factor.reason
                                }
                              </p>

                              {factor.evidence && (

                                <div>

                                  <h5>
                                    Evidence
                                  </h5>

                                  {renderTags(
                                    factor.evidence,
                                    "crd-tag-default"
                                  )}

                                </div>

                              )}

                            </div>

                          )}

                        </div>
                      );
                    }
                  )}

                </div>

              )}

              {result.decision
                .rejected_or_weaker_alternatives && (

                <div className="crd-rejected-alternatives">

                  <h4>
                    Rejected or Weaker Alternatives
                  </h4>

                  {renderTags(
                    result.decision
                      .rejected_or_weaker_alternatives,
                    "crd-tag-tradeoff"
                  )}

                </div>

              )}

            </div>

          )}

        </section>


        {/* SERVICE */}

        <section
          id="service"
          className="crd-content-section"
        >

          <div className="crd-section-heading-row">

            <div>

              <div className="crd-section-label">
                RECOMMENDED SERVICE
              </div>

              <h2>
                Service Details
              </h2>

            </div>

          </div>

          <div className="crd-service-details-card">

            {renderServiceDetails(
              result.recommended_service
            )}

          </div>

        </section>


        {/* ALTERNATIVES */}

        <section
          id="alternatives"
          className="crd-content-section"
        >

          <div className="crd-section-heading-row">

            <div>

              <div className="crd-section-label">
                ALTERNATIVE OPTIONS
              </div>

              <h2>
                Alternative Providers
              </h2>

            </div>

          </div>

          <div className="crd-provider-list">

            {Array.isArray(
              result.alternatives
            ) &&
            result.alternatives.length > 0 ? (

              result.alternatives.map(
                (
                  assessment,
                  index
                ) =>
                  renderProviderAssessment(
                    assessment,
                    index,
                    "alternative"
                  )
              )

            ) : (

              <div className="crd-empty-provider">
                No alternative providers
                available.
              </div>

            )}

          </div>

        </section>


        {/* PROVIDERS */}

        <section
          id="providers"
          className="crd-content-section"
        >

          <div className="crd-section-heading-row">

            <div>

              <div className="crd-section-label">
                COMPLETE COMPARISON
              </div>

              <h2>
                Provider Assessments
              </h2>

            </div>

          </div>

          <div className="crd-provider-list">

            {Array.isArray(
              result.assessments
            ) &&
            result.assessments.length > 0 ? (

              result.assessments.map(
                (
                  assessment,
                  index
                ) =>
                  renderProviderAssessment(
                    assessment,
                    index,
                    "assessment"
                  )
              )

            ) : (

              <div className="crd-empty-provider">
                No provider assessments
                available.
              </div>

            )}

          </div>

        </section>


        {/* DISCLAIMER */}

        <section className="crd-disclaimer-card">

          <div className="crd-disclaimer-icon">
            !
          </div>

          <div>

            <h3>
              Disclaimer
            </h3>

            <p>
              {result.disclaimer ||
                "No disclaimer available."}
            </p>

          </div>

        </section>

      </main>

    </div>
  );
}