package services

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"time"

	"cloudops-studio/models"

	corev1 "k8s.io/api/core/v1"
	"k8s.io/apimachinery/pkg/api/resource"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/client-go/kubernetes"
	"k8s.io/client-go/tools/clientcmd"
	metricsclient "k8s.io/metrics/pkg/client/clientset/versioned"
)

type KubernetesTelemetryProvider struct {
	clientset        *kubernetes.Clientset
	metricsClientset *metricsclient.Clientset
}

func NewKubernetesTelemetryProvider() (*KubernetesTelemetryProvider, error) {
	kubeconfig := filepath.Join(
		os.Getenv("USERPROFILE"),
		".kube",
		"config",
	)

	config, err := clientcmd.BuildConfigFromFlags(
		"",
		kubeconfig,
	)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to load Kubernetes configuration: %w",
			err,
		)
	}

	clientset, err := kubernetes.NewForConfig(config)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to create Kubernetes client: %w",
			err,
		)
	}

	metricsClientset, err := metricsclient.NewForConfig(config)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to create Kubernetes metrics client: %w",
			err,
		)
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		10*time.Second,
	)
	defer cancel()

	_, err = clientset.CoreV1().Nodes().List(
		ctx,
		metav1.ListOptions{},
	)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to connect to Kubernetes cluster: %w",
			err,
		)
	}

	return &KubernetesTelemetryProvider{
		clientset:        clientset,
		metricsClientset: metricsClientset,
	}, nil
}

func (p *KubernetesTelemetryProvider) Name() string {
	return string(models.MetricSourceKubernetes)
}

func (p *KubernetesTelemetryProvider) Collect() ([]models.SystemMetric, error) {
	ctx, cancel := context.WithTimeout(
		context.Background(),
		10*time.Second,
	)
	defer cancel()

	// Fetch pod metrics in one request.
	podMetrics, err := p.metricsClientset.MetricsV1beta1().
		PodMetricses("").
		List(
			ctx,
			metav1.ListOptions{},
		)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to collect Kubernetes pod metrics: %w",
			err,
		)
	}

	// Fetch all pods in one request instead of doing
	// one GET request for every pod.
	pods, err := p.clientset.CoreV1().
		Pods("").
		List(
			ctx,
			metav1.ListOptions{},
		)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to collect Kubernetes pods: %w",
			err,
		)
	}

	// Build a local lookup:
	// namespace/name -> pod
	podLookup := make(
		map[string]*corev1.Pod,
		len(pods.Items),
	)

	for i := range pods.Items {
		pod := &pods.Items[i]

		key := fmt.Sprintf(
			"%s/%s",
			pod.Namespace,
			pod.Name,
		)

		podLookup[key] = pod
	}

	metrics := make(
		[]models.SystemMetric,
		0,
		len(podMetrics.Items),
	)

	now := time.Now().UTC()

	for _, podMetric := range podMetrics.Items {
		key := fmt.Sprintf(
			"%s/%s",
			podMetric.Namespace,
			podMetric.Name,
		)

		pod, exists := podLookup[key]

		if !exists {
			continue
		}

		var cpuUsageCores float64
		var memoryUsageBytes uint64

		for _, container := range podMetric.Containers {
			cpuUsageCores += cpuQuantityToCores(
				container.Usage.Cpu(),
			)

			memoryUsageBytes += uint64(
				memoryQuantityToBytes(
					container.Usage.Memory(),
				),
			)
		}

		var cpuRequestCores float64
		var memoryRequestBytes uint64

		for _, container := range pod.Spec.Containers {
			if quantity, exists :=
				container.Resources.Requests[corev1.ResourceCPU]; exists {

				cpuRequestCores +=
					quantity.AsApproximateFloat64()
			}

			if quantity, exists :=
				container.Resources.Requests[corev1.ResourceMemory]; exists {

				memoryRequestBytes += uint64(
					quantity.Value(),
				)
			}
		}

		cpuUtilization := calculateUtilization(
			cpuUsageCores,
			cpuRequestCores,
		)

		memoryUtilization := calculateUtilization(
			float64(memoryUsageBytes),
			float64(memoryRequestBytes),
		)

		metrics = append(
			metrics,
			models.SystemMetric{
				Source: models.MetricSourceKubernetes,

				ResourceID: fmt.Sprintf(
					"%s/%s",
					podMetric.Namespace,
					podMetric.Name,
				),

				ResourceType: models.ResourceTypePod,

				CPUUsage:    cpuUsageCores,
				MemoryUsage: float64(memoryUsageBytes),

				CPUUtilizationPercent:    cpuUtilization,
				MemoryUtilizationPercent: memoryUtilization,

				DiskUsage:       0,
				NetworkSent:     0,
				NetworkReceived: 0,
				Uptime:          0,

				Timestamp: now,
			},
		)
	}

	return metrics, nil
}

func cpuQuantityToCores(
	value *resource.Quantity,
) float64 {
	if value == nil {
		return 0
	}

	return value.AsApproximateFloat64()
}

func memoryQuantityToBytes(
	value *resource.Quantity,
) int64 {
	if value == nil {
		return 0
	}

	return value.Value()
}

func calculateUtilization(
	usage float64,
	request float64,
) float64 {
	if request <= 0 {
		return 0
	}

	utilization := (usage / request) * 100

	if utilization < 0 {
		return 0
	}

	if utilization > 100 {
		return 100
	}

	return utilization
}
