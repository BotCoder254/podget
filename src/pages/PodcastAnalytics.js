import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  Users,
  Play,
  Heart,
  MessageSquare,
  TrendingUp,
  Download,
  Share2,
  BarChart3,
  Eye,
  Clock,
  MapPin,
  Smartphone,
  Monitor,
  Headphones,
  Globe,
  Filter,
  ChevronDown,
  ExternalLink
} from 'lucide-react';
import { dashboardApi, podcastApi } from '../services/api';

const PodcastAnalytics = () => {
  const { podcastId } = useParams();
  const navigate = useNavigate();
  const [timeRange, setTimeRange] = useState('30d');
  const [view, setView] = useState('overview');

  // Fetch podcast data
  const { data: podcast, isLoading: podcastLoading } = useQuery({
    queryKey: ['podcast', podcastId],
    queryFn: () => podcastApi.getPodcast(podcastId)
  });

  // Fetch analytics data
  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['podcastAnalytics', podcastId, timeRange],
    queryFn: () => dashboardApi.getSummary(), // We'll extend this for podcast-specific analytics
    enabled: !!podcastId
  });

  const isLoading = podcastLoading || analyticsLoading;

  // Mock analytics data for demonstration
  const mockAnalytics = {
    totalPlays: 12543,
    totalSubscribers: 892,
    totalEpisodes: 24,
    averageRating: 4.7,
    playsTrend: [
      { date: '2024-01-01', plays: 150 },
      { date: '2024-01-02', plays: 180 },
      { date: '2024-01-03', plays: 220 },
      { date: '2024-01-04', plays: 195 },
      { date: '2024-01-05', plays: 240 },
    ],
    topEpisodes: [
      { id: '1', title: 'Getting Started with Podcasting', plays: 1250, duration: '45:32' },
      { id: '2', title: 'Advanced Audio Production', plays: 980, duration: '38:15' },
      { id: '3', title: 'Building Your Audience', plays: 850, duration: '42:18' }
    ],
    demographics: {
      countries: [
        { name: 'United States', percentage: 45 },
        { name: 'Canada', percentage: 20 },
        { name: 'United Kingdom', percentage: 15 },
        { name: 'Australia', percentage: 12 },
        { name: 'Others', percentage: 8 }
      ],
      devices: [
        { name: 'Mobile', percentage: 65 },
        { name: 'Desktop', percentage: 25 },
        { name: 'Tablet', percentage: 10 }
      ]
    }
  };

  const timeRanges = [
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: '90d', label: 'Last 90 days' },
    { value: '1y', label: 'Last year' }
  ];

  const views = [
    { value: 'overview', label: 'Overview', icon: BarChart3 },
    { value: 'episodes', label: 'Episodes', icon: Play },
    { value: 'audience', label: 'Audience', icon: Users },
    { value: 'engagement', label: 'Engagement', icon: Heart }
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pt-16">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-6"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-32 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
              ))}
            </div>
            <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pt-16">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {podcast?.data?.title} Analytics
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Insights and performance metrics for your podcast
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {timeRanges.map((range) => (
                <option key={range.value} value={range.value}>
                  {range.label}
                </option>
              ))}
            </select>
            <button className="flex items-center space-x-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors">
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex space-x-1 mb-8 bg-white dark:bg-gray-800 rounded-lg p-1 border border-gray-200 dark:border-gray-700">
          {views.map((viewOption) => {
            const IconComponent = viewOption.icon;
            return (
              <button
                key={viewOption.value}
                onClick={() => setView(viewOption.value)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
                  view === viewOption.value
                    ? 'bg-primary-500 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                <IconComponent className="w-4 h-4" />
                <span>{viewOption.label}</span>
              </button>
            );
          })}
        </div>

        {/* Overview Stats Cards */}
        {view === 'overview' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Total Plays</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      {mockAnalytics.totalPlays.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
                    <Play className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                  </div>
                </div>
                <div className="mt-4 flex items-center text-sm">
                  <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
                  <span className="text-green-500">+12%</span>
                  <span className="text-gray-600 dark:text-gray-400 ml-1">from last month</span>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Subscribers</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      {mockAnalytics.totalSubscribers.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
                    <Users className="w-6 h-6 text-green-600 dark:text-green-400" />
                  </div>
                </div>
                <div className="mt-4 flex items-center text-sm">
                  <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
                  <span className="text-green-500">+8%</span>
                  <span className="text-gray-600 dark:text-gray-400 ml-1">from last month</span>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Episodes</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      {mockAnalytics.totalEpisodes}
                    </p>
                  </div>
                  <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg">
                    <Headphones className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                  </div>
                </div>
                <div className="mt-4 flex items-center text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Last published 2 days ago</span>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Average Rating</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      {mockAnalytics.averageRating}
                    </p>
                  </div>
                  <div className="p-3 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
                    <Heart className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
                  </div>
                </div>
                <div className="mt-4 flex items-center text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Based on 124 reviews</span>
                </div>
              </div>
            </div>

            {/* Top Episodes */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Top Performing Episodes
              </h3>
              <div className="space-y-4">
                {mockAnalytics.topEpisodes.map((episode, index) => (
                  <div key={episode.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex items-center space-x-4">
                      <span className="text-sm font-medium text-gray-500 dark:text-gray-400 w-6">
                        #{index + 1}
                      </span>
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-gray-100">
                          {episode.title}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Duration: {episode.duration}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900 dark:text-gray-100">
                        {episode.plays.toLocaleString()} plays
                      </p>
                      <button className="text-sm text-primary-600 dark:text-primary-400 hover:underline">
                        View Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* Audience Demographics */}
        {view === 'audience' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-8"
          >
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Geographic Distribution
              </h3>
              <div className="space-y-3">
                {mockAnalytics.demographics.countries.map((country) => (
                  <div key={country.name} className="flex items-center justify-between">
                    <span className="text-gray-700 dark:text-gray-300">{country.name}</span>
                    <div className="flex items-center space-x-3">
                      <div className="w-24 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                        <div
                          className="bg-primary-500 h-2 rounded-full"
                          style={{ width: `${country.percentage}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        {country.percentage}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Device Usage
              </h3>
              <div className="space-y-3">
                {mockAnalytics.demographics.devices.map((device) => (
                  <div key={device.name} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {device.name === 'Mobile' && <Smartphone className="w-5 h-5 text-gray-600 dark:text-gray-400" />}
                      {device.name === 'Desktop' && <Monitor className="w-5 h-5 text-gray-600 dark:text-gray-400" />}
                      {device.name === 'Tablet' && <Globe className="w-5 h-5 text-gray-600 dark:text-gray-400" />}
                      <span className="text-gray-700 dark:text-gray-300">{device.name}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-24 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                        <div
                          className="bg-primary-500 h-2 rounded-full"
                          style={{ width: `${device.percentage}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                        {device.percentage}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default PodcastAnalytics;