import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Play, ArrowRight, Calendar } from 'lucide-react';
import { homeService } from '../../../services';
import { useAudio } from '../../../context/AudioContext';
import { useNavigate } from 'react-router-dom';

const RecentlyPublishedWidget = () => {
  const { actions } = useAudio();
  const navigate = useNavigate();

  const { data: recentEpisodes, isLoading, error } = useQuery({
    queryKey: ['recent-episodes'],
    queryFn: homeService.getRecentlyPublished,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2, // Retry failed requests 2 times
  });

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h ago`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays}d ago`;
    }
  };

  const handleEpisodePlay = async (episode) => {
    // Load the episode with proper podcast info
    await actions.loadEpisode(
      {
        id: episode.id,
        title: episode.title,
        audioUrl: episode.audioUrl,
        artworkUrl: episode.artworkUrl || episode.podcastArtwork,
      },
      {
        title: episode.podcastTitle,
        artworkUrl: episode.podcastArtwork,
      },
      0 // Start from beginning
    );
    
    // Start playing
    actions.play();
  };

  const handleSeeAll = () => {
    navigate('/discover?sort=published_at&order=desc');
  };

  if (error) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Recently Published</h2>
          <div className="w-20 h-5 bg-gray-300 dark:bg-gray-600 rounded animate-pulse"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-gray-100 dark:bg-gray-700 rounded-xl p-4">
                <div className="flex space-x-3">
                  <div className="w-20 h-20 bg-gray-300 dark:bg-gray-600 rounded-lg"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded mb-2"></div>
                    <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-2/3 mb-2"></div>
                    <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-1/2"></div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!recentEpisodes?.length) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Recently Published</h2>
        </div>
        <div className="text-center py-8">
          <Calendar className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">No recent episodes found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Recently Published</h2>
        <button
          onClick={handleSeeAll}
          className="flex items-center space-x-1 text-primary-500 hover:text-primary-600 transition-colors text-sm font-medium"
        >
          <span>See All</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Desktop/Tablet: Grid layout */}
      <div className="hidden sm:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {recentEpisodes.slice(0, 9).map((episode, index) => (
          <motion.div
            key={episode.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            whileHover={{ 
              scale: 1.02,
              borderColor: '#E5F0FF',
              transition: { duration: 0.2 }
            }}
            className="bg-white dark:bg-gray-700 rounded-xl border border-gray-100 dark:border-gray-600 hover:border-blue-200 dark:hover:border-blue-400 transition-all duration-200 cursor-pointer group"
            onClick={() => handleEpisodePlay(episode)}
          >
            <div className="p-4">
              <div className="flex space-x-3">
                <div className="relative">
                  <img
                    src={episode.artworkUrl || episode.podcastArtwork || '/default-podcast.png'}
                    alt={episode.title}
                    className="w-20 h-20 rounded-lg object-cover"
                  />
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 rounded-lg transition-all duration-200 flex items-center justify-center">
                    <Play className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" fill="currentColor" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-gray-900 dark:text-white line-clamp-2 text-sm mb-1">
                    {episode.title}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 truncate mb-2">
                    {episode.podcastTitle}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    {formatDate(episode.publishedAt)}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Mobile: Stack layout */}
      <div className="sm:hidden space-y-3">
        {recentEpisodes.slice(0, 5).map((episode, index) => (
          <motion.div
            key={episode.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            whileHover={{ scale: 1.01 }}
            className="cursor-pointer"
            onClick={() => handleEpisodePlay(episode)}
          >
            <div className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors group">
              <div className="relative">
                <img
                  src={episode.artworkUrl || episode.podcastArtwork || '/default-podcast.png'}
                  alt={episode.title}
                  className="w-16 h-16 rounded-lg object-cover"
                />
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 rounded-lg transition-all duration-200 flex items-center justify-center">
                  <Play className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" fill="currentColor" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-gray-900 dark:text-white line-clamp-2 text-sm mb-1">
                  {episode.title}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                  {episode.podcastTitle}
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  {formatDate(episode.publishedAt)}
                </p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default RecentlyPublishedWidget;