package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"cloudops-studio/services"
	"cloudops-studio/utils"
)

type MonitoringHandler struct {
	manager *services.TelemetryManager
}

func NewMonitoringHandler(
	manager *services.TelemetryManager,
) *MonitoringHandler {
	return &MonitoringHandler{
		manager: manager,
	}
}

func (h *MonitoringHandler) GetSystemMetrics(c *gin.Context) {
	metrics, err := h.manager.CollectAll()

	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to collect system metrics",
		)

		return
	}

	utils.Success(c, http.StatusOK, metrics)
}
