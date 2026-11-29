package services

import (
	"fmt"
	"strings"

	"cloudops-studio/models"
)

func RecommendCloudService(
	request models.CloudRecommendationRequest,
) (models.CloudRecommendation, error) {

	catalog := GetCloudServiceCatalog()

	if request.Workload == "" {
		return models.CloudRecommendation{},
			fmt.Errorf("workload is required")
	}

	if request.RequiredCategory == "" {
		request.RequiredCategory = categoryForWorkload(request.Workload)
	}

	assessments := make(
		[]models.CloudProviderAssessment,
		0,
		3,
	)

	for _, service := range catalog {

		if !serviceSupportsRequest(service, request) {
			continue
		}

		assessment :=
			assessCloudService(
				service,
				request,
			)

		assessments =
			append(
				assessments,
				assessment,
			)
	}

	if len(assessments) == 0 {
		return models.CloudRecommendation{},
			fmt.Errorf(
				"no cloud service satisfies the requested workload and constraints",
			)
	}

	eligible :=
		filterEligibleAssessments(
			assessments,
		)

	if len(eligible) == 0 {
		return models.CloudRecommendation{
			Workload:    request.Workload,
			Assessments: assessments,
			Reason:      "No provider satisfies all mandatory constraints.",
			Disclaimer:  recommendationDisclaimer(),
		}, nil
	}

	recommended :=
		selectCloudRecommendation(
			eligible,
			request,
		)

	alternatives :=
		buildCloudAlternatives(
			eligible,
			recommended,
		)

	recommendation :=
		buildCloudRecommendation(
			request,
			recommended,
			alternatives,
			assessments,
		)

	return recommendation, nil
}

func categoryForWorkload(
	workload models.CloudWorkloadType,
) models.CloudServiceCategory {

	switch workload {

	case models.WorkloadKubernetes,
		models.WorkloadContainerized:

		return models.CloudContainers

	case models.WorkloadServerless:
		return models.CloudServerless

	case models.WorkloadDatabase:
		return models.CloudDatabase

	case models.WorkloadDataAnalytics:
		return models.CloudAnalytics

	case models.WorkloadMachineLearning:
		return models.CloudAI

	default:
		return models.CloudCompute
	}
}

func serviceSupportsRequest(
	service models.CloudService,
	request models.CloudRecommendationRequest,
) bool {

	if request.RequiredCategory != "" &&
		service.Category != request.RequiredCategory {
		return false
	}

	if len(service.Workloads) == 0 {
		return false
	}

	for _, workload := range service.Workloads {

		if workload == request.Workload {
			return true
		}
	}

	return false
}

func assessCloudService(
	service models.CloudService,
	request models.CloudRecommendationRequest,
) models.CloudProviderAssessment {

	assessment :=
		models.CloudProviderAssessment{
			Provider: service.Provider,
			Service:  service,
			Eligible: true,
		}

	/*
		------------------------------------------------------------
		HARD CONSTRAINTS
		------------------------------------------------------------
	*/

	if request.ManagedServiceRequired &&
		!service.Managed {

		assessment.Eligible = false

		assessment.ExclusionReasons =
			append(
				assessment.ExclusionReasons,
				"managed service is required",
			)
	}

	if request.Workload == models.WorkloadKubernetes &&
		!service.KubernetesSupport {

		assessment.Eligible = false

		assessment.ExclusionReasons =
			append(
				assessment.ExclusionReasons,
				"managed Kubernetes support is required",
			)
	}

	/*
		------------------------------------------------------------
		ADVANTAGES
		------------------------------------------------------------
	*/

	assessment.Advantages =
		append(
			assessment.Advantages,
			service.Strengths...,
		)

	assessment.Tradeoffs =
		append(
			assessment.Tradeoffs,
			service.Tradeoffs...,
		)

	/*
		------------------------------------------------------------
		WORKLOAD-SPECIFIC ANALYSIS
		------------------------------------------------------------
	*/

	switch request.Workload {

	case models.WorkloadKubernetes:

		assessment.PerformanceAssessment =
			"Strong fit for container orchestration and horizontal scaling."

		assessment.ReliabilityAssessment =
			"Managed Kubernetes architecture supports highly available deployments."

		assessment.ScalabilityAssessment =
			"Supports Kubernetes workload scaling and cluster expansion."

		assessment.OperationalAssessment =
			"Managed control plane reduces Kubernetes management overhead."

	case models.WorkloadServerless:

		assessment.PerformanceAssessment =
			"Suitable for event-driven workloads with variable demand."

		assessment.ReliabilityAssessment =
			"Managed serverless execution reduces infrastructure management."

		assessment.ScalabilityAssessment =
			"Automatic scaling is a primary characteristic of the service."

		assessment.OperationalAssessment =
			"Low infrastructure-management overhead."

	case models.WorkloadDatabase:

		assessment.PerformanceAssessment =
			"Managed database service suitable for production relational workloads."

		assessment.ReliabilityAssessment =
			"Managed backup and availability capabilities are available."

		assessment.ScalabilityAssessment =
			"Scaling depends on the selected database configuration and service tier."

		assessment.OperationalAssessment =
			"Database administration burden is reduced compared with self-managed databases."

	default:

		assessment.PerformanceAssessment =
			"Suitable for the requested general-purpose workload."

		assessment.ReliabilityAssessment =
			"Provider-managed infrastructure supports production deployment patterns."

		assessment.ScalabilityAssessment =
			"Scaling capabilities depend on selected service configuration."

		assessment.OperationalAssessment =
			"Operational complexity depends on the selected architecture."
	}

	/*
		------------------------------------------------------------
		SECURITY
		------------------------------------------------------------
	*/

	assessment.SecurityAssessment =
		"Supports identity, encryption and cloud-native security controls."

	/*
		------------------------------------------------------------
		PORTABILITY
		------------------------------------------------------------
	*/

	if request.PortabilityRequired {

		if service.KubernetesSupport {

			assessment.PortabilityAssessment =
				"Kubernetes provides a comparatively portable workload abstraction, although provider-specific integrations may introduce lock-in."

		} else {

			assessment.PortabilityAssessment =
				"Portability depends on application architecture and provider-specific integrations."
		}

	} else {

		assessment.PortabilityAssessment =
			"Portability is not a mandatory requirement for this recommendation."
	}

	/*
		------------------------------------------------------------
		COST
		------------------------------------------------------------
	*/

	costResult, costErr :=
		CalculateCloudCost(
			models.CloudCostRequest{
				Provider: string(service.Provider),

				Region: request.Region,

				CPUCores: request.ExpectedCPU,

				MemoryGB: request.ExpectedMemoryGB,

				StorageGB: request.ExpectedStorageGB,

				NetworkEgressGB: request.ExpectedNetworkGB,

				MonthlyHours: 730,

				PricingModel: models.PricingOnDemand,

				Architecture: string(request.Workload),

				Kubernetes: request.Workload ==
					models.WorkloadKubernetes,

				HighAvailability: request.AvailabilityRequirement ==
					"high",
			},
		)

	if costErr != nil {

		assessment.Eligible = false

		assessment.ExclusionReasons =
			append(
				assessment.ExclusionReasons,
				"unable to calculate indicative cloud cost",
			)

	} else {

		assessment.CostEstimateMonthlyUSD =
			costResult.EstimatedMonthlyCost

		assessment.CostEstimateConfidence =
			costResult.Confidence

		assessment.CostBreakdown =
			costResult
	}

	if request.BudgetMonthlyUSD > 0 &&
		assessment.CostEstimateMonthlyUSD >
			request.BudgetMonthlyUSD {

		assessment.Eligible = false

		assessment.ExclusionReasons =
			append(
				assessment.ExclusionReasons,
				"estimated monthly cost exceeds the specified budget",
			)
	}
	/*
		------------------------------------------------------------
		EXISTING PROVIDER
		------------------------------------------------------------
	*/

	if request.ExistingProvider != "" &&
		request.ExistingProvider == service.Provider {

		assessment.Advantages =
			append(
				assessment.Advantages,
				"avoids introducing an additional cloud provider",
			)
	}

	return assessment
}

func filterEligibleAssessments(
	assessments []models.CloudProviderAssessment,
) []models.CloudProviderAssessment {

	result :=
		make(
			[]models.CloudProviderAssessment,
			0,
			len(assessments),
		)

	for _, assessment := range assessments {

		if assessment.Eligible {
			result = append(
				result,
				assessment,
			)
		}
	}

	return result
}

func selectCloudRecommendation(
	assessments []models.CloudProviderAssessment,
	request models.CloudRecommendationRequest,
) models.CloudProviderAssessment {

	/*
		Do NOT calculate one global weighted score.

		Instead, compare mandatory requirements first,
		then use deterministic preference rules.
	*/

	best := assessments[0]

	for _, candidate := range assessments[1:] {

		if preferredCloudAssessment(
			candidate,
			best,
			request,
		) {

			best = candidate
		}
	}

	return best
}

func preferredCloudAssessment(
	a models.CloudProviderAssessment,
	b models.CloudProviderAssessment,
	request models.CloudRecommendationRequest,
) bool {

	/*
		1. Existing-provider continuity.
	*/

	if request.ExistingProvider != "" {

		aExisting :=
			a.Provider == request.ExistingProvider

		bExisting :=
			b.Provider == request.ExistingProvider

		if aExisting != bExisting {
			return aExisting
		}
	}

	/*
		2. Lower exclusion/constraint pressure.
	*/

	if len(a.ExclusionReasons) !=
		len(b.ExclusionReasons) {

		return len(a.ExclusionReasons) <
			len(b.ExclusionReasons)
	}

	/*
		3. Workload-specific technical preference.
	*/

	if request.Workload ==
		models.WorkloadKubernetes {

		aKubernetes :=
			a.Service.KubernetesSupport

		bKubernetes :=
			b.Service.KubernetesSupport

		if aKubernetes != bKubernetes {
			return aKubernetes
		}
	}

	/*
		4. Managed service preference.
	*/

	if request.ManagedServiceRequired {

		if a.Service.Managed !=
			b.Service.Managed {

			return a.Service.Managed
		}
	}

	/*
		5. Budget-conscious tie breaking.

		Cost is used as a constraint/tie-breaker,
		not converted into a universal score.
	*/

	if request.BudgetMonthlyUSD > 0 {

		aWithinBudget :=
			a.CostEstimateMonthlyUSD <=
				request.BudgetMonthlyUSD

		bWithinBudget :=
			b.CostEstimateMonthlyUSD <=
				request.BudgetMonthlyUSD

		if aWithinBudget != bWithinBudget {
			return aWithinBudget
		}

		if aWithinBudget &&
			bWithinBudget &&
			a.CostEstimateMonthlyUSD !=
				b.CostEstimateMonthlyUSD {

			return a.CostEstimateMonthlyUSD <
				b.CostEstimateMonthlyUSD
		}
	}

	/*
		6. Prefer fewer provider-specific trade-offs.
	*/

	if len(a.Tradeoffs) !=
		len(b.Tradeoffs) {

		return len(a.Tradeoffs) <
			len(b.Tradeoffs)
	}

	/*
		7. Stable deterministic fallback.
	*/

	return providerOrder(a.Provider) <
		providerOrder(b.Provider)
}

func providerOrder(
	provider models.CloudProvider,
) int {

	switch provider {

	case models.CloudProviderAWS:
		return 1

	case models.CloudProviderAzure:
		return 2

	case models.CloudProviderGCP:
		return 3

	default:
		return 99
	}
}

func buildCloudAlternatives(
	assessments []models.CloudProviderAssessment,
	recommended models.CloudProviderAssessment,
) []models.CloudProviderAssessment {

	result :=
		make(
			[]models.CloudProviderAssessment,
			0,
			len(assessments)-1,
		)

	for _, assessment := range assessments {

		if assessment.Provider ==
			recommended.Provider {

			continue
		}

		result = append(
			result,
			assessment,
		)
	}

	return result
}

func buildCloudRecommendation(
	request models.CloudRecommendationRequest,
	recommended models.CloudProviderAssessment,
	alternatives []models.CloudProviderAssessment,
	assessments []models.CloudProviderAssessment,
) models.CloudRecommendation {

	keyFactors :=
		make(
			[]string,
			0,
			6,
		)

	keyFactors =
		append(
			keyFactors,
			recommended.Advantages...,
		)

	if request.ExistingProvider != "" &&
		recommended.Provider ==
			request.ExistingProvider {

		keyFactors =
			append(
				keyFactors,
				"maintains continuity with the existing cloud provider",
			)
	}

	if request.ManagedServiceRequired &&
		recommended.Service.Managed {

		keyFactors =
			append(
				keyFactors,
				"matches the managed-service requirement",
			)
	}

	reason :=
		buildCloudRecommendationReason(
			request,
			recommended,
		)

	confidence :=
		"medium"

	if len(recommended.ExclusionReasons) == 0 &&
		len(recommended.Tradeoffs) <= 2 {

		confidence = "high"
	}
	decision :=
		buildCloudDecision(
			request,
			recommended,
			assessments,
		)

	return models.CloudRecommendation{
		Workload: request.Workload,

		Decision: decision,

		RecommendedProvider: recommended.Provider,

		RecommendedService: recommended.Service,

		Reason: reason,

		KeyFactors: keyFactors,

		Tradeoffs: recommended.Tradeoffs,

		Alternatives: alternatives,

		Assessments: assessments,

		RecommendationConfidence: confidence,

		CostEstimateMonthlyUSD: recommended.CostEstimateMonthlyUSD,

		CostEstimateConfidence: recommended.CostEstimateConfidence,

		Disclaimer: recommendationDisclaimer(),
	}
}

func buildCloudDecision(
	request models.CloudRecommendationRequest,
	recommended models.CloudProviderAssessment,
	assessments []models.CloudProviderAssessment,
) models.CloudDecision {

	factors := make(
		[]models.CloudDecisionFactor,
		0,
		8,
	)

	// 1. Workload compatibility
	factors = append(
		factors,
		models.CloudDecisionFactor{
			Factor:              "workload_compatibility",
			Importance:          "mandatory",
			RecommendedProvider: recommended.Provider,
			Reason: fmt.Sprintf(
				"%s directly supports the requested %s workload.",
				recommended.Service.Name,
				request.Workload,
			),
			Evidence: []string{
				fmt.Sprintf(
					"service category: %s",
					recommended.Service.Category,
				),
				fmt.Sprintf(
					"supported workload: %s",
					request.Workload,
				),
			},
		},
	)

	// 2. Managed service
	if request.ManagedServiceRequired {
		factors = append(
			factors,
			models.CloudDecisionFactor{
				Factor:              "managed_service",
				Importance:          "mandatory",
				RecommendedProvider: recommended.Provider,
				Reason:              "The selected service satisfies the managed-service requirement.",
				Evidence: []string{
					"managed service required by request",
					"selected service is managed",
				},
			},
		)
	}

	// 3. Kubernetes portability
	if request.PortabilityRequired {
		factors = append(
			factors,
			models.CloudDecisionFactor{
				Factor:              "portability",
				Importance:          "important",
				RecommendedProvider: recommended.Provider,
				Reason:              "Kubernetes provides a portable workload abstraction while provider-specific integrations may introduce lock-in.",
				Evidence: []string{
					"Kubernetes support is available",
					"provider-specific integrations remain a portability consideration",
				},
			},
		)
	}

	// 4. Cost comparison
	costComparison := make(
		map[string]float64,
		len(assessments),
	)

	for _, assessment := range assessments {
		costComparison[string(assessment.Provider)] = assessment.CostEstimateMonthlyUSD
	}

	factors = append(
		factors,
		models.CloudDecisionFactor{
			Factor:              "cost",
			Importance:          "important",
			RecommendedProvider: recommended.Provider,
			Reason: fmt.Sprintf(
				"The estimated monthly cost for %s is $%.2f.",
				recommended.Provider,
				recommended.CostEstimateMonthlyUSD,
			),
			Evidence: buildCostEvidence(
				assessments,
			),
		},
	)

	// 5. Performance
	factors = append(
		factors,
		models.CloudDecisionFactor{
			Factor:              "performance",
			Importance:          "important",
			RecommendedProvider: recommended.Provider,
			Reason:              recommended.PerformanceAssessment,
			Evidence: []string{
				recommended.Service.Name,
			},
		},
	)

	// 6. Reliability
	factors = append(
		factors,
		models.CloudDecisionFactor{
			Factor:              "reliability",
			Importance:          "important",
			RecommendedProvider: recommended.Provider,
			Reason:              recommended.ReliabilityAssessment,
			Evidence: []string{
				recommended.Service.Name,
			},
		},
	)

	// 7. Operational complexity
	factors = append(
		factors,
		models.CloudDecisionFactor{
			Factor:              "operational_complexity",
			Importance:          "important",
			RecommendedProvider: recommended.Provider,
			Reason:              recommended.OperationalAssessment,
			Evidence: []string{
				recommended.Service.Name,
			},
		},
	)

	// 8. Provider-specific trade-offs
	factors = append(
		factors,
		models.CloudDecisionFactor{
			Factor:              "tradeoffs",
			Importance:          "consideration",
			RecommendedProvider: recommended.Provider,
			Reason:              "The recommendation retains the provider-specific trade-offs for explicit review.",
			Evidence:            recommended.Tradeoffs,
		},
	)

	weakerAlternatives :=
		buildWeakerAlternativeReasons(
			assessments,
			recommended,
		)

	confidence := "medium"

	if recommended.CostEstimateConfidence == "indicative" {
		confidence = "medium"
	}

	if len(recommended.ExclusionReasons) == 0 &&
		len(recommended.Tradeoffs) <= 1 {

		confidence = "high"
	}

	explanation :=
		fmt.Sprintf(
			"%s was selected using constraint-first, multi-criteria reasoning rather than a single weighted score. The decision considers workload compatibility, operational requirements, portability, cost, reliability, performance and provider-specific trade-offs.",
			recommended.Service.Name,
		)

	return models.CloudDecision{
		RecommendedProvider: recommended.Provider,

		DecisionType: "constraint_first_multi_criteria",

		Factors: factors,

		RejectedOrWeakerAlternatives: weakerAlternatives,

		CostComparison: costComparison,

		Confidence: confidence,

		Explanation: explanation,
	}
}

func buildCostEvidence(
	assessments []models.CloudProviderAssessment,
) []string {

	evidence := make(
		[]string,
		0,
		len(assessments),
	)

	for _, assessment := range assessments {

		evidence = append(
			evidence,
			fmt.Sprintf(
				"%s: $%.2f/month",
				assessment.Provider,
				assessment.CostEstimateMonthlyUSD,
			),
		)
	}

	return evidence
}

func buildWeakerAlternativeReasons(
	assessments []models.CloudProviderAssessment,
	recommended models.CloudProviderAssessment,
) []string {

	result := make(
		[]string,
		0,
		len(assessments),
	)

	for _, assessment := range assessments {

		if assessment.Provider ==
			recommended.Provider {
			continue
		}

		reasons := make(
			[]string,
			0,
			3,
		)

		if assessment.CostEstimateMonthlyUSD >
			recommended.CostEstimateMonthlyUSD {

			reasons = append(
				reasons,
				fmt.Sprintf(
					"higher estimated monthly cost ($%.2f vs $%.2f)",
					assessment.CostEstimateMonthlyUSD,
					recommended.CostEstimateMonthlyUSD,
				),
			)
		}

		if len(assessment.Tradeoffs) >
			len(recommended.Tradeoffs) {

			reasons = append(
				reasons,
				"more provider-specific trade-offs",
			)
		}

		if assessment.OperationalAssessment !=
			recommended.OperationalAssessment {

			reasons = append(
				reasons,
				"operational characteristics differ from the selected service",
			)
		}

		if len(reasons) == 0 {
			reasons = append(
				reasons,
				"technically eligible alternative with different trade-offs",
			)
		}

		result = append(
			result,
			fmt.Sprintf(
				"%s: %s",
				assessment.Provider,
				strings.Join(reasons, "; "),
			),
		)
	}

	return result
}

func buildCloudRecommendationReason(
	request models.CloudRecommendationRequest,
	recommended models.CloudProviderAssessment,
) string {

	var parts []string

	parts = append(
		parts,
		fmt.Sprintf(
			"%s is recommended for the requested %s workload.",
			recommended.Service.Name,
			request.Workload,
		),
	)

	if len(recommended.Advantages) > 0 {

		parts = append(
			parts,
			"Key strengths: "+
				strings.Join(
					recommended.Advantages[:minInt(3, len(recommended.Advantages))],
					", ",
				)+".",
		)
	}

	if request.PortabilityRequired {

		parts = append(
			parts,
			"Portability was explicitly considered.",
		)
	}

	if request.BudgetMonthlyUSD > 0 {

		parts = append(
			parts,
			fmt.Sprintf(
				"The estimated monthly cost is approximately $%.2f, subject to region and usage assumptions.",
				recommended.CostEstimateMonthlyUSD,
			),
		)
	}

	return strings.Join(parts, " ")
}

func recommendationDisclaimer() string {

	return "Cloud cost estimates are indicative only and must be validated against current provider pricing, region, workload configuration, usage patterns, taxes, discounts and network charges."
}
