import React from 'react';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import ContinueListeningWidget from '../components/ui/widgets/ContinueListeningWidget';
import RecentlyPublishedWidget from '../components/ui/widgets/RecentlyPublishedWidget';
import TrendingPodcastsWidget from '../components/ui/widgets/TrendingPodcastsWidget';
import YourSubscriptionsWidget from '../components/ui/widgets/YourSubscriptionsWidget';
import FeedbackHighlightsWidget from '../components/ui/widgets/FeedbackHighlightsWidget';
import DiscoverByCategoryWidget from '../components/ui/widgets/DiscoverByCategoryWidget';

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

const HomePage = () => {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                {isAuthenticated ? `Welcome back, ${user?.displayName || 'User'}!` : 'Welcome to PODget'}
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                {isAuthenticated ? 'Discover and manage your podcasts' : 'Your podcast discovery starts here'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="px-4 sm:px-6 lg:px-8 py-6 space-y-8"
      >
        {/* Continue Listening - Only for authenticated users */}
        {isAuthenticated && (
          <motion.div variants={fadeInUp}>
            <ContinueListeningWidget />
          </motion.div>
        )}

        {/* Recently Published */}
        <motion.div variants={fadeInUp}>
          <RecentlyPublishedWidget />
        </motion.div>

        {/* Two Column Layout for Desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Trending Podcasts */}
          <motion.div variants={fadeInUp}>
            <TrendingPodcastsWidget />
          </motion.div>

          {/* Your Subscriptions or Discover by Category */}
          <motion.div variants={fadeInUp}>
            {isAuthenticated ? (
              <YourSubscriptionsWidget />
            ) : (
              <DiscoverByCategoryWidget />
            )}
          </motion.div>
        </div>

        {/* Additional Widgets Row */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {/* Feedback Highlights - Only for authenticated users */}
          {isAuthenticated && (
            <motion.div variants={fadeInUp}>
              <FeedbackHighlightsWidget />
            </motion.div>
          )}

          {/* Discover by Category - Always show */}
          <motion.div variants={fadeInUp}>
            <DiscoverByCategoryWidget />
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};

export default HomePage;