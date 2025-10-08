import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { 
  BarChart2, 
  PlayCircle, 
  Star, 
  Users, 
  MessageCircle,
  Activity,
  MessageSquare,
  Play,
  TrendingUp
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { dashboardApi } from '../services/api';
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

// Metric Card Component
const MetricCard = ({ icon: Icon, title, value, label, color = '#0B76FF', isLoading = false }) => {
  if (isLoading) {
    return (
      <motion.div
        variants={fadeInUp}
        whileHover={{ scale: 1.02 }}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-4 sm:p-6 animate-pulse"
      >
        <div className="flex items-center space-x-3 sm:space-x-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
          <div className="space-y-2 flex-1">
            <div className="h-6 sm:h-8 bg-gray-200 dark:bg-gray-700 rounded w-16 sm:w-20"></div>
            <div className="h-3 sm:h-4 bg-gray-200 dark:bg-gray-700 rounded w-20 sm:w-24"></div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={fadeInUp}
      whileHover={{ scale: 1.02 }}
      className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-4 sm:p-6 cursor-pointer hover:shadow-md dark:hover:border-gray-600 transition-all duration-200"
    >
      <div className="flex items-center space-x-3 sm:space-x-4">
        <div 
          className="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ 
            backgroundColor: `${color}15`,
            border: `1px solid ${color}25`
          }}
        >
          <Icon size={20} className="sm:w-6 sm:h-6" style={{ color }} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white truncate">{value}</div>
          <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">{label}</div>
        </div>
      </div>
    </motion.div>
  );
};

// Chart Card Component
const ChartCard = ({ title, icon: Icon, children, color = '#0B76FF', isLoading = false }) => {
  if (isLoading) {
    return (
      <motion.div
        variants={fadeInUp}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-4 sm:p-6 animate-pulse"
      >
        <div className="flex items-center space-x-3 mb-4 sm:mb-6">
          <div className="w-5 h-5 sm:w-6 sm:h-6 bg-gray-200 dark:bg-gray-700 rounded"></div>
          <div className="h-5 sm:h-6 bg-gray-200 dark:bg-gray-700 rounded w-28 sm:w-32"></div>
        </div>
        <div className="h-64 sm:h-80 bg-gray-200 dark:bg-gray-700 rounded"></div>
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={fadeInUp}
      className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-4 sm:p-6"
    >
      <div className="flex items-center space-x-3 mb-4 sm:mb-6">
        <Icon size={18} className="sm:w-5 sm:h-5 flex-shrink-0" style={{ color }} />
        <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
      </div>
      <div className="h-64 sm:h-80">
        {children}
      </div>
    </motion.div>
  );
};

// Episode Card Component
const EpisodeCard = ({ episode, isLoading = false }) => {
  if (isLoading) {
    return (
      <motion.div
        variants={fadeInUp}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-3 sm:p-4 animate-pulse"
      >
        <div className="flex items-center space-x-3 sm:space-x-4">
          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gray-200 dark:bg-gray-700 rounded-lg flex-shrink-0"></div>
          <div className="flex-1 space-y-2 min-w-0">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
          </div>
          <div className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-full flex-shrink-0"></div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={fadeInUp}
      whileHover={{ scale: 1.01 }}
      className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-3 sm:p-4 cursor-pointer hover:shadow-md dark:hover:border-gray-600 transition-all duration-200"
    >
      <div className="flex items-center space-x-3 sm:space-x-4">
        <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-700 flex-shrink-0">
          {episode.artworkUrl ? (
            <img 
              src={episode.artworkUrl} 
              alt={episode.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#0B76FF] to-[#00B294] flex items-center justify-center">
              <PlayCircle size={16} className="sm:w-6 sm:h-6 text-white" />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base truncate">{episode.title}</h4>
          <div className="flex items-center text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1 space-x-1">
            <TrendingUp size={12} className="flex-shrink-0" />
            <span>{episode.plays_count?.toLocaleString() || 0} plays</span>
          </div>
          <div className="flex items-center mt-1">
            <Star size={12} className="text-yellow-400 mr-1 flex-shrink-0" />
            <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
              {episode.avg_rating?.toFixed(1) || '0.0'}
            </span>
          </div>
        </div>
        <button className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#0B76FF] flex items-center justify-center text-white hover:bg-[#0960E0] transition-colors flex-shrink-0">
          <Play size={12} className="sm:w-4 sm:h-4" />
        </button>
      </div>
    </motion.div>
  );
};

const Dashboard = () => {
  const { user } = useAuth();

  // TanStack Query hooks for data fetching
  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: dashboardApi.getSummary,
    staleTime: 10 * 60 * 1000, // 10 minutes
    refetchOnWindowFocus: true,
  });

  const { data: playsTrend, isLoading: playsTrendLoading } = useQuery({
    queryKey: ['dashboard-plays-trend'],
    queryFn: () => dashboardApi.getPlaysTrend(30),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const { data: feedbackTrend, isLoading: feedbackTrendLoading } = useQuery({
    queryKey: ['dashboard-feedback-trend'],
    queryFn: () => dashboardApi.getFeedbackTrend(30),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const { data: topEpisodes, isLoading: topEpisodesLoading } = useQuery({
    queryKey: ['dashboard-top-episodes'],
    queryFn: () => dashboardApi.getTopEpisodes(5),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 sm:mb-8"
        >
          <div className="flex items-center space-x-3 sm:space-x-4">
            <BarChart2 size={24} className="sm:w-8 sm:h-8 text-gray-900 dark:text-white" />
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Analytics Dashboard</h1>
          </div>
        </motion.div>

        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="space-y-6 sm:space-y-8"
        >
          {/* Key Metrics Section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <MetricCard
              icon={PlayCircle}
              value={summaryLoading ? '...' : summary?.total_plays?.toLocaleString() || '0'}
              label="All-time plays"
              color="#0B76FF"
              isLoading={summaryLoading}
            />
            <MetricCard
              icon={Star}
              value={summaryLoading ? '...' : `${summary?.avg_rating?.toFixed(1) || '0.0'}`}
              label="Avg Feedback Rating"
              color="#0B76FF"
              isLoading={summaryLoading}
            />
            <MetricCard
              icon={Users}
              value={summaryLoading ? '...' : `+${summary?.new_subscribers_30d || 0}`}
              label="Followers last 30 days"
              color="#00B294"
              isLoading={summaryLoading}
            />
            <MetricCard
              icon={MessageCircle}
              value={summaryLoading ? '...' : summary?.feedback_count_30d || '0'}
              label="New feedback"
              color="#00B294"
              isLoading={summaryLoading}
            />
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 sm:gap-8">
            {/* Plays Over Time Chart */}
            <ChartCard
              title="Plays Over Time"
              icon={Activity}
              color="#0B76FF"
              isLoading={playsTrendLoading}
            >
              {!playsTrendLoading && playsTrend && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={playsTrend}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
                    <XAxis 
                      dataKey="day" 
                      tick={{ fill: 'currentColor', fontSize: 11 }}
                      className="text-gray-500 dark:text-gray-400"
                      stroke="currentColor"
                    />
                    <YAxis 
                      tick={{ fill: 'currentColor', fontSize: 11 }}
                      className="text-gray-500 dark:text-gray-400"
                      stroke="currentColor"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgb(255 255 255 / var(--tw-bg-opacity))',
                        border: '1px solid rgb(229 231 235 / var(--tw-border-opacity))',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                        color: 'rgb(17 24 39 / var(--tw-text-opacity))'
                      }}
                      labelStyle={{ color: 'rgb(17 24 39)' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="plays" 
                      stroke="#0B76FF" 
                      strokeWidth={2}
                      dot={{ fill: '#0B76FF', strokeWidth: 2, r: 3 }}
                      activeDot={{ r: 5, fill: '#0B76FF' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            {/* Feedback Volume Chart */}
            <ChartCard
              title="Feedback Volume Over Time"
              icon={MessageSquare}
              color="#00B294"
              isLoading={feedbackTrendLoading}
            >
              {!feedbackTrendLoading && feedbackTrend && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={feedbackTrend}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
                    <XAxis 
                      dataKey="day" 
                      tick={{ fill: 'currentColor', fontSize: 11 }}
                      className="text-gray-500 dark:text-gray-400"
                      stroke="currentColor"
                    />
                    <YAxis 
                      tick={{ fill: 'currentColor', fontSize: 11 }}
                      className="text-gray-500 dark:text-gray-400"
                      stroke="currentColor"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgb(255 255 255 / var(--tw-bg-opacity))',
                        border: '1px solid rgb(229 231 235 / var(--tw-border-opacity))',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                        color: 'rgb(17 24 39 / var(--tw-text-opacity))'
                      }}
                      labelStyle={{ color: 'rgb(17 24 39)' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="count" 
                      stroke="#00B294" 
                      strokeWidth={2}
                      dot={{ fill: '#00B294', strokeWidth: 2, r: 3 }}
                      activeDot={{ r: 5, fill: '#00B294' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          </div>

          {/* Top Episodes Section */}
          <motion.div variants={fadeInUp}>
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white mb-4 sm:mb-6">Top Episodes</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
              {topEpisodesLoading ? (
                // Loading skeleton
                Array.from({ length: 4 }).map((_, i) => (
                  <EpisodeCard key={i} isLoading={true} />
                ))
              ) : (
                // Actual episodes
                topEpisodes?.slice(0, 4).map((episode) => (
                  <EpisodeCard key={episode.id} episode={episode} />
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;