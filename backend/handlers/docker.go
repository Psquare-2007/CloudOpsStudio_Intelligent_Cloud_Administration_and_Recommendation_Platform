package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"cloudops-studio/services"
	"cloudops-studio/utils"
)

type DockerHandler struct {
	manager *services.DockerManager
}

func NewDockerHandler(
	manager *services.DockerManager,
) *DockerHandler {
	return &DockerHandler{
		manager: manager,
	}
}

// ---------------------------------------------------------
// List Containers
// ---------------------------------------------------------

func (h *DockerHandler) ListContainers(c *gin.Context) {
	containers, err := h.manager.ListContainers()

	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to list Docker containers",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		containers,
	)
}

// ---------------------------------------------------------
// Start Container
// ---------------------------------------------------------

func (h *DockerHandler) StartContainer(c *gin.Context) {
	containerID := c.Param("id")

	if containerID == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Container ID is required",
		)
		return
	}

	if err := h.manager.StartContainer(containerID); err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to start Docker container",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"message": "Docker container started successfully",
			"id":      containerID,
		},
	)
}

// ---------------------------------------------------------
// Stop Container
// ---------------------------------------------------------

func (h *DockerHandler) StopContainer(c *gin.Context) {
	containerID := c.Param("id")

	if containerID == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Container ID is required",
		)
		return
	}

	if err := h.manager.StopContainer(containerID); err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to stop Docker container",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"message": "Docker container stopped successfully",
			"id":      containerID,
		},
	)
}

// ---------------------------------------------------------
// Restart Container
// ---------------------------------------------------------

func (h *DockerHandler) RestartContainer(c *gin.Context) {
	containerID := c.Param("id")

	if containerID == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Container ID is required",
		)
		return
	}

	if err := h.manager.RestartContainer(containerID); err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to restart Docker container",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"message": "Docker container restarted successfully",
			"id":      containerID,
		},
	)
}

// ---------------------------------------------------------
// Inspect Container
// ---------------------------------------------------------

func (h *DockerHandler) InspectContainer(c *gin.Context) {
	containerID := c.Param("id")

	if containerID == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Container ID is required",
		)
		return
	}

	containerInfo, err := h.manager.InspectContainer(
		containerID,
	)

	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to inspect Docker container",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		containerInfo,
	)
}

// ---------------------------------------------------------
// Container Logs
// ---------------------------------------------------------

func (h *DockerHandler) LogsContainer(c *gin.Context) {
	containerID := c.Param("id")

	if containerID == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Container ID is required",
		)
		return
	}

	logs, err := h.manager.LogsContainer(containerID)

	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to retrieve Docker container logs",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"logs": logs,
			"id":   containerID,
		},
	)
}

// ---------------------------------------------------------
// Remove Container
// ---------------------------------------------------------

func (h *DockerHandler) RemoveContainer(c *gin.Context) {
	containerID := c.Param("id")

	if containerID == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Container ID is required",
		)
		return
	}

	if err := h.manager.RemoveContainer(containerID); err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to remove Docker container",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"message": "Docker container removed successfully",
			"id":      containerID,
		},
	)
}

// ---------------------------------------------------------
// Container Stats
// ---------------------------------------------------------

func (h *DockerHandler) ContainerStats(c *gin.Context) {
	containerID := c.Param("id")

	if containerID == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Container ID is required",
		)
		return
	}

	stats, err := h.manager.ContainerStats(
		containerID,
	)

	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to retrieve Docker container stats",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"id":    containerID,
			"stats": stats,
		},
	)
}

// ---------------------------------------------------------
// List Images
// ---------------------------------------------------------

func (h *DockerHandler) ListImages(c *gin.Context) {
	images, err := h.manager.ListImages()

	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to list Docker images",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		images,
	)
}

// ---------------------------------------------------------
// Pull Image
// ---------------------------------------------------------

type PullImageRequest struct {
	Image string `json:"image" binding:"required"`
}

func (h *DockerHandler) PullImage(c *gin.Context) {
	var request PullImageRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Image name is required",
		)
		return
	}

	if err := h.manager.PullImage(request.Image); err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to pull Docker image",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"message": "Docker image pulled successfully",
			"image":   request.Image,
		},
	)
}
