package handlers

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"cloudops-studio/services"
	"cloudops-studio/utils"
)

func GetNormalizedTelemetry(c *gin.Context) {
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

		limit = parsed
	}

	result, err := services.GetNormalizedTelemetry(
		services.NormalizedTelemetryQuery{
			Limit:      limit,
			Source:     c.Query("source"),
			ResourceID: c.Query("resource_id"),
		},
	)

	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to retrieve normalized telemetry",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"count":   len(result),
			"metrics": result,
		},
	)
}
