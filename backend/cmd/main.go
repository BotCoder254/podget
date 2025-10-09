package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"podget-backend/internal/database"
	"podget-backend/internal/handlers"
	"podget-backend/internal/middleware"
	"podget-backend/internal/services"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

// To run this server with MongoDB Atlas:
// 1. Set the MONGODB_URI environment variable with your actual password:
//    set MONGODB_URI=mongodb+srv://telvin:YOUR_ACTUAL_PASSWORD@stream.r9nhpn4.mongodb.net/?retryWrites=true&w=majority&appName=stream
// 2. Optionally set MONGODB_DATABASE (defaults to "podget"):
//    set MONGODB_DATABASE=podget
// 3. Run the server:
//    go run cmd/main.go

func main() {
	// Initialize database connection
	db, err := database.Connect()
	if err != nil {
		log.Fatal("Failed to connect to database:", err)
	}

	// Initialize services
	authService := services.NewAuthService(db)
	podcastService := services.NewPodcastService(db)
	episodeService := services.NewEpisodeService(db.Database)
	rssService := services.NewRSSService(db.Database, podcastService, episodeService)
	dashboardService := services.NewDashboardService(db.Database)
	searchService := services.NewSearchService(db)
	homeService := services.NewHomeService(db, podcastService)

	// Ensure search indexes are created
	if err := searchService.EnsureSearchIndexes(context.Background()); err != nil {
		log.Printf("Warning: Failed to create search indexes: %v", err)
	}

	// Initialize handlers
	authHandler := handlers.NewAuthHandler(authService)
	podcastHandler := handlers.NewPodcastHandler(podcastService, episodeService)
	episodeHandler := handlers.NewEpisodeHandler(episodeService, podcastService, rssService)
	publicHandler := handlers.NewPublicHandler(podcastService, rssService)
	dashboardHandler := handlers.NewDashboardHandler(dashboardService)
	uploadHandler := handlers.NewUploadHandler()
	searchHandler := handlers.NewSearchHandler(searchService)
	homeHandler := handlers.NewHomeHandler(homeService)

	// Initialize Gin router
	r := gin.Default()

	// CORS middleware
	config := cors.DefaultConfig()
	config.AllowOrigins = []string{"http://localhost:3000", "http://127.0.0.1:3000"}
	config.AllowMethods = []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"}
	config.AllowHeaders = []string{"Origin", "Content-Type", "Accept", "Authorization", "X-Requested-With", "Range"}
	config.ExposeHeaders = []string{"Content-Range", "Accept-Ranges", "Content-Length"}
	config.AllowCredentials = true
	r.Use(cors.New(config))

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok", "timestamp": time.Now().Unix()})
	})

	// Public routes (no auth required)
	public := r.Group("/public")
	{
		public.GET("/podcasts", func(c *gin.Context) {
			// Check if featured query parameter is present
			if c.Query("featured") == "true" {
				publicHandler.GetFeaturedPodcasts(c)
			} else {
				publicHandler.GetAllPodcasts(c)
			}
		})
		public.GET("/episodes", publicHandler.GetAllEpisodes)
		public.GET("/podcasts/:id", publicHandler.GetPodcastByID)
		public.GET("/podcasts/:id/rss", publicHandler.GetRSSFeed)
		public.GET("/search/podcasts", publicHandler.SearchPodcasts)
		public.GET("/search/episodes", publicHandler.SearchEpisodes)
	}

	// Public home page widget routes (no auth required)
	r.GET("/v1/episodes", homeHandler.GetRecentlyPublished)
	r.GET("/v1/podcasts/trending", homeHandler.GetTrendingPodcasts)
	r.GET("/v1/categories", homeHandler.GetCategories)

	// Simple RSS feed route for external consumption
	r.GET("/r/:id.xml", publicHandler.GetSimpleRSSFeed)

	// Upload routes (public for direct uploads with presigned URLs)
	uploads := r.Group("/v1/uploads")
	{
		uploads.PUT("/direct/*path", uploadHandler.HandleUpload)
		uploads.GET("/file/*path", uploadHandler.ServeFile)    // For regular file serving
		uploads.GET("/stream/*path", uploadHandler.StreamFile) // For range request streaming
	}

	// Auth routes
	auth := r.Group("/auth")
	{
		auth.POST("/register", authHandler.Register)
		auth.POST("/login", authHandler.Login)
		auth.POST("/refresh", authHandler.RefreshToken)
		auth.POST("/logout", middleware.RequireAuth(authService), authHandler.Logout)
	}

	// Search routes (public)
	search := r.Group("/v1/search")
	{
		search.GET("", searchHandler.Search)
		search.GET("/suggestions", searchHandler.GetSuggestions)
		search.GET("/categories", searchHandler.GetCategories)
		search.GET("/languages", searchHandler.GetLanguages)
	}

	// Protected routes (require authentication)
	v1 := r.Group("/v1")
	v1.Use(middleware.RequireAuth(authService))
	{
		// Dashboard analytics
		dashboard := v1.Group("/dashboard")
		{
			dashboard.GET("/summary", dashboardHandler.GetDashboardSummary)
			dashboard.GET("/plays-trend", dashboardHandler.GetPlaysTrend)
			dashboard.GET("/feedback-trend", dashboardHandler.GetFeedbackTrend)
			dashboard.GET("/top-episodes", dashboardHandler.GetTopEpisodes)
			dashboard.GET("/test-auth", dashboardHandler.TestAuth)
		}

		// Upload management (authenticated routes)
		uploadsAuth := v1.Group("/uploads")
		{
			uploadsAuth.POST("/presign", uploadHandler.PresignUpload)
		}

		// Podcast management
		podcasts := v1.Group("/podcasts")
		{
			podcasts.GET("", podcastHandler.GetUserPodcasts)
			podcasts.POST("", podcastHandler.CreatePodcast)
			podcasts.GET("/:id", podcastHandler.GetPodcast)
			podcasts.PUT("/:id", podcastHandler.UpdatePodcast)
			podcasts.DELETE("/:id", podcastHandler.DeletePodcast)

			// Subscription management
			podcasts.POST("/:id/subscribe", podcastHandler.SubscribeToPodcast)
			podcasts.DELETE("/:id/subscribe", podcastHandler.UnsubscribeFromPodcast)
			podcasts.GET("/subscriber-counts", podcastHandler.GetPodcastSubscriberCounts)

			// Episode management for a podcast
			podcasts.GET("/:id/episodes", episodeHandler.GetPodcastEpisodes)
			podcasts.POST("/:id/episodes", episodeHandler.CreateEpisode)
		}

		// User management
		users := v1.Group("/users")
		{
			users.GET("/subscriptions", podcastHandler.GetUserSubscriptions)
			users.GET("/me/continue", homeHandler.GetContinueListening)
			users.GET("/me/subscriptions", homeHandler.GetUserSubscriptions)
		}

		// Podcast specific routes
		podcasts.GET("/:id/episodes/latest", homeHandler.GetLatestEpisode)

		// Episode management (direct episode access)
		episodes := v1.Group("/episodes")
		{
			episodes.GET("/:id", episodeHandler.GetEpisode)
			episodes.PUT("/:id", episodeHandler.UpdateEpisode)
			episodes.DELETE("/:id", episodeHandler.DeleteEpisode)
			episodes.POST("/:id/publish", episodeHandler.PublishEpisode)
			episodes.POST("/:id/play", episodeHandler.RecordPlay)
			episodes.GET("/:id/feedback", episodeHandler.GetEpisodeFeedback)
			episodes.POST("/:id/feedback", middleware.RequireAuth(authService), episodeHandler.SubmitFeedback)
			episodes.POST("/:id/like", middleware.RequireAuth(authService), episodeHandler.ToggleLike)
		}
		
		// Feedback management
		feedback := v1.Group("/feedback")
		{
			feedback.GET("/recent", homeHandler.GetRecentFeedback)
			feedback.POST("/:id/reply", episodeHandler.ReplyToComment)
			feedback.POST("/:id/flag", episodeHandler.FlagComment)
		}
	}

	// Start server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	srv := &http.Server{
		Addr:    ":" + port,
		Handler: r,
	}

	// Graceful shutdown
	go func() {
		log.Printf("Server starting on port %s", port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("Server failed to start: %v", err)
		}
	}()

	// Wait for interrupt signal
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Println("Shutting down server...")

	// Graceful shutdown with timeout
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		log.Fatal("Server forced to shutdown:", err)
	}

	log.Println("Server exited")
}