import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { MessageCircle, Star, ArrowRight, MessageSquare } from 'lucide-react';
import { homeService } from '../../../services';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';

const FeedbackHighlightsWidget = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const { data: recentFeedback, isLoading, error } = useQuery({
    queryKey: ['recent-feedback'],
    queryFn: homeService.getRecentFeedback,
    enabled: isAuthenticated, // Only run when user is authenticated
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const renderStars = (rating) => {
    return [...Array(5)].map((_, i) => (
      <Star
        key={i}
        className={`w-3 h-3 ${
          i < rating
            ? 'text-yellow-400 fill-current'
            : 'text-gray-300 dark:text-gray-600'
        }`}
      />
    ));
  };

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

  const handleViewDashboard = () => {
    navigate('/dashboard?tab=feedback');
  };

  const handleFeedbackClick = (episodeId) => {
    navigate(`/episodes/${episodeId}/analytics?tab=feedback`);
  };

  if (error) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Feedback Highlights</h2>
        </div>
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="flex items-start space-x-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-700">
                <div className="flex-1">
                  <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded mb-2"></div>
                  <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-1/2"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!recentFeedback?.length) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Feedback Highlights</h2>
        </div>
        <div className="text-center py-8">
          <MessageCircle className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400 mb-2">No feedback yet</p>
          <p className="text-sm text-gray-400 dark:text-gray-500">
            Feedback from listeners will appear here
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Feedback Highlights</h2>
        <button
          onClick={handleViewDashboard}
          className="flex items-center space-x-1 text-primary-500 hover:text-primary-600 transition-colors text-sm font-medium"
        >
          <span>View All</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Desktop: Table layout */}
      <div className="hidden md:block">
        <div className="bg-gray-50 dark:bg-gray-700 rounded-lg overflow-hidden">
          <div className="divide-y divide-gray-200 dark:divide-gray-600">
            {recentFeedback.slice(0, 5).map((feedback, index) => (
              <motion.div
                key={feedback.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`p-4 hover:bg-white dark:hover:bg-gray-600 transition-colors cursor-pointer ${
                  index % 2 === 0 ? 'bg-white dark:bg-gray-800' : 'bg-gray-50 dark:bg-gray-700'
                }`}
                onClick={() => handleFeedbackClick(feedback.episodeId)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="font-medium text-gray-900 dark:text-white truncate text-sm">
                        {feedback.episodeTitle}
                      </h3>
                      <div className="flex items-center space-x-1">
                        {renderStars(feedback.rating)}
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2 mb-2">
                      "{feedback.comment}"
                    </p>
                    <div className="flex items-center space-x-3 text-xs text-gray-400 dark:text-gray-500">
                      <span>By {feedback.userName || 'Anonymous'}</span>
                      <span>•</span>
                      <span>{formatDate(feedback.createdAt)}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile: Card layout */}
      <div className="md:hidden space-y-3">
        {recentFeedback.slice(0, 3).map((feedback, index) => (
          <motion.div
            key={feedback.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            onClick={() => handleFeedbackClick(feedback.episodeId)}
          >
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-medium text-gray-900 dark:text-white text-sm line-clamp-1">
                {feedback.episodeTitle}
              </h3>
              <div className="flex items-center space-x-1 ml-2">
                {renderStars(feedback.rating)}
              </div>
            </div>
            
            <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2 mb-3">
              "{feedback.comment}"
            </p>
            
            <div className="flex items-center justify-between text-xs text-gray-400 dark:text-gray-500">
              <span>By {feedback.userName || 'Anonymous'}</span>
              <span>{formatDate(feedback.createdAt)}</span>
            </div>
          </motion.div>
        ))}

        {recentFeedback.length > 3 && (
          <div className="text-center pt-2">
            <button
              onClick={handleViewDashboard}
              className="text-primary-500 hover:text-primary-600 transition-colors text-sm font-medium"
            >
              View All Feedback
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FeedbackHighlightsWidget;