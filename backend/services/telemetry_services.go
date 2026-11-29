package services

import (
	"context"
	"time"

	"cloudops-studio/config"
	"cloudops-studio/models"
)

func StoreMetrics(metrics []models.SystemMetric) error {
	if config.Database == nil {
		return nil
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	collection := config.Database.Collection("system_metrics")

	documents := make([]interface{}, len(metrics))

	for i, metric := range metrics {
		documents[i] = metric
	}

	if len(documents) == 0 {
		return nil
	}

	_, err := collection.InsertMany(ctx, documents)

	return err
}
