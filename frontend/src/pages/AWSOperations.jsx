import React, { useState } from "react";
import "../styles/AWSOperations.css";
import {
  Activity,
  CheckCircle2,
  Cloud,
  Container,
  ExternalLink,
  Loader2,
  Play,
  RefreshCw,
  Server,
  Terminal,
  XCircle,
} from "lucide-react";
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8080/api",
  timeout: 60000,
});

function unwrapData(response) {
  const body = response?.data;

  if (
    body &&
    typeof body === "object" &&
    body.success === true &&
    Object.prototype.hasOwnProperty.call(body, "data")
  ) {
    return body.data;
  }

  return body;
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    error?.message ||
    "AWS operation failed."
  );
}

function StatusBadge({ value }) {
  const normalized = String(value || "Unknown").toLowerCase();

  let className = "admin-status-neutral";

  if (
    normalized.includes("running") ||
    normalized.includes("success") ||
    normalized.includes("connected")
  ) {
    className = "admin-status-success";
  }

  if (
    normalized.includes("pending") ||
    normalized.includes("starting")
  ) {
    className = "admin-status-warning";
  }

  if (
    normalized.includes("stopped") ||
    normalized.includes("failed") ||
    normalized.includes("error")
  ) {
    className = "admin-status-danger";
  }

  return (
    <span className={`admin-status-badge ${className}`}>
      {String(value || "Unknown")}
    </span>
  );
}

function LoadingButton({ loading, children, onClick }) {
  return (
    <button
      type="button"
      className="admin-action-button"
      onClick={onClick}
      disabled={loading}
    >
      {loading ? (
        <Loader2 size={14} className="admin-spin" />
      ) : (
        children
      )}
    </button>
  );
}

export default function AWSOperations() {
  const [instance, setInstance] = useState(null);

  const [instanceLoading, setInstanceLoading] =
    useState(false);

  const [command, setCommand] =
    useState("docker ps");

  const [commandLoading, setCommandLoading] =
    useState(false);

  const [commandResult, setCommandResult] =
    useState(null);

  const [deploymentForm, setDeploymentForm] =
    useState({
      image_name: "nginx:alpine",
      container_name: "cloudops-nginx",
      container_port: 80,
      host_port: 8080,
    });

  const [deployLoading, setDeployLoading] =
    useState(false);

  const [deploymentResult, setDeploymentResult] =
    useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadInstance = async () => {
    setInstanceLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.get(
        "/aws/ec2/instance"
      );

      const data = unwrapData(response);

      setInstance(data);

      setSuccess(
        "EC2 instance information loaded successfully."
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setInstanceLoading(false);
    }
  };

  const executeCommand = async () => {
    if (!command.trim()) {
      setError("Enter an SSM command first.");
      return;
    }

    setCommandLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.post(
        "/aws/ssm/command",
        {
          command: command.trim(),
        }
      );

      const data = unwrapData(response);

      setCommandResult(data);

      if (
        String(data?.status || "").toLowerCase() ===
        "success"
      ) {
        setSuccess("SSM command executed successfully.");
      } else {
        setSuccess("SSM command completed.");
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setCommandLoading(false);
    }
  };

  const deployContainer = async () => {
    if (!deploymentForm.image_name.trim()) {
      setError("Docker image name is required.");
      return;
    }

    if (!deploymentForm.container_name.trim()) {
      setError("Container name is required.");
      return;
    }

    if (
      Number(deploymentForm.container_port) < 1 ||
      Number(deploymentForm.container_port) > 65535
    ) {
      setError("Container port must be between 1 and 65535.");
      return;
    }

    if (
      Number(deploymentForm.host_port) < 1 ||
      Number(deploymentForm.host_port) > 65535
    ) {
      setError("Host port must be between 1 and 65535.");
      return;
    }

    setDeployLoading(true);
    setError("");
    setSuccess("");
    setDeploymentResult(null);

    try {
      const response = await api.post(
        "/aws/ec2/deploy",
        {
          image_name:
            deploymentForm.image_name.trim(),
          container_name:
            deploymentForm.container_name.trim(),
          container_port: Number(
            deploymentForm.container_port
          ),
          host_port: Number(
            deploymentForm.host_port
          ),
        }
      );

      const data = unwrapData(response);

      setDeploymentResult(data);

      setSuccess(
        "Docker container deployed successfully to EC2."
      );

      await loadInstance();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setDeployLoading(false);
    }
  };

  const applicationUrl =
    instance?.public_ip &&
    deploymentForm.host_port
      ? `http://${instance.public_ip}:${deploymentForm.host_port}`
      : "";

  return (
    <div className="admin-section-stack">
      {/* =====================================================
          AWS HEADER
      ===================================================== */}

      <section className="admin-panel">
        <div className="admin-panel-header">
          <div>
            <h2>
              <Cloud size={18} />
              AWS EC2 Control Center
            </h2>

            <p>
              Manage the connected EC2 instance through
              AWS SDK and Systems Manager.
            </p>
          </div>

          <LoadingButton
            loading={instanceLoading}
            onClick={loadInstance}
          >
            <RefreshCw size={14} />
            Refresh Instance
          </LoadingButton>
        </div>

        {error && (
          <div className="admin-message admin-message-error">
            <XCircle size={17} />
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
            >
              ×
            </button>
          </div>
        )}

        {success && (
          <div className="admin-message admin-message-success">
            <CheckCircle2 size={17} />
            <span>{success}</span>

            <button
              type="button"
              onClick={() => setSuccess("")}
            >
              ×
            </button>
          </div>
        )}

        {!instance && !instanceLoading && (
          <div className="admin-empty-state">
            <Server size={24} />
            <span>
              Click "Refresh Instance" to load the EC2
              instance.
            </span>
          </div>
        )}

        {instance && (
          <div className="admin-summary-grid">
            <div className="admin-summary-card">
  <div className="admin-summary-icon admin-cyan">
    <Server size={20} />
  </div>

  <div className="admin-summary-content">
    <span>Instance</span>
    <strong>
      {instance.instance_id}
    </strong>
  </div>
</div>

            <div className="admin-summary-card">
              <div className="admin-summary-icon admin-green">
                <Activity size={20} />
              </div>

              <div>
                <span>Status</span>
                <strong>
                  <StatusBadge value={instance.state} />
                </strong>
              </div>
            </div>

            <div className="admin-summary-card">
              <div className="admin-summary-icon admin-purple">
                <Container size={20} />
              </div>

              <div>
                <span>Instance Type</span>
                <strong>
                  {instance.instance_type}
                </strong>
              </div>
            </div>

            <div className="admin-summary-card">
              <div className="admin-summary-icon admin-orange">
                <Cloud size={20} />
              </div>

              <div>
                <span>Availability Zone</span>
                <strong>
                  {instance.availability_zone}
                </strong>
              </div>
            </div>
          </div>
        )}

        {instance && (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Value</th>
                </tr>
              </thead>

              <tbody>
                <tr>
                  <td>Name</td>
                  <td>{instance.name || "N/A"}</td>
                </tr>

                <tr>
                  <td>Instance ID</td>
                  <td>{instance.instance_id}</td>
                </tr>

                <tr>
                  <td>Instance Type</td>
                  <td>{instance.instance_type}</td>
                </tr>

                <tr>
                  <td>State</td>
                  <td>
                    <StatusBadge value={instance.state} />
                  </td>
                </tr>

                <tr>
                  <td>Public IP</td>
                  <td>{instance.public_ip || "N/A"}</td>
                </tr>

                <tr>
                  <td>Private IP</td>
                  <td>{instance.private_ip || "N/A"}</td>
                </tr>

                <tr>
                  <td>Availability Zone</td>
                  <td>
                    {instance.availability_zone || "N/A"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* =====================================================
          SSM COMMAND
      ===================================================== */}

      <section className="admin-panel">
        <div className="admin-panel-header">
          <div>
            <h2>
              <Terminal size={18} />
              AWS Systems Manager
            </h2>

            <p>
              Execute a shell command directly on the
              EC2 instance through SSM.
            </p>
          </div>
        </div>

        <div className="admin-form-grid">
          <label className="admin-field">
            <span>Command</span>

            <input
              type="text"
              value={command}
              onChange={(event) =>
                setCommand(event.target.value)
              }
              placeholder="docker ps"
            />
          </label>
        </div>

        <div className="admin-form-actions">
          <LoadingButton
            loading={commandLoading}
            onClick={executeCommand}
          >
            <Play size={14} />
            Execute Command
          </LoadingButton>
        </div>

        {commandResult && (
          <div className="admin-section-stack">
            <div className="admin-panel-header">
              <div>
                <h3>
                  Command Result
                </h3>

                <p>
                  Command ID:{" "}
                  {commandResult.command_id || "N/A"}
                </p>
              </div>

              <StatusBadge
                value={commandResult.status}
              />
            </div>

            <pre className="admin-code-view">
              {commandResult.output || "No output."}
            </pre>
          </div>
        )}
      </section>

      {/* =====================================================
          DOCKER DEPLOYMENT
      ===================================================== */}

      <section className="admin-panel">
        <div className="admin-panel-header">
          <div>
            <h2>
              <Container size={18} />
              Deploy Docker Container to EC2
            </h2>

            <p>
              Pull an image and run it on the connected
              EC2 Docker engine through SSM.
            </p>
          </div>
        </div>

        <div className="admin-form-grid">
          <label className="admin-field">
            <span>Docker Image</span>

            <input
              type="text"
              value={deploymentForm.image_name}
              onChange={(event) =>
                setDeploymentForm((previous) => ({
                  ...previous,
                  image_name: event.target.value,
                }))
              }
              placeholder="nginx:alpine"
            />
          </label>

          <label className="admin-field">
            <span>Container Name</span>

            <input
              type="text"
              value={deploymentForm.container_name}
              onChange={(event) =>
                setDeploymentForm((previous) => ({
                  ...previous,
                  container_name: event.target.value,
                }))
              }
              placeholder="cloudops-nginx"
            />
          </label>

          <label className="admin-field">
            <span>Container Port</span>

            <input
              type="number"
              min="1"
              max="65535"
              value={deploymentForm.container_port}
              onChange={(event) =>
                setDeploymentForm((previous) => ({
                  ...previous,
                  container_port:
                    event.target.value,
                }))
              }
            />
          </label>

          <label className="admin-field">
            <span>EC2 Host Port</span>

            <input
              type="number"
              min="1"
              max="65535"
              value={deploymentForm.host_port}
              onChange={(event) =>
                setDeploymentForm((previous) => ({
                  ...previous,
                  host_port:
                    event.target.value,
                }))
              }
            />
          </label>
        </div>

        <div className="admin-form-actions">
          <LoadingButton
            loading={deployLoading}
            onClick={deployContainer}
          >
            <Play size={14} />
            Deploy to EC2
          </LoadingButton>

          {applicationUrl && (
            <a
              className="admin-action-button"
              href={applicationUrl}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={14} />
              Open Application
            </a>
          )}
        </div>

        {deploymentResult && (
          <div className="admin-section-stack">
            <div className="admin-panel-header">
              <div>
                <h3>
                  Deployment Result
                </h3>

                <p>
                  Command ID:{" "}
                  {deploymentResult.command_id ||
                    "N/A"}
                </p>
              </div>

              <StatusBadge
                value={deploymentResult.status}
              />
            </div>

            <pre className="admin-code-view">
              {deploymentResult.output ||
                "Deployment completed without output."}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}