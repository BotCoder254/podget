import React from 'react';
import { Play, Mic, Radio, Users } from 'lucide-react';
import { motion } from 'framer-motion';

const HeroSection = () => {
  return (
    <section className="relative py-20 px-6 lg:px-8 overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="space-y-8"
          >
            <div className="space-y-6">
              <motion.h1
                className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white leading-tight"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
              >
                Create and Share Your{' '}
                <span className="text-primary-500">Podcast</span> Story
              </motion.h1>
              
              <motion.p
                className="text-lg md:text-xl text-gray-600 dark:text-gray-300 leading-relaxed"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.4 }}
              >
                The professional platform for podcast creators. Record, publish, 
                and grow your audience with powerful tools and analytics.
              </motion.p>
            </div>

            <motion.div
              className="flex flex-col sm:flex-row gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
            >
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="bg-primary-500 text-white px-8 py-4 rounded-xl font-semibold shadow-lg hover:bg-primary-600 transition-colors flex items-center justify-center space-x-2"
              >
                <Mic className="w-5 h-5" />
                <span>Start Creating</span>
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="border-2 border-primary-500 text-primary-500 px-8 py-4 rounded-xl font-semibold hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors flex items-center justify-center space-x-2"
              >
                <Play className="w-5 h-5" />
                <span>Explore Podcasts</span>
              </motion.button>
            </motion.div>
          </motion.div>

          {/* Right Content - Featured Podcast Cards */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="relative"
          >
            <div className="grid grid-cols-2 gap-4">
              {/* Large Featured Card */}
              <motion.div
                whileHover={{ scale: 1.02, rotate: 1 }}
                className="col-span-2 relative bg-gradient-to-br from-purple-500 to-primary-500 rounded-2xl p-6 text-white overflow-hidden"
              >
                <div className="relative z-10">
                  <div className="w-16 h-16 bg-white/20 rounded-xl mb-4 flex items-center justify-center">
                    <img
                      src="https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=100&h=100&fit=crop&crop=face"
                      alt="Podcast"
                      className="w-12 h-12 rounded-lg object-cover"
                    />
                  </div>
                  <h3 className="font-bold text-lg mb-2">Tech Talks Daily</h3>
                  <p className="text-sm opacity-90 mb-4">Latest episode: AI Revolution</p>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm"
                  >
                    <Play className="w-6 h-6 fill-white" />
                  </motion.button>
                </div>
                <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-white/10 rounded-full"></div>
              </motion.div>

              {/* Small Cards */}
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-lg border border-gray-200 dark:border-gray-700"
              >
                <img
                  src="https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=80&h=80&fit=crop"
                  alt="Podcast"
                  className="w-12 h-12 rounded-lg object-cover mb-3"
                />
                <h4 className="font-semibold text-gray-900 dark:text-white text-sm mb-1">
                  Business Stories
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">24 episodes</p>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center"
                >
                  <Play className="w-4 h-4 text-white fill-white" />
                </motion.button>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02 }}
                className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-lg border border-gray-200 dark:border-gray-700"
              >
                <img
                  src="https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=80&h=80&fit=crop"
                  alt="Podcast"
                  className="w-12 h-12 rounded-lg object-cover mb-3"
                />
                <h4 className="font-semibold text-gray-900 dark:text-white text-sm mb-1">
                  Creative Minds
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">18 episodes</p>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center"
                >
                  <Play className="w-4 h-4 text-white fill-white" />
                </motion.button>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;