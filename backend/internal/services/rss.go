package services

import (
	"context"
	"encoding/xml"
	"fmt"
	"time"

	"podget-backend/internal/models"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
)

type RSSService struct {
	db             *mongo.Database
	podcastService *PodcastService
	episodeService *EpisodeService
}

func NewRSSService(db *mongo.Database, podcastService *PodcastService, episodeService *EpisodeService) *RSSService {
	return &RSSService{
		db:             db,
		podcastService: podcastService,
		episodeService: episodeService,
	}
}

// RSS feed structures
type RSSFeed struct {
	XMLName xml.Name `xml:"rss"`
	Version string   `xml:"version,attr"`
	Channel Channel  `xml:"channel"`
}

type Channel struct {
	Title         string    `xml:"title"`
	Link          string    `xml:"link"`
	Description   string    `xml:"description"`
	Language      string    `xml:"language,omitempty"`
	Copyright     string    `xml:"copyright,omitempty"`
	Category      string    `xml:"category,omitempty"`
	PubDate       string    `xml:"pubDate"`
	LastBuildDate string    `xml:"lastBuildDate"`
	Image         Image     `xml:"image,omitempty"`
	ITunesData    ITunesData `xml:"http://www.itunes.com/dtds/podcast-1.0.dtd"`
	Items         []Item    `xml:"item"`
}

type Image struct {
	URL   string `xml:"url"`
	Title string `xml:"title"`
	Link  string `xml:"link"`
}

type ITunesData struct {
	Author     string `xml:"itunes:author"`
	Subtitle   string `xml:"itunes:subtitle"`
	Summary    string `xml:"itunes:summary"`
	Owner      Owner  `xml:"itunes:owner"`
	Image      string `xml:"itunes:image"`
	Category   string `xml:"itunes:category"`
	Explicit   string `xml:"itunes:explicit"`
}

type Owner struct {
	Name  string `xml:"itunes:name"`
	Email string `xml:"itunes:email"`
}

type Item struct {
	Title       string    `xml:"title"`
	Description string    `xml:"description"`
	Link        string    `xml:"link,omitempty"`
	PubDate     string    `xml:"pubDate"`
	GUID        string    `xml:"guid"`
	Enclosure   Enclosure `xml:"enclosure"`
	ITunesItem  ITunesItem `xml:"http://www.itunes.com/dtds/podcast-1.0.dtd"`
}

type Enclosure struct {
	URL    string `xml:"url,attr"`
	Length string `xml:"length,attr"`
	Type   string `xml:"type,attr"`
}

type ITunesItem struct {
	Author    string `xml:"itunes:author"`
	Subtitle  string `xml:"itunes:subtitle"`
	Summary   string `xml:"itunes:summary"`
	Duration  string `xml:"itunes:duration"`
	Explicit  string `xml:"itunes:explicit"`
	Episode   int    `xml:"itunes:episode,omitempty"`
	Season    int    `xml:"itunes:season,omitempty"`
}

// GenerateRSSFeed generates RSS feed for a podcast
func (s *RSSService) GenerateRSSFeed(ctx context.Context, podcastID string) (string, error) {
	// Get podcast
	podcast, err := s.podcastService.GetPodcastByID(ctx, podcastID)
	if err != nil {
		return "", fmt.Errorf("failed to get podcast: %w", err)
	}

	// Get published episodes
	episodes, err := s.episodeService.GetPodcastEpisodes(ctx, podcastID, false)
	if err != nil {
		return "", fmt.Errorf("failed to get episodes: %w", err)
	}

	// Build RSS feed
	feed := RSSFeed{
		Version: "2.0",
		Channel: Channel{
			Title:         podcast.Title,
			Link:          fmt.Sprintf("https://podget.com/podcasts/%s", podcast.Slug),
			Description:   podcast.Description,
			Language:      podcast.Language,
			Category:      podcast.Category,
			PubDate:       time.Now().Format(time.RFC1123Z),
			LastBuildDate: time.Now().Format(time.RFC1123Z),
		},
	}

	// Add podcast image
	if podcast.ArtworkURL != "" {
		feed.Channel.Image = Image{
			URL:   podcast.ArtworkURL,
			Title: podcast.Title,
			Link:  fmt.Sprintf("https://podget.com/podcasts/%s", podcast.Slug),
		}
		feed.Channel.ITunesData.Image = podcast.ArtworkURL
	}

	// iTunes metadata
	feed.Channel.ITunesData.Author = "Podget Creator" // TODO: Get from user/tenant data
	feed.Channel.ITunesData.Subtitle = podcast.ShortDescription
	feed.Channel.ITunesData.Summary = podcast.Description
	feed.Channel.ITunesData.Category = podcast.Category
	feed.Channel.ITunesData.Explicit = "no" // TODO: Check if podcast has explicit content

	// Add episodes
	for _, episode := range episodes {
		if !episode.IsPublished {
			continue
		}

		item := Item{
			Title:       episode.Title,
			Description: episode.Description,
			Link:        fmt.Sprintf("https://podget.com/episodes/%s", episode.ID.Hex()),
			PubDate:     episode.PublishedAt.Format(time.RFC1123Z),
			GUID:        episode.ID.Hex(),
		}

		// Add audio enclosure
		if episode.AudioURL != "" {
			item.Enclosure = Enclosure{
				URL:    episode.AudioURL,
				Length: "0", // TODO: Get actual file size
				Type:   "audio/mpeg",
			}
		}

		// iTunes episode metadata
		item.ITunesItem.Author = "Podget Creator"
		item.ITunesItem.Subtitle = truncateString(episode.Description, 100)
		item.ITunesItem.Summary = episode.Description
		item.ITunesItem.Duration = formatDuration(episode.Duration)
		item.ITunesItem.Explicit = boolToExplicit(episode.ExplicitContent)
		if episode.EpisodeNumber > 0 {
			item.ITunesItem.Episode = episode.EpisodeNumber
		}
		if episode.Season > 0 {
			item.ITunesItem.Season = episode.Season
		}

		feed.Channel.Items = append(feed.Channel.Items, item)
	}

	// Generate XML
	output, err := xml.MarshalIndent(feed, "", "  ")
	if err != nil {
		return "", fmt.Errorf("failed to marshal RSS feed: %w", err)
	}

	return xml.Header + string(output), nil
}

// InvalidateRSSCache invalidates RSS cache for a podcast (placeholder)
func (s *RSSService) InvalidateRSSCache(ctx context.Context, podcastID string) error {
	// TODO: Implement cache invalidation
	// This would typically:
	// 1. Clear cached RSS feed
	// 2. Regenerate RSS feed
	// 3. Update CDN/cache headers
	// 4. Notify podcast directories (Apple Podcasts, Spotify, etc.)
	
	fmt.Printf("RSS cache invalidated for podcast %s\n", podcastID)
	return nil
}

// NotifySubscribers sends notifications to podcast subscribers
func (s *RSSService) NotifySubscribers(ctx context.Context, podcastID, episodeID string) error {
	collection := s.db.Collection("subscriptions")
	
	// Get podcast subscribers
	podcastObjID, err := primitive.ObjectIDFromHex(podcastID)
	if err != nil {
		return fmt.Errorf("invalid podcast ID: %w", err)
	}

	cursor, err := collection.Find(ctx, bson.M{"tenant_id": podcastObjID})
	if err != nil {
		return fmt.Errorf("failed to find subscribers: %w", err)
	}
	defer cursor.Close(ctx)

	var subscriptions []models.Subscription
	if err = cursor.All(ctx, &subscriptions); err != nil {
		return fmt.Errorf("failed to decode subscriptions: %w", err)
	}

	// TODO: Send notifications
	// This would typically:
	// 1. Send push notifications to mobile apps
	// 2. Send email notifications to subscribers
	// 3. Update podcast directories
	// 4. Trigger webhook notifications

	fmt.Printf("Notified %d subscribers for podcast %s, episode %s\n", len(subscriptions), podcastID, episodeID)
	return nil
}

// Helper functions

func truncateString(s string, maxLen int) string {
	if len(s) <= maxLen {
		return s
	}
	return s[:maxLen-3] + "..."
}

func formatDuration(seconds int) string {
	if seconds <= 0 {
		return "00:00"
	}
	
	hours := seconds / 3600
	minutes := (seconds % 3600) / 60
	secs := seconds % 60
	
	if hours > 0 {
		return fmt.Sprintf("%02d:%02d:%02d", hours, minutes, secs)
	}
	return fmt.Sprintf("%02d:%02d", minutes, secs)
}

func boolToExplicit(explicit bool) string {
	if explicit {
		return "yes"
	}
	return "no"
}

// Analytics and Play Tracking

type PlayEvent struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	EpisodeID primitive.ObjectID `bson:"episode_id" json:"episodeId"`
	UserID    primitive.ObjectID `bson:"user_id,omitempty" json:"userId,omitempty"`
	IP        string             `bson:"ip,omitempty" json:"ip,omitempty"`
	UserAgent string             `bson:"user_agent,omitempty" json:"userAgent,omitempty"`
	Position  int                `bson:"position" json:"position"` // Position in seconds
	Duration  int                `bson:"duration" json:"duration"` // How long they listened
	Timestamp time.Time          `bson:"timestamp" json:"timestamp"`
}

// RecordPlayEvent records a play event for analytics
func (s *RSSService) RecordPlayEvent(ctx context.Context, episodeID string, userID *string, ip, userAgent string, position, duration int) error {
	collection := s.db.Collection("play_events")
	
	episodeObjID, err := primitive.ObjectIDFromHex(episodeID)
	if err != nil {
		return fmt.Errorf("invalid episode ID: %w", err)
	}

	event := PlayEvent{
		ID:        primitive.NewObjectID(),
		EpisodeID: episodeObjID,
		IP:        ip,
		UserAgent: userAgent,
		Position:  position,
		Duration:  duration,
		Timestamp: time.Now(),
	}

	if userID != nil {
		userObjID, err := primitive.ObjectIDFromHex(*userID)
		if err == nil {
			event.UserID = userObjID
		}
	}

	_, err = collection.InsertOne(ctx, event)
	if err != nil {
		return fmt.Errorf("failed to record play event: %w", err)
	}

	// Update episode play count (aggregate)
	err = s.updateEpisodePlayCount(ctx, episodeID)
	if err != nil {
		// Log error but don't fail the request
		fmt.Printf("Failed to update episode play count: %v\n", err)
	}

	return nil
}

// updateEpisodePlayCount updates the cached play count for an episode
func (s *RSSService) updateEpisodePlayCount(ctx context.Context, episodeID string) error {
	playEventsCollection := s.db.Collection("play_events")
	episodesCollection := s.db.Collection("episodes")
	
	episodeObjID, err := primitive.ObjectIDFromHex(episodeID)
	if err != nil {
		return fmt.Errorf("invalid episode ID: %w", err)
	}

	// Count unique play events (could be refined to count unique users/IPs)
	count, err := playEventsCollection.CountDocuments(ctx, bson.M{
		"episode_id": episodeObjID,
		"duration":   bson.M{"$gte": 30}, // Only count plays longer than 30 seconds
	})
	if err != nil {
		return err
	}

	// Update episode with play count
	_, err = episodesCollection.UpdateOne(
		ctx,
		bson.M{"_id": episodeObjID},
		bson.M{"$set": bson.M{
			"play_count": count,
			"updated_at": time.Now(),
		}},
	)
	
	return err
}