import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Play, Heart, Users, ArrowRight } from 'lucide-react';
import { homeService } from '../../../services';
import { useAudio } from '../../../context/AudioContext';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';

const YourSubscriptionsWidget = () => {
  const { actions } = useAudio();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const { data: subscriptions, isLoading, error } = useQuery({
    queryKey: ['user-subscriptions'],
    queryFn: homeService.getUserSubscriptions,
    enabled: isAuthenticated, // Only run when user is authenticated
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  const handlePlayLatest = async (podcast) => {
    try {
      // Get the latest episode from this podcast
      const latestEpisode = await homeService.getLatestEpisode(podcast.id);
      if (latestEpisode) {
        // Load the episode with proper podcast info
        await actions.loadEpisode(
          {
            id: latestEpisode.id,
            title: latestEpisode.title,
            audioUrl: latestEpisode.audioUrl,
            artworkUrl: latestEpisode.artworkUrl || podcast.artworkUrl,
          },
          {
            title: podcast.title,
            artworkUrl: podcast.artworkUrl,
          },
          0 // Start from beginning
        );
        
        // Start playing
        actions.play();
      }
    } catch (error) {
      console.error('Error playing latest episode:', error);
    }
  };

  const handleViewAll = () => {
    navigate('/library?tab=subscriptions');
  };

  const handlePodcastClick = (podcastId) => {
    navigate(`/podcasts/${podcastId}`);
  };

  if (error) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Your Subscriptions</h2>
        </div>
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gray-300 dark:bg-gray-600 rounded-lg"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded mb-2"></div>
                  <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-1/2"></div>
                </div>
                <div className="w-20 h-8 bg-gray-300 dark:bg-gray-600 rounded"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!subscriptions?.length) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Your Subscriptions</h2>
        </div>
        <div className="text-center py-8">
          <Heart className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400 mb-2">No subscriptions yet</p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mb-4">
            Follow podcasts to see them here
          </p>
          <button
            onClick={() => navigate('/discover')}
            className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors text-sm font-medium"
          >
            Discover Podcasts
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Your Subscriptions</h2>
        {subscriptions.length > 5 && (
          <button
            onClick={handleViewAll}
            className="flex items-center space-x-1 text-primary-500 hover:text-primary-600 transition-colors text-sm font-medium"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Desktop: Vertical list */}
      <div className="hidden sm:block">
        <div className="space-y-4">
          {subscriptions.slice(0, 5).map((podcast, index) => (
            <motion.div
              key={podcast.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="flex items-center space-x-4 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors group cursor-pointer"
              onClick={() => handlePodcastClick(podcast.id)}
            >
              <img
                src={podcast.artworkUrl || '/default-podcast.png'}
                alt={podcast.title}
                className="w-12 h-12 rounded-lg object-cover"
              />
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <h3 className="font-medium text-gray-900 dark:text-white truncate">
                    {podcast.title}
                  </h3>
                  {podcast.newEpisodesCount > 0 && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary-500 text-white">
                      {podcast.newEpisodesCount} new
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {podcast.episodeCount} episodes
                </p>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handlePlayLatest(podcast);
                }}
                className="flex items-center space-x-1 px-3 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors text-sm font-medium opacity-0 group-hover:opacity-100"
              >
                <Play className="w-3 h-3" fill="currentColor" />
                <span className="hidden md:inline">Play Latest</span>
              </button>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Mobile: Horizontal scroll chips */}
      <div className="sm:hidden">
        <div className="flex space-x-3 overflow-x-auto pb-2">
          {subscriptions.slice(0, 8).map((podcast, index) => (
            <motion.div
              key={podcast.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ scale: 1.05 }}
              className="min-w-[80px] cursor-pointer group"
              onClick={() => handlePodcastClick(podcast.id)}
            >
              <div className="relative">
                <img
                  src={podcast.artworkUrl || '/default-podcast.png'}
                  alt={podcast.title}
                  className="w-16 h-16 rounded-lg object-cover shadow-sm"
                />
                {podcast.newEpisodesCount > 0 && (
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-primary-500 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-white">
                      {podcast.newEpisodesCount > 9 ? '9+' : podcast.newEpisodesCount}
                    </span>
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-900 dark:text-white text-center mt-2 line-clamp-2">
                {podcast.title}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Mobile "See More" if there are more subscriptions */}
        {subscriptions.length > 8 && (
          <div className="mt-4 text-center">
            <button
              onClick={handleViewAll}
              className="text-primary-500 hover:text-primary-600 transition-colors text-sm font-medium"
            >
              View All {subscriptions.length} Subscriptions
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default YourSubscriptionsWidget;