package models

import "time"

type TelemetryFeatures struct {
	Source       MetricSource `json:"source" bson:"source"`
	ResourceID   string       `json:"resource_id" bson:"resource_id"`
	ResourceType ResourceType `json:"resource_type" bson:"resource_type"`

	Timestamp time.Time `json:"timestamp" bson:"timestamp"`

	CPUUsageCores         float64 `json:"cpu_usage_cores" bson:"cpu_usage_cores"`
	CPUUtilizationPercent float64 `json:"cpu_utilization_percent" bson:"cpu_utilization_percent"`

	MemoryUsageBytes         uint64  `json:"memory_usage_bytes" bson:"memory_usage_bytes"`
	MemoryUtilizationPercent float64 `json:"memory_utilization_percent" bson:"memory_utilization_percent"`

	DiskUtilizationPercent float64 `json:"disk_utilization_percent" bson:"disk_utilization_percent"`

	CPUMean5   float64 `json:"cpu_mean_5" bson:"cpu_mean_5"`
	CPUStdDev5 float64 `json:"cpu_stddev_5" bson:"cpu_stddev_5"`
	CPUChange  float64 `json:"cpu_change" bson:"cpu_change"`

	MemoryMean5   float64 `json:"memory_mean_5" bson:"memory_mean_5"`
	MemoryStdDev5 float64 `json:"memory_stddev_5" bson:"memory_stddev_5"`
	MemoryChange  float64 `json:"memory_change" bson:"memory_change"`

	NetworkSentBytes     uint64 `json:"network_sent_bytes" bson:"network_sent_bytes"`
	NetworkReceivedBytes uint64 `json:"network_received_bytes" bson:"network_received_bytes"`

	ObservationCount int `json:"observation_count" bson:"observation_count"`
}
