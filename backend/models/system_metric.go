package models

import "time"

type MetricSource string

const (
	MetricSourceLocal      MetricSource = "local"
	MetricSourceDocker     MetricSource = "docker"
	MetricSourceKubernetes MetricSource = "kubernetes"
	MetricSourceAWS        MetricSource = "aws"
)

type ResourceType string

const (
	ResourceTypeHost      ResourceType = "host"
	ResourceTypeContainer ResourceType = "container"
	ResourceTypePod       ResourceType = "pod"
	ResourceTypeInstance  ResourceType = "instance"
)

type SystemMetric struct {
	Source                   MetricSource `bson:"source" json:"source"`
	ResourceID               string       `bson:"resource_id" json:"resource_id"`
	ResourceType             ResourceType `bson:"resource_type" json:"resource_type"`
	CPUUsage                 float64      `bson:"cpu_usage" json:"cpu_usage"`
	MemoryUsage              float64      `bson:"memory_usage" json:"memory_usage"`
	DiskUsage                float64      `bson:"disk_usage" json:"disk_usage"`
	NetworkSent              uint64       `bson:"network_sent" json:"network_sent"`
	NetworkReceived          uint64       `bson:"network_received" json:"network_received"`
	Uptime                   uint64       `bson:"uptime" json:"uptime"`
	Timestamp                time.Time    `bson:"timestamp" json:"timestamp"`
	CPUUtilizationPercent    float64      `bson:"cpu_utilization_percent" json:"cpu_utilization_percent"`
	MemoryUtilizationPercent float64      `bson:"memory_utilization_percent" json:"memory_utilization_percent"`
}
