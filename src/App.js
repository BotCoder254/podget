import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider } from './context/AuthContext';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import PodcastsList from './pages/PodcastsList';
import CreatePodcast from './pages/CreatePodcast';
import EpisodeComposer from './pages/EpisodeComposer';
import EpisodesList from './pages/EpisodesList';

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
          <Router>
            <div className="App">
              <Routes>
              {/* Public Routes */}
              <Route path="/" element={
                <Layout>
                  <LandingPage />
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
                  <div className="p-8">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                      Discover Podcasts
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-4">
                      Explore amazing podcasts from creators around the world.
                    </p>
                  </div>
                </Layout>
              } />
              
              <Route path="/library" element={
                <ProtectedRoute>
                  <Layout>
                    <div className="p-8">
                      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Your Library
                      </h1>
                      <p className="text-gray-600 dark:text-gray-400 mt-4">
                        Manage your podcast subscriptions and favorites.
                      </p>
                    </div>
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
            </Routes>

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
          </AuthProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
  }

export default App;
