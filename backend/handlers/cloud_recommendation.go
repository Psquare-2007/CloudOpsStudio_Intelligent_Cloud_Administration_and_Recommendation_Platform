package handlers

import (
	"net/http"

	"cloudops-studio/models"
	"cloudops-studio/services"
	"cloudops-studio/utils"

	"github.com/gin-gonic/gin"
)

func RecommendCloudService(c *gin.Context) {

	var request models.CloudRecommendationRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		utils.Error(
			c,
			http.StatusBadRequest,
			"invalid cloud recommendation request: "+err.Error(),
		)
		return
	}

	recommendation, err :=
		services.RecommendCloudService(request)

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
		recommendation,
	)
}
