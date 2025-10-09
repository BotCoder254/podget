import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Play, Clock } from 'lucide-react';
import { homeService } from '../../../services';
import { useAudio } from '../../../context/AudioContext';
import { useAuth } from '../../../context/AuthContext';

const ContinueListeningWidget = () => {
  const { actions } = useAudio();
  const { isAuthenticated } = useAuth();

  const { data: continueListening, isLoading, error } = useQuery({
    queryKey: ['continue-listening'],
    queryFn: homeService.getContinueListening,
    enabled: isAuthenticated, // Only run when user is authenticated
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const formatProgress = (position, duration) => {
    if (!duration) return '0%';
    return `${Math.round((position / duration) * 100)}%`;
  };

  const formatTime = (seconds) => {
    if (!seconds) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleEpisodePlay = async (episode) => {
    // Load the episode with proper podcast info and continue from last position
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
      episode.lastPosition || 0 // Continue from last position
    );
    
    // Start playing
    actions.play();
  };

  if (error) {
    return null; // Hide widget if there's an error
  }

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-primary-500">Continue Listening</h2>
        </div>
        <div className="flex space-x-4 overflow-x-auto pb-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="min-w-[280px] animate-pulse">
              <div className="flex items-center space-x-3 p-3 rounded-lg bg-gray-100 dark:bg-gray-700">
                <div className="w-16 h-16 bg-gray-300 dark:bg-gray-600 rounded-lg"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded mb-2"></div>
                  <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-2/3 mb-2"></div>
                  <div className="h-2 bg-gray-300 dark:bg-gray-600 rounded"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!continueListening?.length) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-primary-500">Continue Listening</h2>
        </div>
        <div className="text-center py-8">
          <Clock className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">No episodes in progress</p>
          <p className="text-sm text-gray-400 dark:text-gray-500">
            Start listening to episodes and they'll appear here
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-primary-500">Continue Listening</h2>
      </div>

      {/* Desktop: Horizontal scroll */}
      <div className="hidden md:block">
        <div className="flex space-x-4 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600">
          {continueListening.map((episode, index) => (
            <motion.div
              key={episode.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.03 }}
              className="min-w-[280px] cursor-pointer"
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
                    <Play className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" fill="currentColor" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-gray-900 dark:text-white truncate">
                    {episode.title}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                    {episode.podcastTitle}
                  </p>
                  <div className="mt-2">
                    <div className="flex items-center justify-between text-xs text-gray-400 dark:text-gray-500 mb-1">
                      <span>{formatTime(episode.lastPosition || 0)}</span>
                      <span>{formatTime(episode.duration)}</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-1">
                      <div
                        className="bg-primary-500 h-1 rounded-full transition-all duration-300"
                        style={{ width: formatProgress(episode.lastPosition, episode.duration) }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Mobile: Vertical stack */}
      <div className="md:hidden space-y-3">
        {continueListening.slice(0, 3).map((episode, index) => (
          <motion.div
            key={episode.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.01 }}
            className="cursor-pointer"
            onClick={() => handleEpisodePlay(episode)}
          >
            <div className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors group">
              <div className="relative">
                <img
                  src={episode.artworkUrl || episode.podcastArtwork || '/default-podcast.png'}
                  alt={episode.title}
                  className="w-12 h-12 rounded-lg object-cover"
                />
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 rounded-lg transition-all duration-200 flex items-center justify-center">
                  <Play className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" fill="currentColor" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-gray-900 dark:text-white truncate text-sm">
                  {episode.title}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {episode.podcastTitle}
                </p>
                <div className="mt-1">
                  <div className="flex items-center justify-between text-xs text-gray-400 dark:text-gray-500 mb-1">
                    <span>{formatTime(episode.lastPosition || 0)}</span>
                    <span>{formatTime(episode.duration)}</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-1">
                    <div
                      className="bg-primary-500 h-1 rounded-full transition-all duration-300"
                      style={{ width: formatProgress(episode.lastPosition, episode.duration) }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default ContinueListeningWidget;