import React from 'react';
import { Play, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFeaturedPodcasts } from '../../hooks/useApi';
import ErrorBoundary from '../ErrorBoundary';

const FeaturedCarousel = () => {
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const { data: podcasts, isLoading, error } = useFeaturedPodcasts();

  // If there's an error, just use mock data
  const hasError = !!error;

  // Mock data for demo purposes if API is not available
  const mockPodcasts = [
    {
      id: 1,
      title: 'Tech Innovators',
      artworkUrl: 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=300&h=300&fit=crop',
      shortDescription: 'Conversations with tech leaders',
      latestEpisodePreview: 'The Future of AI',
      episodeCount: 42
    },
    {
      id: 2,
      title: 'Business Mindset',
      artworkUrl: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=300&h=300&fit=crop',
      shortDescription: 'Entrepreneurial insights',
      latestEpisodePreview: 'Scaling Your Startup',
      episodeCount: 28
    },
    {
      id: 3,
      title: 'Creative Stories',
      artworkUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
      shortDescription: 'Art and design inspiration',
      latestEpisodePreview: 'Design Thinking Process',
      episodeCount: 35
    },
    {
      id: 4,
      title: 'Health & Wellness',
      artworkUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=300&h=300&fit=crop',
      shortDescription: 'Mental and physical wellness',
      latestEpisodePreview: 'Mindfulness in Daily Life',
      episodeCount: 52
    },
    {
      id: 5,
      title: 'Science Explained',
      artworkUrl: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=300&h=300&fit=crop',
      shortDescription: 'Complex science made simple',
      latestEpisodePreview: 'Quantum Computing Basics',
      episodeCount: 19
    },
    {
      id: 6,
      title: 'Cultural Perspectives',
      artworkUrl: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=300&h=300&fit=crop',
      shortDescription: 'Global stories and traditions',
      latestEpisodePreview: 'Ancient Wisdom, Modern Life',
      episodeCount: 31
    }
  ];

  // Ensure we always have an array to work with
  // If there's an error or no data, always fallback to mock data
  const displayPodcasts = (!hasError && Array.isArray(podcasts)) ? podcasts : 
                         (!hasError && podcasts?.podcasts && Array.isArray(podcasts.podcasts)) ? podcasts.podcasts :
                         mockPodcasts;
  const itemsPerView = 4;
  const maxIndex = Math.max(0, displayPodcasts.length - itemsPerView);

  const nextSlide = () => {
    setCurrentIndex(prev => Math.min(prev + 1, maxIndex));
  };

  const prevSlide = () => {
    setCurrentIndex(prev => Math.max(prev - 1, 0));
  };

  if (isLoading) {
    return (
      <div className="py-20 px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="space-y-4">
                  <div className="aspect-square bg-gray-200 dark:bg-gray-700 rounded-2xl"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <section className="py-20 px-6 lg:px-8 bg-gray-50 dark:bg-gray-800">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <motion.h2
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="text-3xl font-bold text-gray-900 dark:text-white"
          >
            Featured Podcasts
          </motion.h2>
          
          <div className="flex space-x-2">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={prevSlide}
              disabled={currentIndex === 0}
              className="p-2 rounded-full bg-white dark:bg-gray-700 shadow-lg border border-gray-200 dark:border-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
            </motion.button>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={nextSlide}
              disabled={currentIndex === maxIndex}
              className="p-2 rounded-full bg-white dark:bg-gray-700 shadow-lg border border-gray-200 dark:border-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-300" />
            </motion.button>
          </div>
        </div>

        <div className="relative overflow-hidden">
          <motion.div
            className="flex transition-transform duration-300 ease-out"
            animate={{ x: `-${currentIndex * (100 / itemsPerView)}%` }}
            style={{ width: `${(displayPodcasts.length / itemsPerView) * 100}%` }}
          >
            {displayPodcasts && displayPodcasts.map((podcast, index) => (
              <motion.div
                key={podcast.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                whileHover={{ scale: 1.02 }}
                className="flex-shrink-0 px-3"
                style={{ width: `${100 / itemsPerView}%` }}
              >
                <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-lg border border-gray-200 dark:border-gray-700 hover:shadow-xl transition-all duration-300">
                  <div className="relative group">
                    <img
                      src={podcast.artworkUrl}
                      alt={podcast.title}
                      className="w-full aspect-square object-cover rounded-xl mb-4"
                    />
                    
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      whileHover={{ opacity: 1, scale: 1 }}
                      className="absolute inset-0 bg-black/40 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    >
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="w-16 h-16 bg-primary-500 rounded-full flex items-center justify-center shadow-lg"
                      >
                        <Play className="w-6 h-6 text-white fill-white ml-1" />
                      </motion.button>
                    </motion.div>
                  </div>
                  
                  <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-2 truncate">
                    {podcast.title}
                  </h3>
                  
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-3 line-clamp-2">
                    {podcast.shortDescription}
                  </p>
                  
                  <div className="flex items-center justify-between">
                    <span className="bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 px-3 py-1 rounded-full text-xs font-medium">
                      {podcast.episodeCount} episodes
                    </span>
                    
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="text-primary-500 hover:text-primary-600 font-medium text-sm"
                    >
                      Listen Now
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Indicators */}
        <div className="flex justify-center mt-8 space-x-2">
          {[...Array(maxIndex + 1)].map((_, index) => (
            <motion.button
              key={index}
              whileHover={{ scale: 1.2 }}
              onClick={() => setCurrentIndex(index)}
              className={`w-2 h-2 rounded-full transition-colors ${
                index === currentIndex
                  ? 'bg-primary-500'
                  : 'bg-gray-300 dark:bg-gray-600'
              }`}
            />
          ))}
        </div>
        </div>
      </section>
    </ErrorBoundary>
  );
};

export default FeaturedCarousel;