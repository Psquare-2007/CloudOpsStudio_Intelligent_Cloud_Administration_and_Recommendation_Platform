package models

import "time"

type AnomalySeverity string

const (
	AnomalyNormal   AnomalySeverity = "normal"
	AnomalyWarning  AnomalySeverity = "warning"
	AnomalyCritical AnomalySeverity = "critical"
)

type AnomalyResult struct {
	Source       MetricSource `json:"source"`
	ResourceID   string       `json:"resource_id"`
	ResourceType ResourceType `json:"resource_type"`

	Timestamp time.Time `json:"timestamp"`

	AnomalyScore float64         `json:"anomaly_score"`
	Severity     AnomalySeverity `json:"severity"`
	IsAnomaly    bool            `json:"is_anomaly"`

	Reasons []string `json:"reasons"`
}
