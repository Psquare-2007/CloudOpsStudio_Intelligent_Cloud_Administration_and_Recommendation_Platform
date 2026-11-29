package models

type CloudPricingModel string

const (
	PricingOnDemand   CloudPricingModel = "on_demand"
	PricingCommitted  CloudPricingModel = "committed"
	PricingSpot       CloudPricingModel = "spot"
	PricingPayAsYouGo CloudPricingModel = "pay_as_you_go"
)

type CloudCostRequest struct {
	Provider string `json:"provider"`

	Region string `json:"region"`

	CPUCores float64 `json:"cpu_cores"`

	MemoryGB float64 `json:"memory_gb"`

	StorageGB float64 `json:"storage_gb"`

	NetworkEgressGB float64 `json:"network_egress_gb"`

	MonthlyHours float64 `json:"monthly_hours"`

	PricingModel CloudPricingModel `json:"pricing_model"`

	Architecture string `json:"architecture"`

	Kubernetes bool `json:"kubernetes"`

	HighAvailability bool `json:"high_availability"`
}

type CloudCostBreakdown struct {
	Provider string `json:"provider"`

	Region string `json:"region"`

	PricingModel CloudPricingModel `json:"pricing_model"`

	ComputeCost float64 `json:"compute_cost"`

	MemoryCost float64 `json:"memory_cost"`

	StorageCost float64 `json:"storage_cost"`

	NetworkCost float64 `json:"network_cost"`

	KubernetesCost float64 `json:"kubernetes_cost"`

	HighAvailabilityCost float64 `json:"high_availability_cost"`

	EstimatedMonthlyCost float64 `json:"estimated_monthly_cost"`

	CostDrivers []string `json:"cost_drivers"`

	Assumptions []string `json:"assumptions"`

	Confidence string `json:"confidence"`

	Source string `json:"source"`
}
