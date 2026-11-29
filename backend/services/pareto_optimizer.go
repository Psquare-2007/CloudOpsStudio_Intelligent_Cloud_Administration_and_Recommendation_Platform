package services

import "cloudops-studio/models"

func OptimizePareto(
	candidates SimulationCandidateSet,
	preferences models.OptimizationPreferences,
) (models.OptimizationResult, error) {

	result := models.OptimizationResult{
		Source:          candidates.Source,
		ResourceID:      candidates.ResourceID,
		CurrentReplicas: candidates.CurrentReplicas,
		Preferences:     normalizePreferences(preferences),
	}

	for _, candidate := range candidates.Candidates {

		constraints, feasible :=
			evaluateOptimizationConstraints(candidate)

		objectives :=
			buildObjectiveVector(
				candidates.CurrentReplicas,
				candidate,
			)

		optimized := models.OptimizationCandidate{
			Action:             candidate.Action,
			TargetReplicas:     candidate.TargetReplicas,
			ProjectedCPU:       candidate.ProjectedCPU,
			ProjectedMemory:    candidate.ProjectedMemory,
			ForecastUsed:       candidate.ForecastUsed,
			ForecastPeakCPU:    candidate.ForecastPeakCPU,
			ForecastPeakMemory: candidate.ForecastPeakMemory,
			RiskScore:          candidate.RiskScore,
			ForecastHorizon:    candidate.ForecastHorizon,
			Feasible:           feasible,
			Objectives:         objectives,
			Constraints:        constraints,
		}

		result.Candidates =
			append(
				result.Candidates,
				optimized,
			)
	}

	markParetoOptimal(result.Candidates)

	for index := range result.Candidates {
		if result.Candidates[index].ParetoOptimal {
			result.ParetoFrontier =
				append(
					result.ParetoFrontier,
					result.Candidates[index],
				)
		}
	}

	if len(result.ParetoFrontier) == 0 {
		result.Evidence = buildRecommendationEvidence(
			result,
			models.OptimizationCandidate{},
		)

		return result, nil
	}

	normalizeFrontierObjectives(
		result.ParetoFrontier,
	)

	for index := range result.ParetoFrontier {
		result.ParetoFrontier[index].PreferenceScore =
			calculatePreferenceScore(
				result.ParetoFrontier[index].Objectives,
				result.Preferences,
			)
	}

	updateCandidateParetoData(&result)

	best :=
		selectPreferredCandidate(
			result.ParetoFrontier,
		)

	result.DecisionTrace =
		buildRecommendationDecisionTrace(
			result,
			best,
			findBestAlternative(
				result.ParetoFrontier,
				best,
			),
		)

	result.RecommendedAction =
		best.Action

	result.RecommendedReplicas =
		best.TargetReplicas

	result.Evidence =
		buildRecommendationEvidence(
			result,
			best,
		)

	return result, nil
}

func markParetoOptimal(
	candidates []models.OptimizationCandidate,
) {

	for i := range candidates {

		if !candidates[i].Feasible {
			candidates[i].Dominated = true
			candidates[i].ParetoOptimal = false
			continue
		}

		dominated := false

		for j := range candidates {

			if i == j {
				continue
			}

			if !candidates[j].Feasible {
				continue
			}

			if dominates(
				candidates[j].Objectives,
				candidates[i].Objectives,
			) {
				dominated = true
				break
			}
		}

		candidates[i].Dominated = dominated
		candidates[i].ParetoOptimal = !dominated
	}
}

func dominates(
	a models.ObjectiveVector,
	b models.ObjectiveVector,
) bool {

	noWorse :=
		a.Performance <= b.Performance &&
			a.Resource <= b.Resource &&
			a.Risk <= b.Risk &&
			a.Change <= b.Change

	strictlyBetter :=
		a.Performance < b.Performance ||
			a.Resource < b.Resource ||
			a.Risk < b.Risk ||
			a.Change < b.Change

	return noWorse && strictlyBetter
}

func normalizePreferences(
	preferences models.OptimizationPreferences,
) models.OptimizationPreferences {

	total :=
		preferences.Performance +
			preferences.Resource +
			preferences.Risk +
			preferences.Change

	if total <= 0 {
		return models.OptimizationPreferences{
			Performance: 0.25,
			Resource:    0.25,
			Risk:        0.25,
			Change:      0.25,
		}
	}

	return models.OptimizationPreferences{
		Performance: preferences.Performance / total,
		Resource:    preferences.Resource / total,
		Risk:        preferences.Risk / total,
		Change:      preferences.Change / total,
	}
}

func normalizeFrontierObjectives(
	candidates []models.OptimizationCandidate,
) {

	if len(candidates) == 0 {
		return
	}

	minPerformance := candidates[0].Objectives.Performance
	maxPerformance := candidates[0].Objectives.Performance

	minResource := candidates[0].Objectives.Resource
	maxResource := candidates[0].Objectives.Resource

	minRisk := candidates[0].Objectives.Risk
	maxRisk := candidates[0].Objectives.Risk

	minChange := candidates[0].Objectives.Change
	maxChange := candidates[0].Objectives.Change

	for _, candidate := range candidates[1:] {

		objectives := candidate.Objectives

		if objectives.Performance < minPerformance {
			minPerformance = objectives.Performance
		}

		if objectives.Performance > maxPerformance {
			maxPerformance = objectives.Performance
		}

		if objectives.Resource < minResource {
			minResource = objectives.Resource
		}

		if objectives.Resource > maxResource {
			maxResource = objectives.Resource
		}

		if objectives.Risk < minRisk {
			minRisk = objectives.Risk
		}

		if objectives.Risk > maxRisk {
			maxRisk = objectives.Risk
		}

		if objectives.Change < minChange {
			minChange = objectives.Change
		}

		if objectives.Change > maxChange {
			maxChange = objectives.Change
		}
	}

	for index := range candidates {

		objectives := candidates[index].Objectives

		objectives.Performance =
			normalizeObjective(
				objectives.Performance,
				minPerformance,
				maxPerformance,
			)

		objectives.Resource =
			normalizeObjective(
				objectives.Resource,
				minResource,
				maxResource,
			)

		objectives.Risk =
			normalizeObjective(
				objectives.Risk,
				minRisk,
				maxRisk,
			)

		objectives.Change =
			normalizeObjective(
				objectives.Change,
				minChange,
				maxChange,
			)

		candidates[index].Objectives = objectives
	}
}

func normalizeObjective(
	value float64,
	minimum float64,
	maximum float64,
) float64 {

	if maximum <= minimum {
		return 0
	}

	normalized :=
		(value - minimum) /
			(maximum - minimum)

	if normalized < 0 {
		return 0
	}

	if normalized > 1 {
		return 1
	}

	return normalized
}

func calculatePreferenceScore(
	objectives models.ObjectiveVector,
	preferences models.OptimizationPreferences,
) float64 {

	return preferences.Performance*objectives.Performance +
		preferences.Resource*objectives.Resource +
		preferences.Risk*objectives.Risk +
		preferences.Change*objectives.Change
}

func selectPreferredCandidate(
	candidates []models.OptimizationCandidate,
) models.OptimizationCandidate {

	best := candidates[0]

	for _, candidate := range candidates[1:] {

		if candidate.PreferenceScore <
			best.PreferenceScore {
			best = candidate
		}
	}

	return best
}

func updateCandidateParetoData(
	result *models.OptimizationResult,
) {

	for index := range result.Candidates {

		for _, frontierCandidate := range result.ParetoFrontier {

			if result.Candidates[index].Action ==
				frontierCandidate.Action &&
				result.Candidates[index].TargetReplicas ==
					frontierCandidate.TargetReplicas {

				result.Candidates[index] =
					frontierCandidate

				break
			}
		}
	}
}

func buildRecommendationEvidence(
	result models.OptimizationResult,
	best models.OptimizationCandidate,
) models.RecommendationEvidence {

	if best.Action == "" {
		return models.RecommendationEvidence{
			Recommendation:  "no_feasible_recommendation",
			Reason:          "No feasible candidate was available.",
			Confidence:      0,
			ConfidenceLevel: "LOW",
		}
	}

	constraintsSatisfied := 0
	constraintsTotal := len(best.Constraints)

	for _, constraint := range best.Constraints {
		if constraint.Satisfied {
			constraintsSatisfied++
		}
	}

	alternative := findBestAlternative(
		result.ParetoFrontier,
		best,
	)

	scoreAdvantage := 0.0

	if alternative.PreferenceScore > 0 {
		scoreAdvantage =
			((alternative.PreferenceScore -
				best.PreferenceScore) /
				alternative.PreferenceScore) *
				100
	}

	confidence :=
		calculateRecommendationConfidence(
			best,
			alternative,
			scoreAdvantage,
			constraintsSatisfied,
			constraintsTotal,
		)

	recommendation :=
		best.Action +
			" to " +
			formatReplicaCount(best.TargetReplicas) +
			" replicas"

	reason :=
		buildRecommendationReason(
			result,
			best,
		)

	if alternative.Action != "" {
		reason +=
			" The recommended candidate has a " +
				formatPercentage(scoreAdvantage) +
				"% lower weighted preference score than the next-best feasible alternative."
	}

	return models.RecommendationEvidence{
		Recommendation: recommendation,
		Reason:         reason,

		PerformancePreference: result.Preferences.Performance,
		ResourcePreference:    result.Preferences.Resource,
		RiskPreference:        result.Preferences.Risk,
		ChangePreference:      result.Preferences.Change,

		CurrentReplicas:     result.CurrentReplicas,
		RecommendedReplicas: best.TargetReplicas,

		ProjectedCPU:    best.ProjectedCPU,
		ProjectedMemory: best.ProjectedMemory,

		ForecastUsed:       best.ForecastUsed,
		ForecastPeakCPU:    best.ForecastPeakCPU,
		ForecastPeakMemory: best.ForecastPeakMemory,
		ForecastHorizon:    best.ForecastHorizon,

		RiskScore: best.RiskScore,

		ConstraintsSatisfied: constraintsSatisfied,
		ConstraintsTotal:     constraintsTotal,

		PreferenceScore: best.PreferenceScore,

		AlternativeAction:   alternative.Action,
		AlternativeReplicas: alternative.TargetReplicas,
		AlternativeScore:    alternative.PreferenceScore,

		ScoreAdvantage: scoreAdvantage,

		Confidence:      confidence,
		ConfidenceLevel: confidenceLevel(confidence),
	}
}

func calculateRecommendationConfidence(
	best models.OptimizationCandidate,
	alternative models.OptimizationCandidate,
	scoreAdvantage float64,
	constraintsSatisfied int,
	constraintsTotal int,
) float64 {

	if !best.Feasible {
		return 0
	}

	confidence := 0.0

	if constraintsTotal > 0 {
		constraintRatio :=
			float64(constraintsSatisfied) /
				float64(constraintsTotal)

		confidence += constraintRatio * 40
	}

	if best.ForecastUsed {
		confidence += 20

		if best.ForecastHorizon >= 6 {
			confidence += 10
		} else if best.ForecastHorizon >= 3 {
			confidence += 5
		}
	}

	if alternative.Action != "" {

		switch {
		case scoreAdvantage >= 25:
			confidence += 30

		case scoreAdvantage >= 15:
			confidence += 25

		case scoreAdvantage >= 5:
			confidence += 15

		default:
			confidence += 5
		}

	} else {
		confidence += 5
	}

	if confidence > 100 {
		confidence = 100
	}

	return confidence
}

func confidenceLevel(
	confidence float64,
) string {

	switch {
	case confidence >= 80:
		return "HIGH"

	case confidence >= 60:
		return "MEDIUM"

	default:
		return "LOW"
	}
}

func findBestAlternative(
	candidates []models.OptimizationCandidate,
	best models.OptimizationCandidate,
) models.OptimizationCandidate {

	var alternative models.OptimizationCandidate
	found := false

	for _, candidate := range candidates {

		if candidate.Action == best.Action &&
			candidate.TargetReplicas == best.TargetReplicas {
			continue
		}

		if !candidate.Feasible {
			continue
		}

		if !found ||
			candidate.PreferenceScore < alternative.PreferenceScore {

			alternative = candidate
			found = true
		}
	}

	if !found {
		return models.OptimizationCandidate{}
	}

	return alternative
}

func formatPercentage(
	value float64,
) string {

	if value < 0 {
		value = 0
	}

	rounded := int(value*100) / 100

	return floatToString(
		float64(rounded),
	)
}

func floatToString(
	value float64,
) string {

	if value == 0 {
		return "0"
	}

	integerPart := int(value)
	fraction := int((value - float64(integerPart)) * 100)

	if fraction < 0 {
		fraction = -fraction
	}

	if fraction == 0 {
		return intToString(integerPart)
	}

	fractionText := intToString(fraction)

	if fraction < 10 {
		fractionText = "0" + fractionText
	}

	return intToString(integerPart) +
		"." +
		fractionText
}

func buildRecommendationReason(
	result models.OptimizationResult,
	best models.OptimizationCandidate,
) string {

	preferenceName :=
		dominantPreferenceName(
			result.Preferences,
		)

	switch preferenceName {

	case "performance":
		return "Selected because performance has the highest user preference among the feasible Pareto-optimal candidates."

	case "resource":
		return "Selected because resource efficiency has the highest user preference while the candidate remains within operational constraints."

	case "risk":
		return "Selected because risk minimization has the highest user preference while maintaining the required performance and resource constraints."

	case "change":
		return "Selected because minimizing infrastructure changes has the highest user preference while remaining feasible."

	default:
		return "Selected as the lowest weighted objective score among feasible Pareto-optimal candidates."
	}
}

func dominantPreferenceName(
	preferences models.OptimizationPreferences,
) string {

	name := "performance"
	value := preferences.Performance

	if preferences.Resource > value {
		name = "resource"
		value = preferences.Resource
	}

	if preferences.Risk > value {
		name = "risk"
		value = preferences.Risk
	}

	if preferences.Change > value {
		name = "change"
	}

	return name
}

func formatReplicaCount(
	replicas int,
) string {

	if replicas == 1 {
		return "1"
	}

	return intToString(replicas)
}

func intToString(
	value int,
) string {

	if value == 0 {
		return "0"
	}

	digits := ""

	for value > 0 {
		digit := value % 10
		digits = string(rune('0'+digit)) + digits
		value /= 10
	}

	return digits
}

func buildRecommendationDecisionTrace(
	result models.OptimizationResult,
	best models.OptimizationCandidate,
	alternative models.OptimizationCandidate,
) models.RecommendationDecisionTrace {

	currentState :=
		formatReplicaCount(result.CurrentReplicas) +
			" replicas"

	alternativeAction := ""
	alternativeReplicas := 0

	if alternative.Action != "" {
		alternativeAction = alternative.Action
		alternativeReplicas = alternative.TargetReplicas
	}

	constraintsSatisfied := 0

	for _, constraint := range best.Constraints {
		if constraint.Satisfied {
			constraintsSatisfied++
		}
	}

	constraintSummary :=
		intToString(constraintsSatisfied) +
			"/" +
			intToString(len(best.Constraints)) +
			" operational constraints satisfied"

	forecastSummary := "Forecast not used."

	if best.ForecastUsed {
		forecastSummary =
			"Forecast used over " +
				intToString(best.ForecastHorizon) +
				" steps; peak CPU " +
				formatPercentage(best.ForecastPeakCPU) +
				"%, peak memory " +
				formatPercentage(best.ForecastPeakMemory) +
				"%."
	}

	preferenceSummary :=
		"Performance=" +
			formatPercentage(result.Preferences.Performance*100) +
			"%, Resource=" +
			formatPercentage(result.Preferences.Resource*100) +
			"%, Risk=" +
			formatPercentage(result.Preferences.Risk*100) +
			"%, Change=" +
			formatPercentage(result.Preferences.Change*100) +
			"%."

	scoreComparison :=
		"Selected score " +
			formatScore(best.PreferenceScore) +
			"."

	if alternative.Action != "" {
		scoreComparison +=
			" Alternative score " +
				formatScore(alternative.PreferenceScore) +
				"; advantage " +
				formatPercentage(
					calculateScoreAdvantage(
						best.PreferenceScore,
						alternative.PreferenceScore,
					),
				) +
				"%."
	}

	selectionReason :=
		"The selected configuration is feasible and provides the best weighted trade-off among the evaluated feasible candidates."

	if result.Preferences.Resource >
		result.Preferences.Performance &&
		result.Preferences.Resource >
			result.Preferences.Risk &&
		result.Preferences.Resource >
			result.Preferences.Change {

		selectionReason =
			"The selected configuration provides the best resource-efficiency trade-off under the highest-weighted resource preference."
	}

	confidence :=
		calculateRecommendationConfidence(
			best,
			alternative,
			calculateScoreAdvantage(
				best.PreferenceScore,
				alternative.PreferenceScore,
			),
			constraintsSatisfied,
			len(best.Constraints),
		)

	return models.RecommendationDecisionTrace{
		CurrentState: currentState,

		SelectedAction:   best.Action,
		SelectedReplicas: best.TargetReplicas,

		AlternativeAction:   alternativeAction,
		AlternativeReplicas: alternativeReplicas,

		SelectionReason: selectionReason,

		ConstraintSummary: constraintSummary,
		ForecastSummary:   forecastSummary,
		PreferenceSummary: preferenceSummary,

		ScoreComparison: scoreComparison,

		Confidence:      confidence,
		ConfidenceLevel: confidenceLevel(confidence),
	}
}

func formatScore(
	value float64,
) string {

	if value < 0 {
		value = 0
	}

	integerPart := int(value)
	fraction := int(
		(value - float64(integerPart)) * 10000,
	)

	if fraction < 0 {
		fraction = -fraction
	}

	fractionText := intToString(fraction)

	for len(fractionText) < 4 {
		fractionText = "0" + fractionText
	}

	for len(fractionText) > 1 &&
		fractionText[len(fractionText)-1] == '0' {

		fractionText =
			fractionText[:len(fractionText)-1]
	}

	return intToString(integerPart) +
		"." +
		fractionText
}

func calculateScoreAdvantage(
	selected float64,
	alternative float64,
) float64 {

	if alternative <= 0 {
		return 0
	}

	advantage :=
		((alternative - selected) /
			alternative) *
			100

	if advantage < 0 {
		return 0
	}

	return advantage
}

func bestRecommendationConfidence(
	result models.OptimizationResult,
) float64 {

	return result.Evidence.Confidence
}
