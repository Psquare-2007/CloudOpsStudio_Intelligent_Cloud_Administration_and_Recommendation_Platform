package services

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/moby/moby/api/types/container"
	"github.com/moby/moby/client"

	"cloudops-studio/models"
)

type DockerTelemetryProvider struct {
	client *client.Client
}

func NewDockerTelemetryProvider() (*DockerTelemetryProvider, error) {
	dockerClient, err := client.New(
		client.FromEnv,
	)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to create Docker client: %w",
			err,
		)
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		5*time.Second,
	)
	defer cancel()

	if _, err := dockerClient.Ping(
		ctx,
		client.PingOptions{},
	); err != nil {
		dockerClient.Close()

		return nil, fmt.Errorf(
			"failed to connect to Docker daemon: %w",
			err,
		)
	}

	return &DockerTelemetryProvider{
		client: dockerClient,
	}, nil
}

func (p *DockerTelemetryProvider) Name() string {
	return "docker"
}

func (p *DockerTelemetryProvider) Collect() ([]models.SystemMetric, error) {
	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	result, err := p.client.ContainerList(
		ctx,
		client.ContainerListOptions{
			All: false,
		},
	)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to list Docker containers: %w",
			err,
		)
	}

	metrics := make([]models.SystemMetric, 0, len(result.Items))

	for _, ctr := range result.Items {
		metric, err := p.collectContainerMetric(
			ctx,
			ctr,
		)

		if err != nil {
			continue
		}

		metrics = append(metrics, metric)
	}

	return metrics, nil
}

func (p *DockerTelemetryProvider) collectContainerMetric(
	ctx context.Context,
	ctr container.Summary,
) (models.SystemMetric, error) {

	statsResult, err := p.client.ContainerStats(
		ctx,
		ctr.ID,
		client.ContainerStatsOptions{
			Stream:                false,
			IncludePreviousSample: true,
		},
	)

	if err != nil {
		return models.SystemMetric{}, fmt.Errorf(
			"failed to collect stats for container %s: %w",
			ctr.ID,
			err,
		)
	}

	defer statsResult.Body.Close()

	var stats container.StatsResponse

	decoder := json.NewDecoder(statsResult.Body)

	if err := decoder.Decode(&stats); err != nil {
		return models.SystemMetric{}, fmt.Errorf(
			"failed to decode stats for container %s: %w",
			ctr.ID,
			err,
		)
	}

	cpuUsage := calculateDockerCPUUsage(stats)
	memoryUsage := calculateDockerMemoryUsage(stats)

	var networkSent uint64
	var networkReceived uint64

	for _, network := range stats.Networks {
		networkSent += network.TxBytes
		networkReceived += network.RxBytes
	}

	resourceID := ctr.ID

	if len(ctr.Names) > 0 {
		resourceID = strings.TrimPrefix(
			ctr.Names[0],
			"/",
		)
	}

	return models.SystemMetric{
		Source:          models.MetricSourceDocker,
		ResourceID:      resourceID,
		ResourceType:    models.ResourceTypeContainer,
		CPUUsage:        cpuUsage,
		MemoryUsage:     memoryUsage,
		DiskUsage:       0,
		NetworkSent:     networkSent,
		NetworkReceived: networkReceived,
		Uptime:          0,
		Timestamp:       time.Now().UTC(),
	}, nil
}

func calculateDockerCPUUsage(
	stats container.StatsResponse,
) float64 {

	cpuDelta := float64(
		stats.CPUStats.CPUUsage.TotalUsage -
			stats.PreCPUStats.CPUUsage.TotalUsage,
	)

	systemDelta := float64(
		stats.CPUStats.SystemUsage -
			stats.PreCPUStats.SystemUsage,
	)

	if cpuDelta <= 0 || systemDelta <= 0 {
		return 0
	}

	cpuCount := float64(
		stats.CPUStats.OnlineCPUs,
	)

	if cpuCount <= 0 {
		cpuCount = float64(
			len(stats.CPUStats.CPUUsage.PercpuUsage),
		)
	}

	if cpuCount <= 0 {
		cpuCount = 1
	}

	return (cpuDelta / systemDelta) * cpuCount * 100
}

func calculateDockerMemoryUsage(
	stats container.StatsResponse,
) float64 {

	usage := float64(
		stats.MemoryStats.Usage,
	)

	limit := float64(
		stats.MemoryStats.Limit,
	)

	if limit <= 0 {
		return 0
	}

	return (usage / limit) * 100
}

func (p *DockerTelemetryProvider) Close() error {
	if p.client == nil {
		return nil
	}

	return p.client.Close()
}
