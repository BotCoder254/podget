package models

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

// User represents a user in the system
type User struct {
	ID           primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	Email        string             `bson:"email" json:"email"`
	PasswordHash string             `bson:"password_hash" json:"-"`
	DisplayName  string             `bson:"display_name" json:"displayName"`
	AvatarURL    string             `bson:"avatar_url,omitempty" json:"avatarUrl,omitempty"`
	CreatedAt    time.Time          `bson:"created_at" json:"createdAt"`
	UpdatedAt    time.Time          `bson:"updated_at" json:"updatedAt"`
}

// Tenant represents a podcast channel/tenant
type Tenant struct {
	ID          primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	Name        string             `bson:"name" json:"name"`
	Slug        string             `bson:"slug" json:"slug"`
	Description string             `bson:"description,omitempty" json:"description,omitempty"`
	OwnerID     primitive.ObjectID `bson:"owner_id" json:"ownerId"`
	CreatedAt   time.Time          `bson:"created_at" json:"createdAt"`
	UpdatedAt   time.Time          `bson:"updated_at" json:"updatedAt"`
}

// Podcast represents a podcast
type Podcast struct {
	ID               primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	TenantID         primitive.ObjectID `bson:"tenant_id" json:"tenantId"`
	Title            string             `bson:"title" json:"title"`
	Slug             string             `bson:"slug" json:"slug"`
	Description      string             `bson:"description" json:"description"`
	ShortDescription string             `bson:"short_description,omitempty" json:"shortDescription,omitempty"`
	ArtworkURL       string             `bson:"artwork_url,omitempty" json:"artworkUrl,omitempty"`
	Category         string             `bson:"category" json:"category"`
	Language         string             `bson:"language,omitempty" json:"language,omitempty"`
	Website          string             `bson:"website,omitempty" json:"website,omitempty"`
	Featured         bool               `bson:"featured" json:"featured"`
	IsPublic         bool               `bson:"is_public" json:"isPublic"`
	EpisodeCount     int                `bson:"episode_count" json:"episodeCount"`
	CreatedAt        time.Time          `bson:"created_at" json:"createdAt"`
	UpdatedAt        time.Time          `bson:"updated_at" json:"updatedAt"`
}

// Episode represents a podcast episode
type Episode struct {
	ID              primitive.ObjectID  `bson:"_id,omitempty" json:"id"`
	PodcastID       primitive.ObjectID  `bson:"podcast_id" json:"podcastId"`
	Title           string              `bson:"title" json:"title"`
	Slug            string              `bson:"slug" json:"slug"`
	Description     string              `bson:"description" json:"description"`
	ShowNotes       string              `bson:"show_notes,omitempty" json:"showNotes,omitempty"`
	Transcript      string              `bson:"transcript,omitempty" json:"transcript,omitempty"`
	AudioURL        string              `bson:"audio_url,omitempty" json:"audioUrl,omitempty"`
	S3Key           string              `bson:"s3_key,omitempty" json:"s3Key,omitempty"`
	CDNUrl          string              `bson:"cdn_url,omitempty" json:"cdnUrl,omitempty"`
	StreamingUrl    string              `bson:"streaming_url,omitempty" json:"streamingUrl,omitempty"`
	Duration        int                 `bson:"duration,omitempty" json:"duration,omitempty"` // in seconds
	EpisodeNumber   int                 `bson:"episode_number" json:"episodeNumber"`
	Season          int                 `bson:"season,omitempty" json:"season,omitempty"`
	Status          string              `bson:"status" json:"status"` // draft, published, scheduled
	IsPublished     bool                `bson:"is_published" json:"isPublished"`
	ExplicitContent bool                `bson:"explicit_content" json:"explicitContent"`
	PublishedAt     *time.Time          `bson:"published_at,omitempty" json:"publishedAt,omitempty"`
	ScheduledAt     *time.Time          `bson:"scheduled_at,omitempty" json:"scheduledAt,omitempty"`
	Tags            []string            `bson:"tags,omitempty" json:"tags,omitempty"`
	ChapterMarkers  []ChapterMarker     `bson:"chapter_markers,omitempty" json:"chapterMarkers,omitempty"`
	WaveformURL     string              `bson:"waveform_url,omitempty" json:"waveformUrl,omitempty"`
	PlayCount       int64               `bson:"play_count,omitempty" json:"playCount,omitempty"`
	LikeCount       int64               `bson:"like_count,omitempty" json:"likeCount,omitempty"`
	CommentCount    int64               `bson:"comment_count,omitempty" json:"commentCount,omitempty"`
	AverageRating   float64             `bson:"average_rating,omitempty" json:"averageRating,omitempty"`
	UserHasLiked    bool                `bson:"-" json:"userHasLiked,omitempty"` // Runtime field, not stored
	CreatedAt       time.Time           `bson:"created_at" json:"createdAt"`
	UpdatedAt       time.Time           `bson:"updated_at" json:"updatedAt"`
}

// ChapterMarker represents a chapter marker in an episode
type ChapterMarker struct {
	StartTime int    `bson:"startTime" json:"startTime"` // in seconds
	EndTime   int    `bson:"endTime,omitempty" json:"endTime,omitempty"` // in seconds
	Title     string `bson:"title" json:"title"`
}

// RefreshToken represents a refresh token for JWT auth
type RefreshToken struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	UserID    primitive.ObjectID `bson:"user_id" json:"userId"`
	TokenHash string             `bson:"token_hash" json:"-"`
	ExpiresAt time.Time          `bson:"expires_at" json:"expiresAt"`
	CreatedAt time.Time          `bson:"created_at" json:"createdAt"`
}

// DTO structs for API responses

// UserResponse is the user data returned in API responses
type UserResponse struct {
	ID          string `json:"id"`
	Email       string `json:"email"`
	DisplayName string `json:"displayName"`
	AvatarURL   string `json:"avatarUrl,omitempty"`
}

// PodcastSummaryDTO is used for featured podcasts listing
type PodcastSummaryDTO struct {
	ID                     string `json:"id"`
	Slug                   string `json:"slug"`
	Title                  string `json:"title"`
	ArtworkURL             string `json:"artworkUrl,omitempty"`
	ShortDescription       string `json:"shortDescription,omitempty"`
	LatestEpisodePreview   string `json:"latestEpisodePreview,omitempty"`
	EpisodeCount           int    `json:"episodeCount"`
}

// AuthResponse is returned after successful authentication
type AuthResponse struct {
	AccessToken  string       `json:"accessToken"`
	RefreshToken string       `json:"refreshToken,omitempty"`
	User         UserResponse `json:"user"`
}

// RegisterRequest represents registration request payload
type RegisterRequest struct {
	Email               string `json:"email" binding:"required,email"`
	Password            string `json:"password" binding:"required,min=8"`
	DisplayName         string `json:"displayName" binding:"required"`
	InitialPodcastName  string `json:"initialPodcastName,omitempty"`
}

// LoginRequest represents login request payload
type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

// CreatePodcastRequest represents create podcast request
type CreatePodcastRequest struct {
	Title            string `json:"title" binding:"required"`
	Description      string `json:"description" binding:"required"`
	ShortDescription string `json:"shortDescription,omitempty"`
	Category         string `json:"category" binding:"required"`
	Language         string `json:"language,omitempty"`
	Website          string `json:"website,omitempty"`
	ArtworkURL       string `json:"artworkUrl,omitempty"`
	IsPublic         bool   `json:"isPublic"`
	ExplicitContent  bool   `json:"explicitContent"`
}

// CreateEpisodeRequest represents create episode request
type CreateEpisodeRequest struct {
	Title           string          `json:"title" binding:"required"`
	Description     string          `json:"description" binding:"required"`
	ShowNotes       string          `json:"showNotes,omitempty"`
	Transcript      string          `json:"transcript,omitempty"`
	S3Key           string          `json:"s3Key" binding:"required"`
	Duration        int             `json:"duration,omitempty"`
	EpisodeNumber   int             `json:"episodeNumber,omitempty"`
	Season          int             `json:"season,omitempty"`
	Status          string          `json:"status,omitempty"` // draft, published, scheduled
	ExplicitContent bool            `json:"explicitContent"`
	ScheduledAt     *time.Time      `json:"scheduledAt,omitempty"`
	Tags            []string        `json:"tags,omitempty"`
	ChapterMarkers  []ChapterMarker `json:"chapterMarkers,omitempty"`
}

// PresignUploadRequest represents presign upload request
type PresignUploadRequest struct {
	Type     string `json:"type" binding:"required"`
	Filename string `json:"filename,omitempty"`
	FileSize int64  `json:"fileSize,omitempty"`
}

// PresignUploadResponse represents presign upload response
type PresignUploadResponse struct {
	UploadID   string            `json:"uploadId"`
	S3Key      string            `json:"s3Key"`
	UploadURL  string            `json:"uploadUrl"`
	Fields     map[string]string `json:"fields,omitempty"`
	Parts      []UploadPart      `json:"parts,omitempty"`
}

// UploadPart represents a part of multipart upload
type UploadPart struct {
	PartNumber int    `json:"partNumber"`
	UploadURL  string `json:"uploadUrl"`
}

// Dashboard analytics models

// PlayAggregate represents aggregated play data
type PlayAggregate struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	TenantID  primitive.ObjectID `bson:"tenant_id" json:"tenantId"`
	EpisodeID primitive.ObjectID `bson:"episode_id" json:"episodeId"`
	Date      time.Time          `bson:"date" json:"date"`
	Plays     int                `bson:"plays" json:"plays"`
	CreatedAt time.Time          `bson:"created_at" json:"createdAt"`
	UpdatedAt time.Time          `bson:"updated_at" json:"updatedAt"`
}



// Subscription represents user subscriptions (for email lists etc)
type Subscription struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	TenantID  primitive.ObjectID `bson:"tenant_id" json:"tenantId"`
	UserID    primitive.ObjectID `bson:"user_id,omitempty" json:"userId,omitempty"`
	Email     string             `bson:"email,omitempty" json:"email,omitempty"`
	CreatedAt time.Time          `bson:"created_at" json:"createdAt"`
}

// PodcastSubscription represents user podcast follows/subscriptions
type PodcastSubscription struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	UserID    primitive.ObjectID `bson:"user_id" json:"userId"`
	PodcastID primitive.ObjectID `bson:"podcast_id" json:"podcastId"`
	CreatedAt time.Time          `bson:"created_at" json:"createdAt"`
}

// Dashboard DTOs

// DashboardSummary represents summary metrics for dashboard
type DashboardSummary struct {
	TotalPlays         int     `json:"total_plays"`
	AvgRating          float64 `json:"avg_rating"`
	NewSubscribers30d  int     `json:"new_subscribers_30d"`
	FeedbackCount30d   int     `json:"feedback_count_30d"`
}

// TrendData represents daily trend data
type TrendData struct {
	Day   string `json:"day"`
	Plays int    `json:"plays,omitempty"`
	Count int    `json:"count,omitempty"`
}

// TopEpisode represents top performing episode data
type TopEpisode struct {
	ID         string  `json:"id"`
	Title      string  `json:"title"`
	ArtworkURL string  `json:"artworkUrl,omitempty"`
	PlaysCount int     `json:"plays_count"`
	AvgRating  float64 `json:"avg_rating"`
}

// PlayEvent represents a play tracking event
type PlayEvent struct {
	ID          primitive.ObjectID `bson:"_id,omitempty" json:"id,omitempty"`
	EpisodeID   primitive.ObjectID `bson:"episodeId" json:"episodeId"`
	PodcastID   primitive.ObjectID `bson:"podcastId" json:"podcastId"`
	UserID      primitive.ObjectID `bson:"userId,omitempty" json:"userId,omitempty"`
	SessionID   string             `bson:"sessionId" json:"sessionId"`
	EventType   string             `bson:"eventType" json:"eventType"` // start, heartbeat, pause, completed
	Position    float64            `bson:"position" json:"position"`
	Duration    float64            `bson:"duration" json:"duration"`
	Timestamp   time.Time          `bson:"timestamp" json:"timestamp"`
	UserAgent   string             `bson:"userAgent,omitempty" json:"userAgent,omitempty"`
	IPAddress   string             `bson:"ipAddress,omitempty" json:"ipAddress,omitempty"`
	CreatedAt   time.Time          `bson:"createdAt" json:"createdAt"`
}

// PlayEventRequest represents play tracking request
type PlayEventRequest struct {
	EventType string    `json:"eventType" binding:"required"`
	Position  float64   `json:"position"`
	Duration  float64   `json:"duration"`
	SessionID string    `json:"sessionId"`
	Timestamp time.Time `json:"timestamp"`
}

// Feedback represents episode feedback/comment
type Feedback struct {
	ID              primitive.ObjectID   `bson:"_id,omitempty" json:"id,omitempty"`
	EpisodeID       primitive.ObjectID   `bson:"episodeId" json:"episodeId"`
	PodcastID       primitive.ObjectID   `bson:"podcastId" json:"podcastId"`
	UserID          primitive.ObjectID   `bson:"userId,omitempty" json:"userId,omitempty"`
	UserDisplayName string               `bson:"userDisplayName" json:"userDisplayName"`
	Rating          *int                 `bson:"rating,omitempty" json:"rating,omitempty"`
	Content         string               `bson:"content" json:"content"`
	Tags            []string             `bson:"tags,omitempty" json:"tags,omitempty"`
	ParentID        *primitive.ObjectID  `bson:"parentId,omitempty" json:"parentId,omitempty"`
	Replies         []Feedback           `bson:"replies,omitempty" json:"replies,omitempty"`
	Flagged         bool                 `bson:"flagged" json:"flagged"`
	Approved        bool                 `bson:"approved" json:"approved"`
	CreatedAt       time.Time            `bson:"createdAt" json:"createdAt"`
	UpdatedAt       time.Time            `bson:"updatedAt" json:"updatedAt"`
}

// FeedbackRequest represents feedback submission request
type FeedbackRequest struct {
	Rating  *int     `json:"rating,omitempty"`
	Content string   `json:"content,omitempty"`
	Tags    []string `json:"tags,omitempty"`
}

// FeedbackStats represents aggregated feedback statistics
type FeedbackStats struct {
	TotalComments   int     `json:"totalComments"`
	TotalRatings    int     `json:"totalRatings"`
	AverageRating   float64 `json:"averageRating"`
	RatingBreakdown map[int]int `json:"ratingBreakdown"`
}

// FeedbackResponse represents feedback API response
type FeedbackResponse struct {
	Comments []Feedback    `json:"comments"`
	Stats    FeedbackStats `json:"stats"`
}

// EpisodeLike represents user likes for episodes
type EpisodeLike struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id,omitempty"`
	EpisodeID primitive.ObjectID `bson:"episodeId" json:"episodeId"`
	UserID    primitive.ObjectID `bson:"userId" json:"userId"`
	CreatedAt time.Time          `bson:"createdAt" json:"createdAt"`
}

// CommentReply represents reply to feedback
type CommentReply struct {
	Content string `json:"content" binding:"required"`
}

// SearchRequest represents a search request
type SearchRequest struct {
	Query      string   `form:"q" binding:"required"`
	Type       string   `form:"type,omitempty"` // podcast, episode, all
	Category   string   `form:"category,omitempty"`
	Language   string   `form:"language,omitempty"`
	Explicit   *bool    `form:"explicit,omitempty"`
	SortBy     string   `form:"sort,omitempty"` // relevance, newest, popular, alphabetical
	Limit      int      `form:"limit,omitempty"`
	Skip       int      `form:"skip,omitempty"`
}

// SearchResponse represents search results
type SearchResponse struct {
	Podcasts []PodcastSearchResult `json:"podcasts"`
	Episodes []EpisodeSearchResult `json:"episodes"`
	Total    int                   `json:"total"`
	Query    string                `json:"query"`
}

// PodcastSearchResult represents a podcast in search results
type PodcastSearchResult struct {
	ID               string  `json:"id"`
	Title            string  `json:"title"`
	Slug             string  `json:"slug"`
	Description      string  `json:"description"`
	ShortDescription string  `json:"shortDescription"`
	ArtworkURL       string  `json:"artworkUrl"`
	Category         string  `json:"category"`
	Language         string  `json:"language"`
	EpisodeCount     int     `json:"episodeCount"`
	Score            float64 `json:"score"`
	CreatedAt        string  `json:"createdAt"`
}

// EpisodeSearchResult represents an episode in search results
type EpisodeSearchResult struct {
	ID           string  `json:"id"`
	Title        string  `json:"title"`
	Slug         string  `json:"slug"`
	Description  string  `json:"description"`
	PodcastID    string  `json:"podcastId"`
	PodcastTitle string  `json:"podcastTitle"`
	Duration     int     `json:"duration"`
	PublishedAt  string  `json:"publishedAt"`
	Score        float64 `json:"score"`
}

// Home page widget models

// ContinueListeningEpisode represents an episode in continue listening widget
type ContinueListeningEpisode struct {
	ID               string  `json:"id"`
	Title            string  `json:"title"`
	PodcastTitle     string  `json:"podcastTitle"`
	PodcastID        string  `json:"podcastId"`
	ArtworkUrl       string  `json:"artworkUrl"`
	PodcastArtwork   string  `json:"podcastArtwork"`
	AudioUrl         string  `json:"audioUrl"`
	LastPosition     float64 `json:"lastPosition"`
	Duration         float64 `json:"duration"`
	UpdatedAt        string  `json:"updatedAt"`
}

// RecentEpisode represents an episode in recently published widget
type RecentEpisode struct {
	ID               string `json:"id"`
	Title            string `json:"title"`
	PodcastTitle     string `json:"podcastTitle"`
	PodcastID        string `json:"podcastId"`
	ArtworkUrl       string `json:"artworkUrl"`
	PodcastArtwork   string `json:"podcastArtwork"`
	AudioUrl         string `json:"audioUrl"`
	PublishedAt      string `json:"publishedAt"`
	Duration         int    `json:"duration"`
}

// TrendingPodcast represents a podcast in trending widget
type TrendingPodcast struct {
	ID           string `json:"id"`
	Title        string `json:"title"`
	ArtworkUrl   string `json:"artworkUrl"`
	EpisodeCount int    `json:"episodeCount"`
	PlaysCount   int64  `json:"playsCount"`
}

// UserSubscription represents a user subscription with additional data
type UserSubscription struct {
	ID                string `json:"id"`
	Title             string `json:"title"`
	ArtworkUrl        string `json:"artworkUrl"`
	EpisodeCount      int    `json:"episodeCount"`
	NewEpisodesCount  int    `json:"newEpisodesCount"`
	LastCheckedAt     string `json:"lastCheckedAt"`
}

// RecentFeedback represents recent feedback for feedback highlights widget
type RecentFeedback struct {
	ID           string `json:"id"`
	EpisodeID    string `json:"episodeId"`
	EpisodeTitle string `json:"episodeTitle"`
	Rating       int    `json:"rating"`
	Comment      string `json:"comment"`
	UserName     string `json:"userName"`
	CreatedAt    string `json:"createdAt"`
}

// Category represents a podcast category for discovery
type Category struct {
	Name      string `json:"name"`
	Color     string `json:"color"`
	TextColor string `json:"textColor"`
	Count     int    `json:"count"`
}