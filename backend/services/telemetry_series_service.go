package services

import (
	"context"
	"fmt"
	"sort"
	"time"

	"cloudops-studio/config"
	"cloudops-studio/models"

	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

type TelemetrySeriesQuery struct {
	Source     string
	ResourceID string
	Limit      int
}

func GetTelemetrySeries(
	query TelemetrySeriesQuery,
) ([]models.NormalizedMetric, error) {
	if config.Database == nil {
		return nil, fmt.Errorf("database is not initialized")
	}

	if query.Limit <= 0 {
		query.Limit = 500
	}

	if query.Limit > 5000 {
		query.Limit = 5000
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	filter := bson.D{}

	if query.Source != "" {
		filter = append(
			filter,
			bson.E{
				Key:   "source",
				Value: query.Source,
			},
		)
	}

	if query.ResourceID != "" {
		filter = append(
			filter,
			bson.E{
				Key:   "resource_id",
				Value: query.ResourceID,
			},
		)
	}

	findOptions := options.Find().
		SetSort(
			bson.D{
				{
					Key:   "timestamp",
					Value: -1,
				},
			},
		).
		SetLimit(int64(query.Limit))

	cursor, err := config.Database.
		Collection("system_metrics").
		Find(
			ctx,
			filter,
			findOptions,
		)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to retrieve telemetry series: %w",
			err,
		)
	}

	defer cursor.Close(ctx)

	var rawMetrics []models.SystemMetric

	if err := cursor.All(ctx, &rawMetrics); err != nil {
		return nil, fmt.Errorf(
			"failed to decode telemetry series: %w",
			err,
		)
	}

	normalizer := NewTelemetryNormalizer()

	series := make(
		[]models.NormalizedMetric,
		0,
		len(rawMetrics),
	)

	for _, metric := range rawMetrics {
		series = append(
			series,
			normalizer.Normalize(metric),
		)
	}

	sort.Slice(
		series,
		func(i, j int) bool {
			return series[i].Timestamp.Before(
				series[j].Timestamp,
			)
		},
	)

	return series, nil
}
