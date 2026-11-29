package services

import "cloudops-studio/models"

const (
	maxCPUUtilization    = 90.0
	maxMemoryUtilization = 90.0
	maxRiskScore         = 100.0
)

func evaluateOptimizationConstraints(
	candidate SimulationCandidate,
) ([]models.ConstraintResult, bool) {

	cpu := candidate.ProjectedCPU
	memory := candidate.ProjectedMemory

	constraints := []models.ConstraintResult{
		{
			Name:      "cpu_utilization",
			Value:     cpu,
			Limit:     maxCPUUtilization,
			Satisfied: cpu <= maxCPUUtilization,
			Reason:    "Projected CPU utilization must remain below the operational limit.",
		},
		{
			Name:      "memory_utilization",
			Value:     memory,
			Limit:     maxMemoryUtilization,
			Satisfied: memory <= maxMemoryUtilization,
			Reason:    "Projected memory utilization must remain below the operational limit.",
		},
		{
			Name:      "risk",
			Value:     candidate.RiskScore,
			Limit:     maxRiskScore,
			Satisfied: candidate.RiskScore <= maxRiskScore,
			Reason:    "Candidate risk must remain within the permitted range.",
		},
	}

	feasible := candidate.Feasible

	for _, constraint := range constraints {
		if !constraint.Satisfied {
			feasible = false
			break
		}
	}

	return constraints, feasible
}
