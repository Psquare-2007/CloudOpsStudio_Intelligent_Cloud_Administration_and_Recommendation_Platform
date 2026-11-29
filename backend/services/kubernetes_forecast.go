package services

import (
	"context"
	"fmt"
	"sort"
	"time"

	appsv1 "k8s.io/api/apps/v1"
	corev1 "k8s.io/api/core/v1"

	"cloudops-studio/models"

	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
)

type kubernetesDeploymentForecastSeries struct {
	Timestamp time.Time
	CPU       float64
	Memory    float64
}

func GenerateKubernetesDeploymentForecastDemand(
	request ForecastDemandRequest,
) (models.ForecastDemand, error) {

	namespace, deploymentName, err :=
		ParseKubernetesResourceID(request.ResourceID)

	if err != nil {
		return models.ForecastDemand{}, err
	}

	manager, err := NewKubernetesManager()

	if err != nil {
		return models.ForecastDemand{}, fmt.Errorf(
			"failed to initialize Kubernetes manager: %w",
			err,
		)
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		10*time.Second,
	)
	defer cancel()

	deployment, err :=
		manager.clientset.
			AppsV1().
			Deployments(namespace).
			Get(
				ctx,
				deploymentName,
				metav1.GetOptions{},
			)

	if err != nil {
		return models.ForecastDemand{}, fmt.Errorf(
			"failed to get Kubernetes deployment %s/%s: %w",
			namespace,
			deploymentName,
			err,
		)
	}

	if deployment.Spec.Selector == nil {
		return models.ForecastDemand{}, fmt.Errorf(
			"deployment %s/%s has no selector",
			namespace,
			deploymentName,
		)
	}

	selector := metav1.FormatLabelSelector(
		deployment.Spec.Selector,
	)

	pods, err :=
		manager.clientset.
			CoreV1().
			Pods(namespace).
			List(
				ctx,
				metav1.ListOptions{
					LabelSelector: selector,
				},
			)

	if err != nil {
		return models.ForecastDemand{}, fmt.Errorf(
			"failed to get pods for deployment %s/%s: %w",
			namespace,
			deploymentName,
			err,
		)
	}

	if len(pods.Items) == 0 {
		return models.ForecastDemand{}, fmt.Errorf(
			"no pods found for deployment %s/%s",
			namespace,
			deploymentName,
		)
	}

	series, trainingPoints, err :=
		buildKubernetesDeploymentForecastSeries(
			pods.Items,
			request.History,
			request.Interval,
		)

	if err != nil {
		return models.ForecastDemand{}, err
	}

	if len(series) < 2 {
		return models.ForecastDemand{}, fmt.Errorf(
			"insufficient aggregated telemetry history for Kubernetes deployment forecasting",
		)
	}

	cpuPoints := make(
		[]TimeSeriesPoint,
		0,
		len(series),
	)

	memoryPoints := make(
		[]TimeSeriesPoint,
		0,
		len(series),
	)

	for _, point := range series {
		cpuPoints = append(
			cpuPoints,
			TimeSeriesPoint{
				Timestamp: point.Timestamp,
				Value:     point.CPU,
			},
		)

		memoryPoints = append(
			memoryPoints,
			TimeSeriesPoint{
				Timestamp: point.Timestamp,
				Value:     point.Memory,
			},
		)
	}

	cpuForecast, err :=
		generateAggregatedForecast(
			cpuPoints,
			request.Interval,
			request.Horizon,
		)

	if err != nil {
		return models.ForecastDemand{}, fmt.Errorf(
			"failed to generate deployment CPU forecast: %w",
			err,
		)
	}

	memoryForecast, err :=
		generateAggregatedForecast(
			memoryPoints,
			request.Interval,
			request.Horizon,
		)

	if err != nil {
		return models.ForecastDemand{}, fmt.Errorf(
			"failed to generate deployment memory forecast: %w",
			err,
		)
	}

	cpuCapacity, memoryCapacity :=
		getDeploymentCapacity(
			deployment,
			len(pods.Items),
		)

	if cpuCapacity <= 0 {
		return models.ForecastDemand{}, fmt.Errorf(
			"CPU capacity is unavailable for Kubernetes deployment %s/%s",
			namespace,
			deploymentName,
		)
	}

	if memoryCapacity == 0 {
		return models.ForecastDemand{}, fmt.Errorf(
			"memory capacity is unavailable for Kubernetes deployment %s/%s",
			namespace,
			deploymentName,
		)
	}

	points := make(
		[]models.ForecastDemandPoint,
		0,
		len(cpuForecast),
	)

	for index := range cpuForecast {

		if index >= len(memoryForecast) {
			break
		}

		cpuValue := cpuForecast[index].Value
		memoryValue := memoryForecast[index].Value

		cpuUtilization :=
			clampForecastUtilization(
				(cpuValue / cpuCapacity) * 100,
			)

		memoryUtilization :=
			clampForecastUtilization(
				(memoryValue / float64(memoryCapacity)) * 100,
			)

		points = append(
			points,
			models.ForecastDemandPoint{
				Timestamp: cpuForecast[index].Timestamp,

				CPUUtilizationPercent:    cpuUtilization,
				MemoryUtilizationPercent: memoryUtilization,

				CPUValue:    cpuValue,
				MemoryValue: memoryValue,

				CPUUnit:    "cores",
				MemoryUnit: "bytes",
			},
		)
	}

	if len(points) == 0 {
		return models.ForecastDemand{}, fmt.Errorf(
			"deployment forecast produced no forecast points",
		)
	}

	return models.ForecastDemand{
		Source:       models.MetricSourceKubernetes,
		ResourceID:   request.ResourceID,
		ResourceType: models.ResourceTypePod,

		Method: "deployment_aggregated_moving_average",

		TrainingPoints: trainingPoints,
		Horizon:        len(points),

		Points: points,
	}, nil
}

func buildKubernetesDeploymentForecastSeries(
	pods []corev1.Pod,
	history int,
	interval time.Duration,
) ([]kubernetesDeploymentForecastSeries, int, error) {

	if history <= 0 {
		history = 100
	}

	if history > 5000 {
		history = 5000
	}

	if interval <= 0 {
		interval = 10 * time.Second
	}

	buckets :=
		make(
			map[int64]*kubernetesDeploymentForecastSeries,
		)

	podCount := 0
	maxTrainingPoints := 0

	for _, pod := range pods {

		resourceID :=
			pod.Namespace + "/" + pod.Name

		metrics, err :=
			GetNormalizedTelemetry(
				NormalizedTelemetryQuery{
					Limit: history,
					Source: string(
						models.MetricSourceKubernetes,
					),
					ResourceID: resourceID,
				},
			)

		if err != nil {
			continue
		}

		if len(metrics) == 0 {
			continue
		}

		podCount++

		if len(metrics) > maxTrainingPoints {
			maxTrainingPoints = len(metrics)
		}

		for _, metric := range metrics {

			timestamp :=
				metric.Timestamp.Truncate(interval)

			key := timestamp.UnixNano()

			point, exists :=
				buckets[key]

			if !exists {
				point =
					&kubernetesDeploymentForecastSeries{
						Timestamp: timestamp,
					}

				buckets[key] = point
			}

			point.CPU += metric.CPUUsageCores

			point.Memory +=
				float64(metric.MemoryUsageBytes)
		}
	}

	if podCount == 0 {
		return nil, 0, fmt.Errorf(
			"no historical telemetry found for deployment pods",
		)
	}

	keys := make(
		[]int64,
		0,
		len(buckets),
	)

	for key := range buckets {
		keys = append(keys, key)
	}

	sort.Slice(
		keys,
		func(i, j int) bool {
			return keys[i] < keys[j]
		},
	)

	result := make(
		[]kubernetesDeploymentForecastSeries,
		0,
		len(keys),
	)

	for _, key := range keys {

		point := buckets[key]

		result = append(
			result,
			*point,
		)
	}

	return result, maxTrainingPoints, nil
}

func generateAggregatedForecast(
	points []TimeSeriesPoint,
	interval time.Duration,
	horizon int,
) ([]ForecastPoint, error) {

	if len(points) < 2 {
		return nil, fmt.Errorf(
			"insufficient points for forecasting",
		)
	}

	resampled :=
		ResampleTimeSeries(
			points,
			interval,
		)

	if len(resampled) < 2 {
		return nil, fmt.Errorf(
			"insufficient resampled points for forecasting",
		)
	}

	dataset :=
		BuildForecastDataset(
			resampled,
		)

	if len(dataset.Values) < 2 {
		return nil, fmt.Errorf(
			"insufficient forecast dataset",
		)
	}

	window := 5

	if len(dataset.Values) < window {
		window = len(dataset.Values)
	}

	result :=
		ForecastMovingAverage(
			dataset.Values,
			window,
			horizon,
		)

	lastTimestamp :=
		dataset.Timestamps[len(dataset.Timestamps)-1]

	forecast := make(
		[]ForecastPoint,
		0,
		len(result.Forecast),
	)

	for index, value := range result.Forecast {

		forecast = append(
			forecast,
			ForecastPoint{
				Timestamp: lastTimestamp.Add(
					interval *
						time.Duration(index+1),
				),
				Value: value,
			},
		)
	}

	return forecast, nil
}

func getDeploymentCapacity(
	deployment *appsv1.Deployment,
	podCount int,
) (float64, uint64) {

	if podCount < 1 {
		podCount = 1
	}

	var cpuPerPod float64
	var memoryPerPod uint64

	for _, container := range deployment.Spec.Template.Spec.Containers {

		if quantity, exists :=
			container.Resources.Limits["cpu"]; exists {

			cpuPerPod +=
				quantity.AsApproximateFloat64()
		}

		if quantity, exists :=
			container.Resources.Limits["memory"]; exists {

			memoryPerPod +=
				uint64(quantity.Value())
		}
	}

	cpuCapacity :=
		cpuPerPod * float64(podCount)

	memoryCapacity :=
		memoryPerPod * uint64(podCount)

	return cpuCapacity, memoryCapacity
}
