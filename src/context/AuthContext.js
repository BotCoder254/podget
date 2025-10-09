import React, { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for stored auth token on app load
    const initializeAuth = async () => {
      const token = localStorage.getItem('accessToken');
      const storedUser = localStorage.getItem('user');
      
      if (token && storedUser) {
        try {
          const userData = JSON.parse(storedUser);
          // Ensure token is set in the API client
          authService.setToken(token);
          setUser({
            token,
            ...userData
          });
          
          console.log('Auth initialized with token:', token ? token.substring(0, 20) + '...' : 'Missing');
        } catch (error) {
          console.error('Error parsing stored user data:', error);
          logout();
        }
      } else {
        console.log('No stored token or user data found');
      }
      
      setLoading(false);
    };

    // Listen for automatic token refreshes from the API client
    const handleTokenRefresh = (tokenData) => {
      setUser(prev => ({
        ...prev,
        token: tokenData.accessToken,
        ...tokenData.user
      }));
      console.log('Auth context updated with refreshed token');
    };

    // Import API client and set up listener
    import('../services/api').then(({ apiClient }) => {
      apiClient.onTokenRefresh(handleTokenRefresh);
    });

    initializeAuth();
  }, []);

  const login = async (credentials) => {
    try {
      const response = await authService.login(credentials);
      localStorage.setItem('accessToken', response.accessToken);
      localStorage.setItem('user', JSON.stringify(response.user));
      
      // Ensure token is set in the API client
      authService.setToken(response.accessToken);
      
      setUser({ 
        token: response.accessToken, 
        ...response.user 
      });
      
      console.log('Login successful, token set:', response.accessToken ? 'Present' : 'Missing');
      return response;
    } catch (error) {
      // Re-throw with more specific error handling
      if (error.status === 401) {
        throw new Error('Invalid email or password');
      } else if (error.status === 500) {
        throw new Error('Server error. Please try again later.');
      }
      throw error;
    }
  };

  const register = async (userData) => {
    try {
      const response = await authService.register(userData);
      localStorage.setItem('accessToken', response.accessToken);
      localStorage.setItem('user', JSON.stringify(response.user));
      
      setUser({ 
        token: response.accessToken, 
        ...response.user 
      });
      return response;
    } catch (error) {
      // Re-throw with more specific error handling
      if (error.status === 409) {
        throw new Error('An account with this email already exists');
      } else if (error.status === 400) {
        throw new Error(error.message || 'Invalid registration data');
      } else if (error.status === 500) {
        throw new Error('Server error. Please try again later.');
      }
      throw error;
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      // Continue with logout even if server request fails
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      authService.clearToken();
      setUser(null);
    }
  };

  const refreshToken = async () => {
    try {
      const response = await authService.refreshToken();
      localStorage.setItem('accessToken', response.accessToken);
      localStorage.setItem('user', JSON.stringify(response.user));
      
      setUser(prev => ({
        ...prev,
        token: response.accessToken,
        ...response.user
      }));
      
      return response;
    } catch (error) {
      // If refresh fails, logout user
      logout();
      throw error;
    }
  };

  const value = {
    user,
    login,
    register,
    logout,
    refreshToken,
    loading,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};