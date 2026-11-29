import axios from "axios";

/* =========================================================
   AXIOS INSTANCE
========================================================= */

const api = axios.create({
  baseURL: "http://localhost:8080/api",
  timeout: 10000,
});


/* =========================================================
   RESPONSE HELPER
========================================================= */

function extractData(response) {
  const body = response?.data;

  if (
    body === null ||
    body === undefined
  ) {
    return null;
  }

  /*
   * Handles backend responses such as:
   *
   * {
   *   "success": true,
   *   "data": { ... }
   * }
   *
   * or
   *
   * {
   *   "success": true,
   *   "data": [ ... ]
   * }
   *
   * Returns only the actual payload.
   */

  if (
    typeof body === "object" &&
    body.success === true &&
    Object.prototype.hasOwnProperty.call(
      body,
      "data"
    )
  ) {
    return body.data;
  }

  return body;
}


/* =========================================================
   HEALTH
========================================================= */

export async function getHealth() {
  const response = await api.get(
    "/health"
  );

  return extractData(response);
}


/* =========================================================
   MONITORING
========================================================= */

export async function getSystemMetrics() {
  const response = await api.get(
    "/monitoring/system"
  );

  return extractData(response);
}


export async function getTelemetryHistory() {
  const response = await api.get(
    "/monitoring/history"
  );

  return extractData(response);
}


export async function getMonitoringData(
  params = {}
) {
  const response = await api.get(
    "/monitoring/normalized",
    {
      params,
    }
  );

  return extractData(response);
}


export async function getAnomalies() {
  const response = await api.get(
    "/monitoring/anomalies"
  );

  return extractData(response);
}


export async function getAlerts() {
  const response = await api.get(
    "/monitoring/alerts"
  );

  return extractData(response);
}


/* =========================================================
   FORECAST
========================================================= */

export async function getForecast({
  source,
  resourceId,
  metric,
  horizon = 6,
  interval = 5,
  history = 20,
} = {}) {

  const response = await api.get(
    "/monitoring/forecast",
    {
      params: {
        source,
        resource_id: resourceId,
        metric,
        horizon,
        interval,
        history,
      },
      timeout: 30000,
    }
  );

  return extractData(response);
}


export async function getForecastEvaluation(
  params = {}
) {

  const response = await api.get(
    "/monitoring/forecast/evaluation",
    {
      params,
      timeout: 30000,
    }
  );

  return extractData(response);
}


/* =========================================================
   KUBERNETES
========================================================= */

export async function getNodes() {
  const response = await api.get(
    "/kubernetes/nodes"
  );

  return extractData(response);
}


export async function getPods(
  namespace = "default"
) {

  const response = await api.get(
    "/kubernetes/pods",
    {
      params: {
        namespace,
      },
    }
  );

  return extractData(response);
}


export async function getDeployments(
  namespace = "default"
) {

  const response = await api.get(
    "/kubernetes/deployments",
    {
      params: {
        namespace,
      },
    }
  );

  return extractData(response);
}


export async function getDeployment(
  name,
  namespace = "default"
) {

  const response = await api.get(
    `/kubernetes/deployments/${name}`,
    {
      params: {
        namespace,
      },
    }
  );

  return extractData(response);
}


export async function scaleDeployment({
  name,
  namespace = "default",
  replicas,
} = {}) {

  const response = await api.post(
    `/kubernetes/deployments/${name}/scale`,
    null,
    {
      params: {
        namespace,
        replicas,
      },
      timeout: 30000,
    }
  );

  return extractData(response);
}


/* =========================================================
   DOCKER
========================================================= */

export async function getDockerContainers() {

  const response = await api.get(
    "/docker/containers"
  );

  return extractData(response);
}


export async function startDockerContainer(
  id
) {

  const response = await api.post(
    `/docker/containers/${id}/start`
  );

  return extractData(response);
}


export async function stopDockerContainer(
  id
) {

  const response = await api.post(
    `/docker/containers/${id}/stop`
  );

  return extractData(response);
}


export async function restartDockerContainer(
  id
) {

  const response = await api.post(
    `/docker/containers/${id}/restart`
  );

  return extractData(response);
}


export async function inspectDockerContainer(
  id
) {

  const response = await api.get(
    `/docker/containers/${id}`
  );

  return extractData(response);
}


/* =========================================================
   DIGITAL TWIN
========================================================= */

export async function getDigitalTwin() {

  const response = await api.get(
    "/digital-twin",
    {
      timeout: 30000,
    }
  );

  return extractData(response);
}


export async function simulateDigitalTwin(
  params = {}
) {

  const response = await api.get(
    "/digital-twin/simulate",
    {
      params,
      timeout: 30000,
    }
  );

  return extractData(response);
}


/* =========================================================
   KUBERNETES DIGITAL TWIN
========================================================= */

export async function getKubernetesDigitalTwin({
  namespace = "default",
  deployment = "cloudops-demo",
  signal,
} = {}) {

  const response = await api.get(
    "/digital-twin/kubernetes",
    {
      params: {
        namespace,
        deployment,
      },

      timeout: 30000,

      signal,
    }
  );

  return extractData(response);
}


/* =========================================================
   KUBERNETES DIGITAL TWIN SIMULATION
========================================================= */

export async function simulateKubernetesDigitalTwin({
  namespace = "default",
  deployment = "cloudops-demo",
  action = "keep",
  targetReplicas,
  signal,
} = {}) {

  const params = {
    namespace,
    deployment,
    action,
  };

  if (
    targetReplicas !== undefined &&
    targetReplicas !== null
  ) {
    params.target_replicas =
      Number(targetReplicas);
  }

  console.log(
    "[API] Digital Twin Simulation Request:",
    params
  );

  const response = await api.get(
    "/digital-twin/kubernetes/simulate",
    {
      params,
      timeout: 30000,
      signal,
    }
  );

  const data = extractData(response);

  console.log(
    "[API] Digital Twin Simulation Response:",
    data
  );

  return data;
}


/* =========================================================
   KUBERNETES DIGITAL TWIN CANDIDATES
========================================================= */

export async function getKubernetesCandidates({
  namespace = "default",
  deployment = "cloudops-demo",
  signal,
} = {}) {

  const response = await api.get(
    "/digital-twin/kubernetes/candidates",
    {
      params: {
        namespace,
        deployment,
      },

      timeout: 30000,

      signal,
    }
  );

  return extractData(response);
}


/* =========================================================
   KUBERNETES DIGITAL TWIN OPTIMIZATION
========================================================= */

export async function optimizeKubernetesDigitalTwin({
  namespace = "default",
  deployment = "cloudops-demo",
  signal,
} = {}) {

  const response = await api.get(
    "/digital-twin/kubernetes/optimize",
    {
      params: {
        namespace,
        deployment,
      },

      timeout: 30000,

      signal,
    }
  );

  return extractData(response);
}


/* =========================================================
   KUBERNETES RECOMMENDATION EVALUATION
========================================================= */

export async function evaluateKubernetesRecommendation(
  params = {}
) {

  const response = await api.get(
    "/digital-twin/kubernetes/evaluate",
    {
      params,
      timeout: 30000,
    }
  );

  return extractData(response);
}


export async function validateKubernetesRecommendation(
  params = {}
) {

  const response = await api.get(
    "/digital-twin/kubernetes/validate",
    {
      params,
      timeout: 30000,
    }
  );

  return extractData(response);
}


export async function applyKubernetesRecommendation(
  request = {}
) {

  const response = await api.post(
    "/digital-twin/kubernetes/apply",
    request,
    {
      timeout: 30000,
    }
  );

  return extractData(response);
}


/* =========================================================
   CLOUD SERVICE RECOMMENDATION
========================================================= */

export async function recommendCloudService(request) {
  const response = await api.post(
    "/recommendations/cloud-services",
    request
  );

  return extractData(response);
}


/* =========================================================
   CLOUD COST RECOMMENDATION
========================================================= */

export async function calculateCloudCost(
  request
) {

  const response = await api.post(
    "/recommendations/cloud-cost",
    request,
    {
      timeout: 30000,
    }
  );

  return extractData(response);
}


/* =========================================================
   DEFAULT API EXPORT
========================================================= */

export default api;