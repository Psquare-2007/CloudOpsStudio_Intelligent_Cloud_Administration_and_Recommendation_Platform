package models

import "time"

type ForecastDemandPoint struct {
	Timestamp time.Time `json:"timestamp"`

	CPUUtilizationPercent    float64 `json:"cpu_utilization_percent"`
	MemoryUtilizationPercent float64 `json:"memory_utilization_percent"`

	CPUValue    float64 `json:"cpu_value"`
	MemoryValue float64 `json:"memory_value"`

	CPUUnit    string `json:"cpu_unit"`
	MemoryUnit string `json:"memory_unit"`
}

type ForecastDemand struct {
	Source       MetricSource `json:"source"`
	ResourceID   string       `json:"resource_id"`
	ResourceType ResourceType `json:"resource_type"`

	Method string `json:"method"`

	TrainingPoints int `json:"training_points"`
	Horizon        int `json:"horizon"`

	Points []ForecastDemandPoint `json:"points"`
}
