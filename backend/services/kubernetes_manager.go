package services

import (
	"context"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"time"

	appsv1 "k8s.io/api/apps/v1"
	corev1 "k8s.io/api/core/v1"
	metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
	"k8s.io/apimachinery/pkg/labels"
	"k8s.io/client-go/kubernetes"
	"k8s.io/client-go/tools/clientcmd"
)

type KubernetesManager struct {
	clientset *kubernetes.Clientset
}

// ---------------------------------------------------------
// Response models
// ---------------------------------------------------------

type KubernetesPodInfo struct {
	Name      string `json:"name"`
	Namespace string `json:"namespace"`
	Status    string `json:"status"`
	Ready     bool   `json:"ready"`
	Restarts  int32  `json:"restarts"`
}

type KubernetesNodeInfo struct {
	Name   string `json:"name"`
	Status string `json:"status"`
	Role   string `json:"role"`
}

type KubernetesDeploymentInfo struct {
	Name              string `json:"name"`
	Namespace         string `json:"namespace"`
	Replicas          int32  `json:"replicas"`
	ReadyReplicas     int32  `json:"ready_replicas"`
	AvailableReplicas int32  `json:"available_replicas"`
}

type KubernetesServiceInfo struct {
	Name        string   `json:"name"`
	Namespace   string   `json:"namespace"`
	Type        string   `json:"type"`
	ClusterIP   string   `json:"cluster_ip"`
	ExternalIPs []string `json:"external_ips"`
	Ports       []string `json:"ports"`
}

type KubernetesEventInfo struct {
	Name           string `json:"name"`
	Namespace      string `json:"namespace"`
	Type           string `json:"type"`
	Reason         string `json:"reason"`
	Message        string `json:"message"`
	Object         string `json:"object"`
	Count          int32  `json:"count"`
	LastTimestamp  string `json:"last_timestamp"`
	FirstTimestamp string `json:"first_timestamp"`
}

type KubernetesRolloutStatus struct {
	Name              string `json:"name"`
	Namespace         string `json:"namespace"`
	Revision          int64  `json:"revision"`
	DesiredReplicas   int32  `json:"desired_replicas"`
	UpdatedReplicas   int32  `json:"updated_replicas"`
	ReadyReplicas     int32  `json:"ready_replicas"`
	AvailableReplicas int32  `json:"available_replicas"`
	Unavailable       int32  `json:"unavailable_replicas"`
	Progressing       bool   `json:"progressing"`
	Available         bool   `json:"available"`
	Complete          bool   `json:"complete"`
}

type KubernetesRolloutHistoryItem struct {
	Revision    int64             `json:"revision"`
	Name        string            `json:"name"`
	CreatedAt   string            `json:"created_at"`
	Replicas    int32             `json:"replicas"`
	Available   int32             `json:"available"`
	Ready       int32             `json:"ready"`
	Annotations map[string]string `json:"annotations,omitempty"`
}

type KubernetesPodDetails struct {
	Name        string                    `json:"name"`
	Namespace   string                    `json:"namespace"`
	Status      string                    `json:"status"`
	NodeName    string                    `json:"node_name"`
	PodIP       string                    `json:"pod_ip"`
	HostIP      string                    `json:"host_ip"`
	CreatedAt   string                    `json:"created_at"`
	Labels      map[string]string         `json:"labels"`
	Annotations map[string]string         `json:"annotations"`
	Containers  []KubernetesContainerInfo `json:"containers"`
}

type KubernetesContainerInfo struct {
	Name         string `json:"name"`
	Image        string `json:"image"`
	Ready        bool   `json:"ready"`
	RestartCount int32  `json:"restart_count"`
	State        string `json:"state"`
}

type KubernetesNodeDetails struct {
	Name         string            `json:"name"`
	Status       string            `json:"status"`
	Role         string            `json:"role"`
	Labels       map[string]string `json:"labels"`
	Annotations  map[string]string `json:"annotations"`
	Kubelet      string            `json:"kubelet_version"`
	OSImage      string            `json:"os_image"`
	Architecture string            `json:"architecture"`
	CPU          string            `json:"cpu"`
	Memory       string            `json:"memory"`
}

// ---------------------------------------------------------
// Constructor
// ---------------------------------------------------------

func NewKubernetesManager() (*KubernetesManager, error) {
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

	return &KubernetesManager{
		clientset: clientset,
	}, nil
}

// ---------------------------------------------------------
// Pods
// ---------------------------------------------------------

func (m *KubernetesManager) ListPods(
	namespace string,
) ([]KubernetesPodInfo, error) {
	if namespace == "" {
		namespace = "default"
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	pods, err := m.clientset.CoreV1().
		Pods(namespace).
		List(ctx, metav1.ListOptions{})
	if err != nil {
		return nil, fmt.Errorf(
			"failed to list Kubernetes pods: %w",
			err,
		)
	}

	result := make(
		[]KubernetesPodInfo,
		0,
		len(pods.Items),
	)

	for _, pod := range pods.Items {
		restarts := int32(0)
		ready := true

		for _, status := range pod.Status.ContainerStatuses {
			restarts += status.RestartCount

			if !status.Ready {
				ready = false
			}
		}

		if len(pod.Status.ContainerStatuses) == 0 {
			ready = false
		}

		result = append(
			result,
			KubernetesPodInfo{
				Name:      pod.Name,
				Namespace: pod.Namespace,
				Status:    string(pod.Status.Phase),
				Ready:     ready,
				Restarts:  restarts,
			},
		)
	}

	return result, nil
}

func (m *KubernetesManager) GetPod(
	namespace string,
	name string,
) (KubernetesPodDetails, error) {
	if namespace == "" {
		namespace = "default"
	}

	if name == "" {
		return KubernetesPodDetails{},
			fmt.Errorf("pod name is required")
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	pod, err := m.clientset.CoreV1().
		Pods(namespace).
		Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		return KubernetesPodDetails{},
			fmt.Errorf("failed to get pod %s: %w", name, err)
	}

	containers := make(
		[]KubernetesContainerInfo,
		0,
		len(pod.Spec.Containers),
	)

	statusMap := make(
		map[string]corev1.ContainerStatus,
	)

	for _, status := range pod.Status.ContainerStatuses {
		statusMap[status.Name] = status
	}

	for _, container := range pod.Spec.Containers {
		info := KubernetesContainerInfo{
			Name:  container.Name,
			Image: container.Image,
		}

		if status, ok := statusMap[container.Name]; ok {
			info.Ready = status.Ready
			info.RestartCount = status.RestartCount

			if status.State.Running != nil {
				info.State = "Running"
			} else if status.State.Waiting != nil {
				info.State = "Waiting"
			} else if status.State.Terminated != nil {
				info.State = "Terminated"
			}
		}

		containers = append(containers, info)
	}

	createdAt := ""
	if pod.CreationTimestamp.Time.IsZero() == false {
		createdAt = pod.CreationTimestamp.Time.Format(time.RFC3339)
	}

	return KubernetesPodDetails{
		Name:        pod.Name,
		Namespace:   pod.Namespace,
		Status:      string(pod.Status.Phase),
		NodeName:    pod.Spec.NodeName,
		PodIP:       pod.Status.PodIP,
		HostIP:      pod.Status.HostIP,
		CreatedAt:   createdAt,
		Labels:      pod.Labels,
		Annotations: pod.Annotations,
		Containers:  containers,
	}, nil
}

func (m *KubernetesManager) DeletePod(
	namespace string,
	podName string,
) error {
	if namespace == "" {
		namespace = "default"
	}

	if podName == "" {
		return fmt.Errorf("pod name is required")
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	err := m.clientset.CoreV1().
		Pods(namespace).
		Delete(
			ctx,
			podName,
			metav1.DeleteOptions{},
		)
	if err != nil {
		return fmt.Errorf(
			"failed to delete Kubernetes pod %s: %w",
			podName,
			err,
		)
	}

	return nil
}

func (m *KubernetesManager) GetPodLogs(
	namespace string,
	podName string,
) (string, error) {
	if namespace == "" {
		namespace = "default"
	}

	if podName == "" {
		return "", fmt.Errorf("pod name is required")
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	tailLines := int64(200)

	logRequest := m.clientset.
		CoreV1().
		Pods(namespace).
		GetLogs(
			podName,
			&corev1.PodLogOptions{
				TailLines:  &tailLines,
				Timestamps: true,
			},
		)

	logStream, err := logRequest.Stream(ctx)
	if err != nil {
		return "", fmt.Errorf(
			"failed to open logs for pod %s in namespace %s: %w",
			podName,
			namespace,
			err,
		)
	}

	defer logStream.Close()

	logBytes, err := io.ReadAll(logStream)
	if err != nil {
		return "", fmt.Errorf(
			"failed to read logs for pod %s in namespace %s: %w",
			podName,
			namespace,
			err,
		)
	}

	return string(logBytes), nil
}

// ---------------------------------------------------------
// Nodes
// ---------------------------------------------------------

func (m *KubernetesManager) ListNodes() ([]KubernetesNodeInfo, error) {
	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	nodes, err := m.clientset.CoreV1().
		Nodes().
		List(ctx, metav1.ListOptions{})
	if err != nil {
		return nil, fmt.Errorf(
			"failed to list Kubernetes nodes: %w",
			err,
		)
	}

	result := make(
		[]KubernetesNodeInfo,
		0,
		len(nodes.Items),
	)

	for _, node := range nodes.Items {
		status := "Unknown"

		for _, condition := range node.Status.Conditions {
			if condition.Type == corev1.NodeReady {
				status = string(condition.Status)
				break
			}
		}

		role := "worker"

		if _, exists := node.Labels["node-role.kubernetes.io/control-plane"]; exists {
			role = "control-plane"
		}

		result = append(
			result,
			KubernetesNodeInfo{
				Name:   node.Name,
				Status: status,
				Role:   role,
			},
		)
	}

	return result, nil
}

func (m *KubernetesManager) GetNode(
	name string,
) (KubernetesNodeDetails, error) {
	if name == "" {
		return KubernetesNodeDetails{},
			fmt.Errorf("node name is required")
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	node, err := m.clientset.CoreV1().
		Nodes().
		Get(ctx, name, metav1.GetOptions{})
	if err != nil {
		return KubernetesNodeDetails{},
			fmt.Errorf("failed to get node %s: %w", name, err)
	}

	status := "Unknown"

	for _, condition := range node.Status.Conditions {
		if condition.Type == corev1.NodeReady {
			status = string(condition.Status)
			break
		}
	}

	role := "worker"

	if _, exists := node.Labels["node-role.kubernetes.io/control-plane"]; exists {
		role = "control-plane"
	}

	return KubernetesNodeDetails{
		Name:         node.Name,
		Status:       status,
		Role:         role,
		Labels:       node.Labels,
		Annotations:  node.Annotations,
		Kubelet:      node.Status.NodeInfo.KubeletVersion,
		OSImage:      node.Status.NodeInfo.OSImage,
		Architecture: node.Status.NodeInfo.Architecture,
		CPU:          node.Status.Capacity.Cpu().String(),
		Memory:       node.Status.Capacity.Memory().String(),
	}, nil
}

// ---------------------------------------------------------
// Services
// ---------------------------------------------------------

func (m *KubernetesManager) ListServices(
	namespace string,
) ([]KubernetesServiceInfo, error) {
	if namespace == "" {
		namespace = "default"
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	servicesList, err := m.clientset.CoreV1().
		Services(namespace).
		List(ctx, metav1.ListOptions{})
	if err != nil {
		return nil, fmt.Errorf(
			"failed to list Kubernetes services: %w",
			err,
		)
	}

	result := make(
		[]KubernetesServiceInfo,
		0,
		len(servicesList.Items),
	)

	for _, service := range servicesList.Items {
		ports := make([]string, 0)

		for _, port := range service.Spec.Ports {
			ports = append(
				ports,
				fmt.Sprintf(
					"%d:%s",
					port.Port,
					port.Protocol,
				),
			)
		}

		result = append(
			result,
			KubernetesServiceInfo{
				Name:        service.Name,
				Namespace:   service.Namespace,
				Type:        string(service.Spec.Type),
				ClusterIP:   service.Spec.ClusterIP,
				ExternalIPs: service.Spec.ExternalIPs,
				Ports:       ports,
			},
		)
	}

	return result, nil
}

// ---------------------------------------------------------
// Events
// ---------------------------------------------------------

func (m *KubernetesManager) ListEvents(
	namespace string,
) ([]KubernetesEventInfo, error) {
	if namespace == "" {
		namespace = "default"
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	events, err := m.clientset.CoreV1().
		Events(namespace).
		List(ctx, metav1.ListOptions{})
	if err != nil {
		return nil, fmt.Errorf(
			"failed to list Kubernetes events: %w",
			err,
		)
	}

	result := make(
		[]KubernetesEventInfo,
		0,
		len(events.Items),
	)

	for _, event := range events.Items {
		last := event.LastTimestamp.Time
		first := event.FirstTimestamp.Time

		result = append(
			result,
			KubernetesEventInfo{
				Name:      event.Name,
				Namespace: event.Namespace,
				Type:      event.Type,
				Reason:    event.Reason,
				Message:   event.Message,
				Object: fmt.Sprintf(
					"%s/%s",
					event.InvolvedObject.Kind,
					event.InvolvedObject.Name,
				),
				Count: event.Count,
				LastTimestamp: last.Format(
					time.RFC3339,
				),
				FirstTimestamp: first.Format(
					time.RFC3339,
				),
			},
		)
	}

	sort.Slice(
		result,
		func(i, j int) bool {
			return result[i].LastTimestamp >
				result[j].LastTimestamp
		},
	)

	return result, nil
}

// ---------------------------------------------------------
// Deployments
// ---------------------------------------------------------

func (m *KubernetesManager) ListDeployments(
	namespace string,
) ([]KubernetesDeploymentInfo, error) {
	if namespace == "" {
		namespace = "default"
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	deployments, err := m.clientset.
		AppsV1().
		Deployments(namespace).
		List(ctx, metav1.ListOptions{})
	if err != nil {
		return nil, fmt.Errorf(
			"failed to list Kubernetes deployments: %w",
			err,
		)
	}

	result := make(
		[]KubernetesDeploymentInfo,
		0,
		len(deployments.Items),
	)

	for _, deployment := range deployments.Items {
		replicas := int32(0)

		if deployment.Spec.Replicas != nil {
			replicas = *deployment.Spec.Replicas
		}

		result = append(
			result,
			KubernetesDeploymentInfo{
				Name:              deployment.Name,
				Namespace:         deployment.Namespace,
				Replicas:          replicas,
				ReadyReplicas:     deployment.Status.ReadyReplicas,
				AvailableReplicas: deployment.Status.AvailableReplicas,
			},
		)
	}

	return result, nil
}

func (m *KubernetesManager) GetDeployment(
	namespace string,
	name string,
) (KubernetesDeploymentInfo, error) {
	if namespace == "" {
		namespace = "default"
	}

	if name == "" {
		return KubernetesDeploymentInfo{},
			fmt.Errorf("deployment name is required")
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	deployment, err := m.clientset.
		AppsV1().
		Deployments(namespace).
		Get(
			ctx,
			name,
			metav1.GetOptions{},
		)
	if err != nil {
		return KubernetesDeploymentInfo{},
			fmt.Errorf(
				"failed to get Kubernetes deployment %s: %w",
				name,
				err,
			)
	}

	replicas := int32(0)

	if deployment.Spec.Replicas != nil {
		replicas = *deployment.Spec.Replicas
	}

	return KubernetesDeploymentInfo{
		Name:              deployment.Name,
		Namespace:         deployment.Namespace,
		Replicas:          replicas,
		ReadyReplicas:     deployment.Status.ReadyReplicas,
		AvailableReplicas: deployment.Status.AvailableReplicas,
	}, nil
}

func (m *KubernetesManager) ScaleDeployment(
	namespace string,
	name string,
	replicas int32,
) error {
	if namespace == "" {
		namespace = "default"
	}

	if name == "" {
		return fmt.Errorf("deployment name is required")
	}

	if replicas < 0 {
		return fmt.Errorf(
			"replica count cannot be negative",
		)
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	deployment, err := m.clientset.
		AppsV1().
		Deployments(namespace).
		Get(
			ctx,
			name,
			metav1.GetOptions{},
		)
	if err != nil {
		return fmt.Errorf(
			"failed to get Kubernetes deployment %s: %w",
			name,
			err,
		)
	}

	deployment.Spec.Replicas = &replicas

	_, err = m.clientset.
		AppsV1().
		Deployments(namespace).
		Update(
			ctx,
			deployment,
			metav1.UpdateOptions{},
		)
	if err != nil {
		return fmt.Errorf(
			"failed to scale Kubernetes deployment %s: %w",
			name,
			err,
		)
	}

	return nil
}

// ---------------------------------------------------------
// Deployment restart
// ---------------------------------------------------------

func (m *KubernetesManager) RestartDeployment(
	namespace string,
	name string,
) error {
	if namespace == "" {
		namespace = "default"
	}

	if name == "" {
		return fmt.Errorf("deployment name is required")
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	deployment, err := m.clientset.
		AppsV1().
		Deployments(namespace).
		Get(
			ctx,
			name,
			metav1.GetOptions{},
		)
	if err != nil {
		return fmt.Errorf(
			"failed to get deployment %s: %w",
			name,
			err,
		)
	}

	if deployment.Spec.Template.Annotations == nil {
		deployment.Spec.Template.Annotations =
			make(map[string]string)
	}

	deployment.Spec.Template.Annotations["kubectl.kubernetes.io/restartedAt"] = time.Now().UTC().Format(time.RFC3339)

	_, err = m.clientset.
		AppsV1().
		Deployments(namespace).
		Update(
			ctx,
			deployment,
			metav1.UpdateOptions{},
		)
	if err != nil {
		return fmt.Errorf(
			"failed to restart deployment %s: %w",
			name,
			err,
		)
	}

	return nil
}

// ---------------------------------------------------------
// Rollout status
// ---------------------------------------------------------

func (m *KubernetesManager) GetRolloutStatus(
	namespace string,
	name string,
) (KubernetesRolloutStatus, error) {
	if namespace == "" {
		namespace = "default"
	}

	if name == "" {
		return KubernetesRolloutStatus{},
			fmt.Errorf("deployment name is required")
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	deployment, err := m.clientset.
		AppsV1().
		Deployments(namespace).
		Get(
			ctx,
			name,
			metav1.GetOptions{},
		)
	if err != nil {
		return KubernetesRolloutStatus{},
			fmt.Errorf(
				"failed to get deployment rollout status: %w",
				err,
			)
	}

	desired := int32(0)

	if deployment.Spec.Replicas != nil {
		desired = *deployment.Spec.Replicas
	}

	revision := int64(0)

	if value, ok := deployment.Annotations["deployment.kubernetes.io/revision"]; ok {
		revision, _ = strconv.ParseInt(value, 10, 64)
	}

	unavailable := deployment.Status.UnavailableReplicas

	progressing := false
	available := false

	for _, condition := range deployment.Status.Conditions {
		switch condition.Type {
		case appsv1.DeploymentProgressing:
			progressing = condition.Status == corev1.ConditionTrue

		case appsv1.DeploymentAvailable:
			available = condition.Status == corev1.ConditionTrue
		}
	}

	complete :=
		deployment.Status.UpdatedReplicas == desired &&
			deployment.Status.ReadyReplicas == desired &&
			deployment.Status.AvailableReplicas == desired &&
			unavailable == 0

	return KubernetesRolloutStatus{
		Name:              name,
		Namespace:         namespace,
		Revision:          revision,
		DesiredReplicas:   desired,
		UpdatedReplicas:   deployment.Status.UpdatedReplicas,
		ReadyReplicas:     deployment.Status.ReadyReplicas,
		AvailableReplicas: deployment.Status.AvailableReplicas,
		Unavailable:       unavailable,
		Progressing:       progressing,
		Available:         available,
		Complete:          complete,
	}, nil
}

// ---------------------------------------------------------
// Rollout history
// ---------------------------------------------------------

func (m *KubernetesManager) GetRolloutHistory(
	namespace string,
	name string,
) ([]KubernetesRolloutHistoryItem, error) {
	if namespace == "" {
		namespace = "default"
	}

	if name == "" {
		return nil, fmt.Errorf(
			"deployment name is required",
		)
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	deployment, err := m.clientset.
		AppsV1().
		Deployments(namespace).
		Get(
			ctx,
			name,
			metav1.GetOptions{},
		)
	if err != nil {
		return nil, fmt.Errorf(
			"failed to get deployment %s: %w",
			name,
			err,
		)
	}

	selector := labels.Set(
		deployment.Spec.Selector.MatchLabels,
	).AsSelector()

	replicaSets, err := m.clientset.
		AppsV1().
		ReplicaSets(namespace).
		List(
			ctx,
			metav1.ListOptions{
				LabelSelector: selector.String(),
			},
		)
	if err != nil {
		return nil, fmt.Errorf(
			"failed to list deployment replica sets: %w",
			err,
		)
	}

	result := make(
		[]KubernetesRolloutHistoryItem,
		0,
		len(replicaSets.Items),
	)

	for _, rs := range replicaSets.Items {
		revision := int64(0)

		if value, ok := rs.Annotations["deployment.kubernetes.io/revision"]; ok {
			revision, _ = strconv.ParseInt(
				value,
				10,
				64,
			)
		}

		if revision == 0 {
			continue
		}

		result = append(
			result,
			KubernetesRolloutHistoryItem{
				Revision:    revision,
				Name:        rs.Name,
				CreatedAt:   rs.CreationTimestamp.Time.Format(time.RFC3339),
				Replicas:    rs.Status.Replicas,
				Available:   rs.Status.AvailableReplicas,
				Ready:       rs.Status.ReadyReplicas,
				Annotations: rs.Annotations,
			},
		)
	}

	sort.Slice(
		result,
		func(i, j int) bool {
			return result[i].Revision > result[j].Revision
		},
	)

	return result, nil
}

// ---------------------------------------------------------
// Rollback
// ---------------------------------------------------------

func (m *KubernetesManager) RollbackDeployment(
	namespace string,
	name string,
	revision int64,
) error {
	if namespace == "" {
		namespace = "default"
	}

	if name == "" {
		return fmt.Errorf("deployment name is required")
	}

	if revision <= 0 {
		return fmt.Errorf("revision must be greater than zero")
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	deployment, err := m.clientset.
		AppsV1().
		Deployments(namespace).
		Get(
			ctx,
			name,
			metav1.GetOptions{},
		)
	if err != nil {
		return fmt.Errorf(
			"failed to get deployment %s: %w",
			name,
			err,
		)
	}

	selector := labels.Set(
		deployment.Spec.Selector.MatchLabels,
	).AsSelector()

	replicaSets, err := m.clientset.
		AppsV1().
		ReplicaSets(namespace).
		List(
			ctx,
			metav1.ListOptions{
				LabelSelector: selector.String(),
			},
		)
	if err != nil {
		return fmt.Errorf(
			"failed to list deployment replica sets: %w",
			err,
		)
	}

	var target *appsv1.ReplicaSet

	for index := range replicaSets.Items {
		rs := &replicaSets.Items[index]

		value, ok := rs.Annotations["deployment.kubernetes.io/revision"]
		if !ok {
			continue
		}

		rsRevision, parseErr := strconv.ParseInt(
			value,
			10,
			64,
		)
		if parseErr != nil {
			continue
		}

		if rsRevision == revision {
			target = rs
			break
		}
	}

	if target == nil {
		return fmt.Errorf(
			"deployment revision %d not found",
			revision,
		)
	}

	deployment.Spec.Template = target.Spec.Template

	if deployment.Annotations == nil {
		deployment.Annotations =
			make(map[string]string)
	}

	deployment.Annotations["cloudops-studio/rollback-revision"] = strconv.FormatInt(revision, 10)

	_, err = m.clientset.
		AppsV1().
		Deployments(namespace).
		Update(
			ctx,
			deployment,
			metav1.UpdateOptions{},
		)
	if err != nil {
		return fmt.Errorf(
			"failed to rollback deployment %s: %w",
			name,
			err,
		)
	}

	return nil
}

// ---------------------------------------------------------
// Deployment replica status
// ---------------------------------------------------------

func (m *KubernetesManager) GetDeploymentReplicas(
	namespace string,
	name string,
) (int32, int32, int32, error) {
	if namespace == "" {
		namespace = "default"
	}

	if name == "" {
		return 0, 0, 0,
			fmt.Errorf("deployment name is required")
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	deployment, err := m.clientset.
		AppsV1().
		Deployments(namespace).
		Get(
			ctx,
			name,
			metav1.GetOptions{},
		)
	if err != nil {
		return 0, 0, 0,
			fmt.Errorf(
				"failed to get deployment replicas: %w",
				err,
			)
	}

	desired := int32(0)

	if deployment.Spec.Replicas != nil {
		desired = *deployment.Spec.Replicas
	}

	return desired,
		deployment.Status.ReadyReplicas,
		deployment.Status.AvailableReplicas,
		nil
}
