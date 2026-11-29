package services

import (
	"fmt"
	"math"

	"cloudops-studio/models"
)

type SimulationCandidate struct {
	Action                     string  `json:"action"`
	TargetReplicas             int     `json:"target_replicas"`
	CurrentReplicas            int     `json:"current_replicas"`
	ProjectedReplicas          int     `json:"projected_replicas"`
	CurrentCPU                 float64 `json:"current_cpu"`
	ProjectedCPU               float64 `json:"projected_cpu"`
	CurrentMemory              float64 `json:"current_memory"`
	ProjectedMemory            float64 `json:"projected_memory"`
	ForecastUsed               bool    `json:"forecast_used"`
	ForecastPeakCPU            float64 `json:"forecast_peak_cpu"`
	ForecastPeakMemory         float64 `json:"forecast_peak_memory"`
	ForecastProjectedCPU       float64 `json:"forecast_projected_cpu"`
	ForecastProjectedMemory    float64 `json:"forecast_projected_memory"`
	ForecastHorizon            int     `json:"forecast_horizon"`
	EstimatedCPUImprovement    float64 `json:"estimated_cpu_improvement"`
	EstimatedMemoryImprovement float64 `json:"estimated_memory_improvement"`
	RiskScore                  float64 `json:"risk_score"`
	Feasible                   bool    `json:"feasible"`
}

type SimulationCandidateSet struct {
	Source          string                `json:"source"`
	ResourceID      string                `json:"resource_id"`
	CurrentReplicas int                   `json:"current_replicas"`
	Candidates      []SimulationCandidate `json:"candidates"`
}

func EvaluateSimulationCandidates(
	twin models.DigitalTwin,
	maxScaleUp int,
	maxScaleDown int,
) (SimulationCandidateSet, error) {

	if len(twin.Resources) == 0 {
		return SimulationCandidateSet{}, fmt.Errorf(
			"digital twin contains no resources",
		)
	}

	resource := twin.Resources[0]

	currentReplicas := resource.Replicas

	if currentReplicas < minReplicaCount {
		currentReplicas = minReplicaCount
	}

	if maxScaleUp < 0 {
		maxScaleUp = 0
	}

	if maxScaleDown < 0 {
		maxScaleDown = 0
	}

	if maxScaleUp > maxReplicaCount {
		maxScaleUp = maxReplicaCount
	}

	if maxScaleDown > maxReplicaCount {
		maxScaleDown = maxReplicaCount
	}

	targets := make([]int, 0)

	targets = append(
		targets,
		currentReplicas,
	)

	for step := 1; step <= maxScaleUp; step++ {
		target := currentReplicas + step

		if target > maxReplicaCount {
			break
		}

		targets = append(
			targets,
			target,
		)
	}

	for step := 1; step <= maxScaleDown; step++ {
		target := currentReplicas - step

		if target < minReplicaCount {
			break
		}

		targets = append(
			targets,
			target,
		)
	}

	candidates := make(
		[]SimulationCandidate,
		0,
		len(targets),
	)

	for _, target := range targets {

		candidate, err :=
			evaluateSimulationCandidate(
				twin,
				resource,
				currentReplicas,
				target,
			)

		if err != nil {
			return SimulationCandidateSet{}, err
		}

		candidates = append(
			candidates,
			candidate,
		)
	}

	return SimulationCandidateSet{
		Source:          string(resource.Source),
		ResourceID:      resource.ResourceID,
		CurrentReplicas: currentReplicas,
		Candidates:      candidates,
	}, nil
}

func evaluateSimulationCandidate(
	twin models.DigitalTwin,
	resource models.TwinResource,
	currentReplicas int,
	targetReplicas int,
) (SimulationCandidate, error) {

	action := "keep"

	switch {
	case targetReplicas > currentReplicas:
		action = "scale_up"

	case targetReplicas < currentReplicas:
		action = "scale_down"
	}

	if action == "keep" {
		return evaluateKeepCandidate(
			resource,
			currentReplicas,
		)
	}

	request := models.SimulationRequest{
		Source:          string(resource.Source),
		ResourceID:      resource.ResourceID,
		Action:          action,
		TargetReplicas:  targetReplicas,
		ForecastHorizon: defaultForecastHorizon,
		ForecastHistory: defaultForecastHistory,
	}

	result, err :=
		SimulateDigitalTwin(
			twin,
			request,
		)

	if err != nil {
		return SimulationCandidate{}, err
	}

	return simulationResultToCandidate(
		result,
		targetReplicas,
	), nil
}

func evaluateKeepCandidate(
	resource models.TwinResource,
	currentReplicas int,
) (SimulationCandidate, error) {

	result := models.SimulationResult{
		Source:            string(resource.Source),
		ResourceID:        resource.ResourceID,
		Action:            "keep",
		CurrentCPU:        resource.CPUUtilizationPercent,
		ProjectedCPU:      resource.CPUUtilizationPercent,
		CurrentMemory:     resource.MemoryUtilizationPercent,
		ProjectedMemory:   resource.MemoryUtilizationPercent,
		CurrentReplicas:   currentReplicas,
		ProjectedReplicas: currentReplicas,
		Feasible:          resource.Status == "healthy",
		Message:           "keep simulation completed",
	}

	request := models.SimulationRequest{
		Source:          string(resource.Source),
		ResourceID:      resource.ResourceID,
		Action:          "scale_up",
		TargetReplicas:  currentReplicas + 1,
		ForecastHorizon: defaultForecastHorizon,
		ForecastHistory: defaultForecastHistory,
	}

	forecast, err :=
		generateSimulationForecast(
			request,
			resource,
		)

	if err == nil {
		applyForecastToResult(
			&result,
			forecast,
		)

		if result.ForecastUsed {
			result.ProjectedCPU =
				result.ForecastPeakCPU

			result.ProjectedMemory =
				result.ForecastPeakMemory
		}

		result.RiskScore =
			calculateSimulationRisk(result)

		result.Feasible =
			isSimulationFeasible(result)
	}

	return simulationResultToCandidate(
		result,
		currentReplicas,
	), nil
}

func simulationResultToCandidate(
	result models.SimulationResult,
	targetReplicas int,
) SimulationCandidate {

	return SimulationCandidate{
		Action:                     result.Action,
		TargetReplicas:             targetReplicas,
		CurrentReplicas:            result.CurrentReplicas,
		ProjectedReplicas:          result.ProjectedReplicas,
		CurrentCPU:                 result.CurrentCPU,
		ProjectedCPU:               result.ProjectedCPU,
		CurrentMemory:              result.CurrentMemory,
		ProjectedMemory:            result.ProjectedMemory,
		ForecastUsed:               result.ForecastUsed,
		ForecastPeakCPU:            result.ForecastPeakCPU,
		ForecastPeakMemory:         result.ForecastPeakMemory,
		ForecastProjectedCPU:       result.ForecastProjectedCPU,
		ForecastProjectedMemory:    result.ForecastProjectedMemory,
		ForecastHorizon:            result.ForecastHorizon,
		EstimatedCPUImprovement:    result.EstimatedCPUImprovement,
		EstimatedMemoryImprovement: result.EstimatedMemoryImprovement,
		RiskScore:                  result.RiskScore,
		Feasible:                   result.Feasible,
	}
}

func calculateCandidateEfficiency(
	currentReplicas int,
	targetReplicas int,
	projectedCPU float64,
	projectedMemory float64,
	riskScore float64,
) float64 {

	if targetReplicas <= 0 {
		return math.Inf(1)
	}

	resourceLoad :=
		projectedCPU + projectedMemory

	replicaPenalty :=
		math.Abs(
			float64(targetReplicas - currentReplicas),
		)

	return resourceLoad +
		riskScore +
		replicaPenalty
}
