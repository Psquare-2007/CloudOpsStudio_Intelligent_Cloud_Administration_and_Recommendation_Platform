package config

import (
	"fmt"
	"os"
	"strconv"
)

type AppConfig struct {
	Port           string
	MongoURI       string
	MongoDatabase  string
	MetricInterval int
}

var App AppConfig

func LoadConfig() error {
	interval := 10

	if value := os.Getenv("METRIC_INTERVAL_SECONDS"); value != "" {
		parsed, err := strconv.Atoi(value)

		if err != nil || parsed < 1 {
			return fmt.Errorf("invalid METRIC_INTERVAL_SECONDS")
		}

		interval = parsed
	}

	App = AppConfig{
		Port:           getEnv("PORT", "8080"),
		MongoURI:       getEnv("MONGO_URI", "mongodb://localhost:27017"),
		MongoDatabase:  getEnv("MONGO_DATABASE", "cloudops_studio"),
		MetricInterval: interval,
	}

	return nil
}

func getEnv(key string, fallback string) string {
	value := os.Getenv(key)

	if value == "" {
		return fallback
	}

	return value
}
