package handlers

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"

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
	uploadID := c.Param("path")
	if uploadID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "File path is required"})
		return
	}

	// For direct uploads, we expect the raw file in the request body
	if c.Request.ContentLength <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No file content provided"})
		return
	}

	// Determine file extension and directory based on upload ID
	var localPath string
	var s3Key string
	
	if strings.Contains(uploadID, "audio-") {
		// Extract the filename from uploadID (audio-HEXSTRING)
		filename := strings.TrimPrefix(uploadID, "audio-")
		localPath = filepath.Join("uploads", "audio", filename+".mp3")
		s3Key = fmt.Sprintf("uploads/audio/%s.mp3", filename)
	} else if strings.Contains(uploadID, "artwork-") {
		// Extract the filename from uploadID (artwork-HEXSTRING)
		filename := strings.TrimPrefix(uploadID, "artwork-")
		localPath = filepath.Join("uploads", "artwork", filename)
		s3Key = fmt.Sprintf("uploads/artwork/%s", filename)
	} else {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid upload ID format"})
		return
	}

	// Create directory if it doesn't exist
	if err := os.MkdirAll(filepath.Dir(localPath), 0755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create upload directory"})
		return
	}

	// Create the file
	file, err := os.Create(localPath)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create file"})
		return
	}
	defer file.Close()

	// Copy the request body to the file
	totalBytesRead, err := io.Copy(file, c.Request.Body)
	if err != nil {
		// Clean up the file if there was an error
		os.Remove(localPath)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save file"})
		return
	}

	// Basic validation - check if this is an audio upload
	isAudio := strings.Contains(uploadID, "audio-")
	isArtwork := strings.Contains(uploadID, "artwork-")

	if isAudio {
		// Validate minimum size for audio files
		if totalBytesRead < 1000 { // Less than 1KB is probably not a valid audio file
			os.Remove(localPath) // Clean up invalid file
			c.JSON(http.StatusBadRequest, gin.H{"error": "File too small to be a valid audio file"})
			return
		}
	}

	if isArtwork {
		// Validate image content type
		contentType := c.GetHeader("Content-Type")
		if contentType != "" && !strings.HasPrefix(contentType, "image/") {
			os.Remove(localPath) // Clean up invalid file
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid content type for artwork"})
			return
		}
	}

	// Return success with S3 key for database storage
	c.JSON(http.StatusOK, gin.H{
		"message":        "File uploaded successfully",
		"s3Key":          s3Key,
		"path":           uploadID,
		"expectedSize":   c.Request.ContentLength,
		"actualSize":     totalBytesRead,
		"contentType":    c.GetHeader("Content-Type"),
		"uploadComplete": true,
	})
}

// StreamFile handles GET /v1/uploads/stream/*path for range request audio streaming
func (h *UploadHandler) StreamFile(c *gin.Context) {
	path := c.Param("path")
	if path == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "File path is required",
		})
		return
	}

	// Remove leading slash from path
	if path[0] == '/' {
		path = path[1:]
	}

	// Construct file path (same as HandleUpload)
	filePath := filepath.Join("uploads", path)

	// Check if file exists
	if _, err := os.Stat(filePath); os.IsNotExist(err) {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "File not found",
		})
		return
	}

	// Open the file
	file, err := os.Open(filePath)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to open file",
		})
		return
	}
	defer file.Close()

	// Get file info
	fileInfo, err := file.Stat()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to get file info",
		})
		return
	}

	fileSize := fileInfo.Size()

	// Set headers for audio streaming with range request support
	c.Header("Content-Type", "audio/mpeg")
	c.Header("Accept-Ranges", "bytes")
	c.Header("Cache-Control", "public, max-age=3600")

	// Handle range requests for seeking support
	rangeHeader := c.GetHeader("Range")
	if rangeHeader == "" {
		// No range request - serve entire file
		c.Header("Content-Length", fmt.Sprintf("%d", fileSize))
		c.Status(http.StatusOK)
		io.Copy(c.Writer, file)
		return
	}

	// Parse range header (format: "bytes=start-end")
	var start, end int64
	ranges := strings.TrimPrefix(rangeHeader, "bytes=")
	rangeParts := strings.Split(ranges, "-")
	
	if len(rangeParts) != 2 {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "Invalid range header",
		})
		return
	}

	// Parse start
	if rangeParts[0] != "" {
		if parsedStart, err := strconv.ParseInt(rangeParts[0], 10, 64); err == nil {
			start = parsedStart
		}
	}

	// Parse end
	if rangeParts[1] != "" {
		if parsedEnd, err := strconv.ParseInt(rangeParts[1], 10, 64); err == nil {
			end = parsedEnd
		}
	} else {
		end = fileSize - 1
	}

	// Validate range
	if start < 0 || end >= fileSize || start > end {
		c.Header("Content-Range", fmt.Sprintf("bytes */%d", fileSize))
		c.Status(http.StatusRequestedRangeNotSatisfiable)
		return
	}

	// Set range response headers
	contentLength := end - start + 1
	c.Header("Content-Length", fmt.Sprintf("%d", contentLength))
	c.Header("Content-Range", fmt.Sprintf("bytes %d-%d/%d", start, end, fileSize))
	c.Status(http.StatusPartialContent)

	// Seek to start position
	if _, err := file.Seek(start, io.SeekStart); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Failed to seek file",
		})
		return
	}

	// Copy the requested range
	io.CopyN(c.Writer, file, contentLength)
}

// ServeFile handles GET /v1/uploads/file/*path for regular file serving
func (h *UploadHandler) ServeFile(c *gin.Context) {
	path := c.Param("path")
	if path == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "File path is required",
		})
		return
	}

	// Remove leading slash from path
	if path[0] == '/' {
		path = path[1:]
	}

	// Construct file path
	filePath := filepath.Join("uploads", path)

	// Check if file exists
	if _, err := os.Stat(filePath); os.IsNotExist(err) {
		c.JSON(http.StatusNotFound, gin.H{
			"error": "File not found",
		})
		return
	}

	// Set headers for audio files
	c.Header("Content-Type", "audio/mpeg")
	c.Header("Cache-Control", "public, max-age=3600")
	c.Header("Access-Control-Allow-Origin", "*")
	c.Header("Access-Control-Allow-Methods", "GET, OPTIONS")
	c.Header("Access-Control-Allow-Headers", "Range")

	// Serve the file
	c.File(filePath)
}