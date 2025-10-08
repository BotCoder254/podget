package handlers

import (
	"net/http"
	"podget-backend/internal/services"
	"strconv"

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
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Tenant not found"})
		return
	}

	tenantObjectID, ok := tenantID.(primitive.ObjectID)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid tenant ID"})
		return
	}

	summary, err := h.dashboardService.GetDashboardSummary(tenantObjectID)
	if err != nil {
		// Log the actual error for debugging
		c.Header("X-Error-Details", err.Error())
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get dashboard summary", "details": err.Error()})
		return
	}

	c.JSON(http.StatusOK, summary)
}

// GetPlaysTrend handles GET /v1/dashboard/plays-trend
func (h *DashboardHandler) GetPlaysTrend(c *gin.Context) {
	// Get tenant ID from context
	tenantID, exists := c.Get("tenant_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Tenant not found"})
		return
	}

	tenantObjectID, ok := tenantID.(primitive.ObjectID)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid tenant ID"})
		return
	}

	// Get days parameter (default to 30)
	daysStr := c.DefaultQuery("days", "30")
	days, err := strconv.Atoi(daysStr)
	if err != nil || days <= 0 {
		days = 30
	}

	trendData, err := h.dashboardService.GetPlaysTrend(tenantObjectID, days)
	if err != nil {
		c.Header("X-Error-Details", err.Error())
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get plays trend", "details": err.Error()})
		return
	}

	c.JSON(http.StatusOK, trendData)
}

// GetFeedbackTrend handles GET /v1/dashboard/feedback-trend
func (h *DashboardHandler) GetFeedbackTrend(c *gin.Context) {
	// Get tenant ID from context
	tenantID, exists := c.Get("tenant_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Tenant not found"})
		return
	}

	tenantObjectID, ok := tenantID.(primitive.ObjectID)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid tenant ID"})
		return
	}

	// Get days parameter (default to 30)
	daysStr := c.DefaultQuery("days", "30")
	days, err := strconv.Atoi(daysStr)
	if err != nil || days <= 0 {
		days = 30
	}

	trendData, err := h.dashboardService.GetFeedbackTrend(tenantObjectID, days)
	if err != nil {
		c.Header("X-Error-Details", err.Error())
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get feedback trend", "details": err.Error()})
		return
	}

	c.JSON(http.StatusOK, trendData)
}

// GetTopEpisodes handles GET /v1/dashboard/top-episodes
func (h *DashboardHandler) GetTopEpisodes(c *gin.Context) {
	// Get tenant ID from context
	tenantID, exists := c.Get("tenant_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Tenant not found"})
		return
	}

	tenantObjectID, ok := tenantID.(primitive.ObjectID)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid tenant ID"})
		return
	}

	// Get limit parameter (default to 5)
	limitStr := c.DefaultQuery("limit", "5")
	limit, err := strconv.Atoi(limitStr)
	if err != nil || limit <= 0 {
		limit = 5
	}

	topEpisodes, err := h.dashboardService.GetTopEpisodes(tenantObjectID, limit)
	if err != nil {
		c.Header("X-Error-Details", err.Error())
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get top episodes", "details": err.Error()})
		return
	}

	c.JSON(http.StatusOK, topEpisodes)
}