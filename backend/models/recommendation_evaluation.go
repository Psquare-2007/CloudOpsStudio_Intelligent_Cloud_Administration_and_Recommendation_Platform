package models

type RecommendationEvaluation struct {
	Source     string `json:"source"`
	ResourceID string `json:"resource_id"`

	CurrentReplicas     int `json:"current_replicas"`
	RecommendedReplicas int `json:"recommended_replicas"`

	CurrentCPU    float64 `json:"current_cpu"`
	CurrentMemory float64 `json:"current_memory"`

	RecommendedCPU    float64 `json:"recommended_cpu"`
	RecommendedMemory float64 `json:"recommended_memory"`

	CPUImprovement    float64 `json:"cpu_improvement"`
	MemoryImprovement float64 `json:"memory_improvement"`

	CurrentRisk     float64 `json:"current_risk"`
	RecommendedRisk float64 `json:"recommended_risk"`
	RiskImprovement float64 `json:"risk_improvement"`

	ResourceChange float64 `json:"resource_change"`

	RecommendationEffective bool `json:"recommendation_effective"`

	Reason string `json:"reason"`
}
