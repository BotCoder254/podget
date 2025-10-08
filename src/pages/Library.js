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
import FollowButton from '../components/ui/FollowButton';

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

  // Debug subscriptions data
  React.useEffect(() => {
    if (subscriptions?.data) {
      console.log('Subscriptions data:', subscriptions.data);
      subscriptions.data.forEach((podcast, index) => {
        if (!podcast.id) {
          console.warn(`Podcast at index ${index} missing ID:`, podcast);
        }
      });
    }
  }, [subscriptions]);

  // Fetch latest episodes from subscribed podcasts
  const { data: latestEpisodes, isLoading: episodesLoading } = useQuery({
    queryKey: ['subscriptions-latest-episodes'],
    queryFn: async () => {
      if (!subscriptions?.data?.length) return [];
      
      // Get latest episodes from each subscribed podcast
      const episodePromises = subscriptions.data.slice(0, 10).map(async (podcast) => {
        try {
          // Make sure we have a valid podcast ID
          if (!podcast.id) {
            console.warn('Podcast missing ID:', podcast);
            return null;
          }
          
          const response = await episodeApi.getPodcastEpisodes(podcast.id, false);
          const episodes = response.data || response.episodes || [];
          
          // Return the latest episode with podcast info attached
          if (episodes.length > 0) {
            return {
              ...episodes[0],
              podcast: {
                id: podcast.id,
                title: podcast.title,
                artworkUrl: podcast.artworkUrl
              }
            };
          }
          return null;
        } catch (error) {
          console.error(`Failed to fetch episodes for podcast ${podcast.id}:`, error);
          return null;
        }
      });
      
      const episodes = await Promise.all(episodePromises);
      return episodes.filter(Boolean).sort((a, b) => 
        new Date(b.publishedAt || b.createdAt) - new Date(a.publishedAt || a.createdAt)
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

  const handlePodcastClick = (podcast) => {
    if (!podcast.id) {
      console.error('Cannot navigate: Podcast ID is missing', podcast);
      toast.error('Unable to open podcast. Please try again.');
      return;
    }
    navigate(`/podcasts/${podcast.id}/episodes`);
  };

  // Debug log to check subscription data structure
  React.useEffect(() => {
    if (subscriptions?.data) {
      console.log('Subscriptions data:', subscriptions.data);
    }
  }, [subscriptions]);

  const sortedPodcasts = subscriptions?.data ? 
    [...subscriptions.data]
      .filter(podcast => podcast && podcast.id) // Only include podcasts with valid IDs
      .sort((a, b) => {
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
          {sortedPodcasts.map((podcast, index) => (
            <motion.div
              key={podcast.id || `podcast-${index}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`
                bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow cursor-pointer
                ${viewMode === 'list' ? 'flex items-center p-4 space-x-4' : 'p-6'}
              `}
              onClick={() => handlePodcastClick(podcast)}
            >
              {/* Podcast artwork */}
              <div className={viewMode === 'list' ? 'flex-shrink-0' : 'mb-4'}>
                <img
                  src={podcast.artworkUrl || 'https://via.placeholder.com/400x400/f3f4f6/6b7280?text=Podcast'}
                  alt={podcast.title}
                  className={`
                    object-cover rounded-lg bg-gray-100 dark:bg-gray-700
                    ${viewMode === 'list' ? 'w-16 h-16' : 'w-full h-48 mx-auto'}
                  `}
                  onError={(e) => {
                    e.target.src = 'https://via.placeholder.com/400x400/f3f4f6/6b7280?text=Podcast';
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
                      <FollowButton 
                        podcastId={podcast.id}
                        size="sm"
                        variant="icon-only"
                      />
                    </div>
                  )}
                </div>
              </div>

              {viewMode === 'list' && (
                <div className="flex items-center space-x-2">
                  <FollowButton 
                    podcastId={podcast.id}
                    size="md"
                    variant="icon-only"
                  />
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Latest Episodes Section */}
        {!showLatestOnly && subscriptions?.data?.length > 0 && (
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
            ) : latestEpisodes && latestEpisodes.length > 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700">
                {latestEpisodes.slice(0, 5).map((episode) => (
                  <div key={episode.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <div className="flex items-center space-x-4">
                      {/* Episode artwork */}
                      <div className="flex-shrink-0">
                        <img
                          src={episode.podcast?.artworkUrl || 'https://via.placeholder.com/400x400/f3f4f6/6b7280?text=Episode'}
                          alt={episode.title}
                          className="w-12 h-12 rounded-lg object-cover bg-gray-100 dark:bg-gray-700"
                          onError={(e) => {
                            e.target.src = 'https://via.placeholder.com/400x400/f3f4f6/6b7280?text=Episode';
                          }}
                        />
                      </div>

                      {/* Episode info */}
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                          {episode.title}
                        </h4>
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                          {episode.podcast?.title}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                          {formatDate(episode.publishedAt || episode.createdAt)}
                        </p>
                      </div>

                      {/* Play button */}
                      <div className="flex-shrink-0">
                        <button
                          onClick={() => handlePlayEpisode(episode, episode.podcast)}
                          className="p-2 bg-primary-500 hover:bg-primary-600 text-white rounded-full transition-colors"
                        >
                          {currentEpisode?.id === episode.id && playerState === PLAYER_STATES.PLAYING ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <Bell className="w-12 h-12 mx-auto mb-4" />
                  <p>No recent episodes from your subscriptions</p>
                  <p className="text-sm mt-2">Subscribe to more podcasts to see latest episodes here!</p>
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