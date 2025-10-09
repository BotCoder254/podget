package services

import (
	"context"
	"fmt"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo/options"

	"podget-backend/internal/database"
	"podget-backend/internal/models"
)

type HomeService struct {
	db             *database.DB
	podcastService *PodcastService
}

func NewHomeService(db *database.DB, podcastService *PodcastService) *HomeService {
	return &HomeService{
		db:             db,
		podcastService: podcastService,
	}
}

// GetContinueListening gets episodes the user hasn't finished
func (s *HomeService) GetContinueListening(ctx context.Context, userID primitive.ObjectID) ([]models.ContinueListeningEpisode, error) {
	// Query play_events collection for episodes user started but didn't finish
	pipeline := []bson.M{
		{
			"$match": bson.M{
				"user_id":         userID,
				"progress":        bson.M{"$gt": 0, "$lt": 95}, // Between 0% and 95% completed
				"last_played_at": bson.M{"$exists": true},
			},
		},
		{
			"$sort": bson.M{"last_played_at": -1}, // Most recently played first
		},
		{
			"$limit": 10, // Limit to recent 10 partially played episodes
		},
		{
			"$lookup": bson.M{
				"from":         "episodes",
				"localField":   "episode_id",
				"foreignField": "_id",
				"as":           "episode",
			},
		},
		{"$unwind": "$episode"},
		{
			"$lookup": bson.M{
				"from":         "podcasts",
				"localField":   "episode.podcast_id",
				"foreignField": "_id",
				"as":           "podcast",
			},
		},
		{"$unwind": "$podcast"},
		{
			"$project": bson.M{
				"id":            "$episode._id",
				"title":         "$episode.title",
				"podcastTitle":  "$podcast.title",
				"podcastId":     "$episode.podcast_id",
				"artworkUrl":    "$episode.artwork_url",
				"podcastArtwork": "$podcast.artwork_url",
				"audioUrl":      "$episode.audio_url",
				"duration":      "$episode.duration",
				"progress":      "$progress",
				"lastPlayedAt": "$last_played_at",
			},
		},
	}

	cursor, err := s.db.Database.Collection("play_events").Aggregate(ctx, pipeline)
	if err != nil {
		fmt.Printf("Error querying play events: %v\n", err)
		return []models.ContinueListeningEpisode{}, nil
	}
	defer cursor.Close(ctx)

	var episodes []models.ContinueListeningEpisode
	if err := cursor.All(ctx, &episodes); err != nil {
		fmt.Printf("Error decoding continue listening episodes: %v\n", err)
		return []models.ContinueListeningEpisode{}, nil
	}

	fmt.Printf("Found %d episodes to continue listening\n", len(episodes))
	return episodes, nil
}

// GetRecentlyPublished gets recently published episodes by leveraging existing podcast service
func (s *HomeService) GetRecentlyPublished(ctx context.Context, limit int) ([]models.RecentEpisode, error) {
	if limit <= 0 {
		limit = 9
	}

	// Use the existing GetAllPublicEpisodes method from podcast service
	episodes, err := s.podcastService.GetAllPublicEpisodes(ctx, limit, 0, "recent")
	if err != nil {
		fmt.Printf("Error getting public episodes: %v\n", err)
		return []models.RecentEpisode{}, nil
	}

	// Convert models.Episode to models.RecentEpisode
	recentEpisodes := make([]models.RecentEpisode, len(episodes))
	for i, episode := range episodes {
		// Get podcast info for each episode
		podcast, err := s.podcastService.GetPodcastByID(ctx, episode.PodcastID.Hex())
		if err != nil {
			fmt.Printf("Error getting podcast for episode %s: %v\n", episode.ID.Hex(), err)
			continue
		}

		recentEpisodes[i] = models.RecentEpisode{
			ID:              episode.ID.Hex(),
			Title:           episode.Title,
			PodcastTitle:    podcast.Title,
			PodcastID:       episode.PodcastID.Hex(),
			ArtworkUrl:      episode.AudioURL, // Episode artwork
			PodcastArtwork:  podcast.ArtworkURL, // Podcast artwork as fallback
			AudioUrl:        episode.AudioURL,
			PublishedAt:     func() string {
				if episode.PublishedAt != nil {
					return episode.PublishedAt.Format(time.RFC3339)
				}
				return episode.CreatedAt.Format(time.RFC3339)
			}(),
			Duration: episode.Duration,
		}
	}

	fmt.Printf("Converted %d episodes to recent episodes format\n", len(recentEpisodes))
	return recentEpisodes, nil
}

// GetTrendingPodcasts gets trending/featured podcasts by leveraging existing podcast service
func (s *HomeService) GetTrendingPodcasts(ctx context.Context) ([]models.TrendingPodcast, error) {
	// First try to get featured podcasts
	featuredPodcasts, err := s.podcastService.GetFeaturedPodcasts(ctx, 8)
	var podcastsToUse []models.PodcastSummaryDTO

	if err != nil || len(featuredPodcasts) == 0 {
		// If no featured podcasts found, get recent public podcasts sorted by popularity
		fmt.Printf("No featured podcasts found, getting recent popular podcasts\n")
		allPodcasts, err := s.podcastService.GetAllPublicPodcasts(ctx, 8, 0, "", "popular")
		if err != nil {
			fmt.Printf("Error getting public podcasts: %v\n", err)
			return []models.TrendingPodcast{}, nil
		}
		podcastsToUse = allPodcasts
	} else {
		podcastsToUse = featuredPodcasts
	}

	// Convert PodcastSummaryDTO to TrendingPodcast
	trendingPodcasts := make([]models.TrendingPodcast, len(podcastsToUse))
	for i, podcast := range podcastsToUse {
		trendingPodcasts[i] = models.TrendingPodcast{
			ID:           podcast.ID,
			Title:        podcast.Title,
			ArtworkUrl:   podcast.ArtworkURL,
			EpisodeCount: podcast.EpisodeCount,
			PlaysCount:   0, // Default to 0 as we don't track plays yet
		}
	}

	fmt.Printf("Found %d trending podcasts\n", len(trendingPodcasts))
	return trendingPodcasts, nil
}

// GetUserSubscriptions gets user's podcast subscriptions by leveraging existing podcast service
func (s *HomeService) GetUserSubscriptions(ctx context.Context, userID primitive.ObjectID) ([]models.UserSubscription, error) {
	// Use the existing GetUserSubscriptions method from podcast service
	subscriptions, err := s.podcastService.GetUserSubscriptions(ctx, userID.Hex())
	if err != nil {
		fmt.Printf("Error getting user subscriptions: %v\n", err)
		return []models.UserSubscription{}, nil
	}

	// Convert PodcastSummaryDTO to UserSubscription
	userSubscriptions := make([]models.UserSubscription, len(subscriptions))
	for i, sub := range subscriptions {
		userSubscriptions[i] = models.UserSubscription{
			ID:               sub.ID,
			Title:            sub.Title,
			ArtworkUrl:       sub.ArtworkURL,
			EpisodeCount:     sub.EpisodeCount,
			NewEpisodesCount: s.getNewEpisodesCount(ctx, sub.ID, userID),
			LastCheckedAt:    time.Now().Format(time.RFC3339),
		}
	}

	fmt.Printf("Found %d user subscriptions\n", len(userSubscriptions))
	return userSubscriptions, nil
}

// GetRecentFeedback gets recent feedback on user's podcasts
func (s *HomeService) GetRecentFeedback(ctx context.Context, userID primitive.ObjectID, limit int) ([]models.RecentFeedback, error) {
	if limit <= 0 {
		limit = 5
	}

	// First get user's podcast IDs
	filter := bson.M{"tenant_id": userID}
	cursor, err := s.db.Database.Collection("podcasts").Find(ctx, filter)
	if err != nil {
		fmt.Printf("Error finding user podcasts for feedback: %v\n", err)
		return []models.RecentFeedback{}, nil
	}
	defer cursor.Close(ctx)

	var podcastIDs []primitive.ObjectID
	for cursor.Next(ctx) {
		var podcast models.Podcast
		if err := cursor.Decode(&podcast); err == nil {
			podcastIDs = append(podcastIDs, podcast.ID)
		}
	}

	if len(podcastIDs) == 0 {
		fmt.Printf("User has no podcasts, no feedback to retrieve\n")
		return []models.RecentFeedback{}, nil
	}

	// Query feedback collection for episodes belonging to user's podcasts
	feedbackFilter := bson.M{
		"episode_id": bson.M{"$exists": true},
		"rating":     bson.M{"$gte": 1, "$lte": 5},
	}

	// Join with episodes to find feedback for user's podcasts
	pipeline := []bson.M{
		{"$match": feedbackFilter},
		{
			"$lookup": bson.M{
				"from":         "episodes",
				"localField":   "episode_id",
				"foreignField": "_id",
				"as":           "episode",
			},
		},
		{"$unwind": "$episode"},
		{
			"$match": bson.M{
				"episode.podcast_id": bson.M{"$in": podcastIDs},
			},
		},
		{
			"$sort": bson.M{"created_at": -1},
		},
		{"$limit": limit},
		{
			"$project": bson.M{
				"id":           "$_id",
				"episodeId":    "$episode_id",
				"episodeTitle": "$episode.title",
				"rating":       "$rating",
				"comment":      bson.M{"$ifNull": []interface{}{"$comment", ""}},
				"userName":     bson.M{"$ifNull": []interface{}{"$user_name", "Anonymous"}},
				"createdAt":    "$created_at",
			},
		},
	}

	feedbackCursor, err := s.db.Database.Collection("feedback").Aggregate(ctx, pipeline)
	if err != nil {
		fmt.Printf("Error querying feedback: %v\n", err)
		return []models.RecentFeedback{}, nil
	}
	defer feedbackCursor.Close(ctx)

	var feedback []models.RecentFeedback
	if err := feedbackCursor.All(ctx, &feedback); err != nil {
		fmt.Printf("Error decoding feedback: %v\n", err)
		return []models.RecentFeedback{}, nil
	}

	fmt.Printf("Found %d recent feedback items\n", len(feedback))
	return feedback, nil
}

// GetCategories gets available podcast categories
func (s *HomeService) GetCategories(ctx context.Context) ([]models.Category, error) {
	pipeline := []bson.M{
		{
			"$match": bson.M{"is_public": true},
		},
		{
			"$group": bson.M{
				"_id":   "$category",
				"count": bson.M{"$sum": 1},
			},
		},
		{
			"$sort": bson.M{"count": -1},
		},
	}

	cursor, err := s.db.Database.Collection("podcasts").Aggregate(ctx, pipeline)
	if err != nil {
		fmt.Printf("Error getting categories: %v\n", err)
		return []models.Category{}, nil
	}
	defer cursor.Close(ctx)

	// Predefined color combinations for categories
	colorCombinations := [][]string{
		{"#FEF7E6", "#F59E0B"},
		{"#EFF6FF", "#3B82F6"},
		{"#F0FDF4", "#10B981"},
		{"#FDF2F8", "#EC4899"},
		{"#F5E6FF", "#7C3AED"},
		{"#E6FFFA", "#059669"},
		{"#FEF3E6", "#DC2626"},
		{"#F0F9FF", "#0284C7"},
		{"#F3E8FF", "#9333EA"},
		{"#ECFDF5", "#16A34A"},
	}

	var categories []models.Category
	index := 0
	for cursor.Next(ctx) {
		var result struct {
			ID    string `bson:"_id"`
			Count int    `bson:"count"`
		}
		if err := cursor.Decode(&result); err != nil {
			continue
		}

		if result.ID == "" {
			continue // Skip empty categories
		}

		// Use color combination based on index, cycling through available colors
		colorIndex := index % len(colorCombinations)
		category := models.Category{
			Name:      result.ID,
			Color:     colorCombinations[colorIndex][0],
			TextColor: colorCombinations[colorIndex][1],
			Count:     result.Count,
		}
		categories = append(categories, category)
		index++
	}

	fmt.Printf("Found %d categories\n", len(categories))
	return categories, nil
}

// GetLatestEpisode gets the latest episode for a podcast
func (s *HomeService) GetLatestEpisode(ctx context.Context, podcastID primitive.ObjectID) (*models.Episode, error) {
	filter := bson.M{
		"podcast_id":   podcastID,
		"is_published": true,
	}

	opts := options.FindOne().SetSort(bson.D{{Key: "published_at", Value: -1}})

	var episode models.Episode
	err := s.db.Database.Collection("episodes").FindOne(ctx, filter, opts).Decode(&episode)
	if err != nil {
		fmt.Printf("Error getting latest episode for podcast %v: %v\n", podcastID, err)
		return nil, nil // Return nil instead of error to be graceful
	}

	return &episode, nil
}

// getNewEpisodesCount calculates new episodes since user's last check
func (s *HomeService) getNewEpisodesCount(ctx context.Context, podcastID string, userID primitive.ObjectID) int {
	// Get user's last check time for this podcast (default to 7 days ago if no record)
	lastCheck := time.Now().AddDate(0, 0, -7) // Default to 7 days ago
	
	// Query user_subscription_checks collection for last check time
	var checkRecord struct {
		LastChecked time.Time `bson:"last_checked"`
	}
	
	filter := bson.M{
		"user_id":    userID,
		"podcast_id": podcastID,
	}
	
	err := s.db.Database.Collection("user_subscription_checks").FindOne(ctx, filter).Decode(&checkRecord)
	if err == nil {
		lastCheck = checkRecord.LastChecked
	}
	
	// Count episodes published after last check
	podcastObjID, err := primitive.ObjectIDFromHex(podcastID)
	if err != nil {
		return 0
	}
	
	episodeFilter := bson.M{
		"podcast_id":   podcastObjID,
		"is_published": true,
		"published_at": bson.M{"$gt": lastCheck},
	}
	
	count, err := s.db.Database.Collection("episodes").CountDocuments(ctx, episodeFilter)
	if err != nil {
		return 0
	}
	
	return int(count)
}