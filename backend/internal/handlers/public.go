package handlers

import (
	"net/http"
	"strconv"

	"podget-backend/internal/services"

	"github.com/gin-gonic/gin"
)

type PublicHandler struct {
	podcastService *services.PodcastService
	rssService     *services.RSSService
}

func NewPublicHandler(podcastService *services.PodcastService, rssService *services.RSSService) *PublicHandler {
	return &PublicHandler{
		podcastService: podcastService,
		rssService:     rssService,
	}
}

// GetFeaturedPodcasts handles GET /public/podcasts?featured=true&limit=8
func (h *PublicHandler) GetFeaturedPodcasts(c *gin.Context) {
	// Parse query parameters
	featuredParam := c.Query("featured")
	limitParam := c.Query("limit")

	// Default to featured=true if not specified or if specified as true
	if featuredParam != "true" && featuredParam != "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "This endpoint only supports featured=true",
		})
		return
	}

	// Parse limit
	limit := 8 // default
	if limitParam != "" {
		if parsedLimit, err := strconv.Atoi(limitParam); err == nil && parsedLimit > 0 {
			limit = parsedLimit
		}
	}

	// Get featured podcasts
	podcasts, err := h.podcastService.GetFeaturedPodcasts(c.Request.Context(), limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to fetch featured podcasts",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": podcasts,
		"meta": gin.H{
			"total": len(podcasts),
			"limit": limit,
		},
	})
}

// GetPodcastByID handles GET /public/podcasts/:id
func (h *PublicHandler) GetPodcastByID(c *gin.Context) {
	id := c.Param("id")
	if id == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Podcast ID is required",
		})
		return
	}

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

// SearchPodcasts handles GET /public/search/podcasts?q=query&limit=10
func (h *PublicHandler) SearchPodcasts(c *gin.Context) {
	query := c.Query("q")
	if query == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Search query is required",
		})
		return
	}

	limitParam := c.Query("limit")
	limit := 10 // default
	if limitParam != "" {
		if parsedLimit, err := strconv.Atoi(limitParam); err == nil && parsedLimit > 0 {
			limit = parsedLimit
		}
	}

	podcasts, err := h.podcastService.SearchPodcasts(c.Request.Context(), query, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Search failed",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": podcasts,
		"meta": gin.H{
			"query": query,
			"total": len(podcasts),
			"limit": limit,
		},
	})
}

// SearchEpisodes handles GET /public/search/episodes?q=query&limit=10
func (h *PublicHandler) SearchEpisodes(c *gin.Context) {
	query := c.Query("q")
	if query == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Search query is required",
		})
		return
	}

	limitParam := c.Query("limit")
	limit := 10 // default
	if limitParam != "" {
		if parsedLimit, err := strconv.Atoi(limitParam); err == nil && parsedLimit > 0 {
			limit = parsedLimit
		}
	}

	episodes, err := h.podcastService.SearchEpisodes(c.Request.Context(), query, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Search failed",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data": episodes,
		"meta": gin.H{
			"query": query,
			"total": len(episodes),
			"limit": limit,
		},
	})
}

// GetRSSFeed handles GET /public/podcasts/:id/rss
func (h *PublicHandler) GetRSSFeed(c *gin.Context) {
	podcastID := c.Param("id")
	if podcastID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Podcast ID is required",
		})
		return
	}

	// Generate RSS feed
	rssContent, err := h.rssService.GenerateRSSFeed(c.Request.Context(), podcastID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to generate RSS feed",
		})
		return
	}

	// Set appropriate headers for RSS
	c.Header("Content-Type", "application/rss+xml; charset=utf-8")
	c.Header("Cache-Control", "public, max-age=3600") // Cache for 1 hour
	c.String(http.StatusOK, rssContent)
}

// GetAllPodcasts handles GET /public/podcasts (without featured filter)
func (h *PublicHandler) GetAllPodcasts(c *gin.Context) {
	// Parse query parameters
	limitParam := c.Query("limit")
	offsetParam := c.Query("offset")
	categoryParam := c.Query("category")
	sortParam := c.Query("sort")

	// Parse limit
	limit := 20 // default
	if limitParam != "" {
		if parsedLimit, err := strconv.Atoi(limitParam); err == nil && parsedLimit > 0 {
			limit = parsedLimit
		}
	}

	// Parse offset
	offset := 0
	if offsetParam != "" {
		if parsedOffset, err := strconv.Atoi(offsetParam); err == nil && parsedOffset >= 0 {
			offset = parsedOffset
		}
	}

	// Get all podcasts
	podcasts, err := h.podcastService.GetAllPublicPodcasts(c.Request.Context(), limit, offset, categoryParam, sortParam)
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
			"limit": limit,
			"offset": offset,
		},
	})
}

// GetAllEpisodes handles GET /public/episodes
func (h *PublicHandler) GetAllEpisodes(c *gin.Context) {
	// Parse query parameters
	limitParam := c.Query("limit")
	offsetParam := c.Query("offset")
	sortParam := c.Query("sort")

	// Parse limit
	limit := 20 // default
	if limitParam != "" {
		if parsedLimit, err := strconv.Atoi(limitParam); err == nil && parsedLimit > 0 {
			limit = parsedLimit
		}
	}

	// Parse offset
	offset := 0
	if offsetParam != "" {
		if parsedOffset, err := strconv.Atoi(offsetParam); err == nil && parsedOffset >= 0 {
			offset = parsedOffset
		}
	}

	// Get all episodes
	episodes, err := h.podcastService.GetAllPublicEpisodes(c.Request.Context(), limit, offset, sortParam)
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
			"limit": limit,
			"offset": offset,
		},
	})
}

// GetSimpleRSSFeed handles GET /r/:id.xml - Simple public RSS endpoint
func (h *PublicHandler) GetSimpleRSSFeed(c *gin.Context) {
	podcastID := c.Param("id")
	if podcastID == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Podcast ID is required",
		})
		return
	}

	// Generate RSS feed
	rssContent, err := h.rssService.GenerateRSSFeed(c.Request.Context(), podcastID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to generate RSS feed",
		})
		return
	}

	// Set appropriate headers for RSS
	c.Header("Content-Type", "application/rss+xml; charset=utf-8")
	c.Header("Cache-Control", "public, max-age=3600") // Cache for 1 hour
	c.String(http.StatusOK, rssContent)
}