package handlers

import (
	"crypto/rand"
	"encoding/hex"
	"io"
	"net/http"
	"strings"
	"fmt"

	"podget-backend/internal/models"

	"github.com/gin-gonic/gin"
)

type UploadHandler struct{}

func NewUploadHandler() *UploadHandler {
	return &UploadHandler{}
}

// PresignUpload handles POST /v1/uploads/presign
func (h *UploadHandler) PresignUpload(c *gin.Context) {
	uploadType := c.Query("type")
	if uploadType == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Upload type is required"})
		return
	}

	// Validate upload type
	allowedTypes := map[string]bool{
		"artwork": true,
		"audio":   true,
	}

	if !allowedTypes[uploadType] {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid upload type"})
		return
	}

	// Generate a unique S3 key
	randomBytes := make([]byte, 16)
	rand.Read(randomBytes)
	filename := hex.EncodeToString(randomBytes)

	// Create S3 key based on type
	var s3Key string
	var uploadID string
	switch uploadType {
	case "artwork":
		s3Key = fmt.Sprintf("uploads/artwork/%s", filename)
		uploadID = fmt.Sprintf("artwork-%s", filename)
	case "audio":
		s3Key = fmt.Sprintf("uploads/audio/%s.mp3", filename)
		uploadID = fmt.Sprintf("audio-%s", filename)
	default:
		s3Key = fmt.Sprintf("uploads/%s", filename)
		uploadID = fmt.Sprintf("misc-%s", filename)
	}

	// Generate presigned URL (for MVP, using simple URL)
	// In production, this would generate actual S3 presigned URLs
	uploadURL := fmt.Sprintf("http://localhost:8080/v1/uploads/direct/%s", uploadID)

	// Check if this is a large audio file that needs multipart upload
	fileSize := c.Query("fileSize")
	
	response := models.PresignUploadResponse{
		UploadID:  uploadID,
		S3Key:     s3Key,
		UploadURL: uploadURL,
	}

	// For audio files larger than 100MB, provide multipart upload URLs
	if uploadType == "audio" && fileSize != "" {
		// In production, you would calculate actual multipart URLs
		response.Parts = []models.UploadPart{
			{PartNumber: 1, UploadURL: uploadURL + "?part=1"},
			{PartNumber: 2, UploadURL: uploadURL + "?part=2"},
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"data": response,
	})
}

// HandleUpload handles PUT /v1/uploads/direct/*path
func (h *UploadHandler) HandleUpload(c *gin.Context) {
	// Get the file path
	filePath := c.Param("path")
	if filePath == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "File path is required"})
		return
	}

	// For direct uploads, we expect the raw file in the request body
	if c.Request.ContentLength <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No file content provided"})
		return
	}

	// Read the actual content to verify size
	body := c.Request.Body
	defer body.Close()

	// Create a buffer to read the content
	buffer := make([]byte, 1024)
	totalBytesRead := int64(0)
	
	// Read chunks to count actual bytes (in production, you'd stream to S3)
	for {
		n, err := body.Read(buffer)
		totalBytesRead += int64(n)
		
		if err != nil {
			if err == io.EOF {
				break // End of file reached successfully
			}
			c.JSON(http.StatusBadRequest, gin.H{"error": "Failed to read file content"})
			return
		}
	}

	// Basic validation - check if this is an audio upload
	isAudio := strings.Contains(filePath, "audio-")
	isArtwork := strings.Contains(filePath, "artwork-")

	if isAudio {
		// Validate minimum size for audio files
		if totalBytesRead < 1000 { // Less than 1KB is probably not a valid audio file
			c.JSON(http.StatusBadRequest, gin.H{"error": "File too small to be a valid audio file"})
			return
		}
	}

	if isArtwork {
		// Validate image content type
		contentType := c.GetHeader("Content-Type")
		if contentType != "" && !strings.HasPrefix(contentType, "image/") {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid content type for artwork"})
			return
		}
	}

	// In a real implementation, you would:
	// 1. Stream the content to S3 or local storage during the read loop above
	// 2. Validate the file format
	// 3. Generate thumbnails/waveforms
	// 4. Return the final URL

	// For MVP, acknowledge the upload with actual size read
	c.JSON(http.StatusOK, gin.H{
		"message":        "File uploaded successfully",
		"path":           filePath,
		"expectedSize":   c.Request.ContentLength,
		"actualSize":     totalBytesRead,
		"contentType":    c.GetHeader("Content-Type"),
		"uploadComplete": true,
	})
}