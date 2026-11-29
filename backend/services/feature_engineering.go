package services

import (
	"math"
	"sort"

	"cloudops-studio/models"
)

type FeatureEngineer struct {
	windowSize int
}

func NewFeatureEngineer(windowSize int) *FeatureEngineer {
	if windowSize < 2 {
		windowSize = 5
	}

	return &FeatureEngineer{
		windowSize: windowSize,
	}
}

func (f *FeatureEngineer) BuildFeatures(
	metrics []models.NormalizedMetric,
) []models.TelemetryFeatures {
	if len(metrics) == 0 {
		return []models.TelemetryFeatures{}
	}

	grouped := make(map[string][]models.NormalizedMetric)

	for _, metric := range metrics {
		key := string(metric.Source) + ":" + metric.ResourceID

		grouped[key] = append(
			grouped[key],
			metric,
		)
	}

	result := make(
		[]models.TelemetryFeatures,
		0,
		len(metrics),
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

		for i, metric := range resourceMetrics {
			start := i - f.windowSize + 1

			if start < 0 {
				start = 0
			}

			window := resourceMetrics[start : i+1]

			cpuValues := make(
				[]float64,
				0,
				len(window),
			)

			memoryValues := make(
				[]float64,
				0,
				len(window),
			)

			for _, item := range window {
				cpuValues = append(
					cpuValues,
					cpuFeatureValue(item),
				)

				memoryValues = append(
					memoryValues,
					memoryFeatureValue(item),
				)
			}

			currentCPU := cpuFeatureValue(metric)
			currentMemory := memoryFeatureValue(metric)

			previousCPU := currentCPU
			previousMemory := currentMemory

			if i > 0 {
				previousCPU = cpuFeatureValue(
					resourceMetrics[i-1],
				)

				previousMemory = memoryFeatureValue(
					resourceMetrics[i-1],
				)
			}

			result = append(
				result,
				models.TelemetryFeatures{
					Source:       metric.Source,
					ResourceID:   metric.ResourceID,
					ResourceType: metric.ResourceType,

					Timestamp: metric.Timestamp,

					CPUUsageCores:         metric.CPUUsageCores,
					CPUUtilizationPercent: metric.CPUUtilizationPercent,

					MemoryUsageBytes:         metric.MemoryUsageBytes,
					MemoryUtilizationPercent: metric.MemoryUtilizationPercent,

					DiskUtilizationPercent: metric.DiskUtilizationPercent,

					CPUMean5:   mean(cpuValues),
					CPUStdDev5: standardDeviation(cpuValues),
					CPUChange:  currentCPU - previousCPU,

					MemoryMean5:   mean(memoryValues),
					MemoryStdDev5: standardDeviation(memoryValues),
					MemoryChange:  currentMemory - previousMemory,

					NetworkSentBytes:     metric.NetworkSentBytes,
					NetworkReceivedBytes: metric.NetworkReceivedBytes,

					ObservationCount: len(window),
				},
			)
		}
	}

	return result
}

func cpuFeatureValue(
	metric models.NormalizedMetric,
) float64 {
	if metric.CPUUtilizationPercent > 0 {
		return metric.CPUUtilizationPercent
	}

	return metric.CPUUsageCores
}

func memoryFeatureValue(
	metric models.NormalizedMetric,
) float64 {
	if metric.MemoryUtilizationPercent > 0 {
		return metric.MemoryUtilizationPercent
	}

	return float64(metric.MemoryUsageBytes)
}

func mean(values []float64) float64 {
	if len(values) == 0 {
		return 0
	}

	var total float64

	for _, value := range values {
		total += value
	}

	return total / float64(len(values))
}

func standardDeviation(values []float64) float64 {
	if len(values) < 2 {
		return 0
	}

	average := mean(values)

	var squaredDifference float64

	for _, value := range values {
		difference := value - average
		squaredDifference += difference * difference
	}

	variance := squaredDifference / float64(len(values))

	return math.Sqrt(variance)
}

func (f *FeatureEngineer) BuildFeatureSeries(
	metrics []models.NormalizedMetric,
) []models.TelemetryFeatures {
	return f.BuildFeatures(metrics)
}
