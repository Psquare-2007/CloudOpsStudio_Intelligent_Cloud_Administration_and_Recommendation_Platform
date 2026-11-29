package services

import (
	"sort"

	"cloudops-studio/models"
)

func DetectTelemetryAnomalies(
	metrics []models.NormalizedMetric,
) []models.AnomalyResult {
	if len(metrics) == 0 {
		return []models.AnomalyResult{}
	}

	sort.Slice(
		metrics,
		func(i, j int) bool {
			return metrics[i].Timestamp.Before(
				metrics[j].Timestamp,
			)
		},
	)

	engineer := NewFeatureEngineer(5)
	detector := NewAnomalyDetector()

	features := engineer.BuildFeatures(metrics)

	results := make(
		[]models.AnomalyResult,
		0,
		len(features),
	)

	for _, feature := range features {
		result := detector.Detect(feature)

		results = append(
			results,
			result,
		)
	}

	return results
}
