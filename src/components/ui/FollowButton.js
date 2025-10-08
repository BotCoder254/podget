import React, { useState } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { Bookmark, BookmarkCheck, Loader2, Bell } from 'lucide-react';
import { subscriptionApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const FollowButton = ({ 
  podcastId, 
  size = 'md',
  variant = 'default', // 'default', 'minimal', 'icon-only'
  className = ''
}) => {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [isHovered, setIsHovered] = useState(false);

  // Check if user is subscribed to this podcast
  const { data: subscriptions } = useQuery({
    queryKey: ['user-subscriptions'],
    queryFn: subscriptionApi.getUserSubscriptions,
    enabled: isAuthenticated,
    retry: 1
  });

  // Check subscription with multiple possible ID fields
  const isSubscribed = React.useMemo(() => {
    if (!subscriptions?.data || !podcastId) return false;
    
    console.log(`[FollowButton] Checking subscription for podcastId: ${podcastId}`);
    console.log('[FollowButton] Available subscriptions:', subscriptions.data.map(sub => ({ id: sub.id, _id: sub._id, title: sub.title })));
    
    const found = subscriptions.data.some(sub => 
      sub.id === podcastId || 
      sub._id === podcastId || 
      (typeof sub.id === 'object' && sub.id.toString() === podcastId) ||
      (typeof sub._id === 'object' && sub._id.toString() === podcastId)
    );
    
    console.log(`[FollowButton] Is subscribed: ${found}`);
    return found;
  }, [subscriptions?.data, podcastId]);

  // Subscribe mutation
  const subscribeMutation = useMutation({
    mutationFn: () => subscriptionApi.subscribe(podcastId),
    onSuccess: () => {
      queryClient.invalidateQueries(['user-subscriptions']);
      toast.success('Added to your library!');
    },
    onError: (error) => {
      console.error('[FollowButton] Subscribe error:', error);
      if (error.response?.status === 409 || 
          error.message?.includes('already subscribed') || 
          error.message?.includes('Already subscribed to this podcast')) {
        // User is already subscribed, refresh the subscription data
        queryClient.invalidateQueries(['user-subscriptions']);
        toast.info('You have already subscribed to this podcast');
      } else {
        toast.error('Failed to add to library');
      }
    }
  });

  // Unsubscribe mutation
  const unsubscribeMutation = useMutation({
    mutationFn: () => subscriptionApi.unsubscribe(podcastId),
    onSuccess: () => {
      queryClient.invalidateQueries(['user-subscriptions']);
      toast.success('Removed from your library');
    },
    onError: () => {
      toast.error('Failed to remove from library');
    }
  });

  const handleToggleFollow = async (e) => {
    e?.stopPropagation(); // Prevent parent click handlers
    
    if (!isAuthenticated) {
      toast.info('Please sign in to follow podcasts');
      return;
    }

    if (isSubscribed) {
      unsubscribeMutation.mutate();
    } else {
      subscribeMutation.mutate();
    }
  };

  const isLoading = subscribeMutation.isPending || unsubscribeMutation.isPending;

  // Size configurations
  const sizeConfigs = {
    sm: {
      button: 'px-3 py-1.5 text-sm',
      icon: 'w-4 h-4',
      iconOnly: 'p-1.5'
    },
    md: {
      button: 'px-4 py-2 text-sm',
      icon: 'w-4 h-4',
      iconOnly: 'p-2'
    },
    lg: {
      button: 'px-6 py-3 text-base',
      icon: 'w-5 h-5',
      iconOnly: 'p-3'
    }
  };

  const config = sizeConfigs[size];

  // Variant configurations
  if (variant === 'icon-only') {
    return (
      <button
        onClick={handleToggleFollow}
        disabled={isLoading}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`
          ${config.iconOnly}
          rounded-full transition-all duration-200 
          ${isSubscribed
            ? 'bg-blue-100 text-blue-600 hover:bg-red-100 hover:text-red-600 dark:bg-blue-900/30 dark:text-blue-400 dark:hover:bg-red-900/30 dark:hover:text-red-400'
            : 'bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-600 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-blue-900/30 dark:hover:text-blue-400'
          }
          disabled:opacity-50 disabled:cursor-not-allowed
          ${className}
        `}
        title={isAuthenticated ? (isSubscribed ? 'Remove from library' : 'Add to library') : 'Sign in to follow'}
      >
        {isLoading ? (
          <Loader2 className={`${config.icon} animate-spin`} />
        ) : isSubscribed ? (
          isHovered ? (
            <BookmarkCheck className={`${config.icon} text-red-500`} />
          ) : (
            <Bookmark className={`${config.icon} fill-current`} />
          )
        ) : (
          <Bookmark className={config.icon} />
        )}
      </button>
    );
  }

  if (variant === 'minimal') {
    return (
      <button
        onClick={handleToggleFollow}
        disabled={isLoading}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`
          ${config.button}
          inline-flex items-center space-x-2 rounded-lg border transition-all duration-200
          ${isSubscribed
            ? 'border-blue-200 bg-blue-50 text-blue-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:border-red-800 dark:hover:bg-red-900/20 dark:hover:text-red-400'
            : 'border-gray-200 bg-white text-gray-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:border-blue-600 dark:hover:bg-blue-900/20 dark:hover:text-blue-400'
          }
          disabled:opacity-50 disabled:cursor-not-allowed
          ${className}
        `}
      >
        {isLoading ? (
          <Loader2 className={`${config.icon} animate-spin`} />
        ) : isSubscribed ? (
          isHovered ? (
            <BookmarkCheck className={`${config.icon} text-red-500`} />
          ) : (
            <Bookmark className={`${config.icon} fill-current`} />
          )
        ) : (
          <Bookmark className={config.icon} />
        )}
        <span>
          {isAuthenticated ? (
            isSubscribed ? (
              isHovered ? 'Unfollow' : 'Following'
            ) : 'Follow'
          ) : 'Sign in to follow'}
        </span>
      </button>
    );
  }

  // Default variant
  return (
    <button
      onClick={handleToggleFollow}
      disabled={isLoading}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`
        ${config.button}
        inline-flex items-center space-x-2 rounded-lg font-medium transition-all duration-200
        ${isSubscribed
          ? 'bg-blue-500 text-white hover:bg-red-500 dark:bg-blue-600 dark:hover:bg-red-600'
          : 'bg-gray-100 text-gray-700 hover:bg-blue-500 hover:text-white dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-blue-600 dark:hover:text-white'
        }
        disabled:opacity-50 disabled:cursor-not-allowed
        ${className}
      `}
    >
      {isLoading ? (
        <Loader2 className={`${config.icon} animate-spin`} />
      ) : isSubscribed ? (
        isHovered ? (
          <BookmarkCheck className={`${config.icon}`} />
        ) : (
          <Bell className={`${config.icon}`} />
        )
      ) : (
        <Bookmark className={config.icon} />
      )}
      <span>
        {isAuthenticated ? (
          isSubscribed ? (
            isHovered ? 'Unfollow' : 'Following'
          ) : 'Follow'
        ) : 'Sign in to follow'}
      </span>
    </button>
  );
};

export default FollowButton;