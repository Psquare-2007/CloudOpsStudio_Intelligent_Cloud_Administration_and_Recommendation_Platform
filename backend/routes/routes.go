package routes

import (
	"github.com/gin-gonic/gin"

	"cloudops-studio/handlers"
	"cloudops-studio/services"
)

func SetupRoutes(
	router *gin.Engine,
	telemetryManager *services.TelemetryManager,
	dockerManager *services.DockerManager,
	kubernetesManager *services.KubernetesManager,
	awsManager *services.AWSManager,
) {
	api := router.Group("/api")

	monitoringHandler := handlers.NewMonitoringHandler(
		telemetryManager,
	)

	dockerHandler := handlers.NewDockerHandler(
		dockerManager,
	)

	kubernetesHandler := handlers.NewKubernetesHandler(
		kubernetesManager,
	)

	awsHandler := handlers.NewAWSHandler(
		awsManager,
	)

	// ---------------------------------------------------------
	// AWS EC2 and SSM
	// ---------------------------------------------------------

	api.GET(
		"/aws/ec2/instance",
		awsHandler.GetInstanceDetails,
	)

	api.POST(
		"/aws/ssm/command",
		awsHandler.ExecuteCommand,
	)

	api.POST(
		"/aws/ec2/deploy",
		awsHandler.DeployDockerContainer,
	)

	// ---------------------------------------------------------
	// Health
	// ---------------------------------------------------------

	api.GET(
		"/health",
		handlers.HealthCheck,
	)

	// ---------------------------------------------------------
	// Monitoring
	// ---------------------------------------------------------

	api.GET(
		"/monitoring/system",
		monitoringHandler.GetSystemMetrics,
	)

	api.GET(
		"/monitoring/history",
		handlers.GetTelemetryHistory,
	)

	api.GET(
		"/monitoring/normalized",
		handlers.GetNormalizedTelemetry,
	)

	api.GET(
		"/monitoring/anomalies",
		handlers.GetTelemetryAnomalies,
	)

	api.GET(
		"/monitoring/alerts",
		handlers.GetAnomalyEvents,
	)

	api.GET(
		"/monitoring/forecast",
		handlers.GetForecast,
	)

	api.GET(
		"/monitoring/forecast/evaluation",
		handlers.GetForecastEvaluation,
	)

	// ---------------------------------------------------------
	// Digital Twin
	// ---------------------------------------------------------

	api.GET(
		"/digital-twin",
		handlers.GetDigitalTwin,
	)

	api.GET(
		"/digital-twin/simulate",
		handlers.SimulateDigitalTwin,
	)

	// ---------------------------------------------------------
	// Kubernetes Digital Twin
	// ---------------------------------------------------------

	api.GET(
		"/digital-twin/kubernetes",
		handlers.GetKubernetesDigitalTwin(
			kubernetesManager,
			telemetryManager,
		),
	)

	api.GET(
		"/digital-twin/kubernetes/simulate",
		handlers.SimulateKubernetesDigitalTwin(
			kubernetesManager,
			telemetryManager,
		),
	)

	api.GET(
		"/digital-twin/kubernetes/candidates",
		handlers.EvaluateKubernetesDigitalTwinCandidates(
			kubernetesManager,
			telemetryManager,
		),
	)

	api.GET(
		"/digital-twin/kubernetes/optimize",
		handlers.OptimizeKubernetesDigitalTwin(
			kubernetesManager,
			telemetryManager,
		),
	)

	// ---------------------------------------------------------
	// Kubernetes Recommendation
	// ---------------------------------------------------------

	api.GET(
		"/digital-twin/kubernetes/evaluate",
		handlers.EvaluateKubernetesRecommendation(
			kubernetesManager,
			telemetryManager,
		),
	)

	api.GET(
		"/digital-twin/kubernetes/validate",
		handlers.ValidateKubernetesRecommendation(
			kubernetesManager,
		),
	)

	api.POST(
		"/digital-twin/kubernetes/apply",
		handlers.ApplyKubernetesRecommendation(
			kubernetesManager,
		),
	)

	// ---------------------------------------------------------
	// Cloud Recommendations
	// ---------------------------------------------------------

	api.POST(
		"/recommendations/cloud-services",
		handlers.RecommendCloudService,
	)

	api.POST(
		"/recommendations/cloud-cost",
		handlers.CalculateCloudCost,
	)

	// ---------------------------------------------------------
	// Docker
	// ---------------------------------------------------------

	api.GET(
		"/docker/containers",
		dockerHandler.ListContainers,
	)

	api.POST(
		"/docker/containers/:id/start",
		dockerHandler.StartContainer,
	)

	api.POST(
		"/docker/containers/:id/stop",
		dockerHandler.StopContainer,
	)

	api.POST(
		"/docker/containers/:id/restart",
		dockerHandler.RestartContainer,
	)

	api.GET(
		"/docker/containers/:id",
		dockerHandler.InspectContainer,
	)

	api.GET(
		"/docker/containers/:id/logs",
		dockerHandler.LogsContainer,
	)

	api.DELETE(
		"/docker/containers/:id",
		dockerHandler.RemoveContainer,
	)

	api.GET(
		"/docker/containers/:id/stats",
		dockerHandler.ContainerStats,
	)

	api.GET(
		"/docker/images",
		dockerHandler.ListImages,
	)

	api.POST(
		"/docker/images/pull",
		dockerHandler.PullImage,
	)

	// ---------------------------------------------------------
	// Kubernetes
	// ---------------------------------------------------------

	// Pods
	api.GET(
		"/kubernetes/pods",
		kubernetesHandler.ListPods,
	)

	api.GET(
		"/kubernetes/pods/:name",
		kubernetesHandler.GetPod,
	)

	api.DELETE(
		"/kubernetes/pods",
		kubernetesHandler.DeletePod,
	)

	api.DELETE(
		"/kubernetes/pods/:name",
		kubernetesHandler.DeletePod,
	)

	api.GET(
		"/kubernetes/pods/logs",
		kubernetesHandler.GetPodLogs,
	)

	// Nodes
	api.GET(
		"/kubernetes/nodes",
		kubernetesHandler.ListNodes,
	)

	api.GET(
		"/kubernetes/nodes/:name",
		kubernetesHandler.GetNode,
	)

	// Services
	api.GET(
		"/kubernetes/services",
		kubernetesHandler.ListServices,
	)

	// Events
	api.GET(
		"/kubernetes/events",
		kubernetesHandler.ListEvents,
	)

	// Deployments
	api.GET(
		"/kubernetes/deployments",
		kubernetesHandler.ListDeployments,
	)

	api.GET(
		"/kubernetes/deployments/:name",
		kubernetesHandler.GetDeployment,
	)

	// Scale - matches existing frontend
	api.POST(
		"/kubernetes/deployments/scale",
		kubernetesHandler.ScaleDeployment,
	)

	// Legacy/path-compatible scale endpoint
	api.POST(
		"/kubernetes/deployments/:name/scale",
		kubernetesHandler.ScaleDeployment,
	)

	// Restart - matches existing frontend
	api.POST(
		"/kubernetes/deployments/restart",
		kubernetesHandler.RestartDeployment,
	)

	// Rollout status
	api.GET(
		"/kubernetes/deployments/:name/rollout/status",
		kubernetesHandler.GetRolloutStatus,
	)

	// Rollout history
	api.GET(
		"/kubernetes/deployments/:name/rollout/history",
		kubernetesHandler.GetRolloutHistory,
	)

	// Rollback
	api.POST(
		"/kubernetes/deployments/rollback",
		kubernetesHandler.RollbackDeployment,
	)

	// Deployment replica information
	api.GET(
		"/kubernetes/deployments/:name/replicas",
		kubernetesHandler.GetDeploymentReplicas,
	)
}
