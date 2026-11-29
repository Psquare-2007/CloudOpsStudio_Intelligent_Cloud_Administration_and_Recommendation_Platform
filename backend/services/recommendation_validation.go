package services

import (
	"fmt"
	"strings"

	"cloudops-studio/models"
)

type KubernetesRecommendationEvaluation struct {
	Source                  string  `json:"source"`
	ResourceID              string  `json:"resource_id"`
	CurrentReplicas         int     `json:"current_replicas"`
	RecommendedReplicas     int     `json:"recommended_replicas"`
	CurrentCPU              float64 `json:"current_cpu"`
	RecommendedCPU          float64 `json:"recommended_cpu"`
	CPUImprovement          float64 `json:"cpu_improvement"`
	CurrentMemory           float64 `json:"current_memory"`
	RecommendedMemory       float64 `json:"recommended_memory"`
	MemoryImprovement       float64 `json:"memory_improvement"`
	CurrentRisk             float64 `json:"current_risk"`
	RecommendedRisk         float64 `json:"recommended_risk"`
	RiskImprovement         float64 `json:"risk_improvement"`
	ResourceChange          int     `json:"resource_change"`
	RecommendationEffective bool    `json:"recommendation_effective"`
	Reason                  string  `json:"reason"`
}

func ValidateKubernetesRecommendation(
	namespace string,
	deployment string,
	predictedCPU float64,
	predictedMemory float64,
	beforeReplicas int,
	afterReplicas int,
) (KubernetesRecommendationEvaluation, error) {

	resourceID := namespace + "/" + deployment

	if beforeReplicas < 1 {
		return KubernetesRecommendationEvaluation{},
			fmt.Errorf("before replicas must be at least 1")
	}

	if afterReplicas < 1 {
		return KubernetesRecommendationEvaluation{},
			fmt.Errorf("after replicas must be at least 1")
	}

	metrics, err := GetNormalizedTelemetry(
		NormalizedTelemetryQuery{
			Source:     string(models.MetricSourceKubernetes),
			ResourceID: "",
			Limit:      1000,
		},
	)

	if err != nil {
		return KubernetesRecommendationEvaluation{}, err
	}

	deploymentPrefix := namespace + "/" + deployment + "-"

	var deploymentMetrics []models.NormalizedMetric

	for _, metric := range metrics {

		if metric.ResourceType != models.ResourceTypePod {
			continue
		}

		if strings.HasPrefix(
			metric.ResourceID,
			deploymentPrefix,
		) {
			deploymentMetrics = append(
				deploymentMetrics,
				metric,
			)
		}
	}

	if len(deploymentMetrics) == 0 {
		return KubernetesRecommendationEvaluation{},
			fmt.Errorf(
				"no Kubernetes telemetry available for %s",
				resourceID,
			)
	}

	latestTimestamp := deploymentMetrics[0].Timestamp

	for _, metric := range deploymentMetrics {
		if metric.Timestamp.After(latestTimestamp) {
			latestTimestamp = metric.Timestamp
		}
	}

	var currentCPU float64
	var currentMemory float64
	currentCount := 0

	for _, metric := range deploymentMetrics {

		if !metric.Timestamp.Equal(latestTimestamp) {
			continue
		}

		currentCPU += metric.CPUUtilizationPercent
		currentMemory += metric.MemoryUtilizationPercent

		currentCount++
	}

	if currentCount == 0 {
		return KubernetesRecommendationEvaluation{},
			fmt.Errorf(
				"no current Kubernetes telemetry available for %s",
				resourceID,
			)
	}

	currentCPU /= float64(currentCount)
	currentMemory /= float64(currentCount)

	recommendedCPU := predictedCPU
	recommendedMemory := predictedMemory

	if recommendedCPU < 0 {
		recommendedCPU = 0
	}

	if recommendedMemory < 0 {
		recommendedMemory = 0
	}

	resourceChange := beforeReplicas - afterReplicas

	if resourceChange < 0 {
		resourceChange = -resourceChange
	}

	cpuImprovement := currentCPU - recommendedCPU
	memoryImprovement := currentMemory - recommendedMemory

	recommendedRisk :=
		calculateRecommendationRisk(
			recommendedCPU,
			recommendedMemory,
			beforeReplicas,
			afterReplicas,
		)

	currentRisk :=
		calculateRecommendationRisk(
			currentCPU,
			currentMemory,
			beforeReplicas,
			beforeReplicas,
		)

	riskImprovement := currentRisk - recommendedRisk

	effective :=
		recommendedCPU <= 90 &&
			recommendedMemory <= 90 &&
			recommendedRisk <= 100

	reason :=
		"Recommendation satisfies operational constraints."

	if !effective {
		reason =
			"Recommendation violates one or more operational constraints."
	}

	return KubernetesRecommendationEvaluation{
		Source:                  string(models.MetricSourceKubernetes),
		ResourceID:              resourceID,
		CurrentReplicas:         beforeReplicas,
		RecommendedReplicas:     afterReplicas,
		CurrentCPU:              currentCPU,
		RecommendedCPU:          recommendedCPU,
		CPUImprovement:          cpuImprovement,
		CurrentMemory:           currentMemory,
		RecommendedMemory:       recommendedMemory,
		MemoryImprovement:       memoryImprovement,
		CurrentRisk:             currentRisk,
		RecommendedRisk:         recommendedRisk,
		RiskImprovement:         riskImprovement,
		ResourceChange:          resourceChange,
		RecommendationEffective: effective,
		Reason:                  reason,
	}, nil
}

func calculateRecommendationRisk(
	cpu float64,
	memory float64,
	beforeReplicas int,
	afterReplicas int,
) float64 {

	risk := 0.0

	if cpu > 80 {
		risk += (cpu - 80) * 0.5
	}

	if memory > 80 {
		risk += (memory - 80) * 0.5
	}

	change := beforeReplicas - afterReplicas

	if change < 0 {
		change = -change
	}

	risk += float64(change) * 0.25

	if afterReplicas == 1 {
		risk += 0.5
	}

	if risk > 100 {
		risk = 100
	}

	return risk
}
