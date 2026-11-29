package handlers

import (
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"

	"cloudops-studio/services"
	"cloudops-studio/utils"
)

func GetForecast(c *gin.Context) {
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

	if metric == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"metric is required",
		)
		return
	}

	horizon := 6

	if value := c.Query("horizon"); value != "" {
		parsed, err := strconv.Atoi(value)

		if err != nil || parsed < 1 {
			utils.Error(
				c,
				http.StatusBadRequest,
				"Invalid horizon",
			)
			return
		}

		horizon = parsed
	}

	intervalSeconds := 10

	if value := c.Query("interval"); value != "" {
		parsed, err := strconv.Atoi(value)

		if err != nil || parsed < 1 {
			utils.Error(
				c,
				http.StatusBadRequest,
				"Invalid interval",
			)
			return
		}

		intervalSeconds = parsed
	}

	history := 100

	if value := c.Query("history"); value != "" {
		parsed, err := strconv.Atoi(value)

		if err != nil || parsed < 2 {
			utils.Error(
				c,
				http.StatusBadRequest,
				"Invalid history",
			)
			return
		}

		history = parsed
	}

	result, err := services.GenerateForecast(
		services.ForecastRequest{
			Source:     source,
			ResourceID: resourceID,
			Metric:     metric,
			Interval:   time.Duration(intervalSeconds) * time.Second,
			Horizon:    horizon,
			History:    history,
		},
	)

	if err != nil {
		utils.Error(
			c,
			http.StatusBadRequest,
			err.Error(),
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		result,
	)
}
