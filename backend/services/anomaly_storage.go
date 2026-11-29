package services

import (
	"context"
	"fmt"
	"time"

	"cloudops-studio/config"
	"cloudops-studio/models"
)

func StoreAnomalyEvents(
	results []models.AnomalyResult,
	stateManager *AnomalyStateManager,
) error {
	if config.Database == nil {
		return fmt.Errorf("database is not initialized")
	}

	if len(results) == 0 {
		return nil
	}

	documents := make(
		[]interface{},
		0,
		len(results),
	)

	for _, result := range results {
		if !stateManager.ShouldStore(result) {
			continue
		}

		documents = append(
			documents,
			models.AnomalyEvent{
				Source:       result.Source,
				ResourceID:   result.ResourceID,
				ResourceType: result.ResourceType,
				Timestamp:    result.Timestamp,
				AnomalyScore: result.AnomalyScore,
				Severity:     result.Severity,
				IsAnomaly:    result.IsAnomaly,
				Reasons:      result.Reasons,
			},
		)
	}

	if len(documents) == 0 {
		return nil
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		5*time.Second,
	)
	defer cancel()

	_, err := config.Database.
		Collection("anomaly_events").
		InsertMany(ctx, documents)

	if err != nil {
		return fmt.Errorf(
			"failed to store anomaly events: %w",
			err,
		)
	}

	return nil
}
