// API base configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

class ApiClient {
  constructor() {
    this.baseURL = API_BASE_URL;
    this.token = null;
    this.refreshCallbacks = []; // Callbacks to notify when token is refreshed
  }

  setAuthToken(token) {
    this.token = token;
  }

  clearAuthToken() {
    this.token = null;
  }

  // Add callback for token refresh events
  onTokenRefresh(callback) {
    this.refreshCallbacks.push(callback);
  }

  // Notify all callbacks when token is refreshed
  notifyTokenRefresh(tokenData) {
    this.refreshCallbacks.forEach(callback => {
      try {
        callback(tokenData);
      } catch (error) {
        console.error('Error in token refresh callback:', error);
      }
    });
  }

  async request(endpoint, options = {}, retryCount = 0) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      credentials: 'include', // Include cookies for refresh token
      ...options,
    };

    // Get token from instance or localStorage if not set
    let token = this.token;
    if (!token) {
      token = localStorage.getItem('accessToken');
    }

    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('Adding auth header to request:', endpoint, 'Token:', token.substring(0, 20) + '...');
    } else if (!token) {
      console.log('No token available for request:', endpoint);
    }

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        // Handle 401 (token expired) - try to refresh token and retry
        if (response.status === 401 && retryCount === 0 && token) {
          console.log('Token expired, attempting refresh...');
          try {
            // Try to refresh token
            const refreshResponse = await fetch(`${this.baseURL}/auth/refresh`, {
              method: 'POST',
              credentials: 'include',
              headers: {
                'Content-Type': 'application/json',
              },
            });

            if (refreshResponse.ok) {
              const refreshData = await refreshResponse.json();
              const newToken = refreshData.accessToken;
              
              // Update token in localStorage and instance
              localStorage.setItem('accessToken', newToken);
              if (refreshData.user) {
                localStorage.setItem('user', JSON.stringify(refreshData.user));
              }
              this.setAuthToken(newToken);

              // Notify callbacks about token refresh
              this.notifyTokenRefresh(refreshData);

              console.log('Token refresh successful, retrying original request...');
              
              // Retry the original request with new token
              return this.request(endpoint, options, retryCount + 1);
            }
          } catch (refreshError) {
            console.error('Token refresh failed:', refreshError);
            // Clear invalid tokens
            localStorage.removeItem('accessToken');
            localStorage.removeItem('user');
            this.clearAuthToken();
          }
        }

        // Try to get error details from response
        let errorData;
        try {
          errorData = await response.json();
        } catch {
          errorData = { error: `HTTP ${response.status}` };
        }

        // Create error with status and details
        const error = new Error(errorData.error || errorData.message || `HTTP ${response.status}`);
        error.status = response.status;
        error.details = errorData.details;
        
        throw error;
      }

      return await response.json();
    } catch (error) {
      throw error;
    }
  }

  // GET request
  get(endpoint, params = {}) {
    const url = new URL(endpoint, this.baseURL);
    Object.keys(params).forEach(key => {
      const value = params[key];
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.append(key, value);
      }
    });
    
    return this.request(url.pathname + url.search);
  }

  // POST request
  post(endpoint, data) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // PUT request
  put(endpoint, data) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // DELETE request
  delete(endpoint) {
    return this.request(endpoint, {
      method: 'DELETE',
    });
  }

  // Upload file
  upload(endpoint, formData) {
    return this.request(endpoint, {
      method: 'POST',
      body: formData,
      headers: {
        // Don't set Content-Type for FormData, let browser set it
      },
    });
  }

  // Public request (without auth header)
  async publicRequest(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      credentials: 'include', // Include cookies for refresh token
      ...options,
    };

    // Don't add authorization header for public requests

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        // Try to get error details from response
        let errorData;
        try {
          errorData = await response.json();
        } catch {
          errorData = { error: `HTTP ${response.status}` };
        }
        
        throw new Error(errorData.error || `Request failed: ${response.status}`);
      }

      // Handle non-JSON responses
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return await response.json();
      } else {
        return await response.text();
      }
    } catch (error) {
      console.error('Public API request failed:', error);
      throw error;
    }
  }

  // Public GET request
  publicGet(endpoint, params = {}) {
    const url = new URL(endpoint, this.baseURL);
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && params[key] !== null) {
        url.searchParams.append(key, params[key]);
      }
    });
    
    return this.publicRequest(url.pathname + url.search, {
      method: 'GET',
    });
  }
}

export const apiClient = new ApiClient();

// Dashboard API methods
export const dashboardApi = {
  // Get dashboard summary metrics
  getSummary: () => apiClient.get('/v1/dashboard/summary'),
  
  // Get plays trend data
  getPlaysTrend: (days = 30) => apiClient.get(`/v1/dashboard/plays-trend?days=${days}`),
  
  // Get feedback trend data  
  getFeedbackTrend: (days = 30) => apiClient.get(`/v1/dashboard/feedback-trend?days=${days}`),
  
  // Get top episodes
  getTopEpisodes: (limit = 5) => apiClient.get(`/v1/dashboard/top-episodes?limit=${limit}`),
};

// Podcast API methods
export const podcastApi = {
  // Get user's podcasts
  getUserPodcasts: () => apiClient.get('/v1/podcasts'),
  
  // Create a new podcast
  createPodcast: (podcastData) => apiClient.post('/v1/podcasts', podcastData),
  
  // Get a specific podcast
  getPodcast: (id) => apiClient.get(`/v1/podcasts/${id}`),
  
  // Update podcast
  updatePodcast: (id, podcastData) => apiClient.put(`/v1/podcasts/${id}`, podcastData),
  
  // Delete podcast
  deletePodcast: (id) => apiClient.delete(`/v1/podcasts/${id}`),
  
  // Get public podcasts (all or featured)
  getPublicPodcasts: (params = {}) => apiClient.get('/public/podcasts', params),
  
  // Get all public podcasts (without featured filter)
  getAllPublicPodcasts: (params = {}) => apiClient.get('/public/podcasts', { ...params, featured: undefined }),
  
  // Search podcasts
  searchPodcasts: (query, params = {}) => apiClient.get('/public/search/podcasts', { q: query, ...params }),
  
  // Get a specific public podcast
  getPublicPodcast: (id) => apiClient.get(`/public/podcasts/${id}`),
};

// Upload API methods
export const uploadApi = {
  // Get presigned URL for upload
  getPresignedUrl: (type, options = {}) => {
    const params = { type, ...options };
    return apiClient.post('/v1/uploads/presign?' + new URLSearchParams(params));
  },
  
  // Upload audio file with progress tracking
  uploadAudio: (file, options = {}) => {
    return new Promise((resolve, reject) => {
      // First get presigned URL
      uploadApi.getPresignedUrl('audio', {
        filename: file.name,
        fileSize: file.size
      })
      .then(response => {
        console.log('Presign response:', response);
        const { uploadUrl, s3Key } = response.data;
        
        if (!uploadUrl || !s3Key) {
          reject(new Error('Invalid presign response: missing uploadUrl or s3Key'));
          return;
        }
        
        // Upload with progress tracking
        const xhr = new XMLHttpRequest();
        
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable && options.onUploadProgress) {
            options.onUploadProgress({
              loaded: e.loaded,
              total: e.total
            });
          }
        });
        
        xhr.addEventListener('load', () => {
          console.log('Upload response status:', xhr.status);
          console.log('Upload response:', xhr.responseText);
          
          if (xhr.status >= 200 && xhr.status < 300) {
            // Parse the response to get any additional info
            try {
              const responseData = JSON.parse(xhr.responseText);
              console.log('Upload successful:', responseData);
            } catch (e) {
              console.log('Upload successful (no JSON response)');
            }
            resolve({ s3Key, url: uploadUrl, uploadedSize: file.size });
          } else {
            reject(new Error(`Upload failed with status ${xhr.status}: ${xhr.responseText}`));
          }
        });
        
        xhr.addEventListener('error', (e) => {
          console.error('Upload error:', e);
          reject(new Error('Upload failed: Network error'));
        });
        
        xhr.addEventListener('timeout', () => {
          reject(new Error('Upload failed: Request timeout'));
        });
        
        xhr.open('PUT', uploadUrl);
        // Set content type (Content-Length is set automatically by browser)
        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
        
        console.log('Starting upload:', {
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
          uploadUrl: uploadUrl
        });
        
        xhr.send(file); // Send raw file for direct upload
      })
      .catch(error => {
        console.error('Presign error:', error);
        reject(error);
      });
    });
  },
  
  // Upload file to presigned URL
  uploadFile: (url, file) => {
    return fetch(url, {
      method: 'PUT',
      body: file,
      headers: {
        'Content-Type': file.type,
      },
    });
  },
};

// Episode API methods  
export const episodeApi = {
  // Create a new episode
  createEpisode: (podcastId, episodeData) => 
    apiClient.post(`/v1/podcasts/${podcastId}/episodes`, episodeData),
  
  // Get episodes for a podcast
  getPodcastEpisodes: (podcastId, includeUnpublished = false) => 
    apiClient.get(`/v1/podcasts/${podcastId}/episodes`, { 
      include_unpublished: includeUnpublished 
    }),
  
  // Get a specific episode
  getEpisode: (episodeId) => apiClient.get(`/v1/episodes/${episodeId}`),
  
  // Update episode
  updateEpisode: (episodeId, episodeData) => 
    apiClient.put(`/v1/episodes/${episodeId}`, episodeData),
  
  // Delete episode
  deleteEpisode: (episodeId) => apiClient.delete(`/v1/episodes/${episodeId}`),
  
  // Publish episode
  publishEpisode: (episodeId) => apiClient.post(`/v1/episodes/${episodeId}/publish`),
  
  // Record play event
  recordPlay: (episodeId, position = 0, duration = 0) => 
    apiClient.post(`/v1/episodes/${episodeId}/play`, {}, { 
      position, 
      duration 
    }),
  
  // Play tracking with detailed heartbeat
  trackPlay: (episodeId, playData) =>
    apiClient.post(`/v1/episodes/${episodeId}/play`, playData),
  
  // Episode feedback
  getEpisodeFeedback: (episodeId) =>
    apiClient.get(`/v1/episodes/${episodeId}/feedback`),
  
  submitFeedback: (episodeId, feedbackData) =>
    apiClient.post(`/v1/episodes/${episodeId}/feedback`, feedbackData),
  
  replyToComment: (commentId, content) =>
    apiClient.post(`/v1/feedback/${commentId}/reply`, { content }),
  
  flagComment: (commentId) =>
    apiClient.post(`/v1/feedback/${commentId}/flag`),
  
  // Episode interactions
  toggleLike: (episodeId) =>
    apiClient.post(`/v1/episodes/${episodeId}/like`),
    
  // Search episodes
  searchEpisodes: (query, params = {}) => 
    apiClient.get('/public/search/episodes', { q: query, ...params }),
  
  // Get all public episodes
  getAllPublicEpisodes: (params = {}) => 
    apiClient.get('/public/episodes', params),
};

// Subscription API
export const subscriptionApi = {
  // Subscribe to a podcast
  subscribe: (podcastId) =>
    apiClient.post(`/v1/podcasts/${podcastId}/subscribe`),
  
  // Unsubscribe from a podcast
  unsubscribe: (podcastId) =>
    apiClient.delete(`/v1/podcasts/${podcastId}/subscribe`),
  
  // Get subscriber counts for multiple podcasts
  getSubscriberCounts: (podcastIds) => {
    const idsParam = Array.isArray(podcastIds) ? podcastIds.join(',') : podcastIds;
    return apiClient.get(`/v1/podcasts/subscriber-counts?ids=${encodeURIComponent(idsParam)}`);
  },
  
  // Get user subscriptions (their library)
  getUserSubscriptions: () =>
    apiClient.get('/v1/users/subscriptions'),
};

// Search API
export const searchApi = {
  // Comprehensive search
  search: (params = {}) => {
    // Filter out undefined, null, and empty string values
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([key, value]) => 
        value !== undefined && value !== null && value !== ''
      )
    );
    return apiClient.get('/v1/search', cleanParams);
  },
  
  // Get search suggestions
  getSuggestions: (query, limit = 5) =>
    apiClient.get(`/v1/search/suggestions?q=${encodeURIComponent(query)}&limit=${limit}`),
  
  // Get available categories
  getCategories: () =>
    apiClient.get('/v1/search/categories'),
  
  // Get available languages  
  getLanguages: () =>
    apiClient.get('/v1/search/languages'),
  
  // Search podcasts only
  searchPodcasts: (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries({ ...params, type: 'podcast' }).filter(([key, value]) => 
        value !== undefined && value !== null && value !== ''
      )
    );
    return apiClient.get('/v1/search', cleanParams);
  },
  
  // Search episodes only
  searchEpisodes: (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries({ ...params, type: 'episode' }).filter(([key, value]) => 
        value !== undefined && value !== null && value !== ''
      )
    );
    return apiClient.get('/v1/search', cleanParams);
  },
};