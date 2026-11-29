package services

import (
	"fmt"
	"strings"

	"cloudops-studio/models"
)

type cloudPricingProfile struct {
	CPUPerHour        float64
	MemoryGBPerHour   float64
	StorageGBPerMonth float64
	NetworkGB         float64
	KubernetesPerHour float64
	HAOverhead        float64
}

func CalculateCloudCost(
	request models.CloudCostRequest,
) (models.CloudCostBreakdown, error) {

	if request.Provider == "" {
		return models.CloudCostBreakdown{},
			fmt.Errorf("provider is required")
	}

	if request.Region == "" {
		return models.CloudCostBreakdown{},
			fmt.Errorf("region is required")
	}

	if request.CPUCores < 0 ||
		request.MemoryGB < 0 ||
		request.StorageGB < 0 ||
		request.NetworkEgressGB < 0 {

		return models.CloudCostBreakdown{},
			fmt.Errorf("resource quantities cannot be negative")
	}

	if request.MonthlyHours <= 0 {
		request.MonthlyHours = 730
	}

	profile, err :=
		getCloudPricingProfile(
			request.Provider,
		)

	if err != nil {
		return models.CloudCostBreakdown{}, err
	}

	computeCost :=
		request.CPUCores *
			profile.CPUPerHour *
			request.MonthlyHours

	memoryCost :=
		request.MemoryGB *
			profile.MemoryGBPerHour *
			request.MonthlyHours

	storageCost :=
		request.StorageGB *
			profile.StorageGBPerMonth

	networkCost :=
		request.NetworkEgressGB *
			profile.NetworkGB

	kubernetesCost := 0.0

	if request.Kubernetes {
		kubernetesCost =
			profile.KubernetesPerHour *
				request.MonthlyHours
	}

	highAvailabilityCost := 0.0

	if request.HighAvailability {
		baseCost :=
			computeCost +
				memoryCost +
				kubernetesCost

		highAvailabilityCost =
			baseCost *
				profile.HAOverhead
	}

	total :=
		computeCost +
			memoryCost +
			storageCost +
			networkCost +
			kubernetesCost +
			highAvailabilityCost

	breakdown :=
		models.CloudCostBreakdown{
			Provider: request.Provider,
			Region:   request.Region,

			PricingModel: request.PricingModel,

			ComputeCost: computeCost,

			MemoryCost: memoryCost,

			StorageCost: storageCost,

			NetworkCost: networkCost,

			KubernetesCost: kubernetesCost,

			HighAvailabilityCost: highAvailabilityCost,

			EstimatedMonthlyCost: total,

			CostDrivers: buildCostDrivers(request),

			Assumptions: buildCostAssumptions(request),

			Confidence: "indicative",

			Source: "Normalized cloud pricing model; validate against current provider pricing for the selected region and configuration.",
		}

	return breakdown, nil
}

func getCloudPricingProfile(
	provider string,
) (cloudPricingProfile, error) {

	switch strings.ToLower(provider) {

	case "aws":
		return cloudPricingProfile{
			CPUPerHour:        0.041,
			MemoryGBPerHour:   0.0052,
			StorageGBPerMonth: 0.023,
			NetworkGB:         0.01,
			KubernetesPerHour: 0.10,
			HAOverhead:        0.20,
		}, nil

	case "azure":
		return cloudPricingProfile{
			CPUPerHour:        0.043,
			MemoryGBPerHour:   0.0055,
			StorageGBPerMonth: 0.018,
			NetworkGB:         0.01,
			KubernetesPerHour: 0.10,
			HAOverhead:        0.20,
		}, nil

	case "gcp":
		return cloudPricingProfile{
			CPUPerHour:        0.038,
			MemoryGBPerHour:   0.0048,
			StorageGBPerMonth: 0.020,
			NetworkGB:         0.01,
			KubernetesPerHour: 0.10,
			HAOverhead:        0.20,
		}, nil

	default:
		return cloudPricingProfile{},
			fmt.Errorf(
				"unsupported cloud provider: %s",
				provider,
			)
	}
}

func buildCostDrivers(
	request models.CloudCostRequest,
) []string {

	drivers :=
		make([]string, 0, 5)

	if request.CPUCores > 0 {
		drivers =
			append(
				drivers,
				fmt.Sprintf(
					"compute usage: %.2f CPU cores",
					request.CPUCores,
				),
			)
	}

	if request.MemoryGB > 0 {
		drivers =
			append(
				drivers,
				fmt.Sprintf(
					"memory usage: %.2f GB",
					request.MemoryGB,
				),
			)
	}

	if request.StorageGB > 0 {
		drivers =
			append(
				drivers,
				fmt.Sprintf(
					"storage: %.2f GB",
					request.StorageGB,
				),
			)
	}

	if request.NetworkEgressGB > 0 {
		drivers =
			append(
				drivers,
				fmt.Sprintf(
					"network egress: %.2f GB",
					request.NetworkEgressGB,
				),
			)
	}

	if request.Kubernetes {
		drivers =
			append(
				drivers,
				"managed Kubernetes service",
			)
	}

	if request.HighAvailability {
		drivers =
			append(
				drivers,
				"high-availability overhead",
			)
	}

	return drivers
}

func buildCostAssumptions(
	request models.CloudCostRequest,
) []string {

	hours := request.MonthlyHours

	if hours <= 0 {
		hours = 730
	}

	return []string{
		fmt.Sprintf(
			"monthly usage assumes %.0f hours",
			hours,
		),
		"compute and memory are modeled independently",
		"storage is modeled as monthly capacity",
		"network cost represents estimated egress",
		"provider discounts and committed-use pricing are not applied",
		"taxes are not included",
		"actual pricing varies by region and service configuration",
	}
}
