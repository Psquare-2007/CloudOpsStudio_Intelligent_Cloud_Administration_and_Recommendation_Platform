package config

import (
	"context"
	"fmt"
	"time"

	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

var Client *mongo.Client
var Database *mongo.Database

func ConnectDatabase() error {
	uri := App.MongoURI
	databaseName := App.MongoDatabase

	if uri == "" {
		return fmt.Errorf("MONGO_URI is not configured")
	}

	if databaseName == "" {
		return fmt.Errorf("MONGO_DATABASE is not configured")
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		10*time.Second,
	)
	defer cancel()

	serverAPI := options.ServerAPI(
		options.ServerAPIVersion1,
	)

	clientOptions := options.Client().
		ApplyURI(uri).
		SetServerAPIOptions(serverAPI)

	client, err := mongo.Connect(clientOptions)
	if err != nil {
		return fmt.Errorf(
			"failed to create MongoDB client: %w",
			err,
		)
	}

	if err := client.Ping(ctx, nil); err != nil {
		return fmt.Errorf(
			"failed to connect to MongoDB: %w",
			err,
		)
	}

	Client = client
	Database = client.Database(databaseName)

	return nil
}

func DisconnectDatabase() error {
	if Client == nil {
		return nil
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		5*time.Second,
	)
	defer cancel()

	return Client.Disconnect(ctx)
}

func CreateIndexes() error {
	if Database == nil {
		return fmt.Errorf("database is not connected")
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		10*time.Second,
	)
	defer cancel()

	systemMetricsCollection := Database.Collection(
		"system_metrics",
	)

	_, err := systemMetricsCollection.Indexes().CreateMany(
		ctx,
		[]mongo.IndexModel{
			{
				Keys: bson.D{
					{Key: "resource_id", Value: 1},
					{Key: "timestamp", Value: -1},
				},
			},
			{
				Keys: bson.D{
					{Key: "source", Value: 1},
					{Key: "timestamp", Value: -1},
				},
			},
			{
				Keys: bson.D{
					{Key: "timestamp", Value: -1},
				},
			},
		},
	)

	if err != nil {
		return fmt.Errorf(
			"failed to create system metric indexes: %w",
			err,
		)
	}

	anomalyEventsCollection := Database.Collection(
		"anomaly_events",
	)

	_, err = anomalyEventsCollection.Indexes().CreateMany(
		ctx,
		[]mongo.IndexModel{
			{
				Keys: bson.D{
					{Key: "resource_id", Value: 1},
					{Key: "timestamp", Value: -1},
				},
			},
			{
				Keys: bson.D{
					{Key: "source", Value: 1},
					{Key: "timestamp", Value: -1},
				},
			},
			{
				Keys: bson.D{
					{Key: "severity", Value: 1},
					{Key: "timestamp", Value: -1},
				},
			},
		},
	)

	if err != nil {
		return fmt.Errorf(
			"failed to create anomaly event indexes: %w",
			err,
		)
	}

	return nil
}
