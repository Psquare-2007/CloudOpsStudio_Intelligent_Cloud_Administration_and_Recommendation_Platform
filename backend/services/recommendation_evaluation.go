package services

import (
	"fmt"
	"math"

	"cloudops-studio/models"
)

func EvaluateRecommendation(
	candidates SimulationCandidateSet,
	optimization models.OptimizationResult,
) (models.RecommendationEvaluation, error) {

	if len(candidates.Candidates) == 0 {
		return models.RecommendationEvaluation{},
			fmt.Errorf("no candidates available for evaluation")
	}

	var current SimulationCandidate
	var recommended SimulationCandidate

	foundCurrent := false
	foundRecommended := false

	for _, candidate := range candidates.Candidates {

		if candidate.TargetReplicas ==
			candidates.CurrentReplicas {

			current = candidate
			foundCurrent = true
		}

		if candidate.TargetReplicas ==
			optimization.RecommendedReplicas {

			recommended = candidate
			foundRecommended = true
		}
	}

	if !foundCurrent {
		return models.RecommendationEvaluation{},
			fmt.Errorf("current configuration not found")
	}

	if !foundRecommended {
		return models.RecommendationEvaluation{},
			fmt.Errorf("recommended configuration not found")
	}

	cpuImprovement :=
		current.ProjectedCPU -
			recommended.ProjectedCPU

	memoryImprovement :=
		current.ProjectedMemory -
			recommended.ProjectedMemory

	riskImprovement :=
		current.RiskScore -
			recommended.RiskScore

	resourceChange :=
		math.Abs(
			float64(
				recommended.TargetReplicas -
					current.TargetReplicas,
			),
		)

	constraintSafe :=
		recommended.Feasible &&
			recommended.ProjectedCPU <= maxCPUUtilization &&
			recommended.ProjectedMemory <= maxMemoryUtilization &&
			recommended.RiskScore <= maxRiskScore

	improvesPerformance :=
		recommended.ProjectedCPU <= current.ProjectedCPU &&
			recommended.ProjectedMemory <= current.ProjectedMemory

	improvesRisk :=
		recommended.RiskScore <= current.RiskScore

	effective :=
		constraintSafe &&
			(improvesPerformance || improvesRisk)

	reason := "Recommendation satisfies operational constraints and improves at least one measured objective."

	if !constraintSafe {
		reason =
			"Recommendation violates one or more operational constraints."
	} else if !improvesPerformance && !improvesRisk {
		reason =
			"Recommendation satisfies operational constraints but does not improve the measured performance or risk objectives."
	}
	return models.RecommendationEvaluation{
		Source:     candidates.Source,
		ResourceID: candidates.ResourceID,

		CurrentReplicas: current.TargetReplicas,

		RecommendedReplicas: recommended.TargetReplicas,

		CurrentCPU: current.ProjectedCPU,

		CurrentMemory: current.ProjectedMemory,

		RecommendedCPU: recommended.ProjectedCPU,

		RecommendedMemory: recommended.ProjectedMemory,

		CPUImprovement: cpuImprovement,

		MemoryImprovement: memoryImprovement,

		CurrentRisk: current.RiskScore,

		RecommendedRisk: recommended.RiskScore,

		RiskImprovement: riskImprovement,

		ResourceChange: resourceChange,

		RecommendationEffective: effective,

		Reason: reason,
	}, nil
}
