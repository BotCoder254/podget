package handlers

import (
	"log"
	"net/http"

	"podget-backend/internal/middleware"
	"podget-backend/internal/models"
	"podget-backend/internal/services"

	"github.com/gin-gonic/gin"
)

type PodcastHandler struct {
	podcastService *services.PodcastService
	episodeService *services.EpisodeService
}

func NewPodcastHandler(podcastService *services.PodcastService, episodeService *services.EpisodeService) *PodcastHandler {
	return &PodcastHandler{
		podcastService: podcastService,
		episodeService: episodeService,
	}
}

// GetUserPodcasts handles GET /v1/podcasts
func (h *PodcastHandler) GetUserPodcasts(c *gin.Context) {
	tenantID := middleware.GetTenantID(c)
	if tenantID == "" {
		c.JSON(http.StatusForbidden, gin.H{
			"error": "No tenant associated with user",
		})
		return
	}

	podcasts, err := h.podcastService.GetUserPodcasts(c.Request.Context(), tenantID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to fetch podcasts",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": podcasts,
		"meta": gin.H{
			"total": len(podcasts),
		},
	})
}

// CreatePodcast handles POST /v1/podcasts
func (h *PodcastHandler) CreatePodcast(c *gin.Context) {
	tenantID := middleware.GetTenantID(c)
	if tenantID == "" {
		c.JSON(http.StatusForbidden, gin.H{
			"error": "No tenant associated with user",
		})
		return
	}

	var req models.CreatePodcastRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "Invalid request data",
			"details": err.Error(),
		})
		return
	}

	podcast, err := h.podcastService.CreatePodcast(c.Request.Context(), tenantID, &req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to create podcast",
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"data": podcast,
	})
}

// GetPodcast handles GET /v1/podcasts/:id
func (h *PodcastHandler) GetPodcast(c *gin.Context) {
	id := c.Param("id")
	tenantID := middleware.GetTenantID(c)
	
	if tenantID == "" {
		c.JSON(http.StatusForbidden, gin.H{
			"error": "No tenant associated with user",
		})
		return
	}

	// For now, use the public method but we should add tenant-aware method
	podcast, err := h.podcastService.GetPodcastByID(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "Podcast not found",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": podcast,
	})
}

// UpdatePodcast handles PUT /v1/podcasts/:id
func (h *PodcastHandler) UpdatePodcast(c *gin.Context) {
	c.JSON(http.StatusNotImplemented, gin.H{
		"error": "Update podcast not yet implemented",
	})
}

// DeletePodcast handles DELETE /v1/podcasts/:id
func (h *PodcastHandler) DeletePodcast(c *gin.Context) {
	c.JSON(http.StatusNotImplemented, gin.H{
		"error": "Delete podcast not yet implemented",
	})
}

// UploadArtwork handles POST /v1/podcasts/:id/artwork
func (h *PodcastHandler) UploadArtwork(c *gin.Context) {
	c.JSON(http.StatusNotImplemented, gin.H{
		"error": "Artwork upload not yet implemented",
	})
}

// GetPodcastEpisodes handles GET /v1/podcasts/:id/episodes
func (h *PodcastHandler) GetPodcastEpisodes(c *gin.Context) {
	c.JSON(http.StatusNotImplemented, gin.H{
		"error": "Get episodes not yet implemented",
	})
}

// CreateEpisode handles POST /v1/podcasts/:id/episodes
func (h *PodcastHandler) CreateEpisode(c *gin.Context) {
	podcastID := c.Param("id")
	tenantID := middleware.GetTenantID(c)
	
	if tenantID == "" {
		c.JSON(http.StatusForbidden, gin.H{
			"error": "No tenant associated with user",
		})
		return
	}

	var req models.CreateEpisodeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Printf("CreateEpisode binding error: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "Invalid request data",
			"details": err.Error(),
		})
		return
	}

	log.Printf("CreateEpisode request: %+v", req)

	// Create the episode using the episode service
	episode, err := h.episodeService.CreateEpisode(c.Request.Context(), podcastID, &req)
	if err != nil {
		log.Printf("CreateEpisode service error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "Failed to create episode",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"data": episode,
	})
}

// GetEpisode handles GET /v1/podcasts/:id/episodes/:episodeId
func (h *PodcastHandler) GetEpisode(c *gin.Context) {
	c.JSON(http.StatusNotImplemented, gin.H{
		"error": "Get episode not yet implemented",
	})
}

// UpdateEpisode handles PUT /v1/podcasts/:id/episodes/:episodeId
func (h *PodcastHandler) UpdateEpisode(c *gin.Context) {
	c.JSON(http.StatusNotImplemented, gin.H{
		"error": "Update episode not yet implemented",
	})
}

// DeleteEpisode handles DELETE /v1/podcasts/:id/episodes/:episodeId
func (h *PodcastHandler) DeleteEpisode(c *gin.Context) {
	c.JSON(http.StatusNotImplemented, gin.H{
		"error": "Delete episode not yet implemented",
	})
}

// UploadEpisodeAudio handles POST /v1/podcasts/:id/episodes/:episodeId/audio
func (h *PodcastHandler) UploadEpisodeAudio(c *gin.Context) {
	c.JSON(http.StatusNotImplemented, gin.H{
		"error": "Audio upload not yet implemented",
	})
}