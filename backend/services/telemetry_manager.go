package services

import "cloudops-studio/models"

type TelemetryManager struct {
	providers []TelemetryProvider
}

func NewTelemetryManager(providers ...TelemetryProvider) *TelemetryManager {
	return &TelemetryManager{
		providers: providers,
	}
}

func (m *TelemetryManager) CollectAll() ([]models.SystemMetric, error) {
	var metrics []models.SystemMetric

	for _, provider := range m.providers {
		providerMetrics, err := provider.Collect()

		if err != nil {
			return nil, err
		}

		metrics = append(metrics, providerMetrics...)
	}

	return metrics, nil
}
