package models

import "time"

type NormalizedMetric struct {
	Source       MetricSource `json:"source" bson:"source"`
	ResourceID   string       `json:"resource_id" bson:"resource_id"`
	ResourceType ResourceType `json:"resource_type" bson:"resource_type"`

	Timestamp time.Time `json:"timestamp" bson:"timestamp"`

	CPUUsageCores float64 `json:"cpu_usage_cores" bson:"cpu_usage_cores"`

	CPUUtilizationPercent float64 `json:"cpu_utilization_percent" bson:"cpu_utilization_percent"`

	MemoryUsageBytes uint64 `json:"memory_usage_bytes" bson:"memory_usage_bytes"`

	MemoryUtilizationPercent float64 `json:"memory_utilization_percent" bson:"memory_utilization_percent"`

	DiskUtilizationPercent float64 `json:"disk_utilization_percent" bson:"disk_utilization_percent"`

	NetworkSentBytes uint64 `json:"network_sent_bytes" bson:"network_sent_bytes"`

	NetworkReceivedBytes uint64 `json:"network_received_bytes" bson:"network_received_bytes"`
}
