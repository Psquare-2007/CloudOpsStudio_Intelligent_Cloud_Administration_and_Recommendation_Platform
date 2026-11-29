package services

import (
	"fmt"
	"math"
	"strings"
	"time"

	"cloudops-studio/models"
)

const (
	minReplicaCount = 1
	maxReplicaCount = 100

	cpuWarningThreshold     = 70.0
	cpuCriticalThreshold    = 90.0
	memoryWarningThreshold  = 70.0
	memoryCriticalThreshold = 90.0

	hardUtilizationLimit = 100.0

	defaultForecastHorizon = 6
	defaultForecastHistory = 100
)

func BuildDigitalTwin(source string, resourceID string) (models.DigitalTwin, error) {
	metrics, err := GetNormalizedTelemetry(
		NormalizedTelemetryQuery{
			Limit:      20,
			Source:     source,
			ResourceID: resourceID,
		},
	)
	if err != nil {
		return models.DigitalTwin{}, fmt.Errorf(
			"failed to retrieve telemetry: %w",
			err,
		)
	}

	if len(metrics) == 0 {
		return models.DigitalTwin{}, fmt.Errorf(
			"no telemetry available",
		)
	}

	latest := metrics[0]

	resource := models.TwinResource{
		Source:                   latest.Source,
		ResourceID:               latest.ResourceID,
		ResourceType:             latest.ResourceType,
		CPUUsageCores:            latest.CPUUsageCores,
		CPUUtilizationPercent:    latest.CPUUtilizationPercent,
		MemoryUsageBytes:         latest.MemoryUsageBytes,
		MemoryUtilizationPercent: latest.MemoryUtilizationPercent,
		Replicas:                 1,
		DesiredReplicas:          1,
		AvailableReplicas:        1,
		Status:                   "healthy",
		Timestamp:                latest.Timestamp,
	}

	return models.DigitalTwin{
		ID:        fmt.Sprintf("%s:%s", source, resourceID),
		Resources: []models.TwinResource{resource},
		CreatedAt: time.Now(),
	}, nil
}

func SimulateDigitalTwin(
	twin models.DigitalTwin,
	request models.SimulationRequest,
) (models.SimulationResult, error) {
	if len(twin.Resources) == 0 {
		return models.SimulationResult{}, fmt.Errorf(
			"digital twin contains no resources",
		)
	}

	resource := twin.Resources[0]

	currentReplicas := resource.Replicas
	if currentReplicas < minReplicaCount {
		currentReplicas = minReplicaCount
	}

	if request.TargetReplicas < minReplicaCount {
		return models.SimulationResult{}, fmt.Errorf(
			"target replicas must be at least %d",
			minReplicaCount,
		)
	}

	if request.TargetReplicas > maxReplicaCount {
		return models.SimulationResult{}, fmt.Errorf(
			"target replicas cannot exceed %d",
			maxReplicaCount,
		)
	}

	if request.Source == "" {
		request.Source = string(resource.Source)
	}

	if request.ResourceID == "" {
		request.ResourceID = resource.ResourceID
	}

	if request.Source != string(resource.Source) {
		return models.SimulationResult{}, fmt.Errorf(
			"simulation source does not match digital twin resource",
		)
	}

	if request.ResourceID != resource.ResourceID {
		return models.SimulationResult{}, fmt.Errorf(
			"simulation resource ID does not match digital twin resource",
		)
	}

	action := strings.ToLower(strings.TrimSpace(request.Action))

	result := models.SimulationResult{
		Source:     request.Source,
		ResourceID: request.ResourceID,
		Action:     action,

		CurrentCPU:    clampUtilization(resource.CPUUtilizationPercent),
		CurrentMemory: clampUtilization(resource.MemoryUtilizationPercent),

		CurrentReplicas:   currentReplicas,
		ProjectedReplicas: currentReplicas,

		ProjectedCPU:    clampUtilization(resource.CPUUtilizationPercent),
		ProjectedMemory: clampUtilization(resource.MemoryUtilizationPercent),

		Feasible: true,
	}

	forecast, err := generateSimulationForecast(request, resource)
	if err == nil {
		applyForecastToResult(&result, forecast)
	}

	switch action {
	case "scale_up":
		return simulateScaleUp(resource, request, result)

	case "scale_down":
		return simulateScaleDown(resource, request, result)

	default:
		return models.SimulationResult{}, fmt.Errorf(
			"unsupported simulation action: %s",
			request.Action,
		)
	}
}

func generateSimulationForecast(
	request models.SimulationRequest,
	resource models.TwinResource,
) (models.ForecastDemand, error) {
	horizon := request.ForecastHorizon
	if horizon <= 0 {
		horizon = defaultForecastHorizon
	}

	history := request.ForecastHistory
	if history <= 0 {
		history = defaultForecastHistory
	}

	return GenerateForecastDemand(
		ForecastDemandRequest{
			Source:     string(resource.Source),
			ResourceID: resource.ResourceID,
			Interval:   10 * time.Second,
			Horizon:    horizon,
			History:    history,
		},
	)
}

func applyForecastToResult(
	result *models.SimulationResult,
	forecast models.ForecastDemand,
) {
	if len(forecast.Points) == 0 {
		return
	}

	result.ForecastUsed = true
	result.ForecastHorizon = forecast.Horizon

	peakCPU := 0.0
	peakMemory := 0.0

	for _, point := range forecast.Points {
		if point.CPUUtilizationPercent > peakCPU {
			peakCPU = point.CPUUtilizationPercent
		}

		if point.MemoryUtilizationPercent > peakMemory {
			peakMemory = point.MemoryUtilizationPercent
		}
	}

	result.ForecastPeakCPU = clampUtilization(peakCPU)
	result.ForecastPeakMemory = clampUtilization(peakMemory)

	last := forecast.Points[len(forecast.Points)-1]

	result.ForecastProjectedCPU =
		clampUtilization(last.CPUUtilizationPercent)

	result.ForecastProjectedMemory =
		clampUtilization(last.MemoryUtilizationPercent)
}

func simulateScaleUp(
	resource models.TwinResource,
	request models.SimulationRequest,
	result models.SimulationResult,
) (models.SimulationResult, error) {
	if request.TargetReplicas <= result.CurrentReplicas {
		return models.SimulationResult{}, fmt.Errorf(
			"target replicas must be greater than current replicas",
		)
	}

	result.ProjectedReplicas = request.TargetReplicas

	baseCPU := result.CurrentCPU
	baseMemory := result.CurrentMemory

	if result.ForecastUsed {
		baseCPU = result.ForecastPeakCPU
		baseMemory = result.ForecastPeakMemory
	}

	result.ProjectedCPU = projectUtilization(
		baseCPU,
		result.CurrentReplicas,
		result.ProjectedReplicas,
	)

	result.ProjectedMemory = projectUtilization(
		baseMemory,
		result.CurrentReplicas,
		result.ProjectedReplicas,
	)

	result.EstimatedCPUImprovement =
		result.CurrentCPU - result.ProjectedCPU

	result.EstimatedMemoryImprovement =
		result.CurrentMemory - result.ProjectedMemory

	result.RiskScore = calculateSimulationRisk(result)
	result.Feasible = isSimulationFeasible(result)

	if result.Feasible {
		if result.ForecastUsed {
			result.Message =
				"forecast-aware scale-up simulation completed successfully"
		} else {
			result.Message =
				"scale-up simulation completed successfully"
		}
	} else {
		result.Message = buildInfeasibilityMessage(result)
	}

	return result, nil
}

func simulateScaleDown(
	resource models.TwinResource,
	request models.SimulationRequest,
	result models.SimulationResult,
) (models.SimulationResult, error) {
	if request.TargetReplicas >= result.CurrentReplicas {
		return models.SimulationResult{}, fmt.Errorf(
			"target replicas must be lower than current replicas",
		)
	}

	if request.TargetReplicas < minReplicaCount {
		return models.SimulationResult{}, fmt.Errorf(
			"target replicas must be at least %d",
			minReplicaCount,
		)
	}

	result.ProjectedReplicas = request.TargetReplicas

	baseCPU := result.CurrentCPU
	baseMemory := result.CurrentMemory

	if result.ForecastUsed {
		baseCPU = result.ForecastPeakCPU
		baseMemory = result.ForecastPeakMemory
	}

	result.ProjectedCPU = projectUtilization(
		baseCPU,
		result.CurrentReplicas,
		result.ProjectedReplicas,
	)

	result.ProjectedMemory = projectUtilization(
		baseMemory,
		result.CurrentReplicas,
		result.ProjectedReplicas,
	)

	result.EstimatedCPUImprovement =
		result.CurrentCPU - result.ProjectedCPU

	result.EstimatedMemoryImprovement =
		result.CurrentMemory - result.ProjectedMemory

	result.RiskScore = calculateSimulationRisk(result)
	result.Feasible = isSimulationFeasible(result)

	if result.Feasible {
		if result.ForecastUsed {
			result.Message =
				"forecast-aware scale-down simulation completed successfully"
		} else {
			result.Message =
				"scale-down simulation completed successfully"
		}
	} else {
		result.Message = buildInfeasibilityMessage(result)
	}

	return result, nil
}

func projectUtilization(
	currentUtilization float64,
	currentReplicas int,
	targetReplicas int,
) float64 {
	if currentReplicas <= 0 || targetReplicas <= 0 {
		return hardUtilizationLimit
	}

	if currentUtilization <= 0 {
		return 0
	}

	scaleFactor := float64(currentReplicas) / float64(targetReplicas)
	projected := currentUtilization * scaleFactor

	return clampUtilization(projected)
}

func calculateSimulationRisk(
	result models.SimulationResult,
) float64 {
	cpuRisk := utilizationRisk(result.ProjectedCPU)
	memoryRisk := utilizationRisk(result.ProjectedMemory)

	risk := math.Max(cpuRisk, memoryRisk)

	replicaChange := math.Abs(
		float64(result.ProjectedReplicas - result.CurrentReplicas),
	)

	if result.CurrentReplicas > 0 {
		changeRatio := replicaChange / float64(result.CurrentReplicas)

		if changeRatio >= 0.75 {
			risk += 10
		} else if changeRatio >= 0.50 {
			risk += 5
		}
	}

	if risk > 100 {
		risk = 100
	}

	return math.Round(risk*100) / 100
}

func utilizationRisk(utilization float64) float64 {
	utilization = clampUtilization(utilization)

	switch {
	case utilization >= hardUtilizationLimit:
		return 100

	case utilization >= cpuCriticalThreshold:
		return 80 + ((utilization-cpuCriticalThreshold)/10)*20

	case utilization >= cpuWarningThreshold:
		return 40 + ((utilization-cpuWarningThreshold)/20)*40

	default:
		return (utilization / cpuWarningThreshold) * 20
	}
}

func isSimulationFeasible(
	result models.SimulationResult,
) bool {
	if result.ProjectedReplicas < minReplicaCount {
		return false
	}

	if result.ProjectedReplicas > maxReplicaCount {
		return false
	}

	if result.ProjectedCPU >= hardUtilizationLimit {
		return false
	}

	if result.ProjectedMemory >= hardUtilizationLimit {
		return false
	}

	return true
}

func buildInfeasibilityMessage(
	result models.SimulationResult,
) string {
	switch {
	case result.ProjectedCPU >= hardUtilizationLimit &&
		result.ProjectedMemory >= hardUtilizationLimit:

		return "simulation is infeasible because projected CPU and memory utilization exceed capacity"

	case result.ProjectedCPU >= hardUtilizationLimit:

		return "simulation is infeasible because projected CPU utilization exceeds capacity"

	case result.ProjectedMemory >= hardUtilizationLimit:

		return "simulation is infeasible because projected memory utilization exceeds capacity"

	default:
		return "simulation is infeasible because projected resource utilization exceeds safe capacity"
	}
}

func clampUtilization(value float64) float64 {
	if value < 0 {
		return 0
	}

	if value > hardUtilizationLimit {
		return hardUtilizationLimit
	}

	return value
}
