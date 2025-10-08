import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  Search,
  Filter,
  Grid3X3,
  List,
  TrendingUp,
  Clock,
  Play,
  Pause,
  Heart,
  Users,
  Star,
  ChevronDown,
  Loader2,
  Compass,
  Zap,
  Music,
  Headphones,
  BookOpen,
  Mic,
  Radio,
  Globe,
  Calendar
} from 'lucide-react';
import { podcastApi, episodeApi } from '../services/api';
import { useAudio } from '../context/AudioContext';
import FollowButton from '../components/ui/FollowButton';

// Animation variants
const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 }
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1
    }
  }
};

// Categories
const categories = [
  { id: 'all', name: 'All', icon: Globe },
  { id: 'technology', name: 'Technology', icon: Radio },
  { id: 'business', name: 'Business', icon: TrendingUp },
  { id: 'education', name: 'Education', icon: BookOpen },
  { id: 'entertainment', name: 'Entertainment', icon: Music },
  { id: 'news', name: 'News', icon: Mic },
  { id: 'health', name: 'Health', icon: Heart },
  { id: 'sports', name: 'Sports', icon: Zap },
];

// Search filters
const sortOptions = [
  { value: 'relevance', label: 'Most Relevant' },
  { value: 'recent', label: 'Recently Added' },
  { value: 'popular', label: 'Most Popular' },
  { value: 'alphabetical', label: 'A to Z' },
];

// Podcast Card Component
const PodcastCard = ({ podcast, viewMode = 'grid' }) => {
  const navigate = useNavigate();
  
  const handlePodcastClick = () => {
    navigate(`/podcasts/${podcast.id}/episodes`);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  if (viewMode === 'list') {
    return (
      <motion.div
        variants={fadeInUp}
        whileHover={{ scale: 1.01 }}
        className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-all duration-200 cursor-pointer p-4"
        onClick={handlePodcastClick}
      >
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-700 flex-shrink-0">
            {podcast.artworkUrl ? (
              <img
                src={podcast.artworkUrl}
                alt={podcast.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.src = '/default-podcast.png';
                }}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <Headphones className="w-8 h-8 text-white" />
              </div>
            )}
          </div>
          
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-lg mb-1 truncate">
              {podcast.title}
            </h3>
            {podcast.shortDescription && (
              <p className="text-gray-600 dark:text-gray-400 text-sm line-clamp-2 mb-2">
                {podcast.shortDescription}
              </p>
            )}
            <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
              <div className="flex items-center space-x-1">
                <Calendar className="w-4 h-4" />
                <span>{podcast.episodeCount || 0} episodes</span>
              </div>
              {podcast.category && (
                <div className="flex items-center space-x-1">
                  <Music className="w-4 h-4" />
                  <span className="capitalize">{podcast.category}</span>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <FollowButton podcastId={podcast.id} />
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={fadeInUp}
      whileHover={{ scale: 1.02 }}
      className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-all duration-200 cursor-pointer p-6"
      onClick={handlePodcastClick}
    >
      <div className="mb-4">
        <div className="w-full h-48 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-700 mb-4">
          {podcast.artworkUrl ? (
            <img
              src={podcast.artworkUrl}
              alt={podcast.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.src = '/default-podcast.png';
              }}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <Headphones className="w-16 h-16 text-white" />
            </div>
          )}
        </div>
        
        <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-xl mb-2 line-clamp-2">
          {podcast.title}
        </h3>
        
        {podcast.shortDescription && (
          <p className="text-gray-600 dark:text-gray-400 text-sm line-clamp-3 mb-4">
            {podcast.shortDescription}
          </p>
        )}
        
        <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 mb-4">
          <div className="flex items-center space-x-4">
            <span>{podcast.episodeCount || 0} episodes</span>
            {podcast.category && (
              <span className="capitalize">{podcast.category}</span>
            )}
          </div>
        </div>
        
        <FollowButton podcastId={podcast.id} variant="default" />
      </div>
    </motion.div>
  );
};

// Episode Card Component
const EpisodeCard = ({ episode, podcast }) => {
  const { currentEpisode, playerState, actions, PLAYER_STATES } = useAudio();
  
  const isCurrentEpisode = currentEpisode?.id === episode.id;
  const isPlaying = isCurrentEpisode && playerState === PLAYER_STATES.PLAYING;

  const handlePlayEpisode = async (e) => {
    e.stopPropagation();
    
    if (isCurrentEpisode && isPlaying) {
      actions.pause();
    } else if (isCurrentEpisode && !isPlaying) {
      actions.play();
    } else {
      await actions.loadEpisode(episode, podcast);
      actions.play();
    }
  };

  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
  };

  return (
    <motion.div
      variants={fadeInUp}
      whileHover={{ scale: 1.01 }}
      className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-all duration-200 cursor-pointer p-4"
    >
      <div className="flex items-center space-x-4">
        <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-700 flex-shrink-0">
          {podcast?.artworkUrl ? (
            <img
              src={podcast.artworkUrl}
              alt={episode.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <Headphones className="w-8 h-8 text-white" />
            </div>
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-base mb-1 line-clamp-2">
            {episode.title}
          </h4>
          
          {podcast && (
            <p className="text-blue-600 dark:text-blue-400 text-sm mb-1">
              {podcast.title}
            </p>
          )}
          
          <div className="flex items-center space-x-4 text-xs text-gray-500 dark:text-gray-400">
            {episode.duration && (
              <div className="flex items-center space-x-1">
                <Clock className="w-3 h-3" />
                <span>{formatDuration(episode.duration)}</span>
              </div>
            )}
            {episode.publishedAt && (
              <span>{formatDate(episode.publishedAt)}</span>
            )}
          </div>
        </div>
        
        <button
          onClick={handlePlayEpisode}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
            isPlaying 
              ? 'bg-blue-500 text-white' 
              : 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-500 hover:text-white'
          }`}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4" />
          )}
        </button>
      </div>
    </motion.div>
  );
};

// Loading Skeleton Component
const LoadingSkeleton = ({ viewMode = 'grid' }) => {
  const skeletonCount = viewMode === 'grid' ? 8 : 6;
  
  return (
    <div className={`
      ${viewMode === 'grid' 
        ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' 
        : 'space-y-4'
      }
    `}>
      {Array.from({ length: skeletonCount }).map((_, i) => (
        <div
          key={i}
          className={`
            bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 animate-pulse
            ${viewMode === 'grid' ? 'p-6' : 'p-4'}
          `}
        >
          {viewMode === 'grid' ? (
            <>
              <div className="w-full h-48 bg-gray-200 dark:bg-gray-700 rounded-lg mb-4"></div>
              <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-4"></div>
              <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded"></div>
            </>
          ) : (
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
              <div className="flex-1 space-y-2">
                <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded"></div>
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
              </div>
              <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const DiscoverPage = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('popular');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [contentType, setContentType] = useState('podcasts'); // 'podcasts' or 'episodes'
  
  // Debounced search
  const [debouncedQuery, setDebouncedQuery] = useState('');
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 500);
    
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch podcasts
  const { data: podcasts, isLoading: podcastsLoading, error: podcastsError } = useQuery({
    queryKey: ['discover-podcasts', selectedCategory, sortBy, debouncedQuery],
    queryFn: async () => {
      const params = {};
      if (selectedCategory !== 'all') {
        params.category = selectedCategory;
      }
      if (sortBy !== 'relevance') {
        params.sort = sortBy;
      }
      
      if (debouncedQuery.trim()) {
        return await podcastApi.searchPodcasts(debouncedQuery, params);
      } else {
        return await podcastApi.getAllPublicPodcasts(params);
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled: contentType === 'podcasts'
  });

  // Fetch episodes
  const { data: episodes, isLoading: episodesLoading, error: episodesError } = useQuery({
    queryKey: ['discover-episodes', debouncedQuery, sortBy],
    queryFn: async () => {
      const params = {};
      if (sortBy !== 'relevance') {
        params.sort = sortBy;
      }
      
      if (debouncedQuery.trim()) {
        return await episodeApi.searchEpisodes(debouncedQuery, params);
      } else {
        return await episodeApi.getAllPublicEpisodes(params);
      }
    },
    staleTime: 5 * 60 * 1000,
    enabled: contentType === 'episodes'
  });

  const isLoading = contentType === 'podcasts' ? podcastsLoading : episodesLoading;
  const error = contentType === 'podcasts' ? podcastsError : episodesError;
  const results = contentType === 'podcasts' ? podcasts?.data || [] : episodes?.data || [];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center space-x-4 mb-4">
            <Compass className="w-8 h-8 text-blue-500" />
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
              Discover Podcasts
            </h1>
          </div>
          <p className="text-gray-600 dark:text-gray-400 text-lg">
            Explore amazing podcasts from creators around the world
          </p>
        </motion.div>

        {/* Search and Filters */}
        <motion.div
          variants={fadeInUp}
          initial="initial"
          animate="animate"
          className="mb-8"
        >
          {/* Search Bar */}
          <div className="relative mb-6">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search podcasts or episodes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
                }
              }}
              className="w-full pl-12 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Content Type Toggle */}
          <div className="flex items-center space-x-4 mb-6">
            <div className="flex bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-1">
              <button
                onClick={() => setContentType('podcasts')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  contentType === 'podcasts'
                    ? 'bg-blue-500 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                Podcasts
              </button>
              <button
                onClick={() => setContentType('episodes')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  contentType === 'episodes'
                    ? 'bg-blue-500 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                Episodes
              </button>
            </div>
          </div>

          {/* Categories (only for podcasts) */}
          {contentType === 'podcasts' && (
            <div className="mb-6">
              <div className="flex flex-wrap gap-2">
                {categories.map((category) => {
                  const IconComponent = category.icon;
                  return (
                    <button
                      key={category.id}
                      onClick={() => setSelectedCategory(category.id)}
                      className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                        selectedCategory === category.id
                          ? 'bg-blue-500 text-white'
                          : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                      }`}
                    >
                      <IconComponent className="w-4 h-4" />
                      <span>{category.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-4">
              {/* View Mode Toggle (only for podcasts) */}
              {contentType === 'podcasts' && (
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
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="appearance-none bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 pr-8 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </motion.div>

        {/* Results */}
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
        >
          {/* Results Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
              {debouncedQuery ? (
                <>Search results for "{debouncedQuery}"</>
              ) : (
                <>
                  {contentType === 'podcasts' ? (
                    selectedCategory === 'all' ? 'Featured Podcasts' : `${categories.find(c => c.id === selectedCategory)?.name} Podcasts`
                  ) : (
                    'Search Episodes'
                  )}
                </>
              )}
            </h2>
            {!isLoading && results.length > 0 && (
              <span className="text-gray-500 dark:text-gray-400">
                {results.length} {contentType === 'podcasts' ? 'podcasts' : 'episodes'}
              </span>
            )}
          </div>

          {/* Loading State */}
          {isLoading && (
            <LoadingSkeleton viewMode={contentType === 'podcasts' ? viewMode : 'list'} />
          )}

          {/* Error State */}
          {error && (
            <div className="text-center py-16">
              <div className="w-24 h-24 mx-auto mb-6 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <Search className="w-12 h-12 text-red-500" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Search Error
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Unable to search. Please try again later.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Empty State */}
          {!isLoading && !error && results.length === 0 && (
            <div className="text-center py-16">
              <div className="w-24 h-24 mx-auto mb-6 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                <Search className="w-12 h-12 text-blue-500" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                {debouncedQuery ? 'No results found' : (
                  contentType === 'episodes' ? 'Start searching' : 'No podcasts available'
                )}
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                {debouncedQuery 
                  ? `Try different keywords or browse by category`
                  : contentType === 'episodes' 
                    ? 'Enter a search query to find episodes'
                    : 'Check back later for new content'
                }
              </p>
              {debouncedQuery && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                  }}
                  className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
                >
                  Clear Search
                </button>
              )}
            </div>
          )}

          {/* Results Grid/List */}
          {!isLoading && !error && results.length > 0 && (
            <div className={`
              ${contentType === 'podcasts' 
                ? (viewMode === 'grid' 
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' 
                    : 'space-y-4'
                  )
                : 'space-y-4'
              }
            `}>
              {results.map((item) => (
                contentType === 'podcasts' ? (
                  <PodcastCard 
                    key={item.id} 
                    podcast={item} 
                    viewMode={viewMode} 
                  />
                ) : (
                  <EpisodeCard 
                    key={item.id} 
                    episode={item}
                    podcast={item.podcast}
                  />
                )
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default DiscoverPage;