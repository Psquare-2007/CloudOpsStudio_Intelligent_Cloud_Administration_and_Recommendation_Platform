package handlers

import (
	"context"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo/options"

	"cloudops-studio/config"
	"cloudops-studio/models"
	"cloudops-studio/utils"
)

func GetTelemetryHistory(c *gin.Context) {
	limit := 100

	if value := c.Query("limit"); value != "" {
		parsed, err := strconv.Atoi(value)

		if err != nil || parsed < 1 {
			utils.Error(c, http.StatusBadRequest, "Invalid limit")
			return
		}

		if parsed > 1000 {
			parsed = 1000
		}

		limit = parsed
	}

	source := c.Query("source")
	resourceID := c.Query("resource_id")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	collection := config.Database.Collection("system_metrics")

	filter := bson.D{}

	if source != "" {
		filter = append(filter, bson.E{
			Key:   "source",
			Value: source,
		})
	}

	if resourceID != "" {
		filter = append(filter, bson.E{
			Key:   "resource_id",
			Value: resourceID,
		})
	}

	findOptions := options.Find().
		SetSort(bson.D{
			{Key: "timestamp", Value: -1},
		}).
		SetLimit(int64(limit))

	cursor, err := collection.Find(
		ctx,
		filter,
		findOptions,
	)

	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to retrieve telemetry history",
		)
		return
	}

	defer cursor.Close(ctx)

	metrics := make([]models.SystemMetric, 0)

	if err := cursor.All(ctx, &metrics); err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to decode telemetry history",
		)
		return
	}

	utils.Success(c, http.StatusOK, gin.H{
		"count":       len(metrics),
		"limit":       limit,
		"source":      source,
		"resource_id": resourceID,
		"metrics":     metrics,
	})
}
