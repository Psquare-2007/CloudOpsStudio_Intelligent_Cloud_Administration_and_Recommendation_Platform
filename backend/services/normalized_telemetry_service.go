package services

import (
	"context"
	"fmt"
	"regexp"
	"time"

	"cloudops-studio/config"
	"cloudops-studio/models"

	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

type NormalizedTelemetryQuery struct {
	Limit      int
	Source     string
	ResourceID string
}

func GetNormalizedTelemetry(
	query NormalizedTelemetryQuery,
) ([]models.NormalizedMetric, error) {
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
		Find(ctx, filter, findOptions)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to query telemetry: %w",
			err,
		)
	}

	defer cursor.Close(ctx)

	var rawMetrics []models.SystemMetric

	if err := cursor.All(ctx, &rawMetrics); err != nil {
		return nil, fmt.Errorf(
			"failed to decode telemetry: %w",
			err,
		)
	}

	normalizer := NewTelemetryNormalizer()

	result := make(
		[]models.NormalizedMetric,
		0,
		len(rawMetrics),
	)

	for _, metric := range rawMetrics {
		result = append(
			result,
			normalizer.Normalize(metric),
		)
	}

	return result, nil
}

func GetKubernetesDeploymentTelemetry(
	namespace string,
	deployment string,
	limit int,
) ([]models.NormalizedMetric, error) {

	if config.Database == nil {
		return nil, fmt.Errorf("database is not initialized")
	}

	if namespace == "" {
		return nil, fmt.Errorf("namespace is required")
	}

	if deployment == "" {
		return nil, fmt.Errorf("deployment is required")
	}

	if limit <= 0 {
		limit = 100
	}

	if limit > 1000 {
		limit = 1000
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		10*time.Second,
	)
	defer cancel()

	prefix := fmt.Sprintf(
		"^%s/%s-",
		regexp.QuoteMeta(namespace),
		regexp.QuoteMeta(deployment),
	)

	filter := bson.D{
		{
			Key:   "source",
			Value: string(models.MetricSourceKubernetes),
		},
		{
			Key: "resource_id",
			Value: bson.D{
				{
					Key:   "$regex",
					Value: prefix,
				},
			},
		},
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
		SetLimit(int64(limit))

	cursor, err := config.Database.
		Collection("system_metrics").
		Find(
			ctx,
			filter,
			findOptions,
		)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to query Kubernetes deployment telemetry: %w",
			err,
		)
	}

	defer cursor.Close(ctx)

	var rawMetrics []models.SystemMetric

	if err := cursor.All(ctx, &rawMetrics); err != nil {
		return nil, fmt.Errorf(
			"failed to decode Kubernetes deployment telemetry: %w",
			err,
		)
	}

	normalizer := NewTelemetryNormalizer()

	result := make(
		[]models.NormalizedMetric,
		0,
		len(rawMetrics),
	)

	for _, metric := range rawMetrics {
		result = append(
			result,
			normalizer.Normalize(metric),
		)
	}

	return result, nil
}
