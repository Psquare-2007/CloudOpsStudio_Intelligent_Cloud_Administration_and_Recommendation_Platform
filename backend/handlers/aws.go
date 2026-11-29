package handlers

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"cloudops-studio/models"
	"cloudops-studio/services"
)

type AWSHandler struct {
	awsManager *services.AWSManager
}

func NewAWSHandler(
	awsManager *services.AWSManager,
) *AWSHandler {
	return &AWSHandler{
		awsManager: awsManager,
	}
}

// ------------------------------------------------------------
// Get EC2 Instance Details
// ------------------------------------------------------------

func (h *AWSHandler) GetInstanceDetails(
	c *gin.Context,
) {
	instance, err := h.awsManager.GetInstanceDetails(
		c.Request.Context(),
	)

	if err != nil {
		c.JSON(
			http.StatusInternalServerError,
			gin.H{
				"success": false,
				"message": err.Error(),
			},
		)
		return
	}

	c.JSON(
		http.StatusOK,
		gin.H{
			"success": true,
			"data":    instance,
		},
	)
}

// ------------------------------------------------------------
// Execute SSM Command
// ------------------------------------------------------------

func (h *AWSHandler) ExecuteCommand(
	c *gin.Context,
) {
	var request models.AWSCommandRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(
			http.StatusBadRequest,
			gin.H{
				"success": false,
				"message": "command is required",
			},
		)
		return
	}

	if strings.TrimSpace(request.Command) == "" {
		c.JSON(
			http.StatusBadRequest,
			gin.H{
				"success": false,
				"message": "command cannot be empty",
			},
		)
		return
	}

	result, err := h.awsManager.ExecuteSSMCommand(
		c.Request.Context(),
		request.Command,
	)

	if err != nil {
		c.JSON(
			awsErrorStatus(err),
			gin.H{
				"success": false,
				"message": err.Error(),
			},
		)
		return
	}

	c.JSON(
		http.StatusOK,
		gin.H{
			"success": true,
			"data":    result,
		},
	)
}

// ------------------------------------------------------------
// Deploy Docker Container
// ------------------------------------------------------------

func (h *AWSHandler) DeployDockerContainer(
	c *gin.Context,
) {
	var request models.AWSDockerDeployRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(
			http.StatusBadRequest,
			gin.H{
				"success": false,
				"message": err.Error(),
			},
		)
		return
	}

	// --------------------------------------------------------
	// Validate request before calling AWS
	// --------------------------------------------------------

	if strings.TrimSpace(request.ImageName) == "" {
		c.JSON(
			http.StatusBadRequest,
			gin.H{
				"success": false,
				"message": "image name is required",
			},
		)
		return
	}

	if strings.TrimSpace(request.ContainerName) == "" {
		c.JSON(
			http.StatusBadRequest,
			gin.H{
				"success": false,
				"message": "container name is required",
			},
		)
		return
	}

	if request.ContainerPort <= 0 ||
		request.HostPort <= 0 {

		c.JSON(
			http.StatusBadRequest,
			gin.H{
				"success": false,
				"message": "container and host ports must be greater than zero",
			},
		)
		return
	}

	if request.ContainerPort > 65535 ||
		request.HostPort > 65535 {

		c.JSON(
			http.StatusBadRequest,
			gin.H{
				"success": false,
				"message": "container and host ports must be between 1 and 65535",
			},
		)
		return
	}

	result, err := h.awsManager.DeployDockerContainer(
		c.Request.Context(),
		request,
	)

	if err != nil {
		c.JSON(
			awsErrorStatus(err),
			gin.H{
				"success": false,
				"message": err.Error(),
			},
		)
		return
	}

	c.JSON(
		http.StatusOK,
		gin.H{
			"success": true,
			"data":    result,
		},
	)
}

// ------------------------------------------------------------
// AWS Error Classification
// ------------------------------------------------------------

func awsErrorStatus(err error) int {
	if err == nil {
		return http.StatusOK
	}

	message := strings.ToLower(
		err.Error(),
	)

	// SSM command was accepted but did not complete
	// within the backend polling window.
	if strings.Contains(
		message,
		"did not finish within the polling timeout",
	) {
		return http.StatusGatewayTimeout
	}

	// SSM reached the instance but the command itself failed.
	if strings.Contains(
		message,
		"ssm command failed with status",
	) {
		return http.StatusBadGateway
	}

	return http.StatusInternalServerError
}
