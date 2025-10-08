package database

import (
	"context"
	"fmt"
	"os"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
	"go.mongodb.org/mongo-driver/mongo/readpref"
)

type DB struct {
	Client   *mongo.Client
	Database *mongo.Database
}

func Connect() (*DB, error) {
	// Get MongoDB URI from environment variable
	uri := os.Getenv("MONGODB_URI")
	if uri == "" {
		// Default MongoDB Atlas URI - replace <db_password> with actual password
		uri = "mongodb+srv://telvin:soulmind@stream.r9nhpn4.mongodb.net/?retryWrites=true&w=majority&appName=stream"
	}

	// Get database name
	dbName := os.Getenv("MONGODB_DATABASE")
	if dbName == "" {
		dbName = "podget" // Default database name
	}

	// Use the SetServerAPIOptions() method to set the version of the Stable API on the client
	serverAPI := options.ServerAPI(options.ServerAPIVersion1)
	opts := options.Client().ApplyURI(uri).SetServerAPIOptions(serverAPI)

	// Create MongoDB client with context
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	client, err := mongo.Connect(ctx, opts)
	if err != nil {
		return nil, fmt.Errorf("failed to connect to MongoDB: %w", err)
	}

	// Test the connection with primary read preference
	err = client.Ping(ctx, readpref.Primary())
	if err != nil {
		return nil, fmt.Errorf("failed to ping MongoDB: %w", err)
	}

	database := client.Database(dbName)

	// Create indexes
	if err := createIndexes(ctx, database); err != nil {
		return nil, fmt.Errorf("failed to create indexes: %w", err)
	}

	return &DB{
		Client:   client,
		Database: database,
	}, nil
}

func createIndexes(ctx context.Context, db *mongo.Database) error {
	// Users collection indexes
	usersCollection := db.Collection("users")
	_, err := usersCollection.Indexes().CreateOne(ctx, mongo.IndexModel{
		Keys:    bson.D{{"email", 1}},
		Options: options.Index().SetUnique(true),
	})
	if err != nil {
		return fmt.Errorf("failed to create users email index: %w", err)
	}

	// Tenants collection indexes
	tenantsCollection := db.Collection("tenants")
	_, err = tenantsCollection.Indexes().CreateOne(ctx, mongo.IndexModel{
		Keys:    bson.D{{"slug", 1}},
		Options: options.Index().SetUnique(true),
	})
	if err != nil {
		return fmt.Errorf("failed to create tenants slug index: %w", err)
	}

	// Podcasts collection indexes
	podcastsCollection := db.Collection("podcasts")
	_, err = podcastsCollection.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{
			Keys: bson.D{{"tenant_id", 1}},
		},
		{
			Keys: bson.D{{"featured", 1}, {"created_at", -1}},
		},
		{
			Keys:    bson.D{{"slug", 1}, {"tenant_id", 1}},
			Options: options.Index().SetUnique(true),
		},
	})
	if err != nil {
		return fmt.Errorf("failed to create podcasts indexes: %w", err)
	}

	// Episodes collection indexes
	episodesCollection := db.Collection("episodes")
	_, err = episodesCollection.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{
			Keys: bson.D{{"podcast_id", 1}, {"episode_number", -1}},
		},
		{
			Keys:    bson.D{{"podcast_id", 1}, {"slug", 1}},
			Options: options.Index().SetUnique(true),
		},
	})
	if err != nil {
		return fmt.Errorf("failed to create episodes indexes: %w", err)
	}

	// Refresh tokens collection indexes
	refreshTokensCollection := db.Collection("refresh_tokens")
	_, err = refreshTokensCollection.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{
			Keys: bson.D{{"user_id", 1}},
		},
		{
			Keys:    bson.D{{"token_hash", 1}},
			Options: options.Index().SetUnique(true),
		},
		{
			Keys:    bson.D{{"expires_at", 1}},
			Options: options.Index().SetExpireAfterSeconds(0), // TTL index
		},
	})
	if err != nil {
		return fmt.Errorf("failed to create refresh_tokens indexes: %w", err)
	}

	return nil
}

func (db *DB) Close(ctx context.Context) error {
	return db.Client.Disconnect(ctx)
}