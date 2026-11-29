package services

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"time"

	"github.com/moby/moby/api/types/container"
	"github.com/moby/moby/client"
)

type DockerManager struct {
	client *client.Client
}

type DockerContainerInfo struct {
	ID     string `json:"id"`
	Name   string `json:"name"`
	Image  string `json:"image"`
	Status string `json:"status"`
	State  string `json:"state"`
}

type DockerImageInfo struct {
	ID       string   `json:"id"`
	RepoTags []string `json:"repo_tags"`
	Size     int64    `json:"size"`
	Created  int64    `json:"created"`
}

func NewDockerManager() (*DockerManager, error) {
	dockerClient, err := client.New(client.FromEnv)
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
		_ = dockerClient.Close()

		return nil, fmt.Errorf(
			"failed to connect to Docker daemon: %w",
			err,
		)
	}

	return &DockerManager{
		client: dockerClient,
	}, nil
}

func (m *DockerManager) ListContainers() ([]DockerContainerInfo, error) {
	ctx, cancel := context.WithTimeout(
		context.Background(),
		10*time.Second,
	)
	defer cancel()

	result, err := m.client.ContainerList(
		ctx,
		client.ContainerListOptions{
			All: true,
		},
	)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to list Docker containers: %w",
			err,
		)
	}

	containers := make(
		[]DockerContainerInfo,
		0,
		len(result.Items),
	)

	for _, ctr := range result.Items {
		name := ""

		if len(ctr.Names) > 0 {
			name = ctr.Names[0]
		}

		containers = append(
			containers,
			DockerContainerInfo{
				ID:     ctr.ID,
				Name:   name,
				Image:  ctr.Image,
				Status: ctr.Status,
				State:  string(ctr.State),
			},
		)
	}

	return containers, nil
}

func (m *DockerManager) StartContainer(
	containerID string,
) error {
	ctx, cancel := context.WithTimeout(
		context.Background(),
		30*time.Second,
	)
	defer cancel()

	_, err := m.client.ContainerStart(
		ctx,
		containerID,
		client.ContainerStartOptions{},
	)

	if err != nil {
		return fmt.Errorf(
			"failed to start container %s: %w",
			containerID,
			err,
		)
	}

	return nil
}

func (m *DockerManager) StopContainer(
	containerID string,
) error {
	ctx, cancel := context.WithTimeout(
		context.Background(),
		30*time.Second,
	)
	defer cancel()

	timeout := 10

	_, err := m.client.ContainerStop(
		ctx,
		containerID,
		client.ContainerStopOptions{
			Timeout: &timeout,
		},
	)

	if err != nil {
		return fmt.Errorf(
			"failed to stop container %s: %w",
			containerID,
			err,
		)
	}

	return nil
}

func (m *DockerManager) RestartContainer(
	containerID string,
) error {
	ctx, cancel := context.WithTimeout(
		context.Background(),
		30*time.Second,
	)
	defer cancel()

	timeout := 10

	_, err := m.client.ContainerRestart(
		ctx,
		containerID,
		client.ContainerRestartOptions{
			Timeout: &timeout,
		},
	)

	if err != nil {
		return fmt.Errorf(
			"failed to restart container %s: %w",
			containerID,
			err,
		)
	}

	return nil
}

func (m *DockerManager) InspectContainer(
	containerID string,
) (container.InspectResponse, error) {
	ctx, cancel := context.WithTimeout(
		context.Background(),
		10*time.Second,
	)
	defer cancel()

	result, err := m.client.ContainerInspect(
		ctx,
		containerID,
		client.ContainerInspectOptions{},
	)

	if err != nil {
		return container.InspectResponse{}, fmt.Errorf(
			"failed to inspect container %s: %w",
			containerID,
			err,
		)
	}

	return result.Container, nil
}

func (m *DockerManager) LogsContainer(
	containerID string,
) (string, error) {
	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	logsResult, err := m.client.ContainerLogs(
		ctx,
		containerID,
		client.ContainerLogsOptions{
			ShowStdout: true,
			ShowStderr: true,
			Timestamps: true,
			Tail:       "200",
		},
	)

	if err != nil {
		return "", fmt.Errorf(
			"failed to retrieve logs for container %s: %w",
			containerID,
			err,
		)
	}

	defer logsResult.Close()

	logBytes, err := io.ReadAll(logsResult)
	if err != nil {
		return "", fmt.Errorf(
			"failed to read logs for container %s: %w",
			containerID,
			err,
		)
	}

	return string(logBytes), nil
}

// ---------------------------------------------------------
// Remove Container
// ---------------------------------------------------------

func (m *DockerManager) RemoveContainer(
	containerID string,
) error {
	ctx, cancel := context.WithTimeout(
		context.Background(),
		30*time.Second,
	)
	defer cancel()

	_, err := m.client.ContainerRemove(
		ctx,
		containerID,
		client.ContainerRemoveOptions{
			Force:         true,
			RemoveVolumes: false,
		},
	)

	if err != nil {
		return fmt.Errorf(
			"failed to remove container %s: %w",
			containerID,
			err,
		)
	}

	return nil
}

// ---------------------------------------------------------
// Container Stats
// ---------------------------------------------------------

func (m *DockerManager) ContainerStats(
	containerID string,
) (container.StatsResponse, error) {
	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	statsResult, err := m.client.ContainerStats(
		ctx,
		containerID,
		client.ContainerStatsOptions{
			Stream:                false,
			IncludePreviousSample: true,
		},
	)

	if err != nil {
		return container.StatsResponse{}, fmt.Errorf(
			"failed to retrieve stats for container %s: %w",
			containerID,
			err,
		)
	}

	defer statsResult.Body.Close()

	var stats container.StatsResponse

	decoder := json.NewDecoder(statsResult.Body)

	if err := decoder.Decode(&stats); err != nil {
		return container.StatsResponse{}, fmt.Errorf(
			"failed to decode stats for container %s: %w",
			containerID,
			err,
		)
	}

	return stats, nil
}

// ---------------------------------------------------------
// List Images
// ---------------------------------------------------------

func (m *DockerManager) ListImages() ([]DockerImageInfo, error) {
	ctx, cancel := context.WithTimeout(
		context.Background(),
		15*time.Second,
	)
	defer cancel()

	result, err := m.client.ImageList(
		ctx,
		client.ImageListOptions{},
	)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to list Docker images: %w",
			err,
		)
	}

	images := make(
		[]DockerImageInfo,
		0,
		len(result.Items),
	)

	for _, image := range result.Items {
		images = append(
			images,
			DockerImageInfo{
				ID:       image.ID,
				RepoTags: image.RepoTags,
				Size:     image.Size,
				Created:  image.Created,
			},
		)
	}

	return images, nil
}

// ---------------------------------------------------------
// Pull Image
// ---------------------------------------------------------

func (m *DockerManager) PullImage(
	imageName string,
) error {
	if imageName == "" {
		return fmt.Errorf("image name is required")
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		5*time.Minute,
	)
	defer cancel()

	pullResult, err := m.client.ImagePull(
		ctx,
		imageName,
		client.ImagePullOptions{},
	)

	if err != nil {
		return fmt.Errorf(
			"failed to pull Docker image %s: %w",
			imageName,
			err,
		)
	}

	defer pullResult.Close()

	// Consume Docker's streaming pull response
	// until the image pull completes.
	if _, err := io.Copy(
		io.Discard,
		pullResult,
	); err != nil {
		return fmt.Errorf(
			"failed while pulling Docker image %s: %w",
			imageName,
			err,
		)
	}

	return nil
}

func (m *DockerManager) Close() error {
	if m.client == nil {
		return nil
	}

	return m.client.Close()
}
