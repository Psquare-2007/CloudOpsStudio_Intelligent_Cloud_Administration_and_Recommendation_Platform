package services

import (
	"context"
	"time"

	"go.mongodb.org/mongo-driver/v2/mongo"

	"cloudops-studio/config"
	"cloudops-studio/models"
)

func SaveSystemMetric(metric models.SystemMetric) error {
	if config.Database == nil {
		return mongo.ErrClientDisconnected
	}

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	_, err := config.Database.Collection("system_metrics").InsertOne(ctx, metric)

	return err
}
