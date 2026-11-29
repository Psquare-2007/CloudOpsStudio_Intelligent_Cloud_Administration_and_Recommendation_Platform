package models

import "time"

type RecommendationValidation struct {
	Source     string `json:"source"`
	ResourceID string `json:"resource_id"`

	BeforeReplicas int `json:"before_replicas"`
	AfterReplicas  int `json:"after_replicas"`

	PredictedCPU    float64 `json:"predicted_cpu"`
	PredictedMemory float64 `json:"predicted_memory"`

	ActualCPU    float64 `json:"actual_cpu"`
	ActualMemory float64 `json:"actual_memory"`

	CPUAbsoluteError    float64 `json:"cpu_absolute_error"`
	MemoryAbsoluteError float64 `json:"memory_absolute_error"`

	CPIPercentError    float64 `json:"cpu_percentage_error"`
	MemoryPercentError float64 `json:"memory_percentage_error"`

	PredictionAccurate bool `json:"prediction_accurate"`

	CollectedAt time.Time `json:"collected_at"`

	Status string `json:"status"`
	Reason string `json:"reason"`
}
