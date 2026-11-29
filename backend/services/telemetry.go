package services

import "cloudops-studio/models"

type TelemetryProvider interface {
	Name() string
	Collect() ([]models.SystemMetric, error)
}
