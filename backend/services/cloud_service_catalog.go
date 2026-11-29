package services

import "cloudops-studio/models"

func GetCloudServiceCatalog() []models.CloudService {
	return []models.CloudService{

		// ------------------------------------------------------------
		// COMPUTE
		// ------------------------------------------------------------

		{
			Provider: models.CloudProviderAWS,
			Name:     "Amazon EC2",
			Category: models.CloudCompute,

			Description: "Flexible virtual machine compute service.",

			Workloads: []models.CloudWorkloadType{
				models.WorkloadGeneralApplication,
				models.WorkloadContainerized,
				models.WorkloadMachineLearning,
			},

			Capabilities: []string{
				"virtual_machines",
				"autoscaling",
				"general_compute",
				"accelerated_compute",
			},

			Strengths: []string{
				"large_instance_catalog",
				"broad_ecosystem",
				"flexible_configuration",
			},

			Tradeoffs: []string{
				"configuration_complexity",
				"large_service_catalog",
			},

			PricingModel: "pay_as_you_go_and_commitments",

			Managed: false,

			Source: "AWS EC2 / cross-cloud comparison",
		},

		{
			Provider: models.CloudProviderAzure,
			Name:     "Azure Virtual Machines",
			Category: models.CloudCompute,

			Description: "Scalable virtual machine compute on Microsoft Azure.",

			Workloads: []models.CloudWorkloadType{
				models.WorkloadGeneralApplication,
				models.WorkloadContainerized,
				models.WorkloadMachineLearning,
			},

			Capabilities: []string{
				"virtual_machines",
				"autoscaling",
				"gpu_compute",
				"hpc",
			},

			Strengths: []string{
				"microsoft_ecosystem_integration",
				"enterprise_integration",
				"gpu_and_hpc_options",
			},

			Tradeoffs: []string{
				"configuration_complexity",
				"microsoft_ecosystem_bias",
			},

			PricingModel: "pay_as_you_go_and_commitments",

			Managed: false,

			Source: "Azure VM / cross-cloud comparison",
		},

		{
			Provider: models.CloudProviderGCP,
			Name:     "Google Compute Engine",
			Category: models.CloudCompute,

			Description: "Scalable virtual machine infrastructure on Google Cloud.",

			Workloads: []models.CloudWorkloadType{
				models.WorkloadGeneralApplication,
				models.WorkloadContainerized,
				models.WorkloadMachineLearning,
			},

			Capabilities: []string{
				"virtual_machines",
				"autoscaling",
				"gpu_compute",
				"custom_machine_types",
			},

			Strengths: []string{
				"customizable_compute",
				"analytics_integration",
				"machine_learning_integration",
			},

			Tradeoffs: []string{
				"smaller_general_enterprise_ecosystem_than_aws",
			},

			PricingModel: "pay_as_you_go_and_commitments",

			Managed: false,

			Source: "Google Compute Engine / cross-cloud comparison",
		},

		// ------------------------------------------------------------
		// KUBERNETES
		// ------------------------------------------------------------

		{
			Provider: models.CloudProviderAWS,
			Name:     "Amazon EKS",
			Category: models.CloudContainers,

			Description: "Managed Kubernetes service on AWS.",

			Workloads: []models.CloudWorkloadType{
				models.WorkloadContainerized,
				models.WorkloadKubernetes,
			},

			Capabilities: []string{
				"managed_kubernetes",
				"autoscaling",
				"container_orchestration",
				"aws_service_integration",
			},

			Strengths: []string{
				"aws_ecosystem_integration",
				"enterprise_kubernetes",
				"broad_infrastructure_options",
			},

			Tradeoffs: []string{
				"operational_complexity",
				"aws_specific_integrations",
			},

			PricingModel: "usage_based",

			Managed: true,

			KubernetesSupport: true,

			Source: "AWS EKS / Google Cloud service comparison",
		},

		{
			Provider: models.CloudProviderAzure,
			Name:     "Azure Kubernetes Service",
			Category: models.CloudContainers,

			Description: "Managed Kubernetes service on Azure.",

			Workloads: []models.CloudWorkloadType{
				models.WorkloadContainerized,
				models.WorkloadKubernetes,
			},

			Capabilities: []string{
				"managed_kubernetes",
				"autoscaling",
				"container_orchestration",
				"azure_service_integration",
			},

			Strengths: []string{
				"microsoft_ecosystem_integration",
				"enterprise_kubernetes",
				"hybrid_capabilities",
			},

			Tradeoffs: []string{
				"azure_specific_integrations",
				"configuration_complexity",
			},

			PricingModel: "usage_based",

			Managed: true,

			KubernetesSupport: true,

			Source: "Azure AKS / Google Cloud service comparison",
		},

		{
			Provider: models.CloudProviderGCP,
			Name:     "Google Kubernetes Engine",
			Category: models.CloudContainers,

			Description: "Managed Kubernetes service on Google Cloud.",

			Workloads: []models.CloudWorkloadType{
				models.WorkloadContainerized,
				models.WorkloadKubernetes,
			},

			Capabilities: []string{
				"managed_kubernetes",
				"autoscaling",
				"container_orchestration",
				"google_cloud_integration",
			},

			Strengths: []string{
				"kubernetes_ecosystem",
				"analytics_integration",
				"autopilot_options",
			},

			Tradeoffs: []string{
				"google_cloud_specific_integrations",
			},

			PricingModel: "usage_based",

			Managed: true,

			KubernetesSupport: true,

			Source: "GKE / Google Cloud service comparison",
		},

		// ------------------------------------------------------------
		// OBJECT STORAGE
		// ------------------------------------------------------------

		{
			Provider: models.CloudProviderAWS,
			Name:     "Amazon S3",
			Category: models.CloudStorage,

			Description: "Object storage for scalable data, backups and data lakes.",

			Workloads: []models.CloudWorkloadType{
				models.WorkloadGeneralApplication,
				models.WorkloadDataAnalytics,
				models.WorkloadMachineLearning,
			},

			Capabilities: []string{
				"object_storage",
				"data_lake",
				"backup",
				"lifecycle_management",
			},

			Strengths: []string{
				"mature_object_storage",
				"large_ecosystem",
			},

			Tradeoffs: []string{
				"egress_cost_considerations",
			},

			PricingModel: "storage_and_request_based",

			Managed: true,

			Source: "AWS S3 / cross-cloud comparison",
		},

		{
			Provider: models.CloudProviderAzure,
			Name:     "Azure Blob Storage",
			Category: models.CloudStorage,

			Description: "Scalable object storage for unstructured data.",

			Workloads: []models.CloudWorkloadType{
				models.WorkloadGeneralApplication,
				models.WorkloadDataAnalytics,
				models.WorkloadMachineLearning,
			},

			Capabilities: []string{
				"object_storage",
				"data_lake",
				"backup",
				"lifecycle_management",
			},

			Strengths: []string{
				"microsoft_ecosystem_integration",
				"enterprise_storage",
			},

			Tradeoffs: []string{
				"egress_cost_considerations",
			},

			PricingModel: "storage_and_transaction_based",

			Managed: true,

			Source: "Azure Blob Storage / cross-cloud comparison",
		},

		{
			Provider: models.CloudProviderGCP,
			Name:     "Google Cloud Storage",
			Category: models.CloudStorage,

			Description: "Managed object storage with lifecycle and cost optimization features.",

			Workloads: []models.CloudWorkloadType{
				models.WorkloadGeneralApplication,
				models.WorkloadDataAnalytics,
				models.WorkloadMachineLearning,
			},

			Capabilities: []string{
				"object_storage",
				"data_lake",
				"backup",
				"lifecycle_management",
				"autoclass",
			},

			Strengths: []string{
				"analytics_integration",
				"lifecycle_optimization",
			},

			Tradeoffs: []string{
				"egress_cost_considerations",
			},

			PricingModel: "storage_and_operation_based",

			Managed: true,

			Source: "Google Cloud Storage / cross-cloud comparison",
		},

		// ------------------------------------------------------------
		// MANAGED RELATIONAL DATABASE
		// ------------------------------------------------------------

		{
			Provider: models.CloudProviderAWS,
			Name:     "Amazon RDS",
			Category: models.CloudDatabase,

			Description: "Managed relational database service.",

			Workloads: []models.CloudWorkloadType{
				models.WorkloadDatabase,
				models.WorkloadGeneralApplication,
			},

			Capabilities: []string{
				"managed_sql",
				"backup",
				"high_availability",
				"multiple_database_engines",
			},

			Strengths: []string{
				"mature_database_ecosystem",
				"multiple_engines",
			},

			Tradeoffs: []string{
				"service_configuration_complexity",
			},

			PricingModel: "instance_storage_and_io_based",

			Managed: true,

			Source: "AWS RDS / cross-cloud comparison",
		},

		{
			Provider: models.CloudProviderAzure,
			Name:     "Azure SQL Database",
			Category: models.CloudDatabase,

			Description: "Managed relational database service integrated with Azure.",

			Workloads: []models.CloudWorkloadType{
				models.WorkloadDatabase,
				models.WorkloadGeneralApplication,
			},

			Capabilities: []string{
				"managed_sql",
				"high_availability",
				"automatic_scaling_options",
				"microsoft_sql_integration",
			},

			Strengths: []string{
				"microsoft_ecosystem",
				"sql_server_compatibility",
			},

			Tradeoffs: []string{
				"microsoft_stack_bias",
			},

			PricingModel: "compute_storage_and_usage_based",

			Managed: true,

			Source: "Azure SQL Database / cross-cloud comparison",
		},

		{
			Provider: models.CloudProviderGCP,
			Name:     "Cloud SQL",
			Category: models.CloudDatabase,

			Description: "Managed relational database service supporting common SQL engines.",

			Workloads: []models.CloudWorkloadType{
				models.WorkloadDatabase,
				models.WorkloadGeneralApplication,
			},

			Capabilities: []string{
				"managed_sql",
				"backup",
				"high_availability",
				"mysql",
				"postgresql",
				"sql_server",
			},

			Strengths: []string{
				"managed_operations",
				"google_cloud_integration",
			},

			Tradeoffs: []string{
				"configuration_limits_for_some_workloads",
			},

			PricingModel: "instance_storage_and_usage_based",

			Managed: true,

			Source: "Google Cloud SQL / cross-cloud comparison",
		},

		// ------------------------------------------------------------
		// SERVERLESS
		// ------------------------------------------------------------

		{
			Provider: models.CloudProviderAWS,
			Name:     "AWS Lambda",
			Category: models.CloudServerless,

			Description: "Event-driven serverless compute.",

			Workloads: []models.CloudWorkloadType{
				models.WorkloadServerless,
				models.WorkloadGeneralApplication,
			},

			Capabilities: []string{
				"serverless_compute",
				"event_driven",
				"automatic_scaling",
			},

			Strengths: []string{
				"large_event_driven_ecosystem",
				"fine_grained_scaling",
			},

			Tradeoffs: []string{
				"execution_model_constraints",
				"aws_specific_integrations",
			},

			PricingModel: "invocation_and_compute_duration_based",

			Managed: true,

			Source: "AWS Lambda / cross-cloud comparison",
		},

		{
			Provider: models.CloudProviderAzure,
			Name:     "Azure Functions",
			Category: models.CloudServerless,

			Description: "Event-driven serverless compute on Azure.",

			Workloads: []models.CloudWorkloadType{
				models.WorkloadServerless,
				models.WorkloadGeneralApplication,
			},

			Capabilities: []string{
				"serverless_compute",
				"event_driven",
				"automatic_scaling",
			},

			Strengths: []string{
				"microsoft_ecosystem_integration",
				"event_driven_architecture",
			},

			Tradeoffs: []string{
				"azure_specific_integrations",
				"execution_model_constraints",
			},

			PricingModel: "execution_and_compute_based",

			Managed: true,

			Source: "Azure Functions / cross-cloud comparison",
		},

		{
			Provider: models.CloudProviderGCP,
			Name:     "Cloud Run",
			Category: models.CloudServerless,

			Description: "Managed serverless platform for containerized applications.",

			Workloads: []models.CloudWorkloadType{
				models.WorkloadServerless,
				models.WorkloadContainerized,
			},

			Capabilities: []string{
				"serverless_containers",
				"automatic_scaling",
				"container_deployment",
			},

			Strengths: []string{
				"container_native_serverless",
				"simple_operations",
			},

			Tradeoffs: []string{
				"serverless_runtime_constraints",
			},

			PricingModel: "compute_and_request_based",

			Managed: true,

			Source: "Google Cloud Run / cross-cloud comparison",
		},
	}
}
