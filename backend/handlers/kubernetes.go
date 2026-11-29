package handlers

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"cloudops-studio/services"
	"cloudops-studio/utils"
)

type KubernetesHandler struct {
	manager *services.KubernetesManager
}

func NewKubernetesHandler(
	manager *services.KubernetesManager,
) *KubernetesHandler {
	return &KubernetesHandler{
		manager: manager,
	}
}

// ---------------------------------------------------------
// Pods
// ---------------------------------------------------------

func (h *KubernetesHandler) ListPods(c *gin.Context) {
	namespace := c.DefaultQuery("namespace", "default")

	pods, err := h.manager.ListPods(namespace)
	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to list Kubernetes pods",
		)
		return
	}

	utils.Success(c, http.StatusOK, pods)
}

func (h *KubernetesHandler) GetPod(c *gin.Context) {
	namespace := c.DefaultQuery("namespace", "default")
	name := c.Param("name")

	if name == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Pod name is required",
		)
		return
	}

	pod, err := h.manager.GetPod(namespace, name)
	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to get Kubernetes pod",
		)
		return
	}

	utils.Success(c, http.StatusOK, pod)
}

func (h *KubernetesHandler) DeletePod(c *gin.Context) {
	namespace := c.DefaultQuery("namespace", "default")
	podName := c.Query("pod")

	if podName == "" {
		podName = c.Param("name")
	}

	if podName == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Pod name is required",
		)
		return
	}

	if err := h.manager.DeletePod(namespace, podName); err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to delete Kubernetes pod",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"message":   "Kubernetes pod deleted successfully",
			"name":      podName,
			"namespace": namespace,
		},
	)
}

func (h *KubernetesHandler) GetPodLogs(c *gin.Context) {
	namespace := c.DefaultQuery("namespace", "default")
	podName := c.Query("pod")

	if podName == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Pod name is required",
		)
		return
	}

	logs, err := h.manager.GetPodLogs(
		namespace,
		podName,
	)
	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to get Kubernetes pod logs",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"namespace": namespace,
			"pod":       podName,
			"logs":      logs,
		},
	)
}

// ---------------------------------------------------------
// Nodes
// ---------------------------------------------------------

func (h *KubernetesHandler) ListNodes(c *gin.Context) {
	nodes, err := h.manager.ListNodes()
	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to list Kubernetes nodes",
		)
		return
	}

	utils.Success(c, http.StatusOK, nodes)
}

func (h *KubernetesHandler) GetNode(c *gin.Context) {
	name := c.Param("name")

	if name == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Node name is required",
		)
		return
	}

	node, err := h.manager.GetNode(name)
	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to get Kubernetes node",
		)
		return
	}

	utils.Success(c, http.StatusOK, node)
}

// ---------------------------------------------------------
// Services
// ---------------------------------------------------------

func (h *KubernetesHandler) ListServices(c *gin.Context) {
	namespace := c.DefaultQuery("namespace", "default")

	servicesList, err := h.manager.ListServices(namespace)
	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to list Kubernetes services",
		)
		return
	}

	utils.Success(c, http.StatusOK, servicesList)
}

// ---------------------------------------------------------
// Events
// ---------------------------------------------------------

func (h *KubernetesHandler) ListEvents(c *gin.Context) {
	namespace := c.DefaultQuery("namespace", "default")

	events, err := h.manager.ListEvents(namespace)
	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to list Kubernetes events",
		)
		return
	}

	utils.Success(c, http.StatusOK, events)
}

// ---------------------------------------------------------
// Deployments
// ---------------------------------------------------------

func (h *KubernetesHandler) ListDeployments(c *gin.Context) {
	namespace := c.DefaultQuery("namespace", "default")

	deployments, err := h.manager.ListDeployments(namespace)
	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to list Kubernetes deployments",
		)
		return
	}

	utils.Success(c, http.StatusOK, deployments)
}

func (h *KubernetesHandler) GetDeployment(c *gin.Context) {
	namespace := c.DefaultQuery("namespace", "default")
	name := c.Param("name")

	if name == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Deployment name is required",
		)
		return
	}

	deployment, err := h.manager.GetDeployment(
		namespace,
		name,
	)
	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to get Kubernetes deployment",
		)
		return
	}

	utils.Success(c, http.StatusOK, deployment)
}

// ---------------------------------------------------------
// Deployment scale
// ---------------------------------------------------------

type scaleDeploymentRequest struct {
	Namespace  string `json:"namespace"`
	Deployment string `json:"deployment"`
	Replicas   int32  `json:"replicas"`
}

func (h *KubernetesHandler) ScaleDeployment(c *gin.Context) {
	var request scaleDeploymentRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Invalid deployment scale request",
		)
		return
	}

	if request.Namespace == "" {
		request.Namespace = "default"
	}

	if request.Deployment == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Deployment name is required",
		)
		return
	}

	if request.Replicas < 0 {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Replicas must be a non-negative integer",
		)
		return
	}

	if err := h.manager.ScaleDeployment(
		request.Namespace,
		request.Deployment,
		request.Replicas,
	); err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to scale Kubernetes deployment",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"message":   "Kubernetes deployment scaled successfully",
			"name":      request.Deployment,
			"namespace": request.Namespace,
			"replicas":  request.Replicas,
		},
	)
}

// ---------------------------------------------------------
// Deployment restart
// ---------------------------------------------------------

type deploymentRequest struct {
	Namespace  string `json:"namespace"`
	Deployment string `json:"deployment"`
}

func (h *KubernetesHandler) RestartDeployment(c *gin.Context) {
	var request deploymentRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Invalid deployment restart request",
		)
		return
	}

	if request.Namespace == "" {
		request.Namespace = "default"
	}

	if request.Deployment == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Deployment name is required",
		)
		return
	}

	if err := h.manager.RestartDeployment(
		request.Namespace,
		request.Deployment,
	); err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to restart Kubernetes deployment",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"message":   "Kubernetes deployment restarted successfully",
			"name":      request.Deployment,
			"namespace": request.Namespace,
		},
	)
}

// ---------------------------------------------------------
// Rollout status
// ---------------------------------------------------------

func (h *KubernetesHandler) GetRolloutStatus(c *gin.Context) {
	namespace := c.DefaultQuery("namespace", "default")
	name := c.Param("name")

	if name == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Deployment name is required",
		)
		return
	}

	status, err := h.manager.GetRolloutStatus(
		namespace,
		name,
	)
	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to get Kubernetes rollout status",
		)
		return
	}

	utils.Success(c, http.StatusOK, status)
}

// ---------------------------------------------------------
// Rollout history
// ---------------------------------------------------------

func (h *KubernetesHandler) GetRolloutHistory(c *gin.Context) {
	namespace := c.DefaultQuery("namespace", "default")
	name := c.Param("name")

	if name == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Deployment name is required",
		)
		return
	}

	history, err := h.manager.GetRolloutHistory(
		namespace,
		name,
	)
	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to get Kubernetes rollout history",
		)
		return
	}

	utils.Success(c, http.StatusOK, history)
}

// ---------------------------------------------------------
// Rollback
// ---------------------------------------------------------

type rollbackRequest struct {
	Namespace  string `json:"namespace"`
	Deployment string `json:"deployment"`
	Revision   int64  `json:"revision"`
}

func (h *KubernetesHandler) RollbackDeployment(c *gin.Context) {
	var request rollbackRequest

	if err := c.ShouldBindJSON(&request); err != nil {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Invalid deployment rollback request",
		)
		return
	}

	if request.Namespace == "" {
		request.Namespace = "default"
	}

	if request.Deployment == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Deployment name is required",
		)
		return
	}

	if request.Revision <= 0 {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Revision must be greater than zero",
		)
		return
	}

	if err := h.manager.RollbackDeployment(
		request.Namespace,
		request.Deployment,
		request.Revision,
	); err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to rollback Kubernetes deployment",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"message":   "Kubernetes deployment rolled back successfully",
			"name":      request.Deployment,
			"namespace": request.Namespace,
			"revision":  request.Revision,
		},
	)
}

// ---------------------------------------------------------
// Deployment replicas
// ---------------------------------------------------------

func (h *KubernetesHandler) GetDeploymentReplicas(c *gin.Context) {
	namespace := c.DefaultQuery("namespace", "default")
	name := c.Param("name")

	if name == "" {
		utils.Error(
			c,
			http.StatusBadRequest,
			"Deployment name is required",
		)
		return
	}

	desired, ready, available, err := h.manager.GetDeploymentReplicas(
		namespace,
		name,
	)
	if err != nil {
		utils.Error(
			c,
			http.StatusInternalServerError,
			"Failed to get deployment replicas",
		)
		return
	}

	utils.Success(
		c,
		http.StatusOK,
		gin.H{
			"namespace":  namespace,
			"deployment": name,
			"desired":    desired,
			"ready":      ready,
			"available":  available,
		},
	)
}

// Keep strconv referenced if older code paths are restored.
var _ = strconv.IntSize
