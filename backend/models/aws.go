package models

type AWSInstanceResponse struct {
	InstanceID       string `json:"instance_id"`
	InstanceType     string `json:"instance_type"`
	State            string `json:"state"`
	PublicIP         string `json:"public_ip"`
	PrivateIP        string `json:"private_ip"`
	AvailabilityZone string `json:"availability_zone"`
	Name             string `json:"name"`
}

type AWSCommandRequest struct {
	Command string `json:"command" binding:"required"`
}

type AWSCommandResponse struct {
	CommandID string `json:"command_id"`
	Status    string `json:"status"`
	Output    string `json:"output"`
}

type AWSDockerDeployRequest struct {
	ImageName     string `json:"image_name" binding:"required"`
	ContainerName string `json:"container_name" binding:"required"`
	ContainerPort int32  `json:"container_port" binding:"required"`
	HostPort      int32  `json:"host_port" binding:"required"`
}

type AWSDockerDeployResponse struct {
	CommandID string `json:"command_id"`
	Status    string `json:"status"`
	Output    string `json:"output"`
}
