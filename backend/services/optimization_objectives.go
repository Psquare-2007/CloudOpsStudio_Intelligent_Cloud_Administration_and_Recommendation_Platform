package services

import (
	"math"

	"cloudops-studio/models"
)

func buildObjectiveVector(
	currentReplicas int,
	candidate SimulationCandidate,
) models.ObjectiveVector {

	targetReplicas := candidate.TargetReplicas

	if targetReplicas < 1 {
		targetReplicas = currentReplicas
	}

	if currentReplicas < 1 {
		currentReplicas = 1
	}

	performance := calculatePerformanceObjective(
		candidate,
	)

	resource := float64(targetReplicas)

	risk := candidate.RiskScore

	change := math.Abs(
		float64(
			targetReplicas - currentReplicas,
		),
	)

	return models.ObjectiveVector{
		Performance: performance,
		Resource:    resource,
		Risk:        risk,
		Change:      change,
	}
}

func calculatePerformanceObjective(
	candidate SimulationCandidate,
) float64 {

	cpu := clampObjectiveValue(
		candidate.ProjectedCPU,
	)

	memory := clampObjectiveValue(
		candidate.ProjectedMemory,
	)

	return math.Max(cpu, memory)
}

func clampObjectiveValue(
	value float64,
) float64 {

	if math.IsNaN(value) ||
		math.IsInf(value, 0) {
		return 100
	}

	if value < 0 {
		return 0
	}

	if value > 100 {
		return 100
	}

	return value
}
