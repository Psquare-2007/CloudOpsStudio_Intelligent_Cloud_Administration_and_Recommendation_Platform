package models

type CloudProvider string

const (
	CloudProviderAWS   CloudProvider = "aws"
	CloudProviderAzure CloudProvider = "azure"
	CloudProviderGCP   CloudProvider = "gcp"
)

type CloudWorkloadType string

const (
	WorkloadGeneralApplication CloudWorkloadType = "general_application"
	WorkloadContainerized      CloudWorkloadType = "containerized"
	WorkloadKubernetes         CloudWorkloadType = "kubernetes"
	WorkloadServerless         CloudWorkloadType = "serverless"
	WorkloadDataAnalytics      CloudWorkloadType = "data_analytics"
	WorkloadMachineLearning    CloudWorkloadType = "machine_learning"
	WorkloadDatabase           CloudWorkloadType = "database"
)

type CloudServiceCategory string

const (
	CloudCompute       CloudServiceCategory = "compute"
	CloudContainers    CloudServiceCategory = "containers"
	CloudStorage       CloudServiceCategory = "storage"
	CloudDatabase      CloudServiceCategory = "database"
	CloudNetworking    CloudServiceCategory = "networking"
	CloudAnalytics     CloudServiceCategory = "analytics"
	CloudAI            CloudServiceCategory = "ai_ml"
	CloudServerless    CloudServiceCategory = "serverless"
	CloudSecurity      CloudServiceCategory = "security"
	CloudObservability CloudServiceCategory = "observability"
)

type CloudService struct {
	Provider CloudProvider        `json:"provider"`
	Name     string               `json:"name"`
	Category CloudServiceCategory `json:"category"`

	Description string `json:"description"`

	Workloads []CloudWorkloadType `json:"workloads"`

	Capabilities []string `json:"capabilities"`

	Strengths []string `json:"strengths"`

	Tradeoffs []string `json:"tradeoffs"`

	PricingModel string `json:"pricing_model"`

	Managed bool `json:"managed"`

	KubernetesSupport bool `json:"kubernetes_support"`

	Source string `json:"source"`
}

type CloudRecommendationRequest struct {
	Workload CloudWorkloadType `json:"workload"`

	RequiredCategory CloudServiceCategory `json:"required_category"`

	Region string `json:"region"`

	BudgetMonthlyUSD float64 `json:"budget_monthly_usd"`

	ExpectedCPU float64 `json:"expected_cpu"`

	ExpectedMemoryGB float64 `json:"expected_memory_gb"`

	ExpectedStorageGB float64 `json:"expected_storage_gb"`

	ExpectedNetworkGB float64 `json:"expected_network_gb"`

	AvailabilityRequirement string `json:"availability_requirement"`

	LatencyRequirement string `json:"latency_requirement"`

	ComplianceRequirements []string `json:"compliance_requirements"`

	ExistingProvider CloudProvider `json:"existing_provider"`

	PortabilityRequired bool `json:"portability_required"`

	ManagedServiceRequired bool `json:"managed_service_required"`

	AIRequired bool `json:"ai_required"`
}

type CloudProviderAssessment struct {
	Provider      CloudProvider      `json:"provider"`
	CostBreakdown CloudCostBreakdown `json:"cost_breakdown"`
	Service       CloudService       `json:"service"`

	Eligible bool `json:"eligible"`

	ExclusionReasons []string `json:"exclusion_reasons"`

	Advantages []string `json:"advantages"`

	Tradeoffs []string `json:"tradeoffs"`

	CostEstimateMonthlyUSD float64 `json:"cost_estimate_monthly_usd"`

	CostEstimateConfidence string `json:"cost_estimate_confidence"`

	PerformanceAssessment string `json:"performance_assessment"`

	ReliabilityAssessment string `json:"reliability_assessment"`

	ScalabilityAssessment string `json:"scalability_assessment"`

	SecurityAssessment string `json:"security_assessment"`

	PortabilityAssessment string `json:"portability_assessment"`

	OperationalAssessment string `json:"operational_assessment"`
}

type CloudRecommendation struct {
	Workload CloudWorkloadType `json:"workload"`

	RecommendedProvider CloudProvider `json:"recommended_provider"`

	RecommendedService CloudService `json:"recommended_service"`

	Decision CloudDecision `json:"decision"`

	Reason string `json:"reason"`

	KeyFactors []string `json:"key_factors"`

	Tradeoffs []string `json:"tradeoffs"`

	Alternatives []CloudProviderAssessment `json:"alternatives"`

	Assessments []CloudProviderAssessment `json:"assessments"`

	RecommendationConfidence string `json:"recommendation_confidence"`

	CostEstimateMonthlyUSD float64 `json:"cost_estimate_monthly_usd"`

	CostEstimateConfidence string `json:"cost_estimate_confidence"`

	Disclaimer string `json:"disclaimer"`
}
