import React, { useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, TrendingUp, Play } from 'lucide-react';
import { homeService } from '../../../services';
import { useNavigate } from 'react-router-dom';

const TrendingPodcastsWidget = () => {
  const navigate = useNavigate();
  const scrollContainerRef = useRef(null);

  const { data: trendingPodcasts, isLoading, error } = useQuery({
    queryKey: ['trending-podcasts'],
    queryFn: homeService.getTrendingPodcasts,
    staleTime: 15 * 60 * 1000, // 15 minutes
    retry: 2, // Retry failed requests 2 times
  });

  const scroll = (direction) => {
    if (scrollContainerRef.current) {
      const scrollAmount = 300;
      const currentScroll = scrollContainerRef.current.scrollLeft;
      const targetScroll = direction === 'left' 
        ? currentScroll - scrollAmount 
        : currentScroll + scrollAmount;
      
      scrollContainerRef.current.scrollTo({
        left: targetScroll,
        behavior: 'smooth'
      });
    }
  };

  const handlePodcastClick = (podcastId) => {
    navigate(`/podcasts/${podcastId}`);
  };

  const getBadgeColor = (rank) => {
    switch (rank) {
      case 1: return 'bg-yellow-500 text-white';
      case 2: return 'bg-gray-400 text-white';
      case 3: return 'bg-orange-500 text-white';
      default: return 'bg-primary-500 text-white';
    }
  };

  if (error) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Trending Now</h2>
        </div>
        <div className="flex space-x-4 overflow-x-auto pb-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="min-w-[140px] animate-pulse">
              <div className="w-[120px] h-[120px] bg-gray-300 dark:bg-gray-600 rounded-2xl mb-3"></div>
              <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded mb-1"></div>
              <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-2/3"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!trendingPodcasts?.length) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Trending Now</h2>
        </div>
        <div className="text-center py-8">
          <TrendingUp className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">No trending podcasts found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Trending Now</h2>
        
        {/* Desktop scroll controls */}
        <div className="hidden md:flex items-center space-x-2">
          <button
            onClick={() => scroll('left')}
            className="p-2 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
          </button>
          <button
            onClick={() => scroll('right')}
            className="p-2 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-300" />
          </button>
        </div>
      </div>

      {/* Desktop: Horizontal carousel */}
      <div className="hidden md:block">
        <div 
          ref={scrollContainerRef}
          className="flex space-x-6 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {trendingPodcasts.slice(0, 10).map((podcast, index) => (
            <motion.div
              key={podcast.id}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.05 }}
              className="min-w-[140px] cursor-pointer group"
              onClick={() => handlePodcastClick(podcast.id)}
            >
              <div className="relative">
                <img
                  src={podcast.artworkUrl || '/default-podcast.png'}
                  alt={podcast.title}
                  className="w-[120px] h-[120px] rounded-2xl object-cover shadow-lg group-hover:shadow-xl transition-shadow"
                />
                
                {/* Ranking badge */}
                <div className={`absolute -top-2 -left-2 w-8 h-8 rounded-full ${getBadgeColor(index + 1)} flex items-center justify-center text-sm font-bold shadow-lg`}>
                  #{index + 1}
                </div>

                {/* Play overlay on hover */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 rounded-2xl transition-all duration-200 flex items-center justify-center">
                  <Play className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" fill="currentColor" />
                </div>
              </div>
              
              <div className="mt-3 text-center">
                <h3 className="font-medium text-gray-900 dark:text-white text-sm line-clamp-2 mb-1">
                  {podcast.title}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {podcast.episodeCount} episodes
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Mobile: Horizontal scroll with touch */}
      <div className="md:hidden">
        <div className="flex space-x-4 overflow-x-auto pb-4" style={{ scrollSnapType: 'x mandatory' }}>
          {trendingPodcasts.slice(0, 10).map((podcast, index) => (
            <motion.div
              key={podcast.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ scale: 1.02 }}
              className="min-w-[100px] cursor-pointer group"
              style={{ scrollSnapAlign: 'start' }}
              onClick={() => handlePodcastClick(podcast.id)}
            >
              <div className="relative">
                <img
                  src={podcast.artworkUrl || '/default-podcast.png'}
                  alt={podcast.title}
                  className="w-[90px] h-[90px] rounded-xl object-cover shadow-md"
                />
                
                {/* Ranking badge */}
                <div className={`absolute -top-1 -left-1 w-6 h-6 rounded-full ${getBadgeColor(index + 1)} flex items-center justify-center text-xs font-bold shadow`}>
                  {index + 1}
                </div>
              </div>
              
              <div className="mt-2 text-center">
                <h3 className="font-medium text-gray-900 dark:text-white text-xs line-clamp-2">
                  {podcast.title}
                </h3>
              </div>
            </motion.div>
          ))}
        </div>
        
        {/* Pagination dots */}
        <div className="flex justify-center space-x-1 mt-4">
          {[...Array(Math.ceil(trendingPodcasts.length / 5))].map((_, i) => (
            <div key={i} className="w-2 h-2 rounded-full bg-gray-300 dark:bg-gray-600"></div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TrendingPodcastsWidget;