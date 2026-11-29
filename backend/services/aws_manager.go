package services

import (
	"context"
	"fmt"
	"os"
	"regexp"
	"strings"
	"time"

	"cloudops-studio/models"

	"github.com/aws/aws-sdk-go-v2/aws"
	awsconfig "github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/service/ec2"
	"github.com/aws/aws-sdk-go-v2/service/ssm"
)

type AWSManager struct {
	Config     aws.Config
	EC2Client  *ec2.Client
	SSMClient  *ssm.Client
	InstanceID string
}

var (
	dockerImagePattern = regexp.MustCompile(
		`^[A-Za-z0-9][A-Za-z0-9._/@:-]*$`,
	)

	dockerContainerNamePattern = regexp.MustCompile(
		`^[A-Za-z0-9][A-Za-z0-9_.-]*$`,
	)
)

// ------------------------------------------------------------
// Create AWS Manager
// ------------------------------------------------------------

func NewAWSManager(ctx context.Context) (*AWSManager, error) {
	region := os.Getenv("AWS_REGION")

	if region == "" {
		region = "us-east-1"
	}

	instanceID := strings.TrimSpace(
		os.Getenv("AWS_EC2_INSTANCE_ID"),
	)

	if instanceID == "" {
		return nil, fmt.Errorf(
			"AWS_EC2_INSTANCE_ID environment variable is not configured",
		)
	}

	cfg, err := awsconfig.LoadDefaultConfig(
		ctx,
		awsconfig.WithRegion(region),
	)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to load AWS configuration: %w",
			err,
		)
	}

	return &AWSManager{
		Config:     cfg,
		EC2Client:  ec2.NewFromConfig(cfg),
		SSMClient:  ssm.NewFromConfig(cfg),
		InstanceID: instanceID,
	}, nil
}

// ------------------------------------------------------------
// Get EC2 Instance Details
// ------------------------------------------------------------

func (m *AWSManager) GetInstanceDetails(
	ctx context.Context,
) (*models.AWSInstanceResponse, error) {

	output, err := m.EC2Client.DescribeInstances(
		ctx,
		&ec2.DescribeInstancesInput{
			InstanceIds: []string{
				m.InstanceID,
			},
		},
	)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to describe EC2 instance: %w",
			err,
		)
	}

	for _, reservation := range output.Reservations {
		for _, instance := range reservation.Instances {

			// ------------------------------------------------
			// EC2 Name tag
			// ------------------------------------------------

			name := ""

			for _, tag := range instance.Tags {
				if tag.Key != nil &&
					*tag.Key == "Name" &&
					tag.Value != nil {

					name = *tag.Value
					break
				}
			}

			// ------------------------------------------------
			// Instance state
			// ------------------------------------------------

			state := ""

			if instance.State != nil {
				state = string(instance.State.Name)
			}

			// ------------------------------------------------
			// Instance type
			// ------------------------------------------------

			instanceType := string(
				instance.InstanceType,
			)

			// ------------------------------------------------
			// Public IP
			// ------------------------------------------------

			publicIP := ""

			if instance.PublicIpAddress != nil {
				publicIP = *instance.PublicIpAddress
			}

			// ------------------------------------------------
			// Private IP
			// ------------------------------------------------

			privateIP := ""

			if instance.PrivateIpAddress != nil {
				privateIP = *instance.PrivateIpAddress
			}

			// ------------------------------------------------
			// Availability Zone
			// ------------------------------------------------

			availabilityZone := ""

			if instance.Placement != nil &&
				instance.Placement.AvailabilityZone != nil {

				availabilityZone =
					*instance.Placement.AvailabilityZone
			}

			// ------------------------------------------------
			// Return instance information
			// ------------------------------------------------

			return &models.AWSInstanceResponse{
				InstanceID:       m.InstanceID,
				InstanceType:     instanceType,
				State:            state,
				PublicIP:         publicIP,
				PrivateIP:        privateIP,
				AvailabilityZone: availabilityZone,
				Name:             name,
			}, nil
		}
	}

	return nil, fmt.Errorf(
		"EC2 instance %s was not found",
		m.InstanceID,
	)
}

// ------------------------------------------------------------
// Execute Command Through AWS Systems Manager
// ------------------------------------------------------------

func (m *AWSManager) ExecuteSSMCommand(
	ctx context.Context,
	command string,
) (*models.AWSCommandResponse, error) {

	command = strings.TrimSpace(command)

	if command == "" {
		return nil, fmt.Errorf(
			"command cannot be empty",
		)
	}

	// --------------------------------------------------------
	// Send command to EC2 through SSM
	// --------------------------------------------------------

	sendOutput, err := m.SSMClient.SendCommand(
		ctx,
		&ssm.SendCommandInput{
			InstanceIds: []string{
				m.InstanceID,
			},

			DocumentName: aws.String(
				"AWS-RunShellScript",
			),

			Parameters: map[string][]string{
				"commands": []string{
					command,
				},
			},
		},
	)

	if err != nil {
		return nil, fmt.Errorf(
			"failed to send SSM command: %w",
			err,
		)
	}

	// --------------------------------------------------------
	// Validate command ID
	// --------------------------------------------------------

	if sendOutput.Command == nil ||
		sendOutput.Command.CommandId == nil {

		return nil, fmt.Errorf(
			"AWS did not return an SSM command ID",
		)
	}

	commandID := *sendOutput.Command.CommandId

	// --------------------------------------------------------
	// Wait for command execution
	// --------------------------------------------------------

	result, err := m.waitForSSMCommand(
		ctx,
		commandID,
	)

	if err != nil {
		return nil, err
	}

	return &models.AWSCommandResponse{
		CommandID: commandID,
		Status:    result.Status,
		Output:    result.Output,
	}, nil
}

// ------------------------------------------------------------
// Wait For SSM Command
// ------------------------------------------------------------

func (m *AWSManager) waitForSSMCommand(
	ctx context.Context,
	commandID string,
) (*ssmCommandResult, error) {

	const (
		maxAttempts  = 30
		pollInterval = 2 * time.Second
	)

	for attempt := 1; attempt <= maxAttempts; attempt++ {

		// ----------------------------------------------------
		// Check whether context was cancelled
		// ----------------------------------------------------

		select {
		case <-ctx.Done():
			return nil, fmt.Errorf(
				"SSM command polling cancelled: %w",
				ctx.Err(),
			)

		default:
		}

		// ----------------------------------------------------
		// Get command invocation status
		// ----------------------------------------------------

		output, err := m.SSMClient.GetCommandInvocation(
			ctx,
			&ssm.GetCommandInvocationInput{
				CommandId:  aws.String(commandID),
				InstanceId: aws.String(m.InstanceID),
			},
		)

		if err != nil {

			// SSM can briefly return InvocationDoesNotExist
			// immediately after SendCommand.
			// Therefore retry instead of failing immediately.

			if attempt == maxAttempts {
				return nil, fmt.Errorf(
					"failed to get SSM command invocation: %w",
					err,
				)
			}

		} else {

			status := string(output.Status)

			switch status {

			case "Success":

				return &ssmCommandResult{
					Status: status,
					Output: aws.ToString(
						output.StandardOutputContent,
					),
				}, nil

			case "Failed",
				"Cancelled",
				"TimedOut",
				"Undeliverable",
				"Terminated":

				errorOutput := aws.ToString(
					output.StandardErrorContent,
				)

				if strings.TrimSpace(errorOutput) == "" {
					errorOutput = aws.ToString(
						output.StandardOutputContent,
					)
				}

				return &ssmCommandResult{
						Status: status,
						Output: errorOutput,
					}, fmt.Errorf(
						"SSM command failed with status %s: %s",
						status,
						errorOutput,
					)
			}
		}

		// ----------------------------------------------------
		// Wait before polling again
		// ----------------------------------------------------

		timer := time.NewTimer(
			pollInterval,
		)

		select {

		case <-ctx.Done():
			timer.Stop()

			return nil, fmt.Errorf(
				"SSM command polling cancelled: %w",
				ctx.Err(),
			)

		case <-timer.C:
		}
	}

	return nil, fmt.Errorf(
		"SSM command %s did not finish within the polling timeout",
		commandID,
	)
}

// ------------------------------------------------------------
// Internal SSM Result
// ------------------------------------------------------------

type ssmCommandResult struct {
	Status string
	Output string
}

// ------------------------------------------------------------
// Deploy Docker Container Through SSM
// ------------------------------------------------------------

func (m *AWSManager) DeployDockerContainer(
	ctx context.Context,
	request models.AWSDockerDeployRequest,
) (*models.AWSDockerDeployResponse, error) {

	imageName := strings.TrimSpace(
		request.ImageName,
	)

	containerName := strings.TrimSpace(
		request.ContainerName,
	)

	// --------------------------------------------------------
	// Validate image
	// --------------------------------------------------------

	if imageName == "" {
		return nil, fmt.Errorf(
			"image name cannot be empty",
		)
	}

	if !dockerImagePattern.MatchString(imageName) {
		return nil, fmt.Errorf(
			"invalid Docker image name: only letters, numbers, '.', '_', '/', '@', ':', and '-' are allowed",
		)
	}

	// --------------------------------------------------------
	// Validate container name
	// --------------------------------------------------------

	if containerName == "" {
		return nil, fmt.Errorf(
			"container name cannot be empty",
		)
	}

	if !dockerContainerNamePattern.MatchString(containerName) {
		return nil, fmt.Errorf(
			"invalid Docker container name: use only letters, numbers, '.', '_', and '-'",
		)
	}

	// --------------------------------------------------------
	// Validate ports
	// --------------------------------------------------------

	if request.ContainerPort <= 0 ||
		request.HostPort <= 0 {

		return nil, fmt.Errorf(
			"container and host ports must be greater than zero",
		)
	}

	if request.ContainerPort > 65535 ||
		request.HostPort > 65535 {

		return nil, fmt.Errorf(
			"container and host ports must be between 1 and 65535",
		)
	}

	// --------------------------------------------------------
	// Build Docker deployment command
	// --------------------------------------------------------

	command := fmt.Sprintf(
		"set -e; "+
			"docker pull %s; "+
			"docker rm -f %s 2>/dev/null || true; "+
			"docker run -d "+
			"--name %s "+
			"-p %d:%d "+
			"%s",
		imageName,
		containerName,
		containerName,
		request.HostPort,
		request.ContainerPort,
		imageName,
	)

	// --------------------------------------------------------
	// Execute command remotely through SSM
	// --------------------------------------------------------

	result, err := m.ExecuteSSMCommand(
		ctx,
		command,
	)

	if err != nil {
		return nil, err
	}

	// --------------------------------------------------------
	// Return deployment result
	// --------------------------------------------------------

	return &models.AWSDockerDeployResponse{
		CommandID: result.CommandID,
		Status:    result.Status,
		Output:    result.Output,
	}, nil
}
