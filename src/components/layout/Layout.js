import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import BottomNavigation from './BottomNavigation';

const Layout = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const location = useLocation();

  // Routes that should not show the sidebar/topbar (like auth page)
  const hideNavigation = location.pathname === '/auth';

  // Handle theme changes
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      setIsDark(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  const handleThemeToggle = () => {
    setIsDark(!isDark);
    if (isDark) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    }
  };

  const handleSidebarToggle = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Conditionally render navigation based on route */}
      {!hideNavigation && (
        <>
          {/* Sidebar */}
          <Sidebar
            isCollapsed={sidebarCollapsed}
            onToggle={handleSidebarToggle}
            isDark={isDark}
            onThemeToggle={handleThemeToggle}
          />

          {/* Top Bar */}
          <div className="hidden lg:block">
            <TopBar sidebarCollapsed={sidebarCollapsed} />
          </div>
        </>
      )}

      {/* Main Content */}
      <motion.main
        className={`transition-all duration-300 ${
          hideNavigation 
            ? '' 
            : `${sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-80'} lg:pt-16 pb-32 lg:pb-20`
        }`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <div className="min-h-screen">
          {children}
        </div>
      </motion.main>

      {/* Bottom Navigation (Mobile) - Only show if navigation is visible */}
      {!hideNavigation && <BottomNavigation />}
    </div>
  );
};

export default Layout;