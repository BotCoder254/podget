import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Plus,
  Podcast,
  Users,
  Calendar,
  MoreVertical,
  BarChart3,
  Edit,
  PlayCircle,
  Globe,
  Lock
} from 'lucide-react';
import { podcastApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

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

// Podcast Card Component
const PodcastCard = ({ podcast, subscriberCount, isLoading = false }) => {
  const [showMenu, setShowMenu] = React.useState(false);
  
  // Close menu when clicking outside
  React.useEffect(() => {
    const handleClickOutside = () => setShowMenu(false);
    if (showMenu) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showMenu]);
  
  if (isLoading) {
    return (
      <motion.div
        variants={fadeInUp}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6 animate-pulse"
      >
        <div className="flex items-start space-x-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-200 dark:bg-gray-700 rounded-xl flex-shrink-0"></div>
          <div className="flex-1 min-w-0 space-y-3">
            <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            <div className="flex space-x-4">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
            </div>
          </div>
          <div className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-full flex-shrink-0"></div>
        </div>
      </motion.div>
    );
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <motion.div
      variants={fadeInUp}
      whileHover={{ scale: 1.01 }}
      className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-4 sm:p-6 cursor-pointer hover:shadow-md dark:hover:border-gray-600 transition-all duration-200 group"
    >
      <div className="flex items-start space-x-4">
        {/* Podcast Artwork */}
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-gray-200 dark:bg-gray-700 flex-shrink-0">
          {podcast.artworkUrl ? (
            <img 
              src={podcast.artworkUrl} 
              alt={podcast.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <Podcast size={24} className="text-white" />
            </div>
          )}
        </div>

        {/* Podcast Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div className="min-w-0 flex-1">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                {podcast.title}
              </h3>
              
              {podcast.shortDescription && (
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                  {podcast.shortDescription}
                </p>
              )}

              <div className="flex items-center space-x-4 mt-3 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                <div className="flex items-center space-x-1">
                  <Users size={14} />
                  <span>{subscriberCount || 0} subscribers</span>
                </div>
                
                <div className="flex items-center space-x-1">
                  <Calendar size={14} />
                  <span>Created {formatDate(podcast.createdAt)}</span>
                </div>

                <div className="flex items-center space-x-1">
                  {podcast.isPublic ? (
                    <>
                      <Globe size={14} className="text-green-500" />
                      <span>Public</span>
                    </>
                  ) : (
                    <>
                      <Lock size={14} />
                      <span>Private</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Action Button */}
            <div className="relative ml-2">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(!showMenu);
                }}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <MoreVertical size={16} className="text-gray-600 dark:text-gray-400" />
              </button>
              
              {/* Quick Actions (show on click) */}
              {showMenu && (
                <div className="absolute right-0 top-10 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-2 w-48 z-10">
                <Link
                  to={`/podcasts/${podcast.id}/episodes`}
                  className="flex items-center space-x-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <PlayCircle size={16} />
                  <span>Manage Episodes</span>
                </Link>
                
                <Link
                  to={`/podcasts/${podcast.id}/analytics`}
                  className="flex items-center space-x-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <BarChart3 size={16} />
                  <span>View Analytics</span>
                </Link>
                
                <Link
                  to={`/podcasts/${podcast.id}/episodes/create`}
                  className="flex items-center space-x-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <Plus size={16} />
                  <span>New Episode</span>
                </Link>
                
                <Link
                  to={`/podcasts/${podcast.id}/edit`}
                  className="flex items-center space-x-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <Edit size={16} />
                  <span>Edit Podcast</span>
                </Link>
                </div>
              )}
            </div>
          </div>

          {/* Episode Stats */}
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {podcast.episodeCount || 0} episodes
            </div>
            
            <div className="flex space-x-2">
              <Link
                to={`/podcasts/${podcast.id}/episodes`}
                className="inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 dark:bg-gray-800 dark:text-gray-400 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <PlayCircle size={12} />
                <span>Episodes</span>
              </Link>
              <Link
                to={`/podcasts/${podcast.id}/episodes/create`}
                className="inline-flex items-center space-x-1 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-400 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
              >
                <Plus size={12} />
                <span>New Episode</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const PodcastsList = () => {
  const { user } = useAuth();

  // Fetch user's podcasts
  const { data: userPodcasts, isLoading: userPodcastsLoading } = useQuery({
    queryKey: ['user-podcasts'],
    queryFn: podcastApi.getUserPodcasts,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Extract podcast IDs for subscriber count query
  const podcastIds = userPodcasts?.data?.map(p => p.id) || [];

  // Fetch subscriber counts for all podcasts
  const { data: subscriberCounts } = useQuery({
    queryKey: ['podcast-subscriber-counts', podcastIds],
    queryFn: () => podcastApi.getSubscriberCounts(podcastIds),
    enabled: podcastIds.length > 0,
    staleTime: 2 * 60 * 1000, // 2 minutes (more frequent updates)
  });

  return (
    <div className="min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 sm:mb-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                My Podcasts
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Manage your podcast channels and create new content
              </p>
            </div>
            
            <Link
              to="/podcasts/create"
              className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors"
            >
              <Plus size={20} />
              <span>Create Podcast</span>
            </Link>
          </div>
        </motion.div>

        {/* Podcasts Grid */}
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="space-y-4 sm:space-y-6"
        >
          {userPodcastsLoading ? (
            // Loading skeletons
            Array.from({ length: 3 }).map((_, i) => (
              <PodcastCard key={i} isLoading={true} />
            ))
          ) : userPodcasts?.data?.length > 0 ? (
            // Actual podcasts
            userPodcasts.data.map((podcast) => (
              <PodcastCard 
                key={podcast.id || podcast._id} 
                podcast={podcast} 
                subscriberCount={subscriberCounts?.data?.[podcast.id] || 0}
              />
            ))
          ) : (
            // Empty state
            <motion.div
              variants={fadeInUp}
              className="text-center py-12 sm:py-16"
            >
              <div className="mx-auto w-16 h-16 sm:w-20 sm:h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6">
                <Podcast size={32} className="text-gray-400" />
              </div>
              
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white mb-2">
                No podcasts yet
              </h3>
              
              <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-sm mx-auto">
                Create your first podcast to start sharing your content with the world
              </p>
              
              <Link
                to="/podcasts/create"
                className="inline-flex items-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors"
              >
                <Plus size={20} />
                <span>Create Your First Podcast</span>
              </Link>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default PodcastsList;