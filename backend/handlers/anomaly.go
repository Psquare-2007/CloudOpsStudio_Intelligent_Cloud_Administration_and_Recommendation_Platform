package handlers

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"cloudops-studio/services"
	"cloudops-studio/utils"
)

func GetTelemetryAnomalies(c *gin.Context) {
	limit := 100

	if value := c.Query("limit"); value != "" {
		parsed, err := strconv.Atoi(value)

		if err != nil || parsed < 1 {
			utils.Error(
				c,
				http.StatusBadRequest,
				"Invalid limit",
			)
			return
		}

		if parsed > 1000 {
			parsed = 1000
		}

		limit = parsed
	}

	normalizedMetrics, err := services.GetTelemetrySeries(
		services.TelemetrySeriesQuery{
			Limit:      limit * 5,
			Source:     c.Query("source"),
			ResourceID: c.Query("resource_id"),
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

	results := services.DetectTelemetryAnomalies(
		normalizedMetrics,
	)

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"count":     len(results),
			"anomalies": results,
		},
	)
}
