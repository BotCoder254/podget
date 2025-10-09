import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Compass, ChevronRight } from 'lucide-react';
import { homeService } from '../../../services';
import { useNavigate } from 'react-router-dom';

const DiscoverByCategoryWidget = () => {
  const navigate = useNavigate();

  const { data: categories, isLoading, error } = useQuery({
    queryKey: ['categories'],
    queryFn: homeService.getCategories,
    staleTime: 30 * 60 * 1000, // 30 minutes (categories don't change often)
  });

  const handleCategoryClick = (category) => {
    navigate(`/discover?category=${encodeURIComponent(category.name)}`);
  };

  // Default categories with colors if API fails or is loading
  const defaultCategories = [
    { name: 'Technology', color: '#E0EEFF', textColor: '#1E40AF' },
    { name: 'Business', color: '#FFF0E5', textColor: '#EA580C' },
    { name: 'Music', color: '#F5E6FF', textColor: '#7C3AED' },
    { name: 'Sports', color: '#E6FFFA', textColor: '#059669' },
    { name: 'Health', color: '#FEF3E6', textColor: '#DC2626' },
    { name: 'Education', color: '#F0F9FF', textColor: '#0284C7' }
  ];

  const categoriesToShow = categories?.length ? categories : defaultCategories;

  if (error && !defaultCategories) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Discover by Category</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-20 bg-gray-300 dark:bg-gray-600 rounded-xl"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm dark:shadow-none border border-gray-100 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Discover by Category</h2>
      </div>

      {/* Desktop: 3x2 Grid */}
      <div className="hidden md:grid grid-cols-3 gap-4">
        {categoriesToShow.slice(0, 6).map((category, index) => (
          <motion.div
            key={category.name}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ 
              scale: 1.05,
              y: -2,
              transition: { duration: 0.2 }
            }}
            className="cursor-pointer group"
            onClick={() => handleCategoryClick(category)}
          >
            <div 
              className="h-20 rounded-xl flex items-center justify-center relative overflow-hidden"
              style={{ 
                backgroundColor: category.color || defaultCategories[index % defaultCategories.length].color 
              }}
            >
              <h3 
                className="font-semibold text-center px-3 group-hover:scale-110 transition-transform duration-200"
                style={{ 
                  color: category.textColor || defaultCategories[index % defaultCategories.length].textColor 
                }}
              >
                {category.name}
              </h3>
              
              {/* Hover arrow */}
              <ChevronRight 
                className="absolute right-3 opacity-0 group-hover:opacity-100 transition-opacity w-5 h-5"
                style={{ 
                  color: category.textColor || defaultCategories[index % defaultCategories.length].textColor 
                }}
              />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Tablet: 2x3 Grid */}
      <div className="hidden sm:grid md:hidden grid-cols-2 gap-4">
        {categoriesToShow.slice(0, 6).map((category, index) => (
          <motion.div
            key={category.name}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.03 }}
            className="cursor-pointer group"
            onClick={() => handleCategoryClick(category)}
          >
            <div 
              className="h-24 rounded-xl flex items-center justify-center relative overflow-hidden"
              style={{ 
                backgroundColor: category.color || defaultCategories[index % defaultCategories.length].color 
              }}
            >
              <h3 
                className="font-semibold text-center px-3"
                style={{ 
                  color: category.textColor || defaultCategories[index % defaultCategories.length].textColor 
                }}
              >
                {category.name}
              </h3>
              
              <ChevronRight 
                className="absolute right-3 opacity-0 group-hover:opacity-100 transition-opacity w-5 h-5"
                style={{ 
                  color: category.textColor || defaultCategories[index % defaultCategories.length].textColor 
                }}
              />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Mobile: 2x2 Grid + "View More" */}
      <div className="sm:hidden">
        <div className="grid grid-cols-2 gap-3">
          {categoriesToShow.slice(0, 4).map((category, index) => (
            <motion.div
              key={category.name}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.02 }}
              className="cursor-pointer"
              onClick={() => handleCategoryClick(category)}
            >
              <div 
                className="h-16 rounded-lg flex items-center justify-center"
                style={{ 
                  backgroundColor: category.color || defaultCategories[index % defaultCategories.length].color 
                }}
              >
                <h3 
                  className="font-medium text-sm text-center px-2"
                  style={{ 
                    color: category.textColor || defaultCategories[index % defaultCategories.length].textColor 
                  }}
                >
                  {category.name}
                </h3>
              </div>
            </motion.div>
          ))}
        </div>

        {/* "View More Categories" button for mobile */}
        {categoriesToShow.length > 4 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-4 text-center"
          >
            <button
              onClick={() => navigate('/discover')}
              className="inline-flex items-center space-x-1 text-primary-500 hover:text-primary-600 transition-colors text-sm font-medium"
            >
              <Compass className="w-4 h-4" />
              <span>View All Categories</span>
            </button>
          </motion.div>
        )}
      </div>

      {/* No categories fallback */}
      {(!categoriesToShow || categoriesToShow.length === 0) && (
        <div className="text-center py-8">
          <Compass className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400 mb-2">No categories available</p>
          <button
            onClick={() => navigate('/discover')}
            className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors text-sm font-medium"
          >
            Explore Podcasts
          </button>
        </div>
      )}
    </div>
  );
};

export default DiscoverByCategoryWidget;