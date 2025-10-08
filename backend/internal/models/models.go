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
	CreatedAt       time.Time           `bson:"created_at" json:"createdAt"`
	UpdatedAt       time.Time           `bson:"updated_at" json:"updatedAt"`
}

// ChapterMarker represents a chapter marker in an episode
type ChapterMarker struct {
	Timestamp int    `bson:"timestamp" json:"timestamp"` // in seconds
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

// Feedback represents user feedback/ratings
type Feedback struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	TenantID  primitive.ObjectID `bson:"tenant_id" json:"tenantId"`
	EpisodeID primitive.ObjectID `bson:"episode_id" json:"episodeId"`
	UserID    primitive.ObjectID `bson:"user_id,omitempty" json:"userId,omitempty"`
	Rating    float64            `bson:"rating" json:"rating"` // 1-5 scale
	Comment   string             `bson:"comment,omitempty" json:"comment,omitempty"`
	CreatedAt time.Time          `bson:"created_at" json:"createdAt"`
}

// Subscription represents user subscriptions
type Subscription struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	TenantID  primitive.ObjectID `bson:"tenant_id" json:"tenantId"`
	UserID    primitive.ObjectID `bson:"user_id,omitempty" json:"userId,omitempty"`
	Email     string             `bson:"email,omitempty" json:"email,omitempty"`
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