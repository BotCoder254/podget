package handlers

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"

	"podget-backend/internal/models"
	"podget-backend/internal/services"
)

type SearchHandler struct {
	searchService *services.SearchService
}

func NewSearchHandler(searchService *services.SearchService) *SearchHandler {
	return &SearchHandler{
		searchService: searchService,
	}
}

// Search handles GET /v1/search
func (h *SearchHandler) Search(c *gin.Context) {
	var req models.SearchRequest
	if err := c.ShouldBindQuery(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid search parameters",
			"details": err.Error(),
		})
		return
	}

	// Set default values
	if req.SortBy == "" {
		req.SortBy = "relevance"
	}

	// Parse pagination
	if limitStr := c.Query("limit"); limitStr != "" {
		if limit, err := strconv.Atoi(limitStr); err == nil {
			req.Limit = limit
		}
	}
	if skipStr := c.Query("skip"); skipStr != "" {
		if skip, err := strconv.Atoi(skipStr); err == nil {
			req.Skip = skip
		}
	}

	// Parse explicit filter
	if explicitStr := c.Query("explicit"); explicitStr != "" {
		if explicit, err := strconv.ParseBool(explicitStr); err == nil {
			req.Explicit = &explicit
		}
	}

	response, err := h.searchService.Search(c.Request.Context(), &req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Search failed",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": response,
	})
}

// GetSuggestions handles GET /v1/search/suggestions
func (h *SearchHandler) GetSuggestions(c *gin.Context) {
	query := c.Query("q")
	if query == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Query parameter 'q' is required",
		})
		return
	}

	limit := 5
	if limitStr := c.Query("limit"); limitStr != "" {
		if parsedLimit, err := strconv.Atoi(limitStr); err == nil && parsedLimit > 0 && parsedLimit <= 10 {
			limit = parsedLimit
		}
	}

	suggestions, err := h.searchService.GetSearchSuggestions(c.Request.Context(), query, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to get suggestions",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": suggestions,
	})
}

// GetCategories handles GET /v1/search/categories
func (h *SearchHandler) GetCategories(c *gin.Context) {
	// Static categories for MVP - can be made dynamic later
	categories := []string{
		"Technology",
		"Business",
		"Education",
		"Entertainment",
		"Health & Fitness",
		"News & Politics",
		"Science",
		"Society & Culture",
		"Sports",
		"True Crime",
		"Comedy",
		"Music",
		"Arts",
		"History",
		"Religion & Spirituality",
		"Kids & Family",
		"TV & Film",
		"Government",
		"Leisure",
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": categories,
	})
}

// GetLanguages handles GET /v1/search/languages
func (h *SearchHandler) GetLanguages(c *gin.Context) {
	// Common podcast languages for MVP
	languages := []string{
		"English",
		"Spanish",
		"French",
		"German",
		"Italian",
		"Portuguese",
		"Dutch",
		"Russian",
		"Japanese",
		"Korean",
		"Chinese",
		"Arabic",
		"Hindi",
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": languages,
	})
}