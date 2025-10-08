package services

import (
	"context"
	"fmt"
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