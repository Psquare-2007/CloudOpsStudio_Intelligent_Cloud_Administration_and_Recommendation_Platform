package services

import (
	"fmt"
	"math"

	"cloudops-studio/models"
)

type AnomalyDetector struct {
	WarningThreshold  float64
	CriticalThreshold float64
}

func NewAnomalyDetector() *AnomalyDetector {
	return &AnomalyDetector{
		WarningThreshold:  2.0,
		CriticalThreshold: 3.0,
	}
}

func (d *AnomalyDetector) Detect(
	feature models.TelemetryFeatures,
) models.AnomalyResult {
	score := 0.0

	reasons := make([]string, 0)

	if feature.CPUStdDev5 > 0 {
		cpuZScore := math.Abs(
			(feature.CPUUtilizationPercent - feature.CPUMean5) /
				feature.CPUStdDev5,
		)

		if feature.CPUUtilizationPercent == 0 {
			cpuZScore = math.Abs(
				(feature.CPUUsageCores - feature.CPUMean5) /
					feature.CPUStdDev5,
			)
		}

		if cpuZScore > score {
			score = cpuZScore
		}

		if cpuZScore >= d.WarningThreshold {
			reasons = append(
				reasons,
				fmt.Sprintf(
					"CPU usage deviates significantly from recent baseline (z-score %.2f)",
					cpuZScore,
				),
			)
		}
	}

	if feature.MemoryStdDev5 > 0 {
		memoryValue := feature.MemoryUtilizationPercent

		if memoryValue == 0 {
			memoryValue = float64(
				feature.MemoryUsageBytes,
			)
		}

		memoryZScore := math.Abs(
			(memoryValue - feature.MemoryMean5) /
				feature.MemoryStdDev5,
		)

		if memoryZScore > score {
			score = memoryZScore
		}

		if memoryZScore >= d.WarningThreshold {
			reasons = append(
				reasons,
				fmt.Sprintf(
					"Memory usage deviates significantly from recent baseline (z-score %.2f)",
					memoryZScore,
				),
			)
		}
	}

	if feature.CPUUtilizationPercent > 0 && math.Abs(feature.CPUChange) >= 20 {
		score = math.Max(score, 2.0)

		reasons = append(
			reasons,
			"CPU usage changed sharply compared with the previous observation",
		)
	}

	if feature.MemoryUtilizationPercent > 0 && math.Abs(feature.MemoryChange) >= 20 {
		score = math.Max(score, 2.0)

		reasons = append(
			reasons,
			"Memory usage changed sharply compared with the previous observation",
		)
	}

	severity := models.AnomalyNormal

	if score >= d.CriticalThreshold {
		severity = models.AnomalyCritical
	} else if score >= d.WarningThreshold {
		severity = models.AnomalyWarning
	}

	return models.AnomalyResult{
		Source:       feature.Source,
		ResourceID:   feature.ResourceID,
		ResourceType: feature.ResourceType,
		Timestamp:    feature.Timestamp,

		AnomalyScore: score,
		Severity:     severity,
		IsAnomaly:    severity != models.AnomalyNormal,

		Reasons: reasons,
	}
}
