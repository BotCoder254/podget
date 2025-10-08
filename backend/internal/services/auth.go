package services

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"os"
	"strings"
	"time"

	"podget-backend/internal/database"
	"podget-backend/internal/models"

	"github.com/golang-jwt/jwt/v5"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"golang.org/x/crypto/bcrypt"
)

type AuthService struct {
	db        *database.DB
	jwtSecret []byte
}

type JWTClaims struct {
	UserID   string `json:"sub"`
	TenantID string `json:"tenant_id,omitempty"`
	jwt.RegisteredClaims
}

func NewAuthService(db *database.DB) *AuthService {
	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		secret = "your-super-secret-jwt-key-change-this-in-production"
	}

	return &AuthService{
		db:        db,
		jwtSecret: []byte(secret),
	}
}

// Register creates a new user and optionally a tenant
func (s *AuthService) Register(ctx context.Context, req *models.RegisterRequest) (*models.AuthResponse, error) {
	// Check if user already exists
	var existingUser models.User
	err := s.db.Database.Collection("users").FindOne(ctx, bson.M{"email": req.Email}).Decode(&existingUser)
	if err == nil {
		return nil, errors.New("user with this email already exists")
	}
	if !errors.Is(err, mongo.ErrNoDocuments) {
		return nil, fmt.Errorf("database error: %w", err)
	}

	// Hash password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("failed to hash password: %w", err)
	}

	// Create user
	user := &models.User{
		ID:           primitive.NewObjectID(),
		Email:        req.Email,
		PasswordHash: string(hashedPassword),
		DisplayName:  req.DisplayName,
		CreatedAt:    time.Now(),
		UpdatedAt:    time.Now(),
	}

	// Insert user
	_, err = s.db.Database.Collection("users").InsertOne(ctx, user)
	if err != nil {
		return nil, fmt.Errorf("failed to create user: %w", err)
	}

	// Create tenant if podcast name is provided
	var tenantID *primitive.ObjectID
	if req.InitialPodcastName != "" {
		tenant, err := s.createTenant(ctx, user.ID, req.InitialPodcastName)
		if err != nil {
			// Log error but don't fail registration
			fmt.Printf("Failed to create initial tenant: %v\n", err)
		} else {
			tenantID = &tenant.ID
		}
	}

	// Generate tokens
	accessToken, err := s.generateAccessToken(user.ID.Hex(), tenantID)
	if err != nil {
		return nil, fmt.Errorf("failed to generate access token: %w", err)
	}

	refreshToken, err := s.generateRefreshToken(ctx, user.ID)
	if err != nil {
		return nil, fmt.Errorf("failed to generate refresh token: %w", err)
	}

	return &models.AuthResponse{
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		User: models.UserResponse{
			ID:          user.ID.Hex(),
			Email:       user.Email,
			DisplayName: user.DisplayName,
			AvatarURL:   user.AvatarURL,
		},
	}, nil
}

// Login authenticates a user
func (s *AuthService) Login(ctx context.Context, req *models.LoginRequest) (*models.AuthResponse, error) {
	// Find user
	var user models.User
	err := s.db.Database.Collection("users").FindOne(ctx, bson.M{"email": req.Email}).Decode(&user)
	if errors.Is(err, mongo.ErrNoDocuments) {
		return nil, errors.New("invalid email or password")
	}
	if err != nil {
		return nil, fmt.Errorf("database error: %w", err)
	}

	// Check password
	err = bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password))
	if err != nil {
		return nil, errors.New("invalid email or password")
	}

	// Get user's primary tenant
	var tenant models.Tenant
	var tenantID *primitive.ObjectID
	err = s.db.Database.Collection("tenants").FindOne(ctx, bson.M{"owner_id": user.ID}).Decode(&tenant)
	if err == nil {
		tenantID = &tenant.ID
	}

	// Generate tokens
	accessToken, err := s.generateAccessToken(user.ID.Hex(), tenantID)
	if err != nil {
		return nil, fmt.Errorf("failed to generate access token: %w", err)
	}

	refreshToken, err := s.generateRefreshToken(ctx, user.ID)
	if err != nil {
		return nil, fmt.Errorf("failed to generate refresh token: %w", err)
	}

	return &models.AuthResponse{
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		User: models.UserResponse{
			ID:          user.ID.Hex(),
			Email:       user.Email,
			DisplayName: user.DisplayName,
			AvatarURL:   user.AvatarURL,
		},
	}, nil
}

// RefreshAccessToken generates a new access token using refresh token
func (s *AuthService) RefreshAccessToken(ctx context.Context, refreshTokenString string) (*models.AuthResponse, error) {
	// Hash the refresh token to find it in database
	hasher := sha256.New()
	hasher.Write([]byte(refreshTokenString))
	tokenHash := hex.EncodeToString(hasher.Sum(nil))

	// Find and validate refresh token
	var refreshToken models.RefreshToken
	err := s.db.Database.Collection("refresh_tokens").FindOne(ctx, bson.M{
		"token_hash": tokenHash,
		"expires_at": bson.M{"$gt": time.Now()},
	}).Decode(&refreshToken)
	if errors.Is(err, mongo.ErrNoDocuments) {
		return nil, errors.New("invalid or expired refresh token")
	}
	if err != nil {
		return nil, fmt.Errorf("database error: %w", err)
	}

	// Get user
	var user models.User
	err = s.db.Database.Collection("users").FindOne(ctx, bson.M{"_id": refreshToken.UserID}).Decode(&user)
	if err != nil {
		return nil, fmt.Errorf("user not found: %w", err)
	}

	// Get user's primary tenant
	var tenant models.Tenant
	var tenantID *primitive.ObjectID
	err = s.db.Database.Collection("tenants").FindOne(ctx, bson.M{"owner_id": user.ID}).Decode(&tenant)
	if err == nil {
		tenantID = &tenant.ID
	}

	// Generate new tokens
	accessToken, err := s.generateAccessToken(user.ID.Hex(), tenantID)
	if err != nil {
		return nil, fmt.Errorf("failed to generate access token: %w", err)
	}

	// Rotate refresh token
	newRefreshToken, err := s.generateRefreshToken(ctx, user.ID)
	if err != nil {
		return nil, fmt.Errorf("failed to generate refresh token: %w", err)
	}

	// Delete old refresh token
	_, err = s.db.Database.Collection("refresh_tokens").DeleteOne(ctx, bson.M{"_id": refreshToken.ID})
	if err != nil {
		fmt.Printf("Failed to delete old refresh token: %v\n", err)
	}

	return &models.AuthResponse{
		AccessToken:  accessToken,
		RefreshToken: newRefreshToken,
		User: models.UserResponse{
			ID:          user.ID.Hex(),
			Email:       user.Email,
			DisplayName: user.DisplayName,
			AvatarURL:   user.AvatarURL,
		},
	}, nil
}

// ValidateAccessToken validates and parses a JWT access token
func (s *AuthService) ValidateAccessToken(tokenString string) (*JWTClaims, error) {
	token, err := jwt.ParseWithClaims(tokenString, &JWTClaims{}, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return s.jwtSecret, nil
	})

	if err != nil {
		return nil, err
	}

	if claims, ok := token.Claims.(*JWTClaims); ok && token.Valid {
		return claims, nil
	}

	return nil, errors.New("invalid token")
}

// RevokeRefreshToken revokes a refresh token
func (s *AuthService) RevokeRefreshToken(ctx context.Context, refreshTokenString string) error {
	hasher := sha256.New()
	hasher.Write([]byte(refreshTokenString))
	tokenHash := hex.EncodeToString(hasher.Sum(nil))

	_, err := s.db.Database.Collection("refresh_tokens").DeleteOne(ctx, bson.M{"token_hash": tokenHash})
	return err
}

// Helper methods

func (s *AuthService) generateAccessToken(userID string, tenantID *primitive.ObjectID) (string, error) {
	claims := &JWTClaims{
		UserID: userID,
		RegisteredClaims: jwt.RegisteredClaims{
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(15 * time.Minute)), // 15 minutes
		},
	}

	if tenantID != nil {
		claims.TenantID = tenantID.Hex()
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(s.jwtSecret)
}

func (s *AuthService) generateRefreshToken(ctx context.Context, userID primitive.ObjectID) (string, error) {
	// Generate random token
	bytes := make([]byte, 32)
	_, err := rand.Read(bytes)
	if err != nil {
		return "", err
	}
	token := hex.EncodeToString(bytes)

	// Hash token for storage
	hasher := sha256.New()
	hasher.Write([]byte(token))
	tokenHash := hex.EncodeToString(hasher.Sum(nil))

	// Store in database
	refreshToken := &models.RefreshToken{
		ID:        primitive.NewObjectID(),
		UserID:    userID,
		TokenHash: tokenHash,
		ExpiresAt: time.Now().Add(7 * 24 * time.Hour), // 7 days
		CreatedAt: time.Now(),
	}

	_, err = s.db.Database.Collection("refresh_tokens").InsertOne(ctx, refreshToken)
	if err != nil {
		return "", err
	}

	return token, nil
}

func (s *AuthService) createTenant(ctx context.Context, ownerID primitive.ObjectID, name string) (*models.Tenant, error) {
	// Generate slug from name (simplified)
	slug := generateSlug(name)

	// Check if slug exists
	var existingTenant models.Tenant
	err := s.db.Database.Collection("tenants").FindOne(ctx, bson.M{"slug": slug}).Decode(&existingTenant)
	if err == nil {
		return nil, errors.New("tenant with this name already exists")
	}

	tenant := &models.Tenant{
		ID:        primitive.NewObjectID(),
		Name:      name,
		Slug:      slug,
		OwnerID:   ownerID,
		CreatedAt: time.Now(),
		UpdatedAt: time.Now(),
	}

	_, err = s.db.Database.Collection("tenants").InsertOne(ctx, tenant)
	if err != nil {
		return nil, err
	}

	return tenant, nil
}

// generateSlug generates a URL-friendly slug from a title/name
func generateSlug(name string) string {
	slug := strings.ToLower(name)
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