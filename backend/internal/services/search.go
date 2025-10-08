package services

import (
	"context"
	"fmt"
	"strings"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"

	"podget-backend/internal/database"
	"podget-backend/internal/models"
)

type SearchService struct {
	db *database.DB
}

func NewSearchService(db *database.DB) *SearchService {
	return &SearchService{db: db}
}

// EnsureSearchIndexes creates text indexes for search functionality
func (s *SearchService) EnsureSearchIndexes(ctx context.Context) error {
	// Create text index for podcasts
	podcastIndexModel := mongo.IndexModel{
		Keys: bson.D{
			{Key: "title", Value: "text"},
			{Key: "description", Value: "text"},
			{Key: "short_description", Value: "text"},
		},
		Options: options.Index().SetWeights(bson.D{
			{Key: "title", Value: 10},
			{Key: "short_description", Value: 5},
			{Key: "description", Value: 1},
		}).SetName("podcast_search_index"),
	}

	_, err := s.db.Database.Collection("podcasts").Indexes().CreateOne(ctx, podcastIndexModel)
	if err != nil {
		return fmt.Errorf("failed to create podcast search index: %w", err)
	}

	// Create text index for episodes
	episodeIndexModel := mongo.IndexModel{
		Keys: bson.D{
			{Key: "title", Value: "text"},
			{Key: "description", Value: "text"},
			{Key: "show_notes", Value: "text"},
		},
		Options: options.Index().SetWeights(bson.D{
			{Key: "title", Value: 10},
			{Key: "description", Value: 5},
			{Key: "show_notes", Value: 1},
		}).SetName("episode_search_index"),
	}

	_, err = s.db.Database.Collection("episodes").Indexes().CreateOne(ctx, episodeIndexModel)
	if err != nil {
		return fmt.Errorf("failed to create episode search index: %w", err)
	}

	return nil
}

// Search performs a comprehensive search across podcasts and episodes
func (s *SearchService) Search(ctx context.Context, req *models.SearchRequest) (*models.SearchResponse, error) {
	response := &models.SearchResponse{
		Query:    req.Query,
		Podcasts: []models.PodcastSearchResult{},
		Episodes: []models.EpisodeSearchResult{},
	}

	// Set default limits
	if req.Limit <= 0 || req.Limit > 50 {
		req.Limit = 20
	}

	// Search podcasts if type is "podcast", "all", or not specified
	if req.Type == "" || req.Type == "all" || req.Type == "podcast" {
		podcasts, err := s.searchPodcasts(ctx, req)
		if err != nil {
			return nil, fmt.Errorf("failed to search podcasts: %w", err)
		}
		response.Podcasts = podcasts
	}

	// Search episodes if type is "episode", "all", or not specified
	if req.Type == "" || req.Type == "all" || req.Type == "episode" {
		episodes, err := s.searchEpisodes(ctx, req)
		if err != nil {
			return nil, fmt.Errorf("failed to search episodes: %w", err)
		}
		response.Episodes = episodes
	}

	response.Total = len(response.Podcasts) + len(response.Episodes)
	return response, nil
}

// searchPodcasts searches for podcasts with full-text search and filters
func (s *SearchService) searchPodcasts(ctx context.Context, req *models.SearchRequest) ([]models.PodcastSearchResult, error) {
	pipeline := []bson.M{
		// Text search match
		{
			"$match": bson.M{
				"$text": bson.M{
					"$search": req.Query,
				},
				"is_public": true,
			},
		},
		// Add text search score
		{
			"$addFields": bson.M{
				"score": bson.M{"$meta": "textScore"},
			},
		},
	}

	// Add additional filters
	matchFilters := bson.M{}
	if req.Category != "" {
		matchFilters["category"] = req.Category
	}
	if req.Language != "" {
		matchFilters["language"] = req.Language
	}

	if len(matchFilters) > 0 {
		pipeline = append(pipeline, bson.M{"$match": matchFilters})
	}

	// Add episode count lookup
	pipeline = append(pipeline, []bson.M{
		{
			"$lookup": bson.M{
				"from": "episodes",
				"let":  bson.M{"podcast_id": "$_id"},
				"pipeline": []bson.M{
					{
						"$match": bson.M{
							"$expr": bson.M{
								"$and": []bson.M{
									{"$eq": []interface{}{"$podcast_id", "$$podcast_id"}},
									{"$eq": []interface{}{"$is_published", true}},
								},
							},
						},
					},
					{"$count": "total"},
				},
				"as": "episodeStats",
			},
		},
		{
			"$addFields": bson.M{
				"episodeCount": bson.M{
					"$ifNull": []interface{}{
						bson.M{"$arrayElemAt": []interface{}{"$episodeStats.total", 0}},
						0,
					},
				},
			},
		},
	}...)

	// Sort based on request
	sortStage := s.buildSortStage(req.SortBy, true)
	if sortStage != nil {
		pipeline = append(pipeline, sortStage)
	}

	// Add pagination
	pipeline = append(pipeline, []bson.M{
		{"$skip": req.Skip},
		{"$limit": req.Limit},
	}...)

	cursor, err := s.db.Database.Collection("podcasts").Aggregate(ctx, pipeline)
	if err != nil {
		return nil, fmt.Errorf("failed to execute podcast search: %w", err)
	}
	defer cursor.Close(ctx)

	var results []models.PodcastSearchResult
	for cursor.Next(ctx) {
		var doc bson.M
		if err := cursor.Decode(&doc); err != nil {
			continue
		}

		result := models.PodcastSearchResult{
			ID:               doc["_id"].(primitive.ObjectID).Hex(),
			Title:            getString(doc, "title"),
			Slug:             getString(doc, "slug"),
			Description:      getString(doc, "description"),
			ShortDescription: getString(doc, "short_description"),
			ArtworkURL:       getString(doc, "artwork_url"),
			Category:         getString(doc, "category"),
			Language:         getString(doc, "language"),
			EpisodeCount:     getInt(doc, "episodeCount"),
			Score:            getFloat64(doc, "score"),
		}

		if createdAt, ok := doc["created_at"].(primitive.DateTime); ok {
			result.CreatedAt = time.Unix(int64(createdAt)/1000, 0).Format(time.RFC3339)
		}

		results = append(results, result)
	}

	return results, nil
}

// searchEpisodes searches for episodes with full-text search and filters
func (s *SearchService) searchEpisodes(ctx context.Context, req *models.SearchRequest) ([]models.EpisodeSearchResult, error) {
	pipeline := []bson.M{
		// Text search match
		{
			"$match": bson.M{
				"$text": bson.M{
					"$search": req.Query,
				},
				"is_published": true,
			},
		},
		// Add text search score
		{
			"$addFields": bson.M{
				"score": bson.M{"$meta": "textScore"},
			},
		},
	}

	// Add filters
	matchFilters := bson.M{}
	if req.Explicit != nil {
		matchFilters["explicit_content"] = *req.Explicit
	}

	if len(matchFilters) > 0 {
		pipeline = append(pipeline, bson.M{"$match": matchFilters})
	}

	// Lookup podcast information
	pipeline = append(pipeline, []bson.M{
		{
			"$lookup": bson.M{
				"from":         "podcasts",
				"localField":   "podcast_id",
				"foreignField": "_id",
				"as":           "podcast",
			},
		},
		{
			"$match": bson.M{
				"podcast.is_public": true,
			},
		},
	}...)

	// Add category filter if specified
	if req.Category != "" {
		pipeline = append(pipeline, bson.M{
			"$match": bson.M{
				"podcast.category": req.Category,
			},
		})
	}

	// Sort based on request
	sortStage := s.buildSortStage(req.SortBy, false)
	if sortStage != nil {
		pipeline = append(pipeline, sortStage)
	}

	// Add pagination
	pipeline = append(pipeline, []bson.M{
		{"$skip": req.Skip},
		{"$limit": req.Limit},
	}...)

	cursor, err := s.db.Database.Collection("episodes").Aggregate(ctx, pipeline)
	if err != nil {
		return nil, fmt.Errorf("failed to execute episode search: %w", err)
	}
	defer cursor.Close(ctx)

	var results []models.EpisodeSearchResult
	for cursor.Next(ctx) {
		var doc bson.M
		if err := cursor.Decode(&doc); err != nil {
			continue
		}

		result := models.EpisodeSearchResult{
			ID:          doc["_id"].(primitive.ObjectID).Hex(),
			Title:       getString(doc, "title"),
			Slug:        getString(doc, "slug"),
			Description: getString(doc, "description"),
			PodcastID:   doc["podcast_id"].(primitive.ObjectID).Hex(),
			Duration:    getInt(doc, "duration"),
			Score:       getFloat64(doc, "score"),
		}

		// Extract podcast title
		if podcast, ok := doc["podcast"].(primitive.A); ok && len(podcast) > 0 {
			if podcastDoc, ok := podcast[0].(bson.M); ok {
				result.PodcastTitle = getString(podcastDoc, "title")
			}
		}

		if publishedAt, ok := doc["published_at"].(primitive.DateTime); ok {
			result.PublishedAt = time.Unix(int64(publishedAt)/1000, 0).Format(time.RFC3339)
		}

		results = append(results, result)
	}

	return results, nil
}

// buildSortStage creates sort stage based on sort option
func (s *SearchService) buildSortStage(sortBy string, isPodcast bool) bson.M {
	switch strings.ToLower(sortBy) {
	case "newest":
		return bson.M{"$sort": bson.M{"created_at": -1}}
	case "popular":
		if isPodcast {
			return bson.M{"$sort": bson.M{"episodeCount": -1, "created_at": -1}}
		}
		return bson.M{"$sort": bson.M{"play_count": -1, "created_at": -1}}
	case "alphabetical":
		return bson.M{"$sort": bson.M{"title": 1}}
	case "relevance":
		fallthrough
	default:
		return bson.M{"$sort": bson.M{"score": bson.M{"$meta": "textScore"}, "created_at": -1}}
	}
}

// GetSearchSuggestions returns search suggestions based on query
func (s *SearchService) GetSearchSuggestions(ctx context.Context, query string, limit int) ([]string, error) {
	if limit <= 0 || limit > 10 {
		limit = 5
	}

	// Create regex for partial matching
	regex := primitive.Regex{
		Pattern: "^" + query,
		Options: "i",
	}

	// Get podcast title suggestions
	podcastPipeline := []bson.M{
		{
			"$match": bson.M{
				"title":     bson.M{"$regex": regex},
				"is_public": true,
			},
		},
		{
			"$project": bson.M{
				"suggestion": "$title",
			},
		},
		{"$limit": limit},
	}

	cursor, err := s.db.Database.Collection("podcasts").Aggregate(ctx, podcastPipeline)
	if err != nil {
		return nil, fmt.Errorf("failed to get podcast suggestions: %w", err)
	}
	defer cursor.Close(ctx)

	var suggestions []string
	for cursor.Next(ctx) {
		var doc bson.M
		if err := cursor.Decode(&doc); err != nil {
			continue
		}
		if suggestion, ok := doc["suggestion"].(string); ok {
			suggestions = append(suggestions, suggestion)
		}
	}

	return suggestions, nil
}

// Utility functions for safe type conversion
func getString(doc bson.M, key string) string {
	if val, ok := doc[key]; ok {
		if str, ok := val.(string); ok {
			return str
		}
	}
	return ""
}

func getInt(doc bson.M, key string) int {
	if val, ok := doc[key]; ok {
		switch v := val.(type) {
		case int32:
			return int(v)
		case int64:
			return int(v)
		case int:
			return v
		}
	}
	return 0
}

func getFloat64(doc bson.M, key string) float64 {
	if val, ok := doc[key]; ok {
		switch v := val.(type) {
		case float64:
			return v
		case float32:
			return float64(v)
		case int32:
			return float64(v)
		case int64:
			return float64(v)
		}
	}
	return 0
}