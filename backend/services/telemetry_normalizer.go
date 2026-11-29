package services

import "cloudops-studio/models"

type TelemetryNormalizer struct{}

func NewTelemetryNormalizer() *TelemetryNormalizer {
	return &TelemetryNormalizer{}
}

func (n *TelemetryNormalizer) Normalize(
	metric models.SystemMetric,
) models.NormalizedMetric {

	normalized := models.NormalizedMetric{
		Source:                   metric.Source,
		ResourceID:               metric.ResourceID,
		ResourceType:             metric.ResourceType,
		Timestamp:                metric.Timestamp,
		CPUUtilizationPercent:    metric.CPUUtilizationPercent,
		MemoryUtilizationPercent: metric.MemoryUtilizationPercent,
		DiskUtilizationPercent:   metric.DiskUsage,
		NetworkSentBytes:         metric.NetworkSent,
		NetworkReceivedBytes:     metric.NetworkReceived,
	}

	if metric.Source == models.MetricSourceKubernetes {
		normalized.CPUUsageCores = metric.CPUUsage

		normalized.MemoryUsageBytes =
			uint64(metric.MemoryUsage)

		normalized.CPUUtilizationPercent =
			metric.CPUUtilizationPercent

		normalized.MemoryUtilizationPercent =
			metric.MemoryUtilizationPercent
	}

	return normalized
}
