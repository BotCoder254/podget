package services

import (
	"context"
	"fmt"
	"strings"
	"time"

	"podget-backend/internal/models"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type EpisodeService struct {
	db *mongo.Database
}

func NewEpisodeService(db *mongo.Database) *EpisodeService {
	return &EpisodeService{db: db}
}

// CreateEpisode creates a new episode
func (s *EpisodeService) CreateEpisode(ctx context.Context, podcastID string, req *models.CreateEpisodeRequest) (*models.Episode, error) {
	collection := s.db.Collection("episodes")

	// Convert podcast ID to ObjectID
	podcastObjID, err := primitive.ObjectIDFromHex(podcastID)
	if err != nil {
		return nil, fmt.Errorf("invalid podcast ID: %w", err)
	}

	// Generate slug from title
	slug := generateSlug(req.Title)

	// Determine status
	status := req.Status
	if status == "" {
		if req.ScheduledAt != nil {
			status = "scheduled"
		} else {
			status = "draft"
		}
	}

	// Get next episode number if not provided
	episodeNumber := req.EpisodeNumber
	if episodeNumber == 0 {
		count, err := collection.CountDocuments(ctx, bson.M{"podcast_id": podcastObjID})
		if err != nil {
			return nil, fmt.Errorf("failed to count episodes: %w", err)
		}
		episodeNumber = int(count) + 1
	}

	now := time.Now()
	episode := &models.Episode{
		ID:              primitive.NewObjectID(),
		PodcastID:       podcastObjID,
		Title:           req.Title,
		Slug:            slug,
		Description:     req.Description,
		ShowNotes:       req.ShowNotes,
		Transcript:      req.Transcript,
		S3Key:           req.S3Key,
		Duration:        req.Duration,
		EpisodeNumber:   episodeNumber,
		Season:          req.Season,
		Status:          status,
		IsPublished:     status == "published",
		ExplicitContent: req.ExplicitContent,
		ScheduledAt:     req.ScheduledAt,
		Tags:            req.Tags,
		ChapterMarkers:  req.ChapterMarkers,
		CreatedAt:       now,
		UpdatedAt:       now,
	}

	// Set published date if publishing now
	if status == "published" {
		episode.PublishedAt = &now
	}

	// Insert episode
	_, err = collection.InsertOne(ctx, episode)
	if err != nil {
		return nil, fmt.Errorf("failed to create episode: %w", err)
	}

	// Update podcast episode count if published
	if episode.IsPublished {
		err = s.updatePodcastEpisodeCount(ctx, podcastObjID)
		if err != nil {
			// Log error but don't fail the creation
			fmt.Printf("Failed to update podcast episode count: %v\n", err)
		}
	}

	return episode, nil
}

// GetPodcastEpisodes gets episodes for a podcast
func (s *EpisodeService) GetPodcastEpisodes(ctx context.Context, podcastID string, includeUnpublished bool) ([]*models.Episode, error) {
	collection := s.db.Collection("episodes")

	podcastObjID, err := primitive.ObjectIDFromHex(podcastID)
	if err != nil {
		return nil, fmt.Errorf("invalid podcast ID: %w", err)
	}

	filter := bson.M{"podcast_id": podcastObjID}
	if !includeUnpublished {
		filter["is_published"] = true
	}

	opts := options.Find().SetSort(bson.D{{Key: "episode_number", Value: -1}})
	cursor, err := collection.Find(ctx, filter, opts)
	if err != nil {
		return nil, fmt.Errorf("failed to find episodes: %w", err)
	}
	defer cursor.Close(ctx)

	var episodes []*models.Episode
	if err = cursor.All(ctx, &episodes); err != nil {
		return nil, fmt.Errorf("failed to decode episodes: %w", err)
	}

	// Generate streaming URLs for each episode
	for _, episode := range episodes {
		if episode.S3Key != "" && episode.AudioURL == "" {
			episode.AudioURL = s.generateAudioURL(episode.S3Key)
			episode.CDNUrl = s.generateCDNURL(episode.S3Key)
			episode.StreamingUrl = episode.CDNUrl
		}
	}

	return episodes, nil
}

// GetEpisodeByID gets an episode by ID
func (s *EpisodeService) GetEpisodeByID(ctx context.Context, episodeID string) (*models.Episode, error) {
	collection := s.db.Collection("episodes")

	objID, err := primitive.ObjectIDFromHex(episodeID)
	if err != nil {
		return nil, fmt.Errorf("invalid episode ID: %w", err)
	}

	var episode models.Episode
	err = collection.FindOne(ctx, bson.M{"_id": objID}).Decode(&episode)
	if err != nil {
		if err == mongo.ErrNoDocuments {
			return nil, fmt.Errorf("episode not found")
		}
		return nil, fmt.Errorf("failed to find episode: %w", err)
	}

	// Generate streaming URLs from S3 key
	if episode.S3Key != "" && episode.AudioURL == "" {
		episode.AudioURL = s.generateAudioURL(episode.S3Key)
		episode.CDNUrl = s.generateCDNURL(episode.S3Key)
		episode.StreamingUrl = episode.CDNUrl // Use CDN URL for streaming with range request support
	}

	return &episode, nil
}

// UpdateEpisode updates an episode
func (s *EpisodeService) UpdateEpisode(ctx context.Context, episodeID string, req *models.CreateEpisodeRequest) (*models.Episode, error) {
	collection := s.db.Collection("episodes")

	objID, err := primitive.ObjectIDFromHex(episodeID)
	if err != nil {
		return nil, fmt.Errorf("invalid episode ID: %w", err)
	}

	// Get current episode to check status change
	currentEpisode, err := s.GetEpisodeByID(ctx, episodeID)
	if err != nil {
		return nil, err
	}

	update := bson.M{
		"$set": bson.M{
			"title":            req.Title,
			"slug":             generateSlug(req.Title),
			"description":      req.Description,
			"show_notes":       req.ShowNotes,
			"transcript":       req.Transcript,
			"duration":         req.Duration,
			"season":           req.Season,
			"explicit_content": req.ExplicitContent,
			"tags":             req.Tags,
			"chapter_markers":  req.ChapterMarkers,
			"updated_at":       time.Now(),
		},
	}

	// Handle status changes
	if req.Status != "" && req.Status != currentEpisode.Status {
		update["$set"].(bson.M)["status"] = req.Status
		
		if req.Status == "published" && !currentEpisode.IsPublished {
			now := time.Now()
			update["$set"].(bson.M)["is_published"] = true
			update["$set"].(bson.M)["published_at"] = now
		} else if req.Status == "draft" {
			update["$set"].(bson.M)["is_published"] = false
			update["$unset"] = bson.M{"published_at": ""}
		}
	}

	// Handle scheduled publishing
	if req.ScheduledAt != nil {
		update["$set"].(bson.M)["scheduled_at"] = req.ScheduledAt
	}

	opts := options.FindOneAndUpdate().SetReturnDocument(options.After)
	var updatedEpisode models.Episode
	err = collection.FindOneAndUpdate(ctx, bson.M{"_id": objID}, update, opts).Decode(&updatedEpisode)
	if err != nil {
		return nil, fmt.Errorf("failed to update episode: %w", err)
	}

	// Update podcast episode count if publication status changed
	if req.Status == "published" && !currentEpisode.IsPublished {
		err = s.updatePodcastEpisodeCount(ctx, currentEpisode.PodcastID)
		if err != nil {
			fmt.Printf("Failed to update podcast episode count: %v\n", err)
		}
	}

	return &updatedEpisode, nil
}

// DeleteEpisode deletes an episode
func (s *EpisodeService) DeleteEpisode(ctx context.Context, episodeID string) error {
	collection := s.db.Collection("episodes")

	objID, err := primitive.ObjectIDFromHex(episodeID)
	if err != nil {
		return fmt.Errorf("invalid episode ID: %w", err)
	}

	// Get episode to check if published
	episode, err := s.GetEpisodeByID(ctx, episodeID)
	if err != nil {
		return err
	}

	_, err = collection.DeleteOne(ctx, bson.M{"_id": objID})
	if err != nil {
		return fmt.Errorf("failed to delete episode: %w", err)
	}

	// Update podcast episode count if was published
	if episode.IsPublished {
		err = s.updatePodcastEpisodeCount(ctx, episode.PodcastID)
		if err != nil {
			fmt.Printf("Failed to update podcast episode count: %v\n", err)
		}
	}

	return nil
}

// updatePodcastEpisodeCount updates the episode count for a podcast
func (s *EpisodeService) updatePodcastEpisodeCount(ctx context.Context, podcastID primitive.ObjectID) error {
	episodeCollection := s.db.Collection("episodes")
	podcastCollection := s.db.Collection("podcasts")

	// Count published episodes
	count, err := episodeCollection.CountDocuments(ctx, bson.M{
		"podcast_id":   podcastID,
		"is_published": true,
	})
	if err != nil {
		return err
	}

	// Update podcast
	_, err = podcastCollection.UpdateOne(
		ctx,
		bson.M{"_id": podcastID},
		bson.M{"$set": bson.M{"episode_count": count}},
	)
	return err
}

// GetEpisodeFeedback gets feedback and comments for an episode
func (s *EpisodeService) GetEpisodeFeedback(ctx context.Context, episodeID string) (*models.FeedbackResponse, error) {
	episodeObjID, err := primitive.ObjectIDFromHex(episodeID)
	if err != nil {
		return nil, fmt.Errorf("invalid episode ID: %w", err)
	}

	feedbackCollection := s.db.Collection("feedback")

	// Get comments (non-reply feedback)
	cursor, err := feedbackCollection.Find(ctx, bson.M{
		"episodeId": episodeObjID,
		"parentId":  bson.M{"$exists": false},
		"approved":  true,
	}, options.Find().SetSort(bson.D{{Key: "createdAt", Value: -1}}))
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var comments []models.Feedback
	if err = cursor.All(ctx, &comments); err != nil {
		return nil, err
	}

	// Get replies for each comment
	for i := range comments {
		replyCursor, err := feedbackCollection.Find(ctx, bson.M{
			"parentId": comments[i].ID,
			"approved": true,
		}, options.Find().SetSort(bson.D{{Key: "createdAt", Value: 1}}))
		if err != nil {
			continue
		}

		var replies []models.Feedback
		if err = replyCursor.All(ctx, &replies); err == nil {
			comments[i].Replies = replies
		}
		replyCursor.Close(ctx)
	}

	// Calculate stats
	stats, err := s.calculateFeedbackStats(ctx, episodeObjID)
	if err != nil {
		return nil, err
	}

	return &models.FeedbackResponse{
		Comments: comments,
		Stats:    *stats,
	}, nil
}

// SubmitFeedback submits new feedback for an episode
func (s *EpisodeService) SubmitFeedback(ctx context.Context, episodeID, userID string, req *models.FeedbackRequest) (*models.Feedback, error) {
	episodeObjID, err := primitive.ObjectIDFromHex(episodeID)
	if err != nil {
		return nil, fmt.Errorf("invalid episode ID: %w", err)
	}

	userObjID, err := primitive.ObjectIDFromHex(userID)
	if err != nil {
		return nil, fmt.Errorf("invalid user ID: %w", err)
	}

	// Get episode to get podcast ID
	episodeCollection := s.db.Collection("episodes")
	var episode models.Episode
	err = episodeCollection.FindOne(ctx, bson.M{"_id": episodeObjID}).Decode(&episode)
	if err != nil {
		return nil, fmt.Errorf("episode not found: %w", err)
	}

	// Get user display name
	userCollection := s.db.Collection("users")
	var user models.User
	err = userCollection.FindOne(ctx, bson.M{"_id": userObjID}).Decode(&user)
	if err != nil {
		return nil, fmt.Errorf("user not found: %w", err)
	}

	feedback := &models.Feedback{
		ID:              primitive.NewObjectID(),
		EpisodeID:       episodeObjID,
		PodcastID:       episode.PodcastID,
		UserID:          userObjID,
		UserDisplayName: user.DisplayName,
		Rating:          req.Rating,
		Content:         req.Content,
		Tags:            req.Tags,
		Flagged:         false,
		Approved:        true, // Auto-approve for now, add moderation later
		CreatedAt:       time.Now(),
		UpdatedAt:       time.Now(),
	}

	feedbackCollection := s.db.Collection("feedback")
	_, err = feedbackCollection.InsertOne(ctx, feedback)
	if err != nil {
		return nil, err
	}

	return feedback, nil
}

// ToggleLike toggles a like for an episode by a user
func (s *EpisodeService) ToggleLike(ctx context.Context, episodeID, userID string) (bool, error) {
	episodeObjID, err := primitive.ObjectIDFromHex(episodeID)
	if err != nil {
		return false, fmt.Errorf("invalid episode ID: %w", err)
	}

	userObjID, err := primitive.ObjectIDFromHex(userID)
	if err != nil {
		return false, fmt.Errorf("invalid user ID: %w", err)
	}

	likesCollection := s.db.Collection("episode_likes")

	// Check if like exists
	filter := bson.M{
		"episodeId": episodeObjID,
		"userId":    userObjID,
	}

	var existingLike models.EpisodeLike
	err = likesCollection.FindOne(ctx, filter).Decode(&existingLike)
	
	if err == mongo.ErrNoDocuments {
		// Create like
		like := models.EpisodeLike{
			ID:        primitive.NewObjectID(),
			EpisodeID: episodeObjID,
			UserID:    userObjID,
			CreatedAt: time.Now(),
		}
		_, err = likesCollection.InsertOne(ctx, like)
		return true, err
	} else if err == nil {
		// Remove like
		_, err = likesCollection.DeleteOne(ctx, filter)
		return false, err
	}

	return false, err
}

// ReplyToComment adds a reply to a comment
func (s *EpisodeService) ReplyToComment(ctx context.Context, commentID, userID, content string) (*models.Feedback, error) {
	commentObjID, err := primitive.ObjectIDFromHex(commentID)
	if err != nil {
		return nil, fmt.Errorf("invalid comment ID: %w", err)
	}

	userObjID, err := primitive.ObjectIDFromHex(userID)
	if err != nil {
		return nil, fmt.Errorf("invalid user ID: %w", err)
	}

	// Get original comment
	feedbackCollection := s.db.Collection("feedback")
	var originalComment models.Feedback
	err = feedbackCollection.FindOne(ctx, bson.M{"_id": commentObjID}).Decode(&originalComment)
	if err != nil {
		return nil, fmt.Errorf("comment not found: %w", err)
	}

	// Get user display name
	userCollection := s.db.Collection("users")
	var user models.User
	err = userCollection.FindOne(ctx, bson.M{"_id": userObjID}).Decode(&user)
	if err != nil {
		return nil, fmt.Errorf("user not found: %w", err)
	}

	reply := &models.Feedback{
		ID:              primitive.NewObjectID(),
		EpisodeID:       originalComment.EpisodeID,
		PodcastID:       originalComment.PodcastID,
		UserID:          userObjID,
		UserDisplayName: user.DisplayName,
		Content:         content,
		ParentID:        &commentObjID,
		Flagged:         false,
		Approved:        true,
		CreatedAt:       time.Now(),
		UpdatedAt:       time.Now(),
	}

	_, err = feedbackCollection.InsertOne(ctx, reply)
	if err != nil {
		return nil, err
	}

	return reply, nil
}

// FlagComment flags a comment for moderation
func (s *EpisodeService) FlagComment(ctx context.Context, commentID, userID string) error {
	commentObjID, err := primitive.ObjectIDFromHex(commentID)
	if err != nil {
		return fmt.Errorf("invalid comment ID: %w", err)
	}

	feedbackCollection := s.db.Collection("feedback")
	_, err = feedbackCollection.UpdateOne(
		ctx,
		bson.M{"_id": commentObjID},
		bson.M{"$set": bson.M{"flagged": true}},
	)
	return err
}

// calculateFeedbackStats calculates aggregate statistics for episode feedback
func (s *EpisodeService) calculateFeedbackStats(ctx context.Context, episodeID primitive.ObjectID) (*models.FeedbackStats, error) {
	feedbackCollection := s.db.Collection("feedback")

	// Count total comments
	totalComments, err := feedbackCollection.CountDocuments(ctx, bson.M{
		"episodeId": episodeID,
		"approved":  true,
		"content":   bson.M{"$ne": ""},
	})
	if err != nil {
		return nil, err
	}

	// Count total ratings and calculate average
	pipeline := []bson.M{
		{"$match": bson.M{
			"episodeId": episodeID,
			"approved":  true,
			"rating":    bson.M{"$exists": true, "$ne": nil},
		}},
		{"$group": bson.M{
			"_id":           nil,
			"totalRatings":  bson.M{"$sum": 1},
			"averageRating": bson.M{"$avg": "$rating"},
		}},
	}

	cursor, err := feedbackCollection.Aggregate(ctx, pipeline)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var ratingStats struct {
		TotalRatings  int     `bson:"totalRatings"`
		AverageRating float64 `bson:"averageRating"`
	}

	if cursor.Next(ctx) {
		if err = cursor.Decode(&ratingStats); err != nil {
			return nil, err
		}
	}

	// Rating breakdown
	ratingBreakdown := make(map[int]int)
	for i := 1; i <= 5; i++ {
		count, err := feedbackCollection.CountDocuments(ctx, bson.M{
			"episodeId": episodeID,
			"approved":  true,
			"rating":    i,
		})
		if err != nil {
			return nil, err
		}
		ratingBreakdown[i] = int(count)
	}

	return &models.FeedbackStats{
		TotalComments:   int(totalComments),
		TotalRatings:    ratingStats.TotalRatings,
		AverageRating:   ratingStats.AverageRating,
		RatingBreakdown: ratingBreakdown,
	}, nil
}

// generateAudioURL generates a direct audio URL from S3 key
func (s *EpisodeService) generateAudioURL(s3Key string) string {
	// Remove "uploads/" prefix if present since the endpoint already includes it
	cleanKey := strings.TrimPrefix(s3Key, "uploads/")
	// For development, use direct file serving endpoint
	// In production, this should point to your CDN
	return fmt.Sprintf("http://localhost:8080/v1/uploads/file/%s", cleanKey)
}

// generateCDNURL generates a CDN URL for audio streaming with range request support
func (s *EpisodeService) generateCDNURL(s3Key string) string {
	// Remove "uploads/" prefix if present
	cleanKey := strings.TrimPrefix(s3Key, "uploads/")
	// For development, use streaming endpoint with range request support
	// In production, this should point to your CDN that supports range requests
	return fmt.Sprintf("http://localhost:8080/v1/uploads/stream/%s", cleanKey)
}