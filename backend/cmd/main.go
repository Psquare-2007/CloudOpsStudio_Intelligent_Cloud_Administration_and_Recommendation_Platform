package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"

	"cloudops-studio/config"
	"cloudops-studio/middleware"
	"cloudops-studio/routes"
	"cloudops-studio/services"
)

func main() {

	// ------------------------------------------------------------
	// 1. Load environment variables
	// ------------------------------------------------------------

	if err := godotenv.Load(); err != nil {
		log.Println(
			"Warning: .env file not found, using environment variables",
		)
	}

	// ------------------------------------------------------------
	// 2. Load application configuration
	// ------------------------------------------------------------

	if err := config.LoadConfig(); err != nil {
		log.Fatalf(
			"Configuration error: %v",
			err,
		)
	}

	// ------------------------------------------------------------
	// 3. Connect to database
	// ------------------------------------------------------------

	if err := config.ConnectDatabase(); err != nil {
		log.Fatalf(
			"Database connection error: %v",
			err,
		)
	}

	defer func() {
		if err := config.DisconnectDatabase(); err != nil {
			log.Printf(
				"Database disconnect error: %v",
				err,
			)
		}
	}()

	// ------------------------------------------------------------
	// 4. Create database indexes
	// ------------------------------------------------------------

	if err := config.CreateIndexes(); err != nil {
		log.Fatalf(
			"Database index creation error: %v",
			err,
		)
	}

	// ------------------------------------------------------------
	// 5. Configure Gin
	// ------------------------------------------------------------

	gin.SetMode(gin.DebugMode)

	router := gin.New()

	router.Use(
		gin.Logger(),
		gin.Recovery(),
	)

	if err := router.SetTrustedProxies(nil); err != nil {
		log.Fatalf(
			"Failed to configure trusted proxies: %v",
			err,
		)
	}

	// ------------------------------------------------------------
	// 6. Initialize Docker telemetry provider
	// ------------------------------------------------------------

	dockerProvider, err := services.NewDockerTelemetryProvider()
	if err != nil {
		log.Fatalf(
			"Docker provider initialization error: %v",
			err,
		)
	}

	defer func() {
		if err := dockerProvider.Close(); err != nil {
			log.Printf(
				"Docker client close error: %v",
				err,
			)
		}
	}()

	// ------------------------------------------------------------
	// 7. Initialize Docker manager
	// ------------------------------------------------------------

	dockerManager, err := services.NewDockerManager()
	if err != nil {
		log.Fatalf(
			"Docker manager initialization error: %v",
			err,
		)
	}

	defer func() {
		if err := dockerManager.Close(); err != nil {
			log.Printf(
				"Docker manager close error: %v",
				err,
			)
		}
	}()

	// ------------------------------------------------------------
	// 8. Initialize Kubernetes manager
	// ------------------------------------------------------------

	kubernetesManager, err := services.NewKubernetesManager()
	if err != nil {
		log.Fatalf(
			"Kubernetes manager initialization error: %v",
			err,
		)
	}

	// ------------------------------------------------------------
	// 9. Initialize Kubernetes telemetry provider
	// ------------------------------------------------------------

	kubernetesTelemetryProvider, err :=
		services.NewKubernetesTelemetryProvider()

	if err != nil {
		log.Fatalf(
			"Kubernetes telemetry provider initialization error: %v",
			err,
		)
	}

	// ------------------------------------------------------------
	// 10. Create telemetry manager
	// ------------------------------------------------------------

	telemetryManager := services.NewTelemetryManager(
		services.NewLocalTelemetryProvider(),
		dockerProvider,
		kubernetesTelemetryProvider,
	)

	// ------------------------------------------------------------
	// 11. Initialize AWS manager
	// ------------------------------------------------------------

	awsManager, err := services.NewAWSManager(
		context.Background(),
	)

	if err != nil {
		log.Fatalf(
			"Failed to initialize AWS manager: %v",
			err,
		)
	}

	// ------------------------------------------------------------
	// 12. Start telemetry worker
	// ------------------------------------------------------------

	workerContext, cancelWorker :=
		context.WithCancel(context.Background())

	defer cancelWorker()

	telemetryWorker := services.NewTelemetryWorker(
		telemetryManager,
		time.Duration(config.App.MetricInterval)*time.Second,
	)

	go telemetryWorker.Start(workerContext)

	// ------------------------------------------------------------
	// 13. Configure CORS
	// ------------------------------------------------------------

	router.Use(middleware.CORS())

	// ------------------------------------------------------------
	// 14. Register API routes
	// ------------------------------------------------------------

	routes.SetupRoutes(
		router,
		telemetryManager,
		dockerManager,
		kubernetesManager,
		awsManager,
	)

	// ------------------------------------------------------------
	// 15. Create HTTP server
	// ------------------------------------------------------------

	server := &http.Server{
		Addr:    ":" + config.App.Port,
		Handler: router,
	}

	// ------------------------------------------------------------
	// 16. Start HTTP server
	// ------------------------------------------------------------

	go func() {

		log.Printf(
			"CloudOps Studio backend running on http://localhost:%s",
			config.App.Port,
		)

		if err := server.ListenAndServe(); err != nil &&
			err != http.ErrServerClosed {

			log.Fatalf(
				"Server error: %v",
				err,
			)
		}
	}()

	// ------------------------------------------------------------
	// 17. Wait for shutdown signal
	// ------------------------------------------------------------

	shutdownSignal := make(chan os.Signal, 1)

	signal.Notify(
		shutdownSignal,
		os.Interrupt,
		syscall.SIGTERM,
	)

	<-shutdownSignal

	log.Println(
		"Shutdown signal received",
	)

	// ------------------------------------------------------------
	// 18. Stop telemetry worker
	// ------------------------------------------------------------

	cancelWorker()

	// ------------------------------------------------------------
	// 19. Graceful HTTP server shutdown
	// ------------------------------------------------------------

	shutdownContext, cancelShutdown :=
		context.WithTimeout(
			context.Background(),
			5*time.Second,
		)

	defer cancelShutdown()

	if err := server.Shutdown(shutdownContext); err != nil {
		log.Printf(
			"Server shutdown error: %v",
			err,
		)
	}

	log.Println(
		"CloudOps Studio backend stopped",
	)
}
