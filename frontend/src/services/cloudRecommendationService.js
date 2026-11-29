import axios from "axios";

const RECOMMENDATION_API =
  "http://localhost:8080/api/recommendations/cloud-services";


/*
|--------------------------------------------------------------------------
| Detect workload type
|--------------------------------------------------------------------------
*/

const detectWorkload = (resource) => {
  const values = Object.values(resource || {})
    .map((value) => String(value).toLowerCase())
    .join(" ");

  if (
    values.includes("kubernetes") ||
    values.includes("k8s") ||
    values.includes("pod") ||
    values.includes("deployment")
  ) {
    return "kubernetes";
  }

  if (
    values.includes("docker") ||
    values.includes("container")
  ) {
    return "docker";
  }

  return "system";
};


/*
|--------------------------------------------------------------------------
| Group all resources
|--------------------------------------------------------------------------
*/

export const groupResourcesByWorkload = (resources = []) => {
  const groups = {};

  if (!Array.isArray(resources)) {
    console.error("Resources is not an array:", resources);
    return groups;
  }

  resources.forEach((resource) => {
    const workload = detectWorkload(resource);

    if (!groups[workload]) {
      groups[workload] = [];
    }

    groups[workload].push(resource);
  });

  console.log("Grouped Resources:", groups);

  return groups;
};


/*
|--------------------------------------------------------------------------
| Send ONE workload recommendation request
|--------------------------------------------------------------------------
*/

export const getCloudRecommendation = async (
  workload,
  resources = []
) => {
  try {
    /*
     * IMPORTANT:
     * Backend expects workload as a STRING.
     */

    const payload = {
      workload: String(workload),
    };

    console.log(
      "Sending Cloud Recommendation Request:",
      payload
    );

    const response = await axios.post(
      RECOMMENDATION_API,
      payload
    );

    console.log(
      "Cloud Recommendation Service Response:",
      response.data
    );

    return {
      success: true,
      workload: String(workload),
      resources,
      data: response.data,
    };
  } catch (error) {
    console.error(
      `Cloud recommendation failed for ${workload}:`,
      error.response?.data || error.message
    );

    return {
      success: false,
      workload: String(workload),
      resources,
      error:
        error.response?.data?.message ||
        error.response?.data ||
        error.message ||
        "Cloud recommendation request failed",
    };
  }
};


/*
|--------------------------------------------------------------------------
| MAIN FUNCTION
|--------------------------------------------------------------------------
|
| Takes all monitoring resources.
|
| 18 resources
|      ↓
| Groups them
|      ↓
| system
| docker
| kubernetes
|      ↓
| Sends ONE request per workload
|
*/

export const getGroupedCloudRecommendations = async (
  resources = []
) => {
  try {
    console.log(
      "Received resources for recommendation:",
      resources
    );

    if (!Array.isArray(resources)) {
      throw new Error(
        "Invalid resources. Expected an array."
      );
    }

    /*
     * STEP 1
     * Group resources
     */

    const groupedResources =
      groupResourcesByWorkload(resources);

    console.log(
      "Grouped Resources:",
      groupedResources
    );

    /*
     * STEP 2
     * Get workload names
     */

    const workloads =
      Object.keys(groupedResources);

    console.log(
      "Detected workloads:",
      workloads
    );

    if (workloads.length === 0) {
      return {
        success: false,
        message:
          "No infrastructure resources available",
        results: [],
      };
    }

    /*
     * STEP 3
     * Send each workload separately
     */

    const results = await Promise.all(
      workloads.map(async (workload) => {

        const workloadResources =
          groupedResources[workload];

        console.log(
          `Requesting recommendation for: ${workload}`
        );

        const result =
          await getCloudRecommendation(
            workload,
            workloadResources
          );

        return {
          workload,
          resourceCount:
            workloadResources.length,
          recommendation: result,
        };
      })
    );

    console.log(
      "ALL CLOUD RECOMMENDATION RESULTS:",
      results
    );

    return {
      success: true,
      groupedResources,
      results,
    };

  } catch (error) {

    console.error(
      "Grouped cloud recommendation error:",
      error
    );

    return {
      success: false,
      error: error.message,
      results: [],
    };
  }
};