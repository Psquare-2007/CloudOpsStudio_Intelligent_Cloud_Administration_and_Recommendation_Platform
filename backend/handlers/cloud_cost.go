package handlers

import (
	"net/http"

	"cloudops-studio/models"
	"cloudops-studio/services"
	"cloudops-studio/utils"

	"github.com/gin-gonic/gin"
)

func CalculateCloudCost(c *gin.Context) {

	var request models.CloudCostRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		utils.Error(
			c,
			http.StatusBadRequest,
			"invalid cloud cost request: "+err.Error(),
		)
		return
	}

	result, err :=
		services.CalculateCloudCost(request)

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
