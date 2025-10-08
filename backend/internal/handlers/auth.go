package handlers

import (
	"net/http"

	"podget-backend/internal/models"
	"podget-backend/internal/services"

	"github.com/gin-gonic/gin"
)

type AuthHandler struct {
	authService *services.AuthService
}

func NewAuthHandler(authService *services.AuthService) *AuthHandler {
	return &AuthHandler{
		authService: authService,
	}
}

// Register handles POST /auth/register
func (h *AuthHandler) Register(c *gin.Context) {
	var req models.RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "Invalid request data",
			"details": err.Error(),
		})
		return
	}

	// Register user
	authResponse, err := h.authService.Register(c.Request.Context(), &req)
	if err != nil {
		status := http.StatusInternalServerError
		if err.Error() == "user with this email already exists" {
			status = http.StatusConflict
		}
		c.JSON(status, gin.H{
			"error": err.Error(),
		})
		return
	}

	// Set refresh token as HTTP-only cookie
	c.SetCookie(
		"refresh_token",           // name
		authResponse.RefreshToken, // value
		7*24*60*60,               // max age in seconds (7 days)
		"/",                      // path
		"",                       // domain (empty for current domain)
		false,                    // secure (set to true in production with HTTPS)
		true,                     // httpOnly
	)

	// Return access token and user info (don't include refresh token in JSON)
	c.JSON(http.StatusCreated, gin.H{
		"accessToken": authResponse.AccessToken,
		"user":        authResponse.User,
	})
}

// Login handles POST /auth/login
func (h *AuthHandler) Login(c *gin.Context) {
	var req models.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":   "Invalid request data",
			"details": err.Error(),
		})
		return
	}

	// Authenticate user
	authResponse, err := h.authService.Login(c.Request.Context(), &req)
	if err != nil {
		status := http.StatusInternalServerError
		if err.Error() == "invalid email or password" {
			status = http.StatusUnauthorized
		}
		c.JSON(status, gin.H{
			"error": err.Error(),
		})
		return
	}

	// Set refresh token as HTTP-only cookie
	c.SetCookie(
		"refresh_token",           // name
		authResponse.RefreshToken, // value
		7*24*60*60,               // max age in seconds (7 days)
		"/",                      // path
		"",                       // domain
		false,                    // secure (set to true in production)
		true,                     // httpOnly
	)

	// Return access token and user info
	c.JSON(http.StatusOK, gin.H{
		"accessToken": authResponse.AccessToken,
		"user":        authResponse.User,
	})
}

// RefreshToken handles POST /auth/refresh
func (h *AuthHandler) RefreshToken(c *gin.Context) {
	// Get refresh token from cookie
	refreshToken, err := c.Cookie("refresh_token")
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{
			"error": "Refresh token not found",
		})
		return
	}

	// Refresh access token
	authResponse, err := h.authService.RefreshAccessToken(c.Request.Context(), refreshToken)
	if err != nil {
		// Clear the invalid refresh token cookie
		c.SetCookie("refresh_token", "", -1, "/", "", false, true)
		
		status := http.StatusInternalServerError
		if err.Error() == "invalid or expired refresh token" {
			status = http.StatusUnauthorized
		}
		c.JSON(status, gin.H{
			"error": err.Error(),
		})
		return
	}

	// Set new refresh token as cookie
	c.SetCookie(
		"refresh_token",           // name
		authResponse.RefreshToken, // value
		7*24*60*60,               // max age in seconds (7 days)
		"/",                      // path
		"",                       // domain
		false,                    // secure
		true,                     // httpOnly
	)

	// Return new access token and user info
	c.JSON(http.StatusOK, gin.H{
		"accessToken": authResponse.AccessToken,
		"user":        authResponse.User,
	})
}

// Logout handles POST /auth/logout
func (h *AuthHandler) Logout(c *gin.Context) {
	// Get refresh token from cookie
	refreshToken, err := c.Cookie("refresh_token")
	if err == nil && refreshToken != "" {
		// Revoke the refresh token
		_ = h.authService.RevokeRefreshToken(c.Request.Context(), refreshToken)
	}

	// Clear the refresh token cookie
	c.SetCookie("refresh_token", "", -1, "/", "", false, true)

	c.JSON(http.StatusOK, gin.H{
		"message": "Logged out successfully",
	})
}