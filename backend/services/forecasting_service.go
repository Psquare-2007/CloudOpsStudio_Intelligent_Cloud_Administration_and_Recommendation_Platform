package services

import (
	"fmt"
	"time"

	"cloudops-studio/models"
)

type ForecastRequest struct {
	Source     string
	ResourceID string
	Metric     string
	Interval   time.Duration
	Horizon    int
	History    int
}

type ForecastPoint struct {
	Timestamp time.Time `json:"timestamp"`
	Value     float64   `json:"value"`
}

type ForecastResponse struct {
	Source         models.MetricSource `json:"source"`
	ResourceID     string              `json:"resource_id"`
	ResourceType   models.ResourceType `json:"resource_type"`
	Metric         string              `json:"metric"`
	Unit           string              `json:"unit"`
	Method         string              `json:"method"`
	TrainingPoints int                 `json:"training_points"`
	Horizon        int                 `json:"horizon"`
	Interval       string              `json:"interval"`
	Forecast       []ForecastPoint     `json:"forecast"`
}

func GenerateForecast(
	request ForecastRequest,
) (ForecastResponse, error) {
	if request.Source == "" {
		return ForecastResponse{}, fmt.Errorf(
			"source is required",
		)
	}

	if request.ResourceID == "" {
		return ForecastResponse{}, fmt.Errorf(
			"resource_id is required",
		)
	}

	// Support frontend metric names without changing
	// the rest of the forecasting architecture.
	switch request.Metric {
	case "cpu", "cpu_usage", "cpu_utilization_percent":
		request.Metric = "cpu"

	case "memory", "memory_usage", "memory_utilization_percent":
		request.Metric = "memory"

	default:
		return ForecastResponse{}, fmt.Errorf(
			"unsupported metric: %s",
			request.Metric,
		)
	}

	if request.Interval <= 0 {
		request.Interval = 10 * time.Second
	}

	if request.Horizon <= 0 {
		request.Horizon = 6
	}

	if request.Horizon > 100 {
		request.Horizon = 100
	}

	if request.History <= 0 {
		request.History = 100
	}

	if request.History > 5000 {
		request.History = 5000
	}

	metrics, err := GetNormalizedTelemetry(
		NormalizedTelemetryQuery{
			Limit:      request.History,
			Source:     request.Source,
			ResourceID: request.ResourceID,
		},
	)

	if err != nil {
		return ForecastResponse{}, fmt.Errorf(
			"failed to retrieve telemetry: %w",
			err,
		)
	}

	if len(metrics) < 2 {
		return ForecastResponse{}, fmt.Errorf(
			"insufficient telemetry history for forecasting",
		)
	}

	series := BuildTimeSeries(metrics)

	selectedSeries, found := FindTimeSeries(
		series,
		request.Source,
		request.ResourceID,
	)

	if !found {
		return ForecastResponse{}, fmt.Errorf(
			"telemetry series not found",
		)
	}

	var points []TimeSeriesPoint
	var unit string

	switch request.Metric {
	case "cpu":
		points = selectedSeries.CPU
		unit = DetermineCPUUnit(metrics)

	case "memory":
		points = selectedSeries.Memory
		unit = DetermineMemoryUnit(metrics)
	}

	if len(points) < 2 {
		return ForecastResponse{}, fmt.Errorf(
			"insufficient points for metric: %s",
			request.Metric,
		)
	}

	resampled := ResampleTimeSeries(
		points,
		request.Interval,
	)

	if len(resampled) < 2 {
		return ForecastResponse{}, fmt.Errorf(
			"insufficient resampled points for forecasting",
		)
	}

	dataset := BuildForecastDataset(
		resampled,
	)

	window := 5

	if len(dataset.Values) < window {
		window = len(dataset.Values)
	}

	result := ForecastMovingAverage(
		dataset.Values,
		window,
		request.Horizon,
	)

	lastTimestamp := dataset.Timestamps[len(dataset.Timestamps)-1]

	forecast := make(
		[]ForecastPoint,
		0,
		len(result.Forecast),
	)

	for index, value := range result.Forecast {
		forecast = append(
			forecast,
			ForecastPoint{
				Timestamp: lastTimestamp.Add(
					request.Interval *
						time.Duration(index+1),
				),
				Value: value,
			},
		)
	}

	return ForecastResponse{
		Source:         selectedSeries.Source,
		ResourceID:     selectedSeries.ResourceID,
		ResourceType:   selectedSeries.ResourceType,
		Metric:         request.Metric,
		Unit:           unit,
		Method:         result.Method,
		TrainingPoints: result.TrainingPoints,
		Horizon:        result.Horizon,
		Interval:       request.Interval.String(),
		Forecast:       forecast,
	}, nil
}

func FindTimeSeries(
	series []TimeSeries,
	source string,
	resourceID string,
) (TimeSeries, bool) {
	for _, item := range series {
		if string(item.Source) == source &&
			item.ResourceID == resourceID {
			return item, true
		}
	}

	return TimeSeries{}, false
}

func DetermineCPUUnit(
	metrics []models.NormalizedMetric,
) string {
	for _, metric := range metrics {
		if metric.CPUUtilizationPercent > 0 {
			return "percent"
		}

		if metric.CPUUsageCores > 0 {
			return "cores"
		}
	}

	return "unknown"
}

func DetermineMemoryUnit(
	metrics []models.NormalizedMetric,
) string {
	for _, metric := range metrics {
		if metric.MemoryUtilizationPercent > 0 {
			return "percent"
		}

		if metric.MemoryUsageBytes > 0 {
			return "bytes"
		}
	}

	return "unknown"
}
