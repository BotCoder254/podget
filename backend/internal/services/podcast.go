package services

import (
	"context"
	"fmt"
	"strings"
	"time"

	"podget-backend/internal/database"
	"podget-backend/internal/models"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type PodcastService struct {
	db *database.DB
}

func NewPodcastService(db *database.DB) *PodcastService {
	return &PodcastService{db: db}
}

// GetFeaturedPodcasts returns featured podcasts for public display
func (s *PodcastService) GetFeaturedPodcasts(ctx context.Context, limit int) ([]models.PodcastSummaryDTO, error) {
	if limit <= 0 || limit > 50 {
		limit = 8 // Default limit
	}

	// Find featured podcasts that are public
	filter := bson.M{
		"featured":  true,
		"is_public": true,
	}

	opts := options.Find().
		SetSort(bson.D{{Key: "created_at", Value: -1}}).
		SetLimit(int64(limit))

	cursor, err := s.db.Database.Collection("podcasts").Find(ctx, filter, opts)
	if err != nil {
		return nil, fmt.Errorf("failed to find podcasts: %w", err)
	}
	defer cursor.Close(ctx)

	var podcasts []models.Podcast
	if err = cursor.All(ctx, &podcasts); err != nil {
		return nil, fmt.Errorf("failed to decode podcasts: %w", err)
	}

	// Convert to DTOs with latest episode preview
	var result []models.PodcastSummaryDTO
	for _, podcast := range podcasts {
		dto := models.PodcastSummaryDTO{
			ID:               podcast.ID.Hex(),
			Slug:             podcast.Slug,
			Title:            podcast.Title,
			ArtworkURL:       podcast.ArtworkURL,
			ShortDescription: podcast.ShortDescription,
			EpisodeCount:     podcast.EpisodeCount,
		}

		// Get latest episode preview
		latestEpisode, err := s.getLatestEpisode(ctx, podcast.ID)
		if err == nil && latestEpisode != nil {
			dto.LatestEpisodePreview = latestEpisode.Title
		}

		result = append(result, dto)
	}

	return result, nil
}

// GetPodcastByID returns a podcast by its ID (public endpoint)
func (s *PodcastService) GetPodcastByID(ctx context.Context, id string) (*models.Podcast, error) {
	objectID, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return nil, fmt.Errorf("invalid podcast ID: %w", err)
	}

	var podcast models.Podcast
	err = s.db.Database.Collection("podcasts").FindOne(ctx, bson.M{
		"_id":       objectID,
		"is_public": true,
	}).Decode(&podcast)
	if err != nil {
		return nil, fmt.Errorf("podcast not found: %w", err)
	}

	return &podcast, nil
}

// SearchPodcasts searches for podcasts by query
func (s *PodcastService) SearchPodcasts(ctx context.Context, query string, limit int) ([]models.PodcastSummaryDTO, error) {
	if limit <= 0 || limit > 50 {
		limit = 10
	}

	// Simple text search (in production, use MongoDB text indexes)
	filter := bson.M{
		"is_public": true,
		"$or": []bson.M{
			{"title": primitive.Regex{Pattern: query, Options: "i"}},
			{"description": primitive.Regex{Pattern: query, Options: "i"}},
		},
	}

	opts := options.Find().
		SetLimit(int64(limit)).
		SetSort(bson.D{{Key: "created_at", Value: -1}})

	cursor, err := s.db.Database.Collection("podcasts").Find(ctx, filter, opts)
	if err != nil {
		return nil, fmt.Errorf("search failed: %w", err)
	}
	defer cursor.Close(ctx)

	var podcasts []models.Podcast
	if err = cursor.All(ctx, &podcasts); err != nil {
		return nil, fmt.Errorf("failed to decode podcasts: %w", err)
	}

	// Convert to DTOs
	var result []models.PodcastSummaryDTO
	for _, podcast := range podcasts {
		result = append(result, models.PodcastSummaryDTO{
			ID:               podcast.ID.Hex(),
			Slug:             podcast.Slug,
			Title:            podcast.Title,
			ArtworkURL:       podcast.ArtworkURL,
			ShortDescription: podcast.ShortDescription,
			EpisodeCount:     podcast.EpisodeCount,
		})
	}

	return result, nil
}

// SearchEpisodes searches for episodes by query
func (s *PodcastService) SearchEpisodes(ctx context.Context, query string, limit int) ([]models.Episode, error) {
	if limit <= 0 || limit > 50 {
		limit = 10
	}

	// First get public podcast IDs
	podcastCursor, err := s.db.Database.Collection("podcasts").Find(ctx, bson.M{"is_public": true}, options.Find().SetProjection(bson.M{"_id": 1}))
	if err != nil {
		return nil, fmt.Errorf("failed to get public podcasts: %w", err)
	}
	defer podcastCursor.Close(ctx)

	var podcastIDs []primitive.ObjectID
	for podcastCursor.Next(ctx) {
		var podcast struct {
			ID primitive.ObjectID `bson:"_id"`
		}
		if err := podcastCursor.Decode(&podcast); err == nil {
			podcastIDs = append(podcastIDs, podcast.ID)
		}
	}

	if len(podcastIDs) == 0 {
		return []models.Episode{}, nil
	}

	// Search episodes in public podcasts
	filter := bson.M{
		"podcast_id":   bson.M{"$in": podcastIDs},
		"is_published": true,
		"$or": []bson.M{
			{"title": primitive.Regex{Pattern: query, Options: "i"}},
			{"description": primitive.Regex{Pattern: query, Options: "i"}},
		},
	}

	opts := options.Find().
		SetLimit(int64(limit)).
		SetSort(bson.D{{Key: "published_at", Value: -1}})

	cursor, err := s.db.Database.Collection("episodes").Find(ctx, filter, opts)
	if err != nil {
		return nil, fmt.Errorf("episode search failed: %w", err)
	}
	defer cursor.Close(ctx)

	var episodes []models.Episode
	if err = cursor.All(ctx, &episodes); err != nil {
		return nil, fmt.Errorf("failed to decode episodes: %w", err)
	}

	return episodes, nil
}

// CreatePodcast creates a new podcast for authenticated user
func (s *PodcastService) CreatePodcast(ctx context.Context, tenantID string, req *models.CreatePodcastRequest) (*models.Podcast, error) {
	tenantObjectID, err := primitive.ObjectIDFromHex(tenantID)
	if err != nil {
		return nil, fmt.Errorf("invalid tenant ID: %w", err)
	}

	// Generate slug from title
	slug := generateSlugFromTitle(req.Title)

	// Check if slug exists for this tenant
	existingCount, err := s.db.Database.Collection("podcasts").CountDocuments(ctx, bson.M{
		"tenant_id": tenantObjectID,
		"slug":      slug,
	})
	if err != nil {
		return nil, fmt.Errorf("failed to check existing podcasts: %w", err)
	}

	if existingCount > 0 {
		slug = fmt.Sprintf("%s-%d", slug, time.Now().Unix())
	}

	podcast := &models.Podcast{
		ID:               primitive.NewObjectID(),
		TenantID:         tenantObjectID,
		Title:            req.Title,
		Slug:             slug,
		Description:      req.Description,
		ShortDescription: req.ShortDescription,
		Category:         req.Category,
		Language:         req.Language,
		Website:          req.Website,
		IsPublic:         req.IsPublic,
		Featured:         false, // Only admins can set featured
		EpisodeCount:     0,
		CreatedAt:        time.Now(),
		UpdatedAt:        time.Now(),
	}

	_, err = s.db.Database.Collection("podcasts").InsertOne(ctx, podcast)
	if err != nil {
		return nil, fmt.Errorf("failed to create podcast: %w", err)
	}

	return podcast, nil
}

// GetUserPodcasts returns podcasts for authenticated user's tenant
func (s *PodcastService) GetUserPodcasts(ctx context.Context, tenantID string) ([]models.Podcast, error) {
	tenantObjectID, err := primitive.ObjectIDFromHex(tenantID)
	if err != nil {
		return nil, fmt.Errorf("invalid tenant ID: %w", err)
	}

	cursor, err := s.db.Database.Collection("podcasts").Find(ctx, bson.M{"tenant_id": tenantObjectID})
	if err != nil {
		return nil, fmt.Errorf("failed to find podcasts: %w", err)
	}
	defer cursor.Close(ctx)

	var podcasts []models.Podcast
	if err = cursor.All(ctx, &podcasts); err != nil {
		return nil, fmt.Errorf("failed to decode podcasts: %w", err)
	}

	return podcasts, nil
}

// Helper methods

func (s *PodcastService) getLatestEpisode(ctx context.Context, podcastID primitive.ObjectID) (*models.Episode, error) {
	var episode models.Episode
	opts := options.FindOne().SetSort(bson.D{{Key: "episode_number", Value: -1}})
	
	err := s.db.Database.Collection("episodes").FindOne(ctx, bson.M{
		"podcast_id":   podcastID,
		"is_published": true,
	}, opts).Decode(&episode)
	
	if err != nil {
		return nil, err
	}
	
	return &episode, nil
}

// SubscribeToPodcast subscribes a user to a podcast
func (s *PodcastService) SubscribeToPodcast(ctx context.Context, userID, podcastID string) error {
	userObjID, err := primitive.ObjectIDFromHex(userID)
	if err != nil {
		return fmt.Errorf("invalid user ID: %w", err)
	}

	podcastObjID, err := primitive.ObjectIDFromHex(podcastID)
	if err != nil {
		return fmt.Errorf("invalid podcast ID: %w", err)
	}

	// Check if already subscribed
	existingSubscription := &models.PodcastSubscription{}
	err = s.db.Database.Collection("podcast_subscriptions").FindOne(ctx, bson.M{
		"user_id":    userObjID,
		"podcast_id": podcastObjID,
	}).Decode(existingSubscription)

	if err == nil {
		return fmt.Errorf("already subscribed")
	}

	// Create new subscription
	subscription := &models.PodcastSubscription{
		UserID:    userObjID,
		PodcastID: podcastObjID,
		CreatedAt: time.Now(),
	}

	_, err = s.db.Database.Collection("podcast_subscriptions").InsertOne(ctx, subscription)
	if err != nil {
		return fmt.Errorf("failed to create subscription: %w", err)
	}

	return nil
}

// UnsubscribeFromPodcast unsubscribes a user from a podcast
func (s *PodcastService) UnsubscribeFromPodcast(ctx context.Context, userID, podcastID string) error {
	userObjID, err := primitive.ObjectIDFromHex(userID)
	if err != nil {
		return fmt.Errorf("invalid user ID: %w", err)
	}

	podcastObjID, err := primitive.ObjectIDFromHex(podcastID)
	if err != nil {
		return fmt.Errorf("invalid podcast ID: %w", err)
	}

	_, err = s.db.Database.Collection("podcast_subscriptions").DeleteOne(ctx, bson.M{
		"user_id":    userObjID,
		"podcast_id": podcastObjID,
	})

	if err != nil {
		return fmt.Errorf("failed to unsubscribe: %w", err)
	}

	return nil
}

// GetUserSubscriptions gets all podcasts a user is subscribed to
func (s *PodcastService) GetUserSubscriptions(ctx context.Context, userID string) ([]models.PodcastSummaryDTO, error) {
	userObjID, err := primitive.ObjectIDFromHex(userID)
	if err != nil {
		return nil, fmt.Errorf("invalid user ID: %w", err)
	}

	// Aggregate to get subscribed podcasts with their details
	pipeline := []bson.M{
		{
			"$match": bson.M{
				"user_id": userObjID,
			},
		},
		{
			"$lookup": bson.M{
				"from":         "podcasts",
				"localField":   "podcast_id",
				"foreignField": "_id",
				"as":           "podcast",
			},
		},
		{
			"$unwind": "$podcast",
		},
		{
			"$lookup": bson.M{
				"from": "episodes",
				"let":  bson.M{"podcastId": "$podcast._id"},
				"pipeline": []bson.M{
					{
						"$match": bson.M{
							"$expr": bson.M{
								"$and": []bson.M{
									{"$eq": []interface{}{"$podcast_id", "$$podcastId"}},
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
			"$project": bson.M{
				"id":                bson.M{"$toString": "$podcast_id"},
				"title":             "$podcast.title",
				"slug":              "$podcast.slug",
				"description":       "$podcast.description",
				"shortDescription":  "$podcast.short_description",
				"artworkUrl":        "$podcast.artwork_url",
				"category":          "$podcast.category",
				"episodeCount":      bson.M{"$ifNull": []interface{}{bson.M{"$arrayElemAt": []interface{}{"$episodeStats.total", 0}}, 0}},
				"createdAt":         "$podcast.created_at",
				"subscribedAt":      "$created_at",
			},
		},
		{
			"$sort": bson.M{
				"subscribedAt": -1,
			},
		},
	}

	cursor, err := s.db.Database.Collection("podcast_subscriptions").Aggregate(ctx, pipeline)
	if err != nil {
		return nil, fmt.Errorf("failed to aggregate subscriptions: %w", err)
	}
	defer cursor.Close(ctx)

	var subscriptions []models.PodcastSummaryDTO
	if err = cursor.All(ctx, &subscriptions); err != nil {
		return nil, fmt.Errorf("failed to decode subscriptions: %w", err)
	}

	// Debug logging
	fmt.Printf("[DEBUG] GetUserSubscriptions returned %d subscriptions\n", len(subscriptions))
	for i, sub := range subscriptions {
		fmt.Printf("[DEBUG] Subscription %d: ID='%s', Title='%s'\n", i, sub.ID, sub.Title)
	}

	return subscriptions, nil
}

// GetPodcastSubscriberCount returns the number of subscribers for a podcast
func (s *PodcastService) GetPodcastSubscriberCount(ctx context.Context, podcastID string) (int64, error) {
	podcastObjID, err := primitive.ObjectIDFromHex(podcastID)
	if err != nil {
		return 0, fmt.Errorf("invalid podcast ID: %w", err)
	}

	count, err := s.db.Database.Collection("podcast_subscriptions").CountDocuments(ctx, bson.M{
		"podcast_id": podcastObjID,
	})
	if err != nil {
		return 0, fmt.Errorf("failed to count subscribers: %w", err)
	}

	return count, nil
}

// GetMultiplePodcastSubscriberCounts returns subscriber counts for multiple podcasts
func (s *PodcastService) GetMultiplePodcastSubscriberCounts(ctx context.Context, podcastIDs []string) (map[string]int64, error) {
	if len(podcastIDs) == 0 {
		return make(map[string]int64), nil
	}

	// Convert string IDs to ObjectIDs
	objIDs := make([]primitive.ObjectID, 0, len(podcastIDs))
	idMapping := make(map[primitive.ObjectID]string)
	
	for _, id := range podcastIDs {
		objID, err := primitive.ObjectIDFromHex(id)
		if err != nil {
			continue // Skip invalid IDs
		}
		objIDs = append(objIDs, objID)
		idMapping[objID] = id
	}

	if len(objIDs) == 0 {
		return make(map[string]int64), nil
	}

	// Aggregate to count subscribers for each podcast
	pipeline := []bson.M{
		{
			"$match": bson.M{
				"podcast_id": bson.M{"$in": objIDs},
			},
		},
		{
			"$group": bson.M{
				"_id":   "$podcast_id",
				"count": bson.M{"$sum": 1},
			},
		},
	}

	cursor, err := s.db.Database.Collection("podcast_subscriptions").Aggregate(ctx, pipeline)
	if err != nil {
		return nil, fmt.Errorf("failed to aggregate subscriber counts: %w", err)
	}
	defer cursor.Close(ctx)

	result := make(map[string]int64)
	
	for cursor.Next(ctx) {
		var doc struct {
			ID    primitive.ObjectID `bson:"_id"`
			Count int64              `bson:"count"`
		}
		if err := cursor.Decode(&doc); err != nil {
			continue
		}
		if originalID, exists := idMapping[doc.ID]; exists {
			result[originalID] = doc.Count
		}
	}

	// Ensure all requested podcasts have an entry (even if 0)
	for _, id := range podcastIDs {
		if _, exists := result[id]; !exists {
			result[id] = 0
		}
	}

	return result, nil
}

// GetAllPublicPodcasts returns all public podcasts with pagination and filtering
func (s *PodcastService) GetAllPublicPodcasts(ctx context.Context, limit, offset int, category, sort string) ([]models.PodcastSummaryDTO, error) {
	if limit <= 0 || limit > 50 {
		limit = 20 // Default limit
	}

	// Build filter for public podcasts
	filter := bson.M{
		"is_public": true,
	}

	// Add category filter if provided
	if category != "" && category != "all" {
		filter["category"] = category
	}

	// Build sort options
	var sortField bson.D
	switch sort {
	case "recent":
		sortField = bson.D{{Key: "created_at", Value: -1}}
	case "popular":
		sortField = bson.D{{Key: "subscriber_count", Value: -1}}
	case "alphabetical":
		sortField = bson.D{{Key: "title", Value: 1}}
	default:
		sortField = bson.D{{Key: "created_at", Value: -1}} // Default to recent
	}

	opts := options.Find().
		SetSort(sortField).
		SetSkip(int64(offset)).
		SetLimit(int64(limit))

	cursor, err := s.db.Database.Collection("podcasts").Find(ctx, filter, opts)
	if err != nil {
		return nil, fmt.Errorf("failed to find podcasts: %w", err)
	}
	defer cursor.Close(ctx)

	var podcasts []models.Podcast
	if err = cursor.All(ctx, &podcasts); err != nil {
		return nil, fmt.Errorf("failed to decode podcasts: %w", err)
	}

	// Convert to summary DTOs
	summaries := make([]models.PodcastSummaryDTO, len(podcasts))
	for i, podcast := range podcasts {
		summaries[i] = models.PodcastSummaryDTO{
			ID:                   podcast.ID.Hex(),
			Slug:                 podcast.Slug,
			Title:                podcast.Title,
			ArtworkURL:           podcast.ArtworkURL,
			ShortDescription:     podcast.ShortDescription,
			EpisodeCount:         podcast.EpisodeCount,
		}
	}

	return summaries, nil
}

// GetAllPublicEpisodes returns all public episodes with pagination and filtering
func (s *PodcastService) GetAllPublicEpisodes(ctx context.Context, limit, offset int, sort string) ([]models.Episode, error) {
	if limit <= 0 || limit > 50 {
		limit = 20 // Default limit
	}

	// Build aggregation pipeline to get episodes from public podcasts
	pipeline := []bson.M{
		// Lookup podcast info for each episode
		{
			"$lookup": bson.M{
				"from":         "podcasts",
				"localField":   "podcast_id",
				"foreignField": "_id",
				"as":           "podcast",
			},
		},
		// Unwind podcast (should be exactly one)
		{
			"$unwind": "$podcast",
		},
		// Match only episodes from public podcasts and published episodes
		{
			"$match": bson.M{
				"podcast.is_public": true,
				"is_published":      true,
			},
		},
	}

	// Add sort stage
	switch sort {
	case "recent":
		pipeline = append(pipeline, bson.M{"$sort": bson.M{"created_at": -1}})
	case "popular":
		pipeline = append(pipeline, bson.M{"$sort": bson.M{"play_count": -1}})
	case "alphabetical":
		pipeline = append(pipeline, bson.M{"$sort": bson.M{"title": 1}})
	default:
		pipeline = append(pipeline, bson.M{"$sort": bson.M{"created_at": -1}}) // Default to recent
	}

	// Add pagination
	pipeline = append(pipeline, bson.M{"$skip": offset})
	pipeline = append(pipeline, bson.M{"$limit": limit})

	// Remove the podcast field from final result (optional, to keep response clean)
	pipeline = append(pipeline, bson.M{
		"$project": bson.M{
			"podcast": 0,
		},
	})

	cursor, err := s.db.Database.Collection("episodes").Aggregate(ctx, pipeline)
	if err != nil {
		return nil, fmt.Errorf("failed to aggregate episodes: %w", err)
	}
	defer cursor.Close(ctx)

	var episodes []models.Episode
	if err = cursor.All(ctx, &episodes); err != nil {
		return nil, fmt.Errorf("failed to decode episodes: %w", err)
	}

	return episodes, nil
}

func generateSlugFromTitle(title string) string {
	// Simple slug generation
	slug := strings.ToLower(title)
	slug = strings.ReplaceAll(slug, " ", "-")
	// Remove special characters (basic implementation)
	var result strings.Builder
	for _, r := range slug {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') || r == '-' {
			result.WriteRune(r)
		}
	}
	return result.String()
}