package services

import (
	"context"
	"fmt"
	"math"
	"time"

	"cloudops-studio/models"

	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
)

type ForecastDemandRequest struct {
	Source     string
	ResourceID string
	Interval   time.Duration
	Horizon    int
	History    int
}

func GenerateForecastDemand(
	request ForecastDemandRequest,
) (models.ForecastDemand, error) {

	if request.Source == "" {
		return models.ForecastDemand{}, fmt.Errorf(
			"source is required",
		)
	}

	if request.ResourceID == "" {
		return models.ForecastDemand{}, fmt.Errorf(
			"resource_id is required",
		)
	}

	if request.Interval <= 0 {
		request.Interval = 10 * time.Second
	}

	if request.Horizon <= 0 {
		request.Horizon = 6
	}

	if request.Horizon > 100 {
		request.Horizon = 100
	}

	if request.History <= 0 {
		request.History = 100
	}

	if request.History > 5000 {
		request.History = 5000
	}

	if models.MetricSource(request.Source) ==
		models.MetricSourceKubernetes {

		return GenerateKubernetesDeploymentForecastDemand(
			request,
		)
	}

	cpuForecast, err :=
		GenerateForecast(
			ForecastRequest{
				Source:     request.Source,
				ResourceID: request.ResourceID,
				Metric:     "cpu",
				Interval:   request.Interval,
				Horizon:    request.Horizon,
				History:    request.History,
			},
		)

	if err != nil {
		return models.ForecastDemand{}, fmt.Errorf(
			"failed to generate CPU forecast: %w",
			err,
		)
	}

	memoryForecast, err :=
		GenerateForecast(
			ForecastRequest{
				Source:     request.Source,
				ResourceID: request.ResourceID,
				Metric:     "memory",
				Interval:   request.Interval,
				Horizon:    request.Horizon,
				History:    request.History,
			},
		)

	if err != nil {
		return models.ForecastDemand{}, fmt.Errorf(
			"failed to generate memory forecast: %w",
			err,
		)
	}

	if len(cpuForecast.Forecast) !=
		len(memoryForecast.Forecast) {

		return models.ForecastDemand{}, fmt.Errorf(
			"CPU and memory forecast horizons do not match",
		)
	}

	cpuCapacity, memoryCapacity, err :=
		getResourceCapacity(
			request.Source,
			request.ResourceID,
		)

	if err != nil {
		return models.ForecastDemand{}, err
	}

	points :=
		make(
			[]models.ForecastDemandPoint,
			0,
			len(cpuForecast.Forecast),
		)

	for i := range cpuForecast.Forecast {

		cpuValue :=
			cpuForecast.Forecast[i].Value

		memoryValue :=
			memoryForecast.Forecast[i].Value

		cpuUtilization, err :=
			normalizeCPUForecast(
				cpuValue,
				cpuForecast.Unit,
				cpuCapacity,
			)

		if err != nil {
			return models.ForecastDemand{}, err
		}

		memoryUtilization, err :=
			normalizeMemoryForecast(
				memoryValue,
				memoryForecast.Unit,
				memoryCapacity,
			)

		if err != nil {
			return models.ForecastDemand{}, err
		}

		points =
			append(
				points,
				models.ForecastDemandPoint{
					Timestamp: cpuForecast.Forecast[i].Timestamp,

					CPUUtilizationPercent: cpuUtilization,

					MemoryUtilizationPercent: memoryUtilization,

					CPUValue: cpuValue,

					MemoryValue: memoryValue,

					CPUUnit: cpuForecast.Unit,

					MemoryUnit: memoryForecast.Unit,
				},
			)
	}

	return models.ForecastDemand{
		Source:       cpuForecast.Source,
		ResourceID:   cpuForecast.ResourceID,
		ResourceType: cpuForecast.ResourceType,

		Method: cpuForecast.Method,

		TrainingPoints: minInt(
			cpuForecast.TrainingPoints,
			memoryForecast.TrainingPoints,
		),

		Horizon: cpuForecast.Horizon,

		Points: points,
	}, nil
}

func getResourceCapacity(
	source string,
	resourceID string,
) (float64, uint64, error) {

	switch models.MetricSource(source) {

	case models.MetricSourceKubernetes:

		namespace, deploymentName, err :=
			ParseKubernetesResourceID(
				resourceID,
			)

		if err != nil {
			return 0, 0, err
		}

		manager, err :=
			NewKubernetesManager()

		if err != nil {
			return 0, 0, fmt.Errorf(
				"failed to initialize Kubernetes manager: %w",
				err,
			)
		}

		deployment, err :=
			manager.clientset.
				AppsV1().
				Deployments(namespace).
				Get(
					context.Background(),
					deploymentName,
					metav1.GetOptions{},
				)

		if err != nil {
			return 0, 0, fmt.Errorf(
				"failed to get Kubernetes deployment %s/%s: %w",
				namespace,
				deploymentName,
				err,
			)
		}

		var cpuCapacity float64
		var memoryCapacity uint64

		for _, container := range deployment.Spec.Template.Spec.Containers {

			if quantity, exists :=
				container.Resources.Limits["cpu"]; exists {

				cpuCapacity +=
					quantity.AsApproximateFloat64()
			}

			if quantity, exists :=
				container.Resources.Limits["memory"]; exists {

				memoryCapacity +=
					uint64(quantity.Value())
			}
		}

		return cpuCapacity, memoryCapacity, nil

	default:
		return 0, 0, nil
	}
}

func normalizeCPUForecast(
	value float64,
	unit string,
	capacity float64,
) (float64, error) {

	switch unit {

	case "percent":
		return clampForecastUtilization(value), nil

	case "cores":

		if capacity <= 0 {
			return 0, fmt.Errorf(
				"CPU capacity is unavailable for cores-based forecast",
			)
		}

		return clampForecastUtilization(
			(value / capacity) * 100,
		), nil

	default:
		return 0, fmt.Errorf(
			"unsupported CPU forecast unit: %s",
			unit,
		)
	}
}

func normalizeMemoryForecast(
	value float64,
	unit string,
	capacity uint64,
) (float64, error) {

	switch unit {

	case "percent":
		return clampForecastUtilization(value), nil

	case "bytes":

		if capacity == 0 {
			return 0, fmt.Errorf(
				"memory capacity is unavailable for bytes-based forecast",
			)
		}

		return clampForecastUtilization(
			(value / float64(capacity)) * 100,
		), nil

	default:
		return 0, fmt.Errorf(
			"unsupported memory forecast unit: %s",
			unit,
		)
	}
}

func clampForecastUtilization(
	value float64,
) float64 {

	if math.IsNaN(value) ||
		math.IsInf(value, 0) {
		return 0
	}

	if value < 0 {
		return 0
	}

	if value > 100 {
		return 100
	}

	return value
}

func minInt(
	a int,
	b int,
) int {

	if a < b {
		return a
	}

	return b
}
