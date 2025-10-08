package handlers

import (
	"fmt"
	"net/http"
	"strconv"

	"podget-backend/internal/middleware"
	"podget-backend/internal/models"
	"podget-backend/internal/services"

	"github.com/gin-gonic/gin"
)

type EpisodeHandler struct {
	episodeService *services.EpisodeService
	podcastService *services.PodcastService
	rssService     *services.RSSService
}

func NewEpisodeHandler(episodeService *services.EpisodeService, podcastService *services.PodcastService, rssService *services.RSSService) *EpisodeHandler {
	return &EpisodeHandler{
		episodeService: episodeService,
		podcastService: podcastService,
		rssService:     rssService,
	}
}

// CreateEpisode handles POST /v1/podcasts/:id/episodes
func (h *EpisodeHandler) CreateEpisode(c *gin.Context) {
	tenantID := middleware.GetTenantID(c)
	if tenantID == "" {
		c.JSON(http.StatusForbidden, gin.H{
			"error": "No tenant associated with user",
		})
		return
	}

	podcastID := c.Param("id")
	if podcastID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Podcast ID is required",
		})
		return
	}

	// Verify podcast ownership
	podcast, err := h.podcastService.GetPodcastByID(c.Request.Context(), podcastID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "Podcast not found",
		})
		return
	}

	// Check if user owns this podcast (via tenant)
	if podcast.TenantID.Hex() != tenantID {
		c.JSON(http.StatusForbidden, gin.H{
			"error": "You don't have permission to add episodes to this podcast",
		})
		return
	}

	var req models.CreateEpisodeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "Invalid request data",
			"details": err.Error(),
		})
		return
	}

	episode, err := h.episodeService.CreateEpisode(c.Request.Context(), podcastID, &req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to create episode",
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"data": episode,
	})
}

// GetPodcastEpisodes handles GET /v1/podcasts/:id/episodes
func (h *EpisodeHandler) GetPodcastEpisodes(c *gin.Context) {
	podcastID := c.Param("id")
	if podcastID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Podcast ID is required",
		})
		return
	}

	// Check if user wants to see unpublished episodes (requires ownership)
	includeUnpublished := false
	if c.Query("include_unpublished") == "true" {
		tenantID := middleware.GetTenantID(c)
		if tenantID != "" {
			// Verify podcast ownership
			podcast, err := h.podcastService.GetPodcastByID(c.Request.Context(), podcastID)
			if err == nil && podcast.TenantID.Hex() == tenantID {
				includeUnpublished = true
			}
		}
	}

	episodes, err := h.episodeService.GetPodcastEpisodes(c.Request.Context(), podcastID, includeUnpublished)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to fetch episodes",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": episodes,
		"meta": gin.H{
			"total": len(episodes),
		},
	})
}

// GetEpisode handles GET /v1/episodes/:id
func (h *EpisodeHandler) GetEpisode(c *gin.Context) {
	episodeID := c.Param("id")
	if episodeID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Episode ID is required",
		})
		return
	}

	episode, err := h.episodeService.GetEpisodeByID(c.Request.Context(), episodeID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "Episode not found",
		})
		return
	}

	// If episode is not published, check ownership
	if !episode.IsPublished {
		tenantID := middleware.GetTenantID(c)
		if tenantID == "" {
			c.JSON(http.StatusNotFound, gin.H{
				"error": "Episode not found",
			})
			return
		}

		// Get podcast to check ownership
		podcast, err := h.podcastService.GetPodcastByID(c.Request.Context(), episode.PodcastID.Hex())
		if err != nil || podcast.TenantID.Hex() != tenantID {
			c.JSON(http.StatusNotFound, gin.H{
				"error": "Episode not found",
			})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"data": episode,
	})
}

// UpdateEpisode handles PUT /v1/episodes/:id
func (h *EpisodeHandler) UpdateEpisode(c *gin.Context) {
	tenantID := middleware.GetTenantID(c)
	if tenantID == "" {
		c.JSON(http.StatusForbidden, gin.H{
			"error": "No tenant associated with user",
		})
		return
	}

	episodeID := c.Param("id")
	if episodeID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Episode ID is required",
		})
		return
	}

	// Get episode to verify ownership
	episode, err := h.episodeService.GetEpisodeByID(c.Request.Context(), episodeID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "Episode not found",
		})
		return
	}

	// Get podcast to check ownership
	podcast, err := h.podcastService.GetPodcastByID(c.Request.Context(), episode.PodcastID.Hex())
	if err != nil || podcast.TenantID.Hex() != tenantID {
		c.JSON(http.StatusForbidden, gin.H{
			"error": "You don't have permission to update this episode",
		})
		return
	}

	var req models.CreateEpisodeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "Invalid request data",
			"details": err.Error(),
		})
		return
	}

	updatedEpisode, err := h.episodeService.UpdateEpisode(c.Request.Context(), episodeID, &req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to update episode",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": updatedEpisode,
	})
}

// DeleteEpisode handles DELETE /v1/episodes/:id
func (h *EpisodeHandler) DeleteEpisode(c *gin.Context) {
	tenantID := middleware.GetTenantID(c)
	if tenantID == "" {
		c.JSON(http.StatusForbidden, gin.H{
			"error": "No tenant associated with user",
		})
		return
	}

	episodeID := c.Param("id")
	if episodeID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Episode ID is required",
		})
		return
	}

	// Get episode to verify ownership
	episode, err := h.episodeService.GetEpisodeByID(c.Request.Context(), episodeID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "Episode not found",
		})
		return
	}

	// Get podcast to check ownership
	podcast, err := h.podcastService.GetPodcastByID(c.Request.Context(), episode.PodcastID.Hex())
	if err != nil || podcast.TenantID.Hex() != tenantID {
		c.JSON(http.StatusForbidden, gin.H{
			"error": "You don't have permission to delete this episode",
		})
		return
	}

	err = h.episodeService.DeleteEpisode(c.Request.Context(), episodeID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to delete episode",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Episode deleted successfully",
	})
}

// PublishEpisode handles POST /v1/episodes/:id/publish
func (h *EpisodeHandler) PublishEpisode(c *gin.Context) {
	tenantID := middleware.GetTenantID(c)
	if tenantID == "" {
		c.JSON(http.StatusForbidden, gin.H{
			"error": "No tenant associated with user",
		})
		return
	}

	episodeID := c.Param("id")
	if episodeID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Episode ID is required",
		})
		return
	}

	// Get episode to verify ownership
	episode, err := h.episodeService.GetEpisodeByID(c.Request.Context(), episodeID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "Episode not found",
		})
		return
	}

	// Get podcast to check ownership
	podcast, err := h.podcastService.GetPodcastByID(c.Request.Context(), episode.PodcastID.Hex())
	if err != nil || podcast.TenantID.Hex() != tenantID {
		c.JSON(http.StatusForbidden, gin.H{
			"error": "You don't have permission to publish this episode",
		})
		return
	}

	// Update episode to published
	req := &models.CreateEpisodeRequest{
		Title:           episode.Title,
		Description:     episode.Description,
		ShowNotes:       episode.ShowNotes,
		Transcript:      episode.Transcript,
		S3Key:           episode.S3Key,
		Duration:        episode.Duration,
		EpisodeNumber:   episode.EpisodeNumber,
		Season:          episode.Season,
		Status:          "published",
		ExplicitContent: episode.ExplicitContent,
		Tags:            episode.Tags,
		ChapterMarkers:  episode.ChapterMarkers,
	}

	updatedEpisode, err := h.episodeService.UpdateEpisode(c.Request.Context(), episodeID, req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to publish episode",
		})
		return
	}

	// Trigger RSS regeneration and notifications
	go func() {
		// Invalidate RSS cache
		if err := h.rssService.InvalidateRSSCache(c.Request.Context(), episode.PodcastID.Hex()); err != nil {
			fmt.Printf("Failed to invalidate RSS cache: %v\n", err)
		}
		
		// Notify subscribers
		if err := h.rssService.NotifySubscribers(c.Request.Context(), episode.PodcastID.Hex(), episodeID); err != nil {
			fmt.Printf("Failed to notify subscribers: %v\n", err)
		}
	}()

	c.JSON(http.StatusOK, gin.H{
		"data":    updatedEpisode,
		"message": "Episode published successfully",
	})
}

// RecordPlay handles POST /v1/episodes/:id/play
func (h *EpisodeHandler) RecordPlay(c *gin.Context) {
	episodeID := c.Param("id")
	if episodeID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Episode ID is required",
		})
		return
	}

	// Get episode to verify it exists and is published
	episode, err := h.episodeService.GetEpisodeByID(c.Request.Context(), episodeID)
	if err != nil || !episode.IsPublished {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "Episode not found",
		})
		return
	}

	// Parse position and duration
	position, _ := strconv.Atoi(c.Query("position"))
	duration, _ := strconv.Atoi(c.Query("duration"))
	
	// Get user ID if authenticated
	var userID *string
	if userIDStr := middleware.GetUserID(c); userIDStr != "" {
		userID = &userIDStr
	}

	// Record play event
	err = h.rssService.RecordPlayEvent(
		c.Request.Context(),
		episodeID,
		userID,
		c.ClientIP(),
		c.GetHeader("User-Agent"),
		position,
		duration,
	)
	if err != nil {
		fmt.Printf("Failed to record play event: %v\n", err)
		// Don't fail the request, just log the error
	}

	c.JSON(http.StatusOK, gin.H{
		"message":  "Play recorded",
		"position": position,
		"duration": duration,
	})
}

// GetEpisodeFeedback handles GET /v1/episodes/:id/feedback
func (h *EpisodeHandler) GetEpisodeFeedback(c *gin.Context) {
	episodeID := c.Param("id")
	if episodeID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Episode ID is required",
		})
		return
	}

	feedback, err := h.episodeService.GetEpisodeFeedback(c.Request.Context(), episodeID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to get feedback",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": feedback,
	})
}

// SubmitFeedback handles POST /v1/episodes/:id/feedback
func (h *EpisodeHandler) SubmitFeedback(c *gin.Context) {
	episodeID := c.Param("id")
	if episodeID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Episode ID is required",
		})
		return
	}

	userID := middleware.GetUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "User authentication required",
		})
		return
	}

	var req models.FeedbackRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "Invalid request data",
			"details": err.Error(),
		})
		return
	}

	// Validate request
	if req.Rating == nil && req.Content == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Either rating or content is required",
		})
		return
	}

	if req.Rating != nil && (*req.Rating < 1 || *req.Rating > 5) {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Rating must be between 1 and 5",
		})
		return
	}

	feedback, err := h.episodeService.SubmitFeedback(c.Request.Context(), episodeID, userID, &req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to submit feedback",
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"data": feedback,
	})
}

// ToggleLike handles POST /v1/episodes/:id/like
func (h *EpisodeHandler) ToggleLike(c *gin.Context) {
	episodeID := c.Param("id")
	if episodeID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Episode ID is required",
		})
		return
	}

	userID := middleware.GetUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "User authentication required",
		})
		return
	}

	liked, err := h.episodeService.ToggleLike(c.Request.Context(), episodeID, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to toggle like",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"liked": liked,
	})
}

// ReplyToComment handles POST /v1/feedback/:id/reply
func (h *EpisodeHandler) ReplyToComment(c *gin.Context) {
	commentID := c.Param("id")
	if commentID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Comment ID is required",
		})
		return
	}

	userID := middleware.GetUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "User authentication required",
		})
		return
	}

	var req models.CommentReply
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "Invalid request data",
			"details": err.Error(),
		})
		return
	}

	reply, err := h.episodeService.ReplyToComment(c.Request.Context(), commentID, userID, req.Content)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to post reply",
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"data": reply,
	})
}

// FlagComment handles POST /v1/feedback/:id/flag
func (h *EpisodeHandler) FlagComment(c *gin.Context) {
	commentID := c.Param("id")
	if commentID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Comment ID is required",
		})
		return
	}

	userID := middleware.GetUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "User authentication required",
		})
		return
	}

	err := h.episodeService.FlagComment(c.Request.Context(), commentID, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to flag comment",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Comment flagged successfully",
	})
}