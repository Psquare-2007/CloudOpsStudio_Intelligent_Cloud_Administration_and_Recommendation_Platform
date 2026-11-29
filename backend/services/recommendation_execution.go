package services

import (
	"fmt"

	"cloudops-studio/models"
)

type KubernetesRecommendationExecution struct {
	Source            string `json:"source"`
	ResourceID        string `json:"resource_id"`
	Deployment        string `json:"deployment"`
	Namespace         string `json:"namespace"`
	PreviousReplicas  int32  `json:"previous_replicas"`
	RequestedReplicas int32  `json:"requested_replicas"`
	CurrentReplicas   int32  `json:"current_replicas"`
	ReadyReplicas     int32  `json:"ready_replicas"`
	AvailableReplicas int32  `json:"available_replicas"`
	Action            string `json:"action"`
	Applied           bool   `json:"applied"`
	Verified          bool   `json:"verified"`
	Message           string `json:"message"`
}

func ExecuteKubernetesRecommendation(
	manager *KubernetesManager,
	namespace string,
	deployment string,
	action string,
	targetReplicas int,
) (KubernetesRecommendationExecution, error) {

	if manager == nil {
		return KubernetesRecommendationExecution{},
			fmt.Errorf("Kubernetes manager is not initialized")
	}

	if namespace == "" {
		return KubernetesRecommendationExecution{},
			fmt.Errorf("namespace is required")
	}

	if deployment == "" {
		return KubernetesRecommendationExecution{},
			fmt.Errorf("deployment is required")
	}

	if targetReplicas < 1 {
		return KubernetesRecommendationExecution{},
			fmt.Errorf("target replicas must be at least 1")
	}

	if action != "scale_up" && action != "scale_down" && action != "keep" {
		return KubernetesRecommendationExecution{},
			fmt.Errorf("unsupported recommendation action: %s", action)
	}

	current, err := manager.GetDeployment(
		namespace,
		deployment,
	)

	if err != nil {
		return KubernetesRecommendationExecution{},
			err
	}

	previousReplicas := current.Replicas

	if action == "keep" {
		if int32(targetReplicas) != previousReplicas {
			return KubernetesRecommendationExecution{},
				fmt.Errorf(
					"keep action requires target replicas to equal current replicas",
				)
		}

		return KubernetesRecommendationExecution{
			Source:            string(models.MetricSourceKubernetes),
			ResourceID:        namespace + "/" + deployment,
			Deployment:        deployment,
			Namespace:         namespace,
			PreviousReplicas:  previousReplicas,
			RequestedReplicas: int32(targetReplicas),
			CurrentReplicas:   current.Replicas,
			ReadyReplicas:     current.ReadyReplicas,
			AvailableReplicas: current.AvailableReplicas,
			Action:            action,
			Applied:           false,
			Verified:          true,
			Message:           "deployment already matches recommendation",
		}, nil
	}

	if action == "scale_up" &&
		int32(targetReplicas) <= previousReplicas {
		return KubernetesRecommendationExecution{},
			fmt.Errorf(
				"scale_up target must be greater than current replicas",
			)
	}

	if action == "scale_down" &&
		int32(targetReplicas) >= previousReplicas {
		return KubernetesRecommendationExecution{},
			fmt.Errorf(
				"scale_down target must be lower than current replicas",
			)
	}

	if targetReplicas > maxReplicaCount {
		return KubernetesRecommendationExecution{},
			fmt.Errorf(
				"target replicas cannot exceed %d",
				maxReplicaCount,
			)
	}

	err = manager.ScaleDeployment(
		namespace,
		deployment,
		int32(targetReplicas),
	)

	if err != nil {
		return KubernetesRecommendationExecution{},
			err
	}

	desired, ready, available, err :=
		manager.GetDeploymentReplicas(
			namespace,
			deployment,
		)

	if err != nil {
		return KubernetesRecommendationExecution{},
			err
	}

	verified := desired == int32(targetReplicas)

	message := "recommendation applied successfully"

	if !verified {
		message =
			"recommendation was submitted but desired replicas could not be verified"
	}

	return KubernetesRecommendationExecution{
		Source:            string(models.MetricSourceKubernetes),
		ResourceID:        namespace + "/" + deployment,
		Deployment:        deployment,
		Namespace:         namespace,
		PreviousReplicas:  previousReplicas,
		RequestedReplicas: int32(targetReplicas),
		CurrentReplicas:   desired,
		ReadyReplicas:     ready,
		AvailableReplicas: available,
		Action:            action,
		Applied:           true,
		Verified:          verified,
		Message:           message,
	}, nil
}
