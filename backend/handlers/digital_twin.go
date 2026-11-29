package handlers

import (
	"net/http"
	"strconv"

	"cloudops-studio/models"
	"cloudops-studio/services"
	"cloudops-studio/utils"

	"github.com/gin-gonic/gin"
)

func GetDigitalTwin(c *gin.Context) {
	source := c.Query("source")
	resourceID := c.Query("resource_id")

	if source == "" {
		source = string(models.MetricSourceLocal)
	}

	if resourceID == "" {
		resourceID = "local-host"
	}

	twin, err := services.BuildDigitalTwin(
		source,
		resourceID,
	)

	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			err.Error(),
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		twin,
	)
}

func SimulateDigitalTwin(c *gin.Context) {
	source := c.Query("source")
	resourceID := c.Query("resource_id")
	action := c.Query("action")

	if source == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"source is required",
		)
		return
	}

	if resourceID == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"resource_id is required",
		)
		return
	}

	if action == "" {
		action = "keep"
	}

	targetReplicas := 0

	if value := c.Query("target_replicas"); value != "" {
		parsed, err := strconv.Atoi(value)

		if err != nil {
			utils.Error(
				c,
				http.StatusBadRequest,
				"invalid target_replicas",
			)
			return
		}

		targetReplicas = parsed
	}

	twin, err := services.BuildDigitalTwin(
		source,
		resourceID,
	)

	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			err.Error(),
		)
		return
	}

	request := models.SimulationRequest{
		Source:         source,
		ResourceID:     resourceID,
		Action:         action,
		TargetReplicas: targetReplicas,
	}

	result, err := services.SimulateDigitalTwin(
		twin,
		request,
	)

	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			err.Error(),
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		result,
	)
}

func GetKubernetesDigitalTwin(
	kubernetesManager *services.KubernetesManager,
	telemetryManager *services.TelemetryManager,
) gin.HandlerFunc {
	return func(c *gin.Context) {

		namespace := c.Query("namespace")
		deployment := c.Query("deployment")

		if namespace == "" {
			namespace = "default"
		}

		if deployment == "" {
			deployment = "cloudops-demo"
		}

		twin, err := services.BuildKubernetesDigitalTwin(
			kubernetesManager,
			telemetryManager,
			namespace,
			deployment,
		)

		if err != nil {
			utils.Error(
				c,
				http.StatusInternalServerError,
				err.Error(),
			)
			return
		}

		utils.Success(
			c,
			http.StatusOK,
			twin,
		)
	}
}

func SimulateKubernetesDigitalTwin(
	kubernetesManager *services.KubernetesManager,
	telemetryManager *services.TelemetryManager,
) gin.HandlerFunc {
	return func(c *gin.Context) {

		namespace := c.Query("namespace")
		deployment := c.Query("deployment")

		if namespace == "" {
			namespace = "default"
		}

		if deployment == "" {
			deployment = "cloudops-demo"
		}

		targetReplicas := 0

		if value := c.Query("target_replicas"); value != "" {
			parsed, err := strconv.Atoi(value)

			if err != nil {
				utils.Error(
					c,
					http.StatusBadRequest,
					"invalid target_replicas",
				)
				return
			}

			targetReplicas = parsed
		}

		resourceID := namespace + "/" + deployment

		twin, err := services.BuildKubernetesDigitalTwin(
			kubernetesManager,
			telemetryManager,
			namespace,
			deployment,
		)

		if err != nil {
			utils.Error(
				c,
				http.StatusInternalServerError,
				err.Error(),
			)
			return
		}

		action := "scale_up"

		currentReplicas := 0

		if len(twin.Resources) > 0 {
			currentReplicas = twin.Resources[0].Replicas
		}

		if targetReplicas < currentReplicas {
			action = "scale_down"
		} else if targetReplicas > currentReplicas {
			action = "scale_up"
		} else {
			utils.Error(
				c,
				http.StatusBadRequest,
				"target replicas must be different from current replicas",
			)
			return
		}

		request := models.SimulationRequest{
			Source:         string(models.MetricSourceKubernetes),
			ResourceID:     resourceID,
			Action:         action,
			TargetReplicas: targetReplicas,
		}

		result, err := services.SimulateDigitalTwin(
			twin,
			request,
		)

		if err != nil {
			utils.Error(
				c,
				http.StatusInternalServerError,
				err.Error(),
			)
			return
		}

		utils.Success(
			c,
			http.StatusOK,
			result,
		)
	}
}

func GetKubernetesSimulationCandidates(
	kubernetesManager *services.KubernetesManager,
	telemetryManager *services.TelemetryManager,
) gin.HandlerFunc {
	return func(c *gin.Context) {

		namespace := c.Query("namespace")
		deployment := c.Query("deployment")

		if namespace == "" {
			namespace = "default"
		}

		if deployment == "" {
			deployment = "cloudops-demo"
		}

		maxScaleUp := 2
		maxScaleDown := 2

		if value := c.Query("max_scale_up"); value != "" {
			parsed, err := strconv.Atoi(value)

			if err != nil || parsed < 0 {
				utils.Error(
					c,
					http.StatusBadRequest,
					"invalid max_scale_up",
				)
				return
			}

			maxScaleUp = parsed
		}

		if value := c.Query("max_scale_down"); value != "" {
			parsed, err := strconv.Atoi(value)

			if err != nil || parsed < 0 {
				utils.Error(
					c,
					http.StatusBadRequest,
					"invalid max_scale_down",
				)
				return
			}

			maxScaleDown = parsed
		}

		twin, err := services.BuildKubernetesDigitalTwin(
			kubernetesManager,
			telemetryManager,
			namespace,
			deployment,
		)

		if err != nil {
			utils.Error(
				c,
				http.StatusInternalServerError,
				err.Error(),
			)
			return
		}

		candidates, err := services.EvaluateSimulationCandidates(
			twin,
			maxScaleUp,
			maxScaleDown,
		)

		if err != nil {
			utils.Error(
				c,
				http.StatusInternalServerError,
				err.Error(),
			)
			return
		}

		utils.Success(
			c,
			http.StatusOK,
			candidates,
		)
	}
}

func OptimizeKubernetesDigitalTwin(
	kubernetesManager *services.KubernetesManager,
	telemetryManager *services.TelemetryManager,
) gin.HandlerFunc {
	return func(c *gin.Context) {

		namespace := c.Query("namespace")
		deployment := c.Query("deployment")

		if namespace == "" {
			namespace = "default"
		}

		if deployment == "" {
			deployment = "cloudops-demo"
		}

		maxScaleUp := 2
		maxScaleDown := 2

		if value := c.Query("max_scale_up"); value != "" {
			parsed, err := strconv.Atoi(value)

			if err != nil || parsed < 0 {
				utils.Error(
					c,
					http.StatusBadRequest,
					"invalid max_scale_up",
				)
				return
			}

			maxScaleUp = parsed
		}

		if value := c.Query("max_scale_down"); value != "" {
			parsed, err := strconv.Atoi(value)

			if err != nil || parsed < 0 {
				utils.Error(
					c,
					http.StatusBadRequest,
					"invalid max_scale_down",
				)
				return
			}

			maxScaleDown = parsed
		}

		twin, err := services.BuildKubernetesDigitalTwin(
			kubernetesManager,
			telemetryManager,
			namespace,
			deployment,
		)

		if err != nil {
			utils.Error(
				c,
				http.StatusInternalServerError,
				err.Error(),
			)
			return
		}

		candidates, err := services.EvaluateSimulationCandidates(
			twin,
			maxScaleUp,
			maxScaleDown,
		)

		if err != nil {
			utils.Error(
				c,
				http.StatusInternalServerError,
				err.Error(),
			)
			return
		}

		preferences := models.OptimizationPreferences{
			Performance: 0.25,
			Resource:    0.25,
			Risk:        0.25,
			Change:      0.25,
		}

		if value := c.Query("performance_preference"); value != "" {
			parsed, err := strconv.ParseFloat(value, 64)

			if err != nil || parsed < 0 {
				utils.Error(
					c,
					http.StatusBadRequest,
					"invalid performance_preference",
				)
				return
			}

			preferences.Performance = parsed
		}

		if value := c.Query("resource_preference"); value != "" {
			parsed, err := strconv.ParseFloat(value, 64)

			if err != nil || parsed < 0 {
				utils.Error(
					c,
					http.StatusBadRequest,
					"invalid resource_preference",
				)
				return
			}

			preferences.Resource = parsed
		}

		if value := c.Query("risk_preference"); value != "" {
			parsed, err := strconv.ParseFloat(value, 64)

			if err != nil || parsed < 0 {
				utils.Error(
					c,
					http.StatusBadRequest,
					"invalid risk_preference",
				)
				return
			}

			preferences.Risk = parsed
		}

		if value := c.Query("change_preference"); value != "" {
			parsed, err := strconv.ParseFloat(value, 64)

			if err != nil || parsed < 0 {
				utils.Error(
					c,
					http.StatusBadRequest,
					"invalid change_preference",
				)
				return
			}

			preferences.Change = parsed
		}

		result, err := services.OptimizePareto(
			candidates,
			preferences,
		)

		if err != nil {
			utils.Error(
				c,
				http.StatusInternalServerError,
				err.Error(),
			)
			return
		}

		utils.Success(
			c,
			http.StatusOK,
			result,
		)
	}
}

func EvaluateKubernetesDigitalTwinCandidates(
	kubernetesManager *services.KubernetesManager,
	telemetryManager *services.TelemetryManager,
) gin.HandlerFunc {
	return GetKubernetesSimulationCandidates(
		kubernetesManager,
		telemetryManager,
	)
}

func EvaluateKubernetesRecommendation(
	manager *services.KubernetesManager,
	telemetryManager *services.TelemetryManager,
) gin.HandlerFunc {

	return func(c *gin.Context) {

		namespace := c.Query("namespace")
		deployment := c.Query("deployment")

		if namespace == "" {
			utils.Error(
				c,
				http.StatusBadRequest,
				"namespace is required",
			)
			return
		}

		if deployment == "" {
			utils.Error(
				c,
				http.StatusBadRequest,
				"deployment is required",
			)
			return
		}

		maxScaleUp := 2
		maxScaleDown := 2

		if value := c.Query("max_scale_up"); value != "" {
			parsed, err := strconv.Atoi(value)

			if err != nil || parsed < 0 {
				utils.Error(
					c,
					http.StatusBadRequest,
					"invalid max_scale_up",
				)
				return
			}

			maxScaleUp = parsed
		}

		if value := c.Query("max_scale_down"); value != "" {
			parsed, err := strconv.Atoi(value)

			if err != nil || parsed < 0 {
				utils.Error(
					c,
					http.StatusBadRequest,
					"invalid max_scale_down",
				)
				return
			}

			maxScaleDown = parsed
		}

		twin, err := services.BuildKubernetesDigitalTwin(
			manager,
			telemetryManager,
			namespace,
			deployment,
		)

		if err != nil {
			utils.Error(
				c,
				http.StatusInternalServerError,
				err.Error(),
			)
			return
		}

		candidates, err := services.EvaluateSimulationCandidates(
			twin,
			maxScaleUp,
			maxScaleDown,
		)

		if err != nil {
			utils.Error(
				c,
				http.StatusInternalServerError,
				err.Error(),
			)
			return
		}

		preferences := models.OptimizationPreferences{
			Performance: 1,
			Resource:    1,
			Risk:        1,
			Change:      1,
		}

		if value := c.Query("performance_preference"); value != "" {
			parsed, err := strconv.ParseFloat(value, 64)

			if err != nil || parsed < 0 {
				utils.Error(
					c,
					http.StatusBadRequest,
					"invalid performance_preference",
				)
				return
			}

			preferences.Performance = parsed
		}

		if value := c.Query("resource_preference"); value != "" {
			parsed, err := strconv.ParseFloat(value, 64)

			if err != nil || parsed < 0 {
				utils.Error(
					c,
					http.StatusBadRequest,
					"invalid resource_preference",
				)
				return
			}

			preferences.Resource = parsed
		}

		if value := c.Query("risk_preference"); value != "" {
			parsed, err := strconv.ParseFloat(value, 64)

			if err != nil || parsed < 0 {
				utils.Error(
					c,
					http.StatusBadRequest,
					"invalid risk_preference",
				)
				return
			}

			preferences.Risk = parsed
		}

		if value := c.Query("change_preference"); value != "" {
			parsed, err := strconv.ParseFloat(value, 64)

			if err != nil || parsed < 0 {
				utils.Error(
					c,
					http.StatusBadRequest,
					"invalid change_preference",
				)
				return
			}

			preferences.Change = parsed
		}

		optimization, err := services.OptimizePareto(
			candidates,
			preferences,
		)

		if err != nil {
			utils.Error(
				c,
				http.StatusInternalServerError,
				err.Error(),
			)
			return
		}

		evaluation, err := services.EvaluateRecommendation(
			candidates,
			optimization,
		)

		if err != nil {
			utils.Error(
				c,
				http.StatusInternalServerError,
				err.Error(),
			)
			return
		}

		utils.Success(
			c,
			http.StatusOK,
			evaluation,
		)
	}
}

func ValidateKubernetesRecommendation(
	manager *services.KubernetesManager,
) gin.HandlerFunc {

	return func(c *gin.Context) {

		_ = manager

		namespace := c.Query("namespace")
		deployment := c.Query("deployment")

		if namespace == "" {
			utils.Error(
				c,
				http.StatusBadRequest,
				"namespace is required",
			)
			return
		}

		if deployment == "" {
			utils.Error(
				c,
				http.StatusBadRequest,
				"deployment is required",
			)
			return
		}

		predictedCPU, err := strconv.ParseFloat(
			c.Query("predicted_cpu"),
			64,
		)

		if err != nil || predictedCPU < 0 {
			utils.Error(
				c,
				http.StatusBadRequest,
				"invalid predicted_cpu",
			)
			return
		}

		predictedMemory, err := strconv.ParseFloat(
			c.Query("predicted_memory"),
			64,
		)

		if err != nil || predictedMemory < 0 {
			utils.Error(
				c,
				http.StatusBadRequest,
				"invalid predicted_memory",
			)
			return
		}

		beforeReplicas, err := strconv.Atoi(
			c.Query("before_replicas"),
		)

		if err != nil || beforeReplicas < 1 {
			utils.Error(
				c,
				http.StatusBadRequest,
				"invalid before_replicas",
			)
			return
		}

		afterReplicas, err := strconv.Atoi(
			c.Query("after_replicas"),
		)

		if err != nil || afterReplicas < 1 {
			utils.Error(
				c,
				http.StatusBadRequest,
				"invalid after_replicas",
			)
			return
		}

		evaluation, err := services.ValidateKubernetesRecommendation(
			namespace,
			deployment,
			predictedCPU,
			predictedMemory,
			beforeReplicas,
			afterReplicas,
		)

		if err != nil {
			utils.Error(
				c,
				http.StatusInternalServerError,
				err.Error(),
			)
			return
		}

		utils.Success(
			c,
			http.StatusOK,
			evaluation,
		)
	}
}

func ApplyKubernetesRecommendation(
	manager *services.KubernetesManager,
) gin.HandlerFunc {

	return func(c *gin.Context) {

		namespace := c.Query("namespace")
		deployment := c.Query("deployment")
		action := c.Query("action")

		if namespace == "" {
			namespace = "default"
		}

		if deployment == "" {
			deployment = "cloudops-demo"
		}

		if action == "" {
			utils.Error(
				c,
				http.StatusBadRequest,
				"action is required",
			)
			return
		}

		targetReplicas, err := strconv.Atoi(
			c.Query("target_replicas"),
		)

		if err != nil || targetReplicas < 1 {
			utils.Error(
				c,
				http.StatusBadRequest,
				"invalid target_replicas",
			)
			return
		}

		result, err := services.ExecuteKubernetesRecommendation(
			manager,
			namespace,
			deployment,
			action,
			targetReplicas,
		)

		if err != nil {
			utils.Error(
				c,
				http.StatusBadRequest,
				err.Error(),
			)
			return
		}

		utils.Success(
			c,
			http.StatusOK,
			result,
		)
	}
}
