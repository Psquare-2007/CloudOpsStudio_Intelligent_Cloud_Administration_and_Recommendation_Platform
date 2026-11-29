import { useEffect, useRef, useState } from "react";
import BackButton from "../components/BackButton";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Cloud,
  Cpu,
  Database,
  Gauge,
  GitBranch,
  HeartPulse,
  Layers,
  Network,
  Radar,
  Server,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";

import "../styles/about.css";

const capabilities = [
  {
    title: "Infrastructure Monitoring",
    description:
      "Monitor Kubernetes resources, workloads, nodes, services, and infrastructure activity from one centralized workspace.",
    icon: Activity,
    color: "cyan",
  },
  {
    title: "Cloud Infrastructure",
    description:
      "Track Kubernetes and cloud resources with structured visibility across the operational environment.",
    icon: Server,
    color: "blue",
  },
  {
    title: "Telemetry Collection",
    description:
      "Collect and visualize infrastructure telemetry including CPU, memory, storage, and system performance.",
    icon: Radar,
    color: "purple",
  },
  {
    title: "AI Analysis",
    description:
      "Analyze telemetry patterns to support anomaly detection, prediction, and intelligent operational insights.",
    icon: BrainCircuit,
    color: "pink",
  },
  {
    title: "Anomaly Detection",
    description:
      "Identify abnormal infrastructure behavior and highlight workloads that require operational attention.",
    icon: AlertTriangle,
    color: "orange",
  },
  {
    title: "Forecasting",
    description:
      "Predict future resource requirements using historical telemetry patterns and utilization trends.",
    icon: TrendingUp,
    color: "green",
  },
  {
    title: "Optimization",
    description:
      "Identify resource optimization opportunities and support more efficient cloud infrastructure usage.",
    icon: Zap,
    color: "yellow",
  },
  {
    title: "Cloud Recommendations",
    description:
      "Generate actionable recommendations to support infrastructure decisions and cloud operations.",
    icon: Sparkles,
    color: "cyan",
  },
];

const workflowSteps = [
  {
    title: "Collect",
    description: "Infrastructure telemetry",
    icon: Network,
    color: "cyan",
  },
  {
    title: "Monitor",
    description: "Resource health",
    icon: HeartPulse,
    color: "green",
  },
  {
    title: "Analyze",
    description: "Patterns and anomalies",
    icon: BrainCircuit,
    color: "purple",
  },
  {
    title: "Predict",
    description: "Future requirements",
    icon: TrendingUp,
    color: "orange",
  },
  {
    title: "Optimize",
    description: "Recommended actions",
    icon: Gauge,
    color: "pink",
  },
];

function CapabilityCard({ capability }) {
  const cardRef = useRef(null);

  const handleMouseMove = (event) => {
    const card = cardRef.current;

    if (!card) return;

    const rect = card.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const rotateY = ((x / rect.width) - 0.5) * 8;
    const rotateX = ((y / rect.height) - 0.5) * -8;

    card.style.setProperty("--mouse-x", `${x}px`);
    card.style.setProperty("--mouse-y", `${y}px`);

    card.style.transform = `
      translateY(-8px)
      rotateX(${rotateX}deg)
      rotateY(${rotateY}deg)
    `;
  };

  const handleMouseLeave = () => {
    const card = cardRef.current;

    if (!card) return;

    card.style.transform =
      "translateY(0) rotateX(0deg) rotateY(0deg)";
  };

  const Icon = capability.icon;

  return (
    <article
      ref={cardRef}
      className={`about-capability-card ${capability.color}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className="capability-glow" />

      <div className="capability-top">
        <div className="capability-icon">
          <Icon size={24} strokeWidth={1.8} />
        </div>

        <ArrowRight
          size={18}
          className="capability-arrow"
        />
      </div>

      <h3>{capability.title}</h3>

      <p>{capability.description}</p>

      <div className="capability-footer">
        <span className="capability-status-dot" />

        <span>Platform Module</span>
      </div>
    </article>
  );
}

export default function About() {
  const pageRef = useRef(null);

  const [mousePosition, setMousePosition] = useState({
    x: 0,
    y: 0,
  });

  useEffect(() => {
    const handleMouseMove = (event) => {
      const page = pageRef.current;

      if (!page) return;

      const rect = page.getBoundingClientRect();

      setMousePosition({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
    };

    window.addEventListener(
      "mousemove",
      handleMouseMove
    );

    return () => {
      window.removeEventListener(
        "mousemove",
        handleMouseMove
      );
    };
  }, []);

  return (
    <main
      ref={pageRef}
      className="about-page"
      style={{
        "--cursor-x": `${mousePosition.x}px`,
        "--cursor-y": `${mousePosition.y}px`,
      }}
    >
      {/* BACKGROUND EFFECTS */}

      <div className="about-background">
        <div className="about-grid-pattern" />

        <div className="about-orb orb-one" />
        <div className="about-orb orb-two" />
        <div className="about-orb orb-three" />

        <div className="mouse-glow" />

        <div className="floating-particle particle-one" />
        <div className="floating-particle particle-two" />
        <div className="floating-particle particle-three" />
        <div className="floating-particle particle-four" />
      </div>

      {/* HEADER */}
      <BackButton/>
      <section className="about-header">
        <div className="about-header-content">
          <div className="about-eyebrow">
            <Sparkles size={15} />

            <span>ABOUT THE PLATFORM</span>
          </div>

          <h1>
            Cloud Operations,
            <span> Reimagined.</span>
          </h1>

          <p>
            CloudOps Studio is an intelligent CloudOps platform designed
            to bring infrastructure monitoring, telemetry analysis,
            anomaly detection, forecasting, optimization, and intelligent
            recommendations into one centralized operational workspace.
          </p>

          <div className="about-header-badges">
            <div className="header-badge cyan-badge">
              <Cloud size={16} />

              CloudOps Platform
            </div>

            <div className="header-badge purple-badge">
              <BrainCircuit size={16} />

              Intelligent Analysis
            </div>

            <div className="header-badge green-badge">
              <CheckCircle2 size={16} />

              Modular Architecture
            </div>
          </div>
        </div>

        <div className="about-version-card">
          <div className="version-icon">
            <Layers size={22} />
          </div>

          <div>
            <span>Current Release</span>

            <strong>Version 1.0.0</strong>
          </div>
        </div>
      </section>

      {/* HERO */}

      <section className="about-hero-card">
        <div className="hero-card-background" />

        <div className="hero-left">
          <div className="hero-icon-wrapper">
            <div className="hero-icon-pulse" />

            <BrainCircuit
              size={42}
              strokeWidth={1.6}
            />
          </div>

          <div>
            <span className="hero-label">
              INTELLIGENT CLOUD OPERATIONS
            </span>

            <h2>
              One platform.
              <br />

              <span>Complete operational visibility.</span>
            </h2>
          </div>
        </div>

        <div className="hero-right">
          <p>
            CloudOps Studio connects infrastructure monitoring and
            operational intelligence into a unified workflow, helping
            users observe system behavior, identify anomalies, analyze
            trends, and evaluate optimization opportunities.
          </p>

          <div className="hero-mini-status">
            <span className="status-pulse" />

            <span>
              Platform modules available
            </span>
          </div>
        </div>
      </section>

      {/* WORKFLOW */}

      <section className="about-workflow-section">
        <div className="section-heading">
          <div>
            <span className="section-eyebrow">
              HOW THE PLATFORM FLOWS
            </span>

            <h2>
              From infrastructure data
              <span> to intelligent action.</span>
            </h2>
          </div>

          <p>
            CloudOps Studio organizes the cloud operations workflow into
            connected stages that transform infrastructure signals into
            meaningful insights.
          </p>
        </div>

        <div className="workflow-container">
          <div className="workflow-line" />

          {workflowSteps.map(
            (
              {
                title,
                description,
                icon: Icon,
                color,
              },
              index
            ) => (
              <div
                className={`workflow-step ${color}`}
                key={title}
              >
                <div className="workflow-number">
                  0{index + 1}
                </div>

                <div className="workflow-icon">
                  <Icon
                    size={23}
                    strokeWidth={1.8}
                  />
                </div>

                <h3>{title}</h3>

                <p>{description}</p>
              </div>
            )
          )}
        </div>
      </section>

      {/* CAPABILITIES */}

      <section className="about-capabilities-section">
        <div className="section-heading capabilities-heading">
          <div>
            <span className="section-eyebrow">
              PLATFORM CAPABILITIES
            </span>

            <h2>
              Everything needed for
              <span> modern CloudOps.</span>
            </h2>
          </div>

          <p>
            Explore the core modules that form the CloudOps Studio
            operational platform.
          </p>
        </div>

        <div className="about-capabilities-grid">
          {capabilities.map((capability) => (
            <CapabilityCard
              key={capability.title}
              capability={capability}
            />
          ))}
        </div>
      </section>

      {/* PLATFORM INFORMATION */}

      <section className="about-information-grid">
        <div className="about-info-card">
          <div className="info-card-header">
            <div className="info-card-icon cyan">
              <Cloud size={22} />
            </div>

            <div>
              <span>PLATFORM INFORMATION</span>

              <h2>CloudOps Studio</h2>
            </div>
          </div>

          <div className="info-list">
            <div>
              <span>Platform</span>

              <strong>CloudOps Studio</strong>
            </div>

            <div>
              <span>Version</span>

              <strong>1.0.0</strong>
            </div>

            <div>
              <span>Primary Focus</span>

              <strong>Cloud Infrastructure Operations</strong>
            </div>

            <div>
              <span>Architecture</span>

              <strong>Modular CloudOps Platform</strong>
            </div>
          </div>
        </div>

        <div className="about-info-card objective-card">
          <div className="info-card-header">
            <div className="info-card-icon purple">
              <GitBranch size={22} />
            </div>

            <div>
              <span>PROJECT OBJECTIVE</span>

              <h2>Operational Intelligence</h2>
            </div>
          </div>

          <p className="objective-description">
            The objective of CloudOps Studio is to simplify cloud
            operations by combining infrastructure monitoring,
            telemetry analysis, anomaly detection, forecasting,
            optimization, and intelligent recommendations into one
            centralized platform.
          </p>

          <div className="objective-points">
            <div>
              <CheckCircle2 size={17} />

              Monitor cloud infrastructure
            </div>

            <div>
              <CheckCircle2 size={17} />

              Detect operational anomalies
            </div>

            <div>
              <CheckCircle2 size={17} />

              Predict resource requirements
            </div>

            <div>
              <CheckCircle2 size={17} />

              Support optimization decisions
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}

      <footer className="about-footer">
        <div className="footer-brand">
          <div className="footer-logo">
            <Cloud size={17} />
          </div>

          <span>CloudOps Studio</span>
        </div>

        <div className="footer-status">
          <span className="footer-live-dot" />

          Intelligent Cloud Operations Platform
        </div>
      </footer>
    </main>
  );
}