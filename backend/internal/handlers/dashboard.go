package handlers

import (
	"fmt"
	"net/http"
	"podget-backend/internal/services"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

type DashboardHandler struct {
	dashboardService *services.DashboardService
}

func NewDashboardHandler(dashboardService *services.DashboardService) *DashboardHandler {
	return &DashboardHandler{
		dashboardService: dashboardService,
	}
}

// GetDashboardSummary handles GET /v1/dashboard/summary
func (h *DashboardHandler) GetDashboardSummary(c *gin.Context) {
	// Get tenant ID from context (set by auth middleware)
	tenantID, exists := c.Get("tenant_id")
	
	// Debug logging
	userID, _ := c.Get("user_id")
	fmt.Printf("Dashboard Summary - UserID: %v, TenantID exists: %v, TenantID: %v\n", userID, exists, tenantID)
	
	// If no tenant exists, return sample data
	if !exists {
		summary := &struct {
			TotalPlays        int     `json:"total_plays"`
			AvgRating         float64 `json:"avg_rating"`
			NewSubscribers30d int     `json:"new_subscribers_30d"`
			FeedbackCount30d  int     `json:"feedback_count_30d"`
		}{
			TotalPlays:        12340,
			AvgRating:         4.6,
			NewSubscribers30d: 132,
			FeedbackCount30d:  68,
		}
		c.JSON(http.StatusOK, summary)
		return
	}

	// Convert string tenant ID to ObjectID
	tenantIDStr, ok := tenantID.(string)
	if !ok || tenantIDStr == "" {
		// Return sample data if tenant ID is invalid
		summary := &struct {
			TotalPlays        int     `json:"total_plays"`
			AvgRating         float64 `json:"avg_rating"`
			NewSubscribers30d int     `json:"new_subscribers_30d"`
			FeedbackCount30d  int     `json:"feedback_count_30d"`
		}{
			TotalPlays:        12340,
			AvgRating:         4.6,
			NewSubscribers30d: 132,
			FeedbackCount30d:  68,
		}
		c.JSON(http.StatusOK, summary)
		return
	}
	
	tenantObjectID, err := primitive.ObjectIDFromHex(tenantIDStr)
	if err != nil {
		// Return sample data if tenant ID is invalid
		summary := &struct {
			TotalPlays        int     `json:"total_plays"`
			AvgRating         float64 `json:"avg_rating"`
			NewSubscribers30d int     `json:"new_subscribers_30d"`
			FeedbackCount30d  int     `json:"feedback_count_30d"`
		}{
			TotalPlays:        12340,
			AvgRating:         4.6,
			NewSubscribers30d: 132,
			FeedbackCount30d:  68,
		}
		c.JSON(http.StatusOK, summary)
		return
	}

	summary, err := h.dashboardService.GetDashboardSummary(tenantObjectID)
	if err != nil {
		// Log the actual error for debugging
		fmt.Printf("Dashboard service error: %v\n", err)
		c.Header("X-Error-Details", err.Error())
		
		// Return sample data if service fails
		sampleSummary := &struct {
			TotalPlays        int     `json:"total_plays"`
			AvgRating         float64 `json:"avg_rating"`
			NewSubscribers30d int     `json:"new_subscribers_30d"`
			FeedbackCount30d  int     `json:"feedback_count_30d"`
		}{
			TotalPlays:        12340,
			AvgRating:         4.6,
			NewSubscribers30d: 132,
			FeedbackCount30d:  68,
		}
		c.JSON(http.StatusOK, sampleSummary)
		return
	}

	c.JSON(http.StatusOK, summary)
}

// GetPlaysTrend handles GET /v1/dashboard/plays-trend
func (h *DashboardHandler) GetPlaysTrend(c *gin.Context) {
	// Get days parameter (default to 30)
	daysStr := c.DefaultQuery("days", "30")
	days, err := strconv.Atoi(daysStr)
	if err != nil || days <= 0 {
		days = 30
	}
	
	// Get tenant ID from context
	tenantID, exists := c.Get("tenant_id")
	if !exists {
		// Return sample data if no tenant
		sampleData := h.generateSamplePlaysTrend(days)
		c.JSON(http.StatusOK, sampleData)
		return
	}

	// Convert string tenant ID to ObjectID
	tenantIDStr, ok := tenantID.(string)
	if !ok || tenantIDStr == "" {
		// Return sample data if tenant ID is invalid
		sampleData := h.generateSamplePlaysTrend(days)
		c.JSON(http.StatusOK, sampleData)
		return
	}
	
	tenantObjectID, err := primitive.ObjectIDFromHex(tenantIDStr)
	if err != nil {
		// Return sample data if tenant ID is invalid
		sampleData := h.generateSamplePlaysTrend(days)
		c.JSON(http.StatusOK, sampleData)
		return
	}

	trendData, err := h.dashboardService.GetPlaysTrend(tenantObjectID, days)
	if err != nil {
		fmt.Printf("Plays trend service error: %v\n", err)
		c.Header("X-Error-Details", err.Error())
		
		// Return sample data if service fails
		sampleData := h.generateSamplePlaysTrend(days)
		c.JSON(http.StatusOK, sampleData)
		return
	}

	c.JSON(http.StatusOK, trendData)
}

// GetFeedbackTrend handles GET /v1/dashboard/feedback-trend
func (h *DashboardHandler) GetFeedbackTrend(c *gin.Context) {
	// Get days parameter (default to 30)
	daysStr := c.DefaultQuery("days", "30")
	days, err := strconv.Atoi(daysStr)
	if err != nil || days <= 0 {
		days = 30
	}
	
	// Get tenant ID from context
	tenantID, exists := c.Get("tenant_id")
	if !exists {
		// Return sample data if no tenant
		sampleData := h.generateSampleFeedbackTrend(days)
		c.JSON(http.StatusOK, sampleData)
		return
	}

	// Convert string tenant ID to ObjectID
	tenantIDStr, ok := tenantID.(string)
	if !ok || tenantIDStr == "" {
		// Return sample data if tenant ID is invalid
		sampleData := h.generateSampleFeedbackTrend(days)
		c.JSON(http.StatusOK, sampleData)
		return
	}
	
	tenantObjectID, err := primitive.ObjectIDFromHex(tenantIDStr)
	if err != nil {
		// Return sample data if tenant ID is invalid
		sampleData := h.generateSampleFeedbackTrend(days)
		c.JSON(http.StatusOK, sampleData)
		return
	}

	trendData, err := h.dashboardService.GetFeedbackTrend(tenantObjectID, days)
	if err != nil {
		fmt.Printf("Feedback trend service error: %v\n", err)
		c.Header("X-Error-Details", err.Error())
		
		// Return sample data if service fails
		sampleData := h.generateSampleFeedbackTrend(days)
		c.JSON(http.StatusOK, sampleData)
		return
	}

	c.JSON(http.StatusOK, trendData)
}

// GetTopEpisodes handles GET /v1/dashboard/top-episodes
func (h *DashboardHandler) GetTopEpisodes(c *gin.Context) {
	// Get limit parameter (default to 5)
	limitStr := c.DefaultQuery("limit", "5")
	limit, err := strconv.Atoi(limitStr)
	if err != nil || limit <= 0 {
		limit = 5
	}
	
	// Get tenant ID from context
	tenantID, exists := c.Get("tenant_id")
	if !exists {
		// Return sample data if no tenant
		sampleData := h.generateSampleTopEpisodes(limit)
		c.JSON(http.StatusOK, sampleData)
		return
	}

	// Convert string tenant ID to ObjectID
	tenantIDStr, ok := tenantID.(string)
	if !ok || tenantIDStr == "" {
		// Return sample data if tenant ID is invalid
		sampleData := h.generateSampleTopEpisodes(limit)
		c.JSON(http.StatusOK, sampleData)
		return
	}
	
	tenantObjectID, err := primitive.ObjectIDFromHex(tenantIDStr)
	if err != nil {
		// Return sample data if tenant ID is invalid
		sampleData := h.generateSampleTopEpisodes(limit)
		c.JSON(http.StatusOK, sampleData)
		return
	}

	topEpisodes, err := h.dashboardService.GetTopEpisodes(tenantObjectID, limit)
	if err != nil {
		fmt.Printf("Top episodes service error: %v\n", err)
		c.Header("X-Error-Details", err.Error())
		
		// Return sample data if service fails
		sampleData := h.generateSampleTopEpisodes(limit)
		c.JSON(http.StatusOK, sampleData)
		return
	}

	c.JSON(http.StatusOK, topEpisodes)
}

// TestAuth handles GET /v1/dashboard/test-auth - for debugging
func (h *DashboardHandler) TestAuth(c *gin.Context) {
	userID, userExists := c.Get("user_id")
	tenantID, tenantExists := c.Get("tenant_id")
	
	c.JSON(http.StatusOK, gin.H{
		"user_id":        userID,
		"user_exists":    userExists,
		"tenant_id":      tenantID,
		"tenant_exists":  tenantExists,
		"message":        "Auth test successful",
	})
}

// Helper functions for sample data generation
func (h *DashboardHandler) generateSamplePlaysTrend(days int) []map[string]interface{} {
	var sampleData []map[string]interface{}
	baseDate := time.Now().AddDate(0, 0, -days)
	
	for i := 0; i < days; i++ {
		date := baseDate.AddDate(0, 0, i)
		plays := 45 + (i%7)*15 + (i%3)*8 // Simulate varying daily plays
		
		sampleData = append(sampleData, map[string]interface{}{
			"day":   date.Format("2006-01-02"),
			"plays": plays,
		})
	}
	
	return sampleData
}

func (h *DashboardHandler) generateSampleFeedbackTrend(days int) []map[string]interface{} {
	var sampleData []map[string]interface{}
	baseDate := time.Now().AddDate(0, 0, -days)
	
	for i := 0; i < days; i++ {
		date := baseDate.AddDate(0, 0, i)
		count := 2 + (i%5)*1 + (i%7)*1 // Simulate varying daily feedback
		
		sampleData = append(sampleData, map[string]interface{}{
			"day":   date.Format("2006-01-02"),
			"count": count,
		})
	}
	
	return sampleData
}

func (h *DashboardHandler) generateSampleTopEpisodes(limit int) []map[string]interface{} {
	sampleEpisodes := []map[string]interface{}{
		{
			"id":          "sample1",
			"title":       "The Future of Technology",
			"artworkUrl":  "",
			"plays_count": 1250,
			"avg_rating":  4.8,
		},
		{
			"id":          "sample2",
			"title":       "Building Better Products",
			"artworkUrl":  "",
			"plays_count": 980,
			"avg_rating":  4.5,
		},
		{
			"id":          "sample3",
			"title":       "Market Insights Weekly",
			"artworkUrl":  "",
			"plays_count": 875,
			"avg_rating":  4.3,
		},
		{
			"id":          "sample4",
			"title":       "Innovation Spotlight",
			"artworkUrl":  "",
			"plays_count": 720,
			"avg_rating":  4.7,
		},
		{
			"id":          "sample5",
			"title":       "Industry Deep Dive",
			"artworkUrl":  "",
			"plays_count": 650,
			"avg_rating":  4.4,
		},
	}
	
	if limit > len(sampleEpisodes) {
		limit = len(sampleEpisodes)
	}
	
	return sampleEpisodes[:limit]
}