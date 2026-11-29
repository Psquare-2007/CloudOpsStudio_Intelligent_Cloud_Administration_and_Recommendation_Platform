package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"cloudops-studio/utils"
)

func HealthCheck(c *gin.Context) {
	utils.Success(c, http.StatusOK, gin.H{
		"status":  "ok",
		"service": "cloudops-studio-backend",
	})
}
