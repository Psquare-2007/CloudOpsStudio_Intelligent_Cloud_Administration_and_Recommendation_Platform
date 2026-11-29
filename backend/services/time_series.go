package services

import (
	"sort"
	"time"

	"cloudops-studio/models"
)

type TimeSeriesPoint struct {
	Timestamp time.Time
	Value     float64
}

type TimeSeries struct {
	Source       models.MetricSource
	ResourceID   string
	ResourceType models.ResourceType

	CPU    []TimeSeriesPoint
	Memory []TimeSeriesPoint
}

func BuildTimeSeries(
	metrics []models.NormalizedMetric,
) []TimeSeries {
	if len(metrics) == 0 {
		return []TimeSeries{}
	}

	grouped := make(
		map[string][]models.NormalizedMetric,
	)

	for _, metric := range metrics {
		key := string(metric.Source) +
			":" +
			metric.ResourceID

		grouped[key] = append(
			grouped[key],
			metric,
		)
	}

	result := make(
		[]TimeSeries,
		0,
		len(grouped),
	)

	for _, resourceMetrics := range grouped {
		sort.Slice(
			resourceMetrics,
			func(i, j int) bool {
				return resourceMetrics[i].Timestamp.Before(
					resourceMetrics[j].Timestamp,
				)
			},
		)

		if len(resourceMetrics) == 0 {
			continue
		}

		first := resourceMetrics[0]

		series := TimeSeries{
			Source:       first.Source,
			ResourceID:   first.ResourceID,
			ResourceType: first.ResourceType,
			CPU: make(
				[]TimeSeriesPoint,
				0,
				len(resourceMetrics),
			),
			Memory: make(
				[]TimeSeriesPoint,
				0,
				len(resourceMetrics),
			),
		}

		for _, metric := range resourceMetrics {
			series.CPU = append(
				series.CPU,
				TimeSeriesPoint{
					Timestamp: metric.Timestamp,
					Value:     cpuTimeSeriesValue(metric),
				},
			)

			series.Memory = append(
				series.Memory,
				TimeSeriesPoint{
					Timestamp: metric.Timestamp,
					Value:     memoryTimeSeriesValue(metric),
				},
			)
		}

		result = append(result, series)
	}

	return result
}

func cpuTimeSeriesValue(
	metric models.NormalizedMetric,
) float64 {
	if metric.CPUUtilizationPercent > 0 {
		return metric.CPUUtilizationPercent
	}

	return metric.CPUUsageCores
}

func memoryTimeSeriesValue(
	metric models.NormalizedMetric,
) float64 {
	if metric.MemoryUtilizationPercent > 0 {
		return metric.MemoryUtilizationPercent
	}

	return float64(metric.MemoryUsageBytes)
}
