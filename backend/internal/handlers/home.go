package handlers

import (
	"fmt"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson/primitive"

	"podget-backend/internal/services"
)

type HomeHandler struct {
	homeService *services.HomeService
}

func NewHomeHandler(homeService *services.HomeService) *HomeHandler {
	return &HomeHandler{
		homeService: homeService,
	}
}

// GetContinueListening handles GET /v1/users/me/continue
func (h *HomeHandler) GetContinueListening(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}

	userObjectID, err := primitive.ObjectIDFromHex(userID.(string))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	episodes, err := h.homeService.GetContinueListening(c.Request.Context(), userObjectID)
	if err != nil {
		fmt.Printf("Error in GetContinueListening handler: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get continue listening episodes"})
		return
	}

	c.JSON(http.StatusOK, episodes)
}

// GetRecentlyPublished handles GET /v1/episodes (for recently published)
func (h *HomeHandler) GetRecentlyPublished(c *gin.Context) {
	limitStr := c.DefaultQuery("limit", "9")
	limit, err := strconv.Atoi(limitStr)
	if err != nil {
		limit = 9
	}

	episodes, err := h.homeService.GetRecentlyPublished(c.Request.Context(), limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get recently published episodes"})
		return
	}

	c.JSON(http.StatusOK, episodes)
}

// GetTrendingPodcasts handles GET /v1/podcasts/trending
func (h *HomeHandler) GetTrendingPodcasts(c *gin.Context) {
	podcasts, err := h.homeService.GetTrendingPodcasts(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get trending podcasts"})
		return
	}

	c.JSON(http.StatusOK, podcasts)
}

// GetUserSubscriptions handles GET /v1/users/me/subscriptions
func (h *HomeHandler) GetUserSubscriptions(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}

	userObjectID, err := primitive.ObjectIDFromHex(userID.(string))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	subscriptions, err := h.homeService.GetUserSubscriptions(c.Request.Context(), userObjectID)
	if err != nil {
		fmt.Printf("Error in GetUserSubscriptions handler: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get user subscriptions"})
		return
	}

	c.JSON(http.StatusOK, subscriptions)
}

// GetRecentFeedback handles GET /v1/feedback/recent
func (h *HomeHandler) GetRecentFeedback(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}

	userObjectID, err := primitive.ObjectIDFromHex(userID.(string))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid user ID"})
		return
	}

	limitStr := c.DefaultQuery("limit", "5")
	limit, err := strconv.Atoi(limitStr)
	if err != nil {
		limit = 5
	}

	feedback, err := h.homeService.GetRecentFeedback(c.Request.Context(), userObjectID, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get recent feedback"})
		return
	}

	c.JSON(http.StatusOK, feedback)
}

// GetCategories handles GET /v1/categories
func (h *HomeHandler) GetCategories(c *gin.Context) {
	categories, err := h.homeService.GetCategories(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get categories"})
		return
	}

	c.JSON(http.StatusOK, categories)
}

// GetLatestEpisode handles GET /v1/podcasts/:id/episodes/latest
func (h *HomeHandler) GetLatestEpisode(c *gin.Context) {
	podcastIDStr := c.Param("id")
	podcastID, err := primitive.ObjectIDFromHex(podcastIDStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid podcast ID"})
		return
	}

	episode, err := h.homeService.GetLatestEpisode(c.Request.Context(), podcastID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to get latest episode"})
		return
	}

	if episode == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "No episodes found"})
		return
	}

	c.JSON(http.StatusOK, episode)
}