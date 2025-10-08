import React, { useState } from 'react';
import { 
  Home, 
  Search, 
  Library, 
  Plus, 
  BarChart3, 
  HelpCircle, 
  Menu, 
  X,
  Sun,
  Moon,
  LogIn,
  Headphones,
  Mic
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';

const Sidebar = ({ isCollapsed, onToggle, isDark, onThemeToggle }) => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Public menu items (for non-authenticated users)
  const publicMenuItems = [
    { icon: Home, label: 'Home', path: '/' },
    { icon: Search, label: 'Discover', path: '/discover' },
    { icon: HelpCircle, label: 'Help', path: '/help' },
  ];

  // Authenticated menu items
  const authenticatedMenuItems = [
    { icon: Home, label: 'Home', path: '/' },
    { icon: Search, label: 'Discover', path: '/discover' },
    { icon: Library, label: 'My Library', path: '/library' },
    { icon: Mic, label: 'My Podcasts', path: '/podcasts' },
    { icon: BarChart3, label: 'Dashboard', path: '/dashboard' },
    { icon: HelpCircle, label: 'Help', path: '/help' },
  ];

  const menuItems = isAuthenticated ? authenticatedMenuItems : publicMenuItems;

  return (
    <>
      {/* Desktop Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: isCollapsed ? '80px' : '280px' }}
        className="hidden lg:flex flex-col bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 h-screen fixed left-0 top-0 z-30"
      >
        {/* Logo Section */}
        <div className="flex items-center h-16 px-6 border-b border-gray-200 dark:border-gray-800">
          <motion.div
            className="flex items-center space-x-3"
            animate={{ justifyContent: isCollapsed ? 'center' : 'flex-start' }}
          >
            <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">P</span>
            </div>
            <AnimatePresence>
              {!isCollapsed && (
                <motion.span
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 0 }}
                  className="text-xl font-bold text-gray-900 dark:text-white overflow-hidden"
                >
                  PODget
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 px-4 py-6 space-y-2">
          {menuItems.map((item, index) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <motion.button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center px-3 py-3 rounded-lg transition-colors group ${
                  isActive
                    ? 'bg-primary-500 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <AnimatePresence>
                  {!isCollapsed && (
                    <motion.span
                      initial={{ opacity: 0, marginLeft: 0 }}
                      animate={{ opacity: 1, marginLeft: 12 }}
                      exit={{ opacity: 0, marginLeft: 0 }}
                      className="font-medium overflow-hidden whitespace-nowrap"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
          
          {/* Sign In Button for Non-authenticated Users */}
          {!isAuthenticated && (
            <motion.button
              onClick={() => navigate('/auth')}
              className="w-full flex items-center px-3 py-3 rounded-lg transition-colors group text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <LogIn className="w-5 h-5 flex-shrink-0" />
              <AnimatePresence>
                {!isCollapsed && (
                  <motion.span
                    initial={{ opacity: 0, marginLeft: 0 }}
                    animate={{ opacity: 1, marginLeft: 12 }}
                    exit={{ opacity: 0, marginLeft: 0 }}
                    className="font-medium overflow-hidden whitespace-nowrap"
                  >
                    Sign In
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          )}
        </nav>

        {/* Create Podcast CTA */}
        {isAuthenticated && (
          <div className="px-4 pb-4">
            <motion.button
              onClick={() => navigate('/podcasts/create')}
              className="w-full flex items-center justify-center px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Plus className="w-5 h-5 flex-shrink-0" />
              <AnimatePresence>
                {!isCollapsed && (
                  <motion.span
                    initial={{ opacity: 0, marginLeft: 0 }}
                    animate={{ opacity: 1, marginLeft: 8 }}
                    exit={{ opacity: 0, marginLeft: 0 }}
                    className="overflow-hidden whitespace-nowrap"
                  >
                    Create Podcast
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        )}

        {/* Theme Toggle & Collapse Button */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-800 space-y-2">
          <motion.button
            onClick={onThemeToggle}
            className="w-full flex items-center px-3 py-3 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white transition-colors"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            <AnimatePresence>
              {!isCollapsed && (
                <motion.span
                  initial={{ opacity: 0, marginLeft: 0 }}
                  animate={{ opacity: 1, marginLeft: 12 }}
                  exit={{ opacity: 0, marginLeft: 0 }}
                  className="font-medium overflow-hidden whitespace-nowrap"
                >
                  {isDark ? 'Light Mode' : 'Dark Mode'}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
          
          <motion.button
            onClick={onToggle}
            className="w-full flex items-center px-3 py-3 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white transition-colors"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Menu className="w-5 h-5" />
            <AnimatePresence>
              {!isCollapsed && (
                <motion.span
                  initial={{ opacity: 0, marginLeft: 0 }}
                  animate={{ opacity: 1, marginLeft: 12 }}
                  exit={{ opacity: 0, marginLeft: 0 }}
                  className="font-medium overflow-hidden whitespace-nowrap"
                >
                  Collapse
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </motion.aside>
    </>
  );
};

export default Sidebar;