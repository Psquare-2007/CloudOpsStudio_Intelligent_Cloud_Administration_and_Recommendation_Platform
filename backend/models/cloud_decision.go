package models

type CloudDecisionFactor struct {
	Factor string `json:"factor"`

	Importance string `json:"importance"`

	RecommendedProvider CloudProvider `json:"recommended_provider"`

	Reason string `json:"reason"`

	Evidence []string `json:"evidence"`
}

type CloudDecision struct {
	RecommendedProvider CloudProvider `json:"recommended_provider"`

	DecisionType string `json:"decision_type"`

	Factors []CloudDecisionFactor `json:"factors"`

	RejectedOrWeakerAlternatives []string `json:"rejected_or_weaker_alternatives"`

	CostComparison map[string]float64 `json:"cost_comparison"`

	Confidence string `json:"confidence"`

	Explanation string `json:"explanation"`
}
