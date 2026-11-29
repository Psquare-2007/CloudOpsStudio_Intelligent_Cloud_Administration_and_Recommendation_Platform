package services

import (
	"context"
	"fmt"
	"strings"
	"time"

	"cloudops-studio/models"

	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
)

func BuildKubernetesDigitalTwin(
	manager *KubernetesManager,
	telemetryManager *TelemetryManager,
	namespace string,
	deploymentName string,
) (models.DigitalTwin, error) {

	if manager == nil {
		return models.DigitalTwin{}, fmt.Errorf(
			"Kubernetes manager is not initialized",
		)
	}

	if telemetryManager == nil {
		return models.DigitalTwin{}, fmt.Errorf(
			"Telemetry manager is not initialized",
		)
	}

	ctx := context.Background()

	deployment, err := manager.clientset.
		AppsV1().
		Deployments(namespace).
		Get(
			ctx,
			deploymentName,
			metav1.GetOptions{},
		)

	if err != nil {
		return models.DigitalTwin{}, fmt.Errorf(
			"failed to get Kubernetes deployment %s/%s: %w",
			namespace,
			deploymentName,
			err,
		)
	}

	desired := int32(0)

	if deployment.Spec.Replicas != nil {
		desired = *deployment.Spec.Replicas
	}

	ready := deployment.Status.ReadyReplicas
	available := deployment.Status.AvailableReplicas

	resourceID := namespace + "/" + deploymentName

	if deployment.Spec.Selector == nil {
		return models.DigitalTwin{}, fmt.Errorf(
			"deployment %s has no selector",
			resourceID,
		)
	}

	selector := metav1.FormatLabelSelector(
		deployment.Spec.Selector,
	)

	pods, err := manager.clientset.
		CoreV1().
		Pods(namespace).
		List(
			ctx,
			metav1.ListOptions{
				LabelSelector: selector,
			},
		)

	if err != nil {
		return models.DigitalTwin{}, fmt.Errorf(
			"failed to get pods for deployment %s: %w",
			resourceID,
			err,
		)
	}

	/*
		Collect live telemetry using the same TelemetryManager
		used by the monitoring endpoint.
	*/
	liveMetrics, err := telemetryManager.CollectAll()

	if err != nil {
		return models.DigitalTwin{}, fmt.Errorf(
			"failed to collect Kubernetes telemetry: %w",
			err,
		)
	}

	var cpuUsageCores float64
	var memoryUsageBytes uint64
	var latestTimestamp time.Time

	telemetryFound := 0

	for _, pod := range pods.Items {

		podResourceID := namespace + "/" + pod.Name

		for _, metric := range liveMetrics {

			if metric.Source != models.MetricSourceKubernetes {
				continue
			}

			if metric.ResourceID != podResourceID {
				continue
			}

			cpuUsageCores += metric.CPUUsage

			memoryUsageBytes += uint64(
				metric.MemoryUsage,
			)

			if metric.Timestamp.After(latestTimestamp) {
				latestTimestamp = metric.Timestamp
			}

			telemetryFound++

			break
		}
	}

	var cpuLimitCores float64
	var memoryLimitBytes uint64

	for _, container := range deployment.Spec.Template.Spec.Containers {

		if cpuLimit, exists :=
			container.Resources.Limits["cpu"]; exists {

			cpuLimitCores +=
				cpuLimit.AsApproximateFloat64()
		}

		if memoryLimit, exists :=
			container.Resources.Limits["memory"]; exists {

			memoryLimitBytes +=
				uint64(memoryLimit.Value())
		}
	}

	cpuUtilizationPercent := 0.0

	if cpuLimitCores > 0 {
		cpuUtilizationPercent =
			(cpuUsageCores /
				cpuLimitCores) *
				100
	}

	memoryUtilizationPercent := 0.0

	if memoryLimitBytes > 0 {
		memoryUtilizationPercent =
			(float64(memoryUsageBytes) /
				float64(memoryLimitBytes)) *
				100
	}

	if cpuUtilizationPercent > 100 {
		cpuUtilizationPercent = 100
	}

	if memoryUtilizationPercent > 100 {
		memoryUtilizationPercent = 100
	}

	status := "unknown"

	switch {
	case available == 0:
		status = "unavailable"

	case ready < desired:
		status = "degraded"

	case ready == desired:
		status = "healthy"
	}

	if telemetryFound == 0 {
		status = "no_telemetry"
	}

	resource := models.TwinResource{
		Source:       models.MetricSourceKubernetes,
		ResourceID:   resourceID,
		ResourceType: models.ResourceTypePod,

		CPUUsageCores:         cpuUsageCores,
		CPUUtilizationPercent: cpuUtilizationPercent,

		MemoryUsageBytes:         memoryUsageBytes,
		MemoryUtilizationPercent: memoryUtilizationPercent,

		Replicas:          int(ready),
		DesiredReplicas:   int(desired),
		AvailableReplicas: int(available),

		Status:    status,
		Timestamp: latestTimestamp,
	}

	return models.DigitalTwin{
		ID: "kubernetes:" + resourceID,

		Resources: []models.TwinResource{
			resource,
		},

		CreatedAt: time.Now(),
	}, nil
}

func ParseKubernetesResourceID(
	resourceID string,
) (string, string, error) {

	parts := strings.SplitN(
		resourceID,
		"/",
		2,
	)

	if len(parts) != 2 ||
		parts[0] == "" ||
		parts[1] == "" {

		return "", "", fmt.Errorf(
			"invalid Kubernetes resource ID: %s",
			resourceID,
		)
	}

	return parts[0], parts[1], nil
}
