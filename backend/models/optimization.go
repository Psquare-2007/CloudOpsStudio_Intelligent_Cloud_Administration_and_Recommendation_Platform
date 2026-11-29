package models

type ObjectiveVector struct {
	Performance float64 `json:"performance"`
	Resource    float64 `json:"resource"`
	Risk        float64 `json:"risk"`
	Change      float64 `json:"change"`
}

type ConstraintResult struct {
	Name      string  `json:"name"`
	Value     float64 `json:"value"`
	Limit     float64 `json:"limit"`
	Satisfied bool    `json:"satisfied"`
	Reason    string  `json:"reason"`
}

type OptimizationCandidate struct {
	Action         string `json:"action"`
	TargetReplicas int    `json:"target_replicas"`

	ProjectedCPU    float64 `json:"projected_cpu"`
	ProjectedMemory float64 `json:"projected_memory"`

	ForecastUsed       bool    `json:"forecast_used"`
	ForecastPeakCPU    float64 `json:"forecast_peak_cpu"`
	ForecastPeakMemory float64 `json:"forecast_peak_memory"`
	ForecastHorizon    int     `json:"forecast_horizon"`

	RiskScore float64 `json:"risk_score"`
	Feasible  bool    `json:"feasible"`

	Objectives ObjectiveVector `json:"objectives"`

	Constraints []ConstraintResult `json:"constraints"`

	Dominated     bool `json:"dominated"`
	ParetoOptimal bool `json:"pareto_optimal"`

	PreferenceScore float64 `json:"preference_score"`
}

type OptimizationPreferences struct {
	Performance float64 `json:"performance"`
	Resource    float64 `json:"resource"`
	Risk        float64 `json:"risk"`
	Change      float64 `json:"change"`
}

type OptimizationResult struct {
	Source          string `json:"source"`
	ResourceID      string `json:"resource_id"`
	CurrentReplicas int    `json:"current_replicas"`

	Candidates []OptimizationCandidate `json:"candidates"`

	ParetoFrontier []OptimizationCandidate `json:"pareto_frontier"`

	RecommendedAction   string `json:"recommended_action"`
	RecommendedReplicas int    `json:"recommended_replicas"`

	Preferences OptimizationPreferences `json:"preferences"`

	Evidence RecommendationEvidence `json:"evidence"`

	DecisionTrace RecommendationDecisionTrace `json:"decision_trace"`
}

type RecommendationEvidence struct {
	Recommendation string `json:"recommendation"`
	Reason         string `json:"reason"`

	PerformancePreference float64 `json:"performance_preference"`
	ResourcePreference    float64 `json:"resource_preference"`
	RiskPreference        float64 `json:"risk_preference"`
	ChangePreference      float64 `json:"change_preference"`

	CurrentReplicas     int `json:"current_replicas"`
	RecommendedReplicas int `json:"recommended_replicas"`

	ProjectedCPU    float64 `json:"projected_cpu"`
	ProjectedMemory float64 `json:"projected_memory"`

	ForecastUsed       bool    `json:"forecast_used"`
	ForecastPeakCPU    float64 `json:"forecast_peak_cpu"`
	ForecastPeakMemory float64 `json:"forecast_peak_memory"`
	ForecastHorizon    int     `json:"forecast_horizon"`

	RiskScore float64 `json:"risk_score"`

	ConstraintsSatisfied int `json:"constraints_satisfied"`
	ConstraintsTotal     int `json:"constraints_total"`

	PreferenceScore float64 `json:"preference_score"`

	AlternativeAction   string  `json:"alternative_action"`
	AlternativeReplicas int     `json:"alternative_replicas"`
	AlternativeScore    float64 `json:"alternative_score"`

	ScoreAdvantage float64 `json:"score_advantage"`

	Confidence      float64 `json:"confidence"`
	ConfidenceLevel string  `json:"confidence_level"`
}

type RecommendationDecisionTrace struct {
	CurrentState string `json:"current_state"`

	SelectedAction   string `json:"selected_action"`
	SelectedReplicas int    `json:"selected_replicas"`

	AlternativeAction   string `json:"alternative_action"`
	AlternativeReplicas int    `json:"alternative_replicas"`

	SelectionReason string `json:"selection_reason"`

	ConstraintSummary string `json:"constraint_summary"`
	ForecastSummary   string `json:"forecast_summary"`
	PreferenceSummary string `json:"preference_summary"`

	ScoreComparison string `json:"score_comparison"`

	Confidence      float64 `json:"confidence"`
	ConfidenceLevel string  `json:"confidence_level"`
}
