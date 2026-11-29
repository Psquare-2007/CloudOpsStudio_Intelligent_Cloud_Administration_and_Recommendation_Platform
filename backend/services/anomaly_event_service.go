package services

import (
	"context"
	"fmt"
	"time"

	"cloudops-studio/config"
	"cloudops-studio/models"

	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

type AnomalyEventQuery struct {
	Limit      int
	Source     string
	ResourceID string
	Severity   string
}

func GetAnomalyEvents(
	query AnomalyEventQuery,
) ([]models.AnomalyEvent, error) {
	if config.Database == nil {
		return nil, fmt.Errorf("database is not initialized")
	}

	if query.Limit <= 0 {
		query.Limit = 100
	}

	if query.Limit > 1000 {
		query.Limit = 1000
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		10*time.Second,
	)
	defer cancel()

	filter := bson.D{}

	if query.Source != "" {
		filter = append(filter, bson.E{
			Key:   "source",
			Value: query.Source,
		})
	}

	if query.ResourceID != "" {
		filter = append(filter, bson.E{
			Key:   "resource_id",
			Value: query.ResourceID,
		})
	}

	if query.Severity != "" {
		filter = append(filter, bson.E{
			Key:   "severity",
			Value: query.Severity,
		})
	}

	findOptions := options.Find().
		SetSort(bson.D{
			{
				Key:   "timestamp",
				Value: -1,
			},
		}).
		SetLimit(int64(query.Limit))

	cursor, err := config.Database.
		Collection("anomaly_events").
		Find(ctx, filter, findOptions)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to query anomaly events: %w",
			err,
		)
	}

	defer cursor.Close(ctx)

	var events []models.AnomalyEvent

	if err := cursor.All(ctx, &events); err != nil {
		return nil, fmt.Errorf(
			"failed to decode anomaly events: %w",
			err,
		)
	}

	if events == nil {
		events = []models.AnomalyEvent{}
	}

	return events, nil
}
