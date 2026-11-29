package models

import "time"

type TwinResource struct {
	Source       MetricSource `json:"source"`
	ResourceID   string       `json:"resource_id"`
	ResourceType ResourceType `json:"resource_type"`

	CPUUsageCores            float64 `json:"cpu_usage_cores"`
	CPUUtilizationPercent    float64 `json:"cpu_utilization_percent"`
	MemoryUsageBytes         uint64  `json:"memory_usage_bytes"`
	MemoryUtilizationPercent float64 `json:"memory_utilization_percent"`

	Replicas          int `json:"replicas"`
	DesiredReplicas   int `json:"desired_replicas"`
	AvailableReplicas int `json:"available_replicas"`

	Status    string    `json:"status"`
	Timestamp time.Time `json:"timestamp"`
}

type DigitalTwin struct {
	ID        string         `json:"id"`
	Resources []TwinResource `json:"resources"`
	CreatedAt time.Time      `json:"created_at"`
}

type SimulationRequest struct {
	Source         string `json:"source"`
	ResourceID     string `json:"resource_id"`
	Action         string `json:"action"`
	TargetReplicas int    `json:"target_replicas,omitempty"`

	ForecastHorizon int `json:"forecast_horizon,omitempty"`
	ForecastHistory int `json:"forecast_history,omitempty"`
}

type SimulationResult struct {
	Source     string `json:"source"`
	ResourceID string `json:"resource_id"`
	Action     string `json:"action"`

	CurrentCPU   float64 `json:"current_cpu"`
	ProjectedCPU float64 `json:"projected_cpu"`

	CurrentMemory   float64 `json:"current_memory"`
	ProjectedMemory float64 `json:"projected_memory"`

	CurrentReplicas   int `json:"current_replicas"`
	ProjectedReplicas int `json:"projected_replicas"`

	EstimatedCPUImprovement    float64 `json:"estimated_cpu_improvement"`
	EstimatedMemoryImprovement float64 `json:"estimated_memory_improvement"`

	ForecastUsed bool `json:"forecast_used"`

	ForecastPeakCPU    float64 `json:"forecast_peak_cpu"`
	ForecastPeakMemory float64 `json:"forecast_peak_memory"`

	ForecastProjectedCPU    float64 `json:"forecast_projected_cpu"`
	ForecastProjectedMemory float64 `json:"forecast_projected_memory"`

	ForecastHorizon int `json:"forecast_horizon"`

	RiskScore float64 `json:"risk_score"`

	Feasible bool   `json:"feasible"`
	Message  string `json:"message"`
}
