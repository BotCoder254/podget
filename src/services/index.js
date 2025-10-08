import { apiClient, searchApi } from './api';

// Re-export the search API for easy access
export { searchApi };

// Auth service
export const authService = {
  // Register new user
  async register(userData) {
    const response = await apiClient.post('/auth/register', userData);
    if (response.accessToken) {
      apiClient.setAuthToken(response.accessToken);
    }
    return response;
  },

  // Login user
  async login(credentials) {
    const response = await apiClient.post('/auth/login', credentials);
    if (response.accessToken) {
      apiClient.setAuthToken(response.accessToken);
    }
    return response;
  },

  // Refresh token
  async refreshToken() {
    const response = await apiClient.post('/auth/refresh');
    if (response.accessToken) {
      apiClient.setAuthToken(response.accessToken);
    }
    return response;
  },

  // Logout
  async logout() {
    await apiClient.post('/auth/logout');
    apiClient.clearAuthToken();
  },

  // Set token
  setToken(token) {
    apiClient.setAuthToken(token);
  },

  // Clear token
  clearToken() {
    apiClient.clearAuthToken();
  }
};

// Podcast service
export const podcastService = {
  // Get featured podcasts (public)
  async getFeaturedPodcasts(params = {}) {
    return apiClient.get('/public/podcasts', { 
      featured: true, 
      limit: 8, 
      ...params 
    });
  },

  // Get podcast by ID
  async getPodcastById(id) {
    return apiClient.get(`/v1/podcasts/${id}`);
  },

  // Get user's podcasts
  async getUserPodcasts() {
    return apiClient.get('/v1/podcasts');
  },

  // Create new podcast
  async createPodcast(podcastData) {
    return apiClient.post('/v1/podcasts', podcastData);
  },

  // Update podcast
  async updatePodcast(id, podcastData) {
    return apiClient.put(`/v1/podcasts/${id}`, podcastData);
  },

  // Delete podcast
  async deletePodcast(id) {
    return apiClient.delete(`/v1/podcasts/${id}`);
  },

  // Upload podcast artwork
  async uploadArtwork(podcastId, file) {
    const formData = new FormData();
    formData.append('artwork', file);
    return apiClient.upload(`/v1/podcasts/${podcastId}/artwork`, formData);
  }
};

// Episode service
export const episodeService = {
  // Get episodes for a podcast
  async getPodcastEpisodes(podcastId, params = {}) {
    return apiClient.get(`/v1/podcasts/${podcastId}/episodes`, params);
  },

  // Get episode by ID
  async getEpisodeById(podcastId, episodeId) {
    return apiClient.get(`/v1/podcasts/${podcastId}/episodes/${episodeId}`);
  },

  // Create new episode
  async createEpisode(podcastId, episodeData) {
    return apiClient.post(`/v1/podcasts/${podcastId}/episodes`, episodeData);
  },

  // Update episode
  async updateEpisode(podcastId, episodeId, episodeData) {
    return apiClient.put(`/v1/podcasts/${podcastId}/episodes/${episodeId}`, episodeData);
  },

  // Delete episode
  async deleteEpisode(podcastId, episodeId) {
    return apiClient.delete(`/v1/podcasts/${podcastId}/episodes/${episodeId}`);
  },

  // Upload episode audio
  async uploadAudio(podcastId, episodeId, file) {
    const formData = new FormData();
    formData.append('audio', file);
    return apiClient.upload(`/v1/podcasts/${podcastId}/episodes/${episodeId}/audio`, formData);
  }
};

// Search service
export const searchService = {
  // Search podcasts
  async searchPodcasts(query, params = {}) {
    return apiClient.get('/public/search/podcasts', { q: query, ...params });
  },

  // Search episodes
  async searchEpisodes(query, params = {}) {
    return apiClient.get('/public/search/episodes', { q: query, ...params });
  }
};

// Export subscription API from api.js
export { subscriptionApi } from './api';