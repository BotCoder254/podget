import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Grid3X3,
  List,
  Filter,
  ChevronDown,
  Clock,
  Play,
  Users,
  Calendar,
  Tag,
  Globe,
  AlertTriangle,
  Loader2,
  X
} from 'lucide-react';
import { searchApi } from '../services/api';
import FollowButton from '../components/ui/FollowButton';
import { useAudio } from '../context/AudioContext';
// We'll use a simple date formatter since date-fns might not be installed
const formatDistanceToNow = (date) => {
  const now = new Date();
  const diffInMinutes = Math.floor((now - date) / (1000 * 60));
  
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
  if (diffInMinutes < 10080) return `${Math.floor(diffInMinutes / 1440)}d ago`;
  return date.toLocaleDateString();
};

const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { actions } = useAudio();
  
  // Search state
  const [activeTab, setActiveTab] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);
  
  // Filter state
  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    language: searchParams.get('language') || '',
    explicit: searchParams.get('explicit') || '',
    sortBy: searchParams.get('sort') || 'relevance'
  });
  
  const query = searchParams.get('q') || '';
  
  // Get categories and languages for filters
  const { data: categories } = useQuery({
    queryKey: ['searchCategories'],
    queryFn: searchApi.getCategories,
    staleTime: Infinity
  });
  
  const { data: languages } = useQuery({
    queryKey: ['searchLanguages'],
    queryFn: searchApi.getLanguages,
    staleTime: Infinity
  });
  
  // Main search query
  const { data: searchResults, isLoading, error } = useQuery({
    queryKey: ['search', query, activeTab, filters],
    queryFn: () => searchApi.search({
      q: query,
      type: activeTab === 'all' ? '' : activeTab,
      category: filters.category,
      language: filters.language,
      explicit: filters.explicit === '' ? undefined : filters.explicit === 'true',
      sort: filters.sortBy,
      limit: 20
    }),
    enabled: !!query,
    staleTime: 30000
  });
  
  // Update URL when filters change
  const updateSearchParams = (newFilters) => {
    const params = new URLSearchParams(searchParams);
    
    Object.entries(newFilters).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    
    setSearchParams(params);
  };
  
  // Handle filter changes
  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    updateSearchParams(newFilters);
  };
  
  // Clear filters
  const clearFilters = () => {
    const newFilters = {
      category: '',
      language: '',
      explicit: '',
      sortBy: 'relevance'
    };
    setFilters(newFilters);
    updateSearchParams(newFilters);
  };
  
  // Get active filter count
  const activeFilterCount = Object.values(filters).filter(v => v && v !== 'relevance').length;
  
  // Tab data
  const tabs = [
    { id: 'all', label: 'All', count: (searchResults?.data?.podcasts?.length || 0) + (searchResults?.data?.episodes?.length || 0) },
    { id: 'podcast', label: 'Podcasts', count: searchResults?.data?.podcasts?.length || 0 },
    { id: 'episode', label: 'Episodes', count: searchResults?.data?.episodes?.length || 0 }
  ];
  
  // Handle episode play
  const handlePlayEpisode = async (episode) => {
    try {
      // Create podcast object for the episode
      const podcast = {
        id: episode.podcastId,
        title: episode.podcastTitle
      };
      
      // Load and play the episode
      await actions.loadEpisode(episode, podcast);
      actions.play();
    } catch (error) {
      console.error('Failed to play episode:', error);
    }
  };
  
  if (!query) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pt-16">
        <div className="max-w-4xl mx-auto px-4 py-16">
          <div className="text-center">
            <Search className="w-16 h-16 text-gray-400 mx-auto mb-6" />
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Search Podcasts & Episodes
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mb-8">
              Discover your next favorite podcast or find specific episodes using our powerful search.
            </p>
            <div className="max-w-md mx-auto">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search for podcasts, episodes, topics..."
                  className="w-full pl-12 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.target.value.trim()) {
                      navigate(`/search?q=${encodeURIComponent(e.target.value)}`);
                    }
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pt-16">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Search Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            Search Results for "{query}"
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {searchResults?.data ? `${searchResults.data.total} results found` : 'Searching...'}
          </p>
        </div>
        
        {/* Tabs & Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6 gap-4">
          {/* Tabs */}
          <div className="flex items-center space-x-1 bg-white dark:bg-gray-800 rounded-lg p-1 border border-gray-200 dark:border-gray-700">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary-500 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                {tab.label} {tab.count > 0 && `(${tab.count})`}
              </button>
            ))}
          </div>
          
          {/* View Controls */}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg border transition-colors ${
                showFilters || activeFilterCount > 0
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                  : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300'
              }`}
            >
              <Filter className="w-4 h-4" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="bg-primary-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
            
            <div className="flex items-center border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 ${viewMode === 'grid' ? 'bg-primary-500 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400'}`}
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 ${viewMode === 'list' ? 'bg-primary-500 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400'}`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
        
        {/* Filters Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 mb-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Category Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Category
                  </label>
                  <select
                    value={filters.category}
                    onChange={(e) => handleFilterChange('category', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">All Categories</option>
                    {categories?.data?.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                
                {/* Language Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Language
                  </label>
                  <select
                    value={filters.language}
                    onChange={(e) => handleFilterChange('language', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">All Languages</option>
                    {languages?.data?.map((language) => (
                      <option key={language} value={language}>{language}</option>
                    ))}
                  </select>
                </div>
                
                {/* Explicit Content Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Content
                  </label>
                  <select
                    value={filters.explicit}
                    onChange={(e) => handleFilterChange('explicit', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">All Content</option>
                    <option value="false">Clean Only</option>
                    <option value="true">Include Explicit</option>
                  </select>
                </div>
                
                {/* Sort By */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Sort By
                  </label>
                  <select
                    value={filters.sortBy}
                    onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="relevance">Most Relevant</option>
                    <option value="newest">Newest</option>
                    <option value="popular">Most Popular</option>
                    <option value="alphabetical">A-Z</option>
                  </select>
                </div>
              </div>
              
              {activeFilterCount > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
                  <button
                    onClick={clearFilters}
                    className="flex items-center space-x-2 text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
                  >
                    <X className="w-4 h-4" />
                    <span>Clear all filters</span>
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
            <span className="ml-3 text-gray-600 dark:text-gray-400">Searching...</span>
          </div>
        )}
        
        {/* Error State */}
        {error && (
          <div className="text-center py-12">
            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
              Search Error
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              There was an error performing your search. Please try again.
            </p>
          </div>
        )}
        
        {/* Results */}
        {searchResults?.data && !isLoading && (
          <div className="space-y-8">
            {/* Podcasts Results */}
            {(activeTab === 'all' || activeTab === 'podcast') && searchResults.data.podcasts?.length > 0 && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  Podcasts {activeTab === 'all' && `(${searchResults.data.podcasts.length})`}
                </h2>
                
                <div className={`grid gap-6 ${
                  viewMode === 'grid' 
                    ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' 
                    : 'grid-cols-1'
                }`}>
                  {searchResults.data.podcasts.map((podcast) => (
                    <motion.div
                      key={podcast.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden hover:shadow-lg transition-all cursor-pointer ${
                        viewMode === 'list' ? 'flex items-center p-4' : 'p-6'
                      }`}
                      onClick={() => navigate(`/podcasts/${podcast.id}/episodes`)}
                    >
                      <div className={viewMode === 'list' ? 'flex items-center space-x-4 flex-1' : ''}>
                        <img
                          src={podcast.artworkUrl || '/api/placeholder/200/200'}
                          alt={podcast.title}
                          className={`bg-gray-200 dark:bg-gray-700 object-cover ${
                            viewMode === 'list' ? 'w-16 h-16 rounded-lg flex-shrink-0' : 'w-full h-48 rounded-lg mb-4'
                          }`}
                        />
                        
                        <div className="flex-1 min-w-0">
                          <h3 className={`font-semibold text-gray-900 dark:text-gray-100 line-clamp-2 ${
                            viewMode === 'list' ? 'text-base' : 'text-lg mb-2'
                          }`}>
                            {podcast.title}
                          </h3>
                          
                          {podcast.shortDescription && (
                            <p className={`text-gray-600 dark:text-gray-400 line-clamp-2 ${
                              viewMode === 'list' ? 'text-sm' : 'text-sm mb-3'
                            }`}>
                              {podcast.shortDescription}
                            </p>
                          )}
                          
                          <div className={`flex items-center justify-between ${
                            viewMode === 'list' ? 'mt-1' : ''
                          }`}>
                            <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                              <span>{podcast.episodeCount} episodes</span>
                              {podcast.category && (
                                <span className="flex items-center">
                                  <Tag className="w-3 h-3 mr-1" />
                                  {podcast.category}
                                </span>
                              )}
                            </div>
                            
                            <FollowButton
                              podcastId={podcast.id}
                              size="sm"
                              variant="icon-only"
                            />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Episodes Results */}
            {(activeTab === 'all' || activeTab === 'episode') && searchResults.data.episodes?.length > 0 && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  Episodes {activeTab === 'all' && `(${searchResults.data.episodes.length})`}
                </h2>
                
                <div className="space-y-4">
                  {searchResults.data.episodes.map((episode) => (
                    <motion.div
                      key={episode.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 hover:shadow-lg transition-all"
                    >
                      <div className="flex items-start space-x-4">
                        <button
                          onClick={() => handlePlayEpisode(episode)}
                          className="flex-shrink-0 w-12 h-12 bg-primary-500 hover:bg-primary-600 rounded-full flex items-center justify-center text-white transition-colors"
                        >
                          <Play className="w-5 h-5 ml-0.5" />
                        </button>
                        
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1 line-clamp-1">
                            {episode.title}
                          </h3>
                          
                          <p className="text-sm text-primary-600 dark:text-primary-400 mb-2">
                            {episode.podcastTitle}
                          </p>
                          
                          {episode.description && (
                            <p className="text-gray-600 dark:text-gray-400 text-sm line-clamp-2 mb-3">
                              {episode.description}
                            </p>
                          )}
                          
                          <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                            {episode.duration && (
                              <span className="flex items-center">
                                <Clock className="w-4 h-4 mr-1" />
                                {Math.floor(episode.duration / 60)}min
                              </span>
                            )}
                            {episode.publishedAt && (
                              <span className="flex items-center">
                                <Calendar className="w-4 h-4 mr-1" />
                                {formatDistanceToNow(new Date(episode.publishedAt), { addSuffix: true })}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
            
            {/* No Results */}
            {searchResults.data.total === 0 && (
              <div className="text-center py-12">
                <Search className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-medium text-gray-900 dark:text-gray-100 mb-2">
                  No results found
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Try adjusting your search terms or filters to find what you're looking for.
                </p>
                {activeFilterCount > 0 && (
                  <button
                    onClick={clearFilters}
                    className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-medium"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchPage;