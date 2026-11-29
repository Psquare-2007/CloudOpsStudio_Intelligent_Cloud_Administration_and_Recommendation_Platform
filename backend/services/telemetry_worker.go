package services

import (
	"context"
	"log"
	"time"

	"cloudops-studio/models"
)

type TelemetryWorker struct {
	manager      *TelemetryManager
	interval     time.Duration
	anomalyState *AnomalyStateManager
}

func NewTelemetryWorker(
	manager *TelemetryManager,
	interval time.Duration,
) *TelemetryWorker {
	return &TelemetryWorker{
		manager:  manager,
		interval: interval,
		anomalyState: NewAnomalyStateManager(
			5 * time.Minute,
		),
	}
}

func (w *TelemetryWorker) Start(ctx context.Context) {
	ticker := time.NewTicker(w.interval)
	defer ticker.Stop()

	log.Printf(
		"Telemetry worker started with %s collection interval",
		w.interval,
	)

	w.collect(ctx)

	for {
		select {
		case <-ticker.C:
			w.collect(ctx)

		case <-ctx.Done():
			log.Println("Telemetry worker stopped")
			return
		}
	}
}

func (w *TelemetryWorker) collect(ctx context.Context) {
	metrics, err := w.manager.CollectAll()

	if err != nil {
		log.Printf(
			"Telemetry collection failed: %v",
			err,
		)
		return
	}

	if err := StoreMetrics(metrics); err != nil {
		log.Printf(
			"Telemetry storage failed: %v",
			err,
		)
		return
	}

	log.Printf(
		"Collected and stored %d telemetry record(s)",
		len(metrics),
	)

	w.detectAnomalies(metrics)
}

func (w *TelemetryWorker) detectAnomalies(
	metrics []models.SystemMetric,
) {
	for _, metric := range metrics {
		series, err := GetTelemetrySeries(
			TelemetrySeriesQuery{
				Source:     string(metric.Source),
				ResourceID: metric.ResourceID,
				Limit:      20,
			},
		)

		if err != nil {
			log.Printf(
				"Failed to retrieve telemetry history for %s/%s: %v",
				metric.Source,
				metric.ResourceID,
				err,
			)
			continue
		}

		results := DetectTelemetryAnomalies(series)

		if len(results) == 0 {
			continue
		}

		if err := StoreAnomalyEvents(
			results,
			w.anomalyState,
		); err != nil {
			log.Printf(
				"Anomaly storage failed: %v",
				err,
			)
			continue
		}

		latest := results[len(results)-1]

		if latest.IsAnomaly {
			log.Printf(
				"Anomaly detected: source=%s resource=%s severity=%s score=%.2f",
				latest.Source,
				latest.ResourceID,
				latest.Severity,
				latest.AnomalyScore,
			)
		}
	}
}
