import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider } from './context/AuthContext';
import { AudioProvider } from './context/AudioContext';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import PersistentPlayer from './components/ui/PersistentPlayer';
import LandingPage from './pages/LandingPage';
import HomePage from './pages/HomePage';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import PodcastsList from './pages/PodcastsList';
import CreatePodcast from './pages/CreatePodcast';
import EpisodeComposer from './pages/EpisodeComposer';
import EpisodesList from './pages/EpisodesList';
import EpisodePlayer from './pages/EpisodePlayer';
import Library from './pages/Library';
import DiscoverPage from './pages/DiscoverPage';
import SearchPage from './pages/SearchPage';
import PodcastAnalytics from './pages/PodcastAnalytics';
import EpisodeAnalytics from './pages/EpisodeAnalytics';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AudioProvider>
            <Router>
              <div className="App">
              <Routes>
              {/* Public Routes */}
              <Route path="/landing" element={
                <Layout>
                  <LandingPage />
                </Layout>
              } />
              
              <Route path="/" element={
                <Layout>
                  <HomePage />
                </Layout>
              } />
              
              <Route path="/auth" element={<AuthPage />} />
              
              {/* Protected Routes */}
                            {/* Protected Routes */}
              <Route path="/dashboard" element={
                <ProtectedRoute>
                  <Layout>
                    <Dashboard />
                  </Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/discover" element={
                <Layout>
                  <DiscoverPage />
                </Layout>
              } />
              
              <Route path="/search" element={
                <Layout>
                  <SearchPage />
                </Layout>
              } />
              
              <Route path="/library" element={
                <ProtectedRoute>
                  <Layout>
                    <Library />
                  </Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/podcasts" element={
                <ProtectedRoute>
                  <Layout>
                    <PodcastsList />
                  </Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/podcasts/create" element={
                <ProtectedRoute>
                  <Layout>
                    <CreatePodcast />
                  </Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/podcasts/:podcastId/episodes" element={
                <ProtectedRoute>
                  <Layout>
                    <EpisodesList />
                  </Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/podcasts/:podcastId/episodes/create" element={
                <ProtectedRoute>
                  <Layout>
                    <EpisodeComposer />
                  </Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/create" element={
                <ProtectedRoute>
                  <Layout>
                    <CreatePodcast />
                  </Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/help" element={
                <Layout>
                  <div className="p-8">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                      Help & Support
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-4">
                      Get help with your podcast creation and management.
                    </p>
                  </div>
                </Layout>
              } />

              {/* Episode Player Route */}
              <Route path="/episodes/:episodeId" element={
                <Layout>
                  <EpisodePlayer />
                </Layout>
              } />
              
              {/* Analytics Routes */}
              <Route path="/podcasts/:podcastId/analytics" element={
                <ProtectedRoute>
                  <Layout>
                    <PodcastAnalytics />
                  </Layout>
                </ProtectedRoute>
              } />
              
              <Route path="/episodes/:episodeId/analytics" element={
                <ProtectedRoute>
                  <Layout>
                    <EpisodeAnalytics />
                  </Layout>
                </ProtectedRoute>
              } />
            </Routes>

            {/* Persistent Player - appears on all pages */}
            <PersistentPlayer />

            {/* Toast Notifications */}
            <ToastContainer
              position="top-right"
              autoClose={5000}
              hideProgressBar={false}
              newestOnTop={false}
              closeOnClick
              rtl={false}
              pauseOnFocusLoss
              draggable
              pauseOnHover
              theme="light"
              className="z-50"
            />
              </div>
            </Router>
          </AudioProvider>
        </AuthProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
  }

export default App;
