import React from 'react';
import { Home, Search, Library, Plus, LogIn } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';

const BottomNavigation = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Public nav items (for non-authenticated users)
  const publicNavItems = [
    { icon: Home, label: 'Home', path: '/' },
    { icon: Search, label: 'Discover', path: '/discover' },
    { icon: LogIn, label: 'Sign In', path: '/auth' },
  ];

  // Authenticated nav items
  const authenticatedNavItems = [
    { icon: Home, label: 'Home', path: '/' },
    { icon: Search, label: 'Discover', path: '/discover' },
    { icon: Library, label: 'Library', path: '/library' },
    { icon: Plus, label: 'Create', path: '/create' },
  ];

  const navItems = isAuthenticated ? authenticatedNavItems : publicNavItems;

  return (
    <motion.nav
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      className="lg:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 z-40 safe-area-pb"
    >
      <div className="flex items-center justify-around px-2 py-2">
        {navItems.map((item, index) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <motion.button
              key={item.path}
              onClick={() => navigate(item.path)}
              className="flex flex-col items-center py-2 px-2 min-w-0 flex-1"
              whileTap={{ scale: 0.95 }}
            >
              <motion.div
                className={`p-2 rounded-full ${
                  isActive
                    ? 'bg-primary-500 text-white'
                    : 'text-gray-500 dark:text-gray-400'
                }`}
                whileHover={{ scale: 1.1 }}
              >
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </motion.div>
              <span
                className={`text-xs mt-1 font-medium truncate max-w-full ${
                  isActive
                    ? 'text-primary-500'
                    : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                {item.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </motion.nav>
  );
};

export default BottomNavigation;