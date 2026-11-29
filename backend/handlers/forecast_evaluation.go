package handlers

import (
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"

	"cloudops-studio/services"
	"cloudops-studio/utils"
)

func GetForecastEvaluation(c *gin.Context) {
	source := c.Query("source")
	resourceID := c.Query("resource_id")
	metric := c.Query("metric")

	if source == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"source is required",
		)
		return
	}

	if resourceID == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"resource_id is required",
		)
		return
	}

	if metric != "cpu" &&
		metric != "memory" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"metric must be cpu or memory",
		)
		return
	}

	history := 100

	if value := c.Query("history"); value != "" {
		parsed, err := strconv.Atoi(value)

		if err != nil || parsed < 10 {
			utils.Error(
				c,
				http.StatusBadRequest,
				"Invalid history",
			)
			return
		}

		history = parsed
	}

	testSize := 10

	if value := c.Query("test_size"); value != "" {
		parsed, err := strconv.Atoi(value)

		if err != nil || parsed < 1 {
			utils.Error(
				c,
				http.StatusBadRequest,
				"Invalid test_size",
			)
			return
		}

		testSize = parsed
	}

	window := 5

	if value := c.Query("window"); value != "" {
		parsed, err := strconv.Atoi(value)

		if err != nil || parsed < 1 {
			utils.Error(
				c,
				http.StatusBadRequest,
				"Invalid window",
			)
			return
		}

		window = parsed
	}

	metrics, err := services.GetNormalizedTelemetry(
		services.NormalizedTelemetryQuery{
			Limit:      history,
			Source:     source,
			ResourceID: resourceID,
		},
	)

	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to retrieve telemetry",
		)
		return
	}

	if len(metrics) < 10 {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Insufficient telemetry history for evaluation",
		)
		return
	}

	series := services.BuildTimeSeries(metrics)

	selectedSeries, found := services.FindTimeSeries(
		series,
		source,
		resourceID,
	)

	if !found {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Telemetry series not found",
		)
		return
	}

	var points []services.TimeSeriesPoint

	switch metric {
	case "cpu":
		points = selectedSeries.CPU

	case "memory":
		points = selectedSeries.Memory
	}

	resampled := services.ResampleTimeSeries(
		points,
		10*time.Second,
	)

	if len(resampled) < 10 {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Insufficient telemetry for evaluation",
		)
		return
	}

	dataset := services.BuildForecastDataset(
		resampled,
	)

	baselineResult := services.EvaluateMovingAverageBaseline(
		dataset.Values,
		testSize,
		window,
	)

	rollingResult := services.EvaluateMovingAverageRolling(
		dataset.Values,
		20,
		testSize,
		window,
		testSize,
	)

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"source":      source,
			"resource_id": resourceID,
			"metric":      metric,
			"baseline":    baselineResult,
			"rolling":     rollingResult,
		},
	)
}
