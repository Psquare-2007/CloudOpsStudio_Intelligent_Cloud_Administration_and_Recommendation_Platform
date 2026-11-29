package models

import "time"

type TelemetryPoint struct {
	Source       MetricSource `json:"source" bson:"source"`
	ResourceID   string       `json:"resource_id" bson:"resource_id"`
	ResourceType ResourceType `json:"resource_type" bson:"resource_type"`

	Timestamp time.Time `json:"timestamp" bson:"timestamp"`

	CPUValue    float64 `json:"cpu_value" bson:"cpu_value"`
	MemoryValue float64 `json:"memory_value" bson:"memory_value"`

	CPUUnit    string `json:"cpu_unit" bson:"cpu_unit"`
	MemoryUnit string `json:"memory_unit" bson:"memory_unit"`

	DiskUtilizationPercent float64 `json:"disk_utilization_percent" bson:"disk_utilization_percent"`

	NetworkSentBytes     uint64 `json:"network_sent_bytes" bson:"network_sent_bytes"`
	NetworkReceivedBytes uint64 `json:"network_received_bytes" bson:"network_received_bytes"`
}
