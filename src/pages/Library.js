import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  Bookmark,
  Clock,
  Calendar,
  Play,
  Pause,
  Heart,
  Bell,
  BellOff,
  Filter,
  Grid3X3,
  List,
  Search,
  TrendingUp,
  ChevronDown,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { subscriptionApi, episodeApi } from '../services/api';
import { useAudio } from '../context/AudioContext';

const Library = () => {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [sortBy, setSortBy] = useState('recent'); // 'recent', 'alphabetical', 'episodes'
  const [showLatestOnly, setShowLatestOnly] = useState(false);
  
  // Audio player context
  const { currentEpisode, playerState, actions, PLAYER_STATES } = useAudio();

  // Fetch user subscriptions
  const { data: subscriptions, isLoading, error } = useQuery({
    queryKey: ['user-subscriptions'],
    queryFn: subscriptionApi.getUserSubscriptions,
    retry: 2
  });

  // Fetch latest episodes from subscribed podcasts
  const { data: latestEpisodes, isLoading: episodesLoading } = useQuery({
    queryKey: ['subscriptions-latest-episodes'],
    queryFn: async () => {
      if (!subscriptions?.data?.length) return [];
      
      // Get latest episodes from each subscribed podcast
      const episodePromises = subscriptions.data.slice(0, 10).map(podcast => 
        episodeApi.getPodcastEpisodes(podcast.id, false)
          .then(response => response.data?.[0])
          .catch(() => null)
      );
      
      const episodes = await Promise.all(episodePromises);
      return episodes.filter(Boolean).sort((a, b) => 
        new Date(b.publishedAt) - new Date(a.publishedAt)
      );
    },
    enabled: subscriptions?.data?.length > 0,
    retry: 1
  });

  const handlePlayEpisode = async (episode, podcast) => {
    const isCurrentEpisode = currentEpisode?.id === episode.id;
    const isPlaying = isCurrentEpisode && playerState === PLAYER_STATES.PLAYING;
    
    if (isCurrentEpisode && isPlaying) {
      actions.pause();
    } else if (isCurrentEpisode && !isPlaying) {
      actions.play();
    } else {
      // Load new episode
      await actions.loadEpisode(episode, podcast);
      actions.play();
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const sortedPodcasts = subscriptions?.data ? [...subscriptions.data].sort((a, b) => {
    switch (sortBy) {
      case 'alphabetical':
        return a.title.localeCompare(b.title);
      case 'episodes':
        return (b.episodeCount || 0) - (a.episodeCount || 0);
      case 'recent':
      default:
        return new Date(b.subscribedAt || b.createdAt) - new Date(a.subscribedAt || a.createdAt);
    }
  }) : [];

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-96">
            <div className="text-center">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">Loading your library...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="text-center py-16">
            <div className="w-24 h-24 mx-auto mb-6 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
              <AlertCircle className="w-12 h-12 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
              Unable to load library
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              There was an error loading your subscriptions.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Empty state
  if (!subscriptions?.data || subscriptions.data.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
              My Library
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Your subscribed podcasts and latest episodes
            </p>
          </div>

          {/* Empty state */}
          <div className="text-center py-16">
            <div className="w-24 h-24 mx-auto mb-6 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
              <Bookmark className="w-12 h-12 text-blue-500" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Your library is empty
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-md mx-auto">
              Start building your personal library by following podcasts you love. 
              You'll see all their latest episodes right here.
            </p>
            <button
              onClick={() => navigate('/discover')}
              className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
            >
              Discover Podcasts
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            My Library
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {subscriptions.data.length} subscribed podcast{subscriptions.data.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div className="flex items-center space-x-4">
            {/* View mode toggle */}
            <div className="flex bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-l-lg transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-blue-500 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-r-lg transition-colors ${
                  viewMode === 'list'
                    ? 'bg-blue-500 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            {/* Filter toggle */}
            <button
              onClick={() => setShowLatestOnly(!showLatestOnly)}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
                showLatestOnly
                  ? 'bg-blue-500 text-white'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              <Bell className="w-4 h-4" />
              <span>New episodes only</span>
            </button>
          </div>

          {/* Sort dropdown */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="appearance-none bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 pr-8 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="recent">Recently added</option>
              <option value="alphabetical">A to Z</option>
              <option value="episodes">Most episodes</option>
            </select>
            <ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {/* Podcasts Grid/List */}
        <div className={`
          ${viewMode === 'grid' 
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' 
            : 'space-y-4'
          }
        `}>
          {sortedPodcasts.map((podcast) => (
            <motion.div
              key={podcast.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`
                bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow cursor-pointer
                ${viewMode === 'list' ? 'flex items-center p-4 space-x-4' : 'p-6'}
              `}
              onClick={() => navigate(`/podcasts/${podcast.id}/episodes`)}
            >
              {/* Podcast artwork */}
              <div className={viewMode === 'list' ? 'flex-shrink-0' : 'mb-4'}>
                <img
                  src={podcast.artworkUrl || '/default-podcast.png'}
                  alt={podcast.title}
                  className={`
                    object-cover rounded-lg
                    ${viewMode === 'list' ? 'w-16 h-16' : 'w-full h-48 mx-auto'}
                  `}
                  onError={(e) => {
                    e.target.src = '/default-podcast.png';
                  }}
                />
              </div>

              {/* Podcast info */}
              <div className={viewMode === 'list' ? 'flex-1 min-w-0' : ''}>
                <h3 className={`
                  font-semibold text-gray-900 dark:text-gray-100 mb-2 line-clamp-2
                  ${viewMode === 'list' ? 'text-lg' : 'text-xl'}
                `}>
                  {podcast.title}
                </h3>
                
                {podcast.shortDescription && (
                  <p className={`
                    text-gray-600 dark:text-gray-400 mb-3
                    ${viewMode === 'list' ? 'text-sm line-clamp-2' : 'text-sm line-clamp-3'}
                  `}>
                    {podcast.shortDescription}
                  </p>
                )}

                <div className={`
                  flex items-center justify-between
                  ${viewMode === 'list' ? 'mt-2' : ''}
                `}>
                  <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                    <span>{podcast.episodeCount || 0} episodes</span>
                    {podcast.subscribedAt && (
                      <span>Added {formatDate(podcast.subscribedAt)}</span>
                    )}
                  </div>

                  {viewMode === 'grid' && (
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          // Handle unsubscribe
                        }}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                        title="Unsubscribe"
                      >
                        <Bookmark className="w-4 h-4 fill-current" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {viewMode === 'list' && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      // Handle unsubscribe
                    }}
                    className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                    title="Unsubscribe"
                  >
                    <Bookmark className="w-5 h-5 fill-current" />
                  </button>
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Latest Episodes Section */}
        {!showLatestOnly && subscriptions.data.length > 0 && (
          <div className="mt-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                Latest Episodes
              </h2>
              <button
                onClick={() => setShowLatestOnly(true)}
                className="text-blue-500 hover:text-blue-600 text-sm font-medium transition-colors"
              >
                View all new episodes →
              </button>
            </div>

            {episodesLoading ? (
              <div className="text-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-blue-500 mx-auto mb-2" />
                <p className="text-gray-600 dark:text-gray-400 text-sm">Loading latest episodes...</p>
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <Bell className="w-12 h-12 mx-auto mb-4" />
                  <p>Latest episodes from your subscriptions will appear here</p>
                  <p className="text-sm mt-2">Check back soon for new content!</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Library;