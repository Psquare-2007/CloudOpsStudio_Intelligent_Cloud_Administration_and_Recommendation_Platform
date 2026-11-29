package models

import "time"

type AnomalyEvent struct {
	Source       MetricSource `bson:"source" json:"source"`
	ResourceID   string       `bson:"resource_id" json:"resource_id"`
	ResourceType ResourceType `bson:"resource_type" json:"resource_type"`

	Timestamp time.Time `bson:"timestamp" json:"timestamp"`

	AnomalyScore float64         `bson:"anomaly_score" json:"anomaly_score"`
	Severity     AnomalySeverity `bson:"severity" json:"severity"`
	IsAnomaly    bool            `bson:"is_anomaly" json:"is_anomaly"`

	Reasons []string `bson:"reasons" json:"reasons"`
}
