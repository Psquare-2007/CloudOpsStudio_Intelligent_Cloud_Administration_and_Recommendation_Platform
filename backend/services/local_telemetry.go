package services

import (
	"runtime"
	"time"

	"github.com/shirou/gopsutil/v4/cpu"
	"github.com/shirou/gopsutil/v4/disk"
	"github.com/shirou/gopsutil/v4/host"
	"github.com/shirou/gopsutil/v4/mem"
	"github.com/shirou/gopsutil/v4/net"

	"cloudops-studio/models"
)

type LocalTelemetryProvider struct{}

func NewLocalTelemetryProvider() *LocalTelemetryProvider {
	return &LocalTelemetryProvider{}
}

func (p *LocalTelemetryProvider) Name() string {
	return "local"
}

func (p *LocalTelemetryProvider) Collect() ([]models.SystemMetric, error) {
	cpuUsage, err := cpu.Percent(time.Second, false)
	if err != nil {
		return nil, err
	}

	memory, err := mem.VirtualMemory()
	if err != nil {
		return nil, err
	}

	diskPath := "/"

	if runtime.GOOS == "windows" {
		diskPath = "C:\\"
	}

	diskUsage, err := disk.Usage(diskPath)
	if err != nil {
		return nil, err
	}

	networkStats, err := net.IOCounters(false)
	if err != nil {
		return nil, err
	}

	uptime, err := host.Uptime()
	if err != nil {
		return nil, err
	}

	var cpuPercent float64

	if len(cpuUsage) > 0 {
		cpuPercent = cpuUsage[0]
	}

	var bytesSent uint64
	var bytesReceived uint64

	if len(networkStats) > 0 {
		bytesSent = networkStats[0].BytesSent
		bytesReceived = networkStats[0].BytesRecv
	}

	metric := models.SystemMetric{
		Source:          models.MetricSourceLocal,
		ResourceID:      "local-host",
		ResourceType:    models.ResourceTypeHost,
		CPUUsage:        cpuPercent,
		MemoryUsage:     memory.UsedPercent,
		DiskUsage:       diskUsage.UsedPercent,
		NetworkSent:     bytesSent,
		NetworkReceived: bytesReceived,
		Uptime:          uptime,
		Timestamp:       time.Now().UTC(),
	}

	return []models.SystemMetric{metric}, nil
}
