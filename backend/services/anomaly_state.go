package services

import (
	"sync"
	"time"

	"cloudops-studio/models"
)

type AnomalyStateManager struct {
	mu           sync.Mutex
	lastDetected map[string]time.Time
	cooldown     time.Duration
}

func NewAnomalyStateManager(
	cooldown time.Duration,
) *AnomalyStateManager {
	return &AnomalyStateManager{
		lastDetected: make(map[string]time.Time),
		cooldown:     cooldown,
	}
}

func (m *AnomalyStateManager) ShouldStore(
	result models.AnomalyResult,
) bool {
	if !result.IsAnomaly {
		return false
	}

	key := string(result.Source) + ":" + result.ResourceID

	m.mu.Lock()
	defer m.mu.Unlock()

	lastTime, exists := m.lastDetected[key]

	if exists &&
		result.Timestamp.Sub(lastTime) < m.cooldown {
		return false
	}

	m.lastDetected[key] = result.Timestamp

	return true
}
