package middleware

import (
	"net/http"
	"strings"

	"podget-backend/internal/services"

	"github.com/gin-gonic/gin"
)

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}

// RequireAuth is middleware that requires valid JWT authentication
func RequireAuth(authService *services.AuthService) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Get Authorization header
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.JSON(http.StatusUnauthorized, gin.H{
				"error": "Authorization header required",
			})
			c.Abort()
			return
		}

		// Check if it's a Bearer token
		parts := strings.Split(authHeader, " ")
		if len(parts) != 2 || parts[0] != "Bearer" {
			c.JSON(http.StatusUnauthorized, gin.H{
				"error": "Invalid authorization header format",
			})
			c.Abort()
			return
		}

	// Validate token
	claims, err := authService.ValidateAccessToken(parts[1])
	if err != nil {
		// Log the error for debugging
		println("Token validation failed for token:", parts[1][:min(20, len(parts[1]))]+"...", "Error:", err.Error())
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "Invalid or expired token",
			"details": err.Error(),
		})
		c.Abort()
		return
	}		// Set user info in context
		c.Set("user_id", claims.UserID)
		
		// Only set tenant_id if it's not empty
		if claims.TenantID != "" {
			c.Set("tenant_id", claims.TenantID)
		}

		c.Next()
	}
}

// GetUserID gets the authenticated user ID from context
func GetUserID(c *gin.Context) string {
	userID, exists := c.Get("user_id")
	if !exists {
		return ""
	}
	return userID.(string)
}

// GetTenantID gets the authenticated user's tenant ID from context
func GetTenantID(c *gin.Context) string {
	tenantID, exists := c.Get("tenant_id")
	if !exists {
		return ""
	}
	return tenantID.(string)
}