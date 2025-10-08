import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, 
  Pause, 
  Heart, 
  Share2, 
  Calendar,
  Clock,
  Loader2,
  ChevronLeft,
  Bookmark,
  Download,
  BarChart3
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAudio } from '../context/AudioContext';
import { episodeApi } from '../services/api';
import FeedbackSection from '../components/ui/FeedbackSection';

const EpisodePlayer = () => {
  const { episodeId } = useParams();
  const navigate = useNavigate();
  const { 
    currentEpisode, 
    playerState, 
    actions, 
    PLAYER_STATES,
    liked
  } = useAudio();

  // Fetch episode data
  const { data: episode, isLoading: episodeLoading, error: episodeError } = useQuery({
    queryKey: ['episode', episodeId],
    queryFn: () => episodeApi.getEpisode(episodeId),
    retry: 1
  });

  const isCurrentEpisode = currentEpisode?.id === episodeId;
  const isPlaying = isCurrentEpisode && playerState === PLAYER_STATES.PLAYING;
  const isLoading = playerState === PLAYER_STATES.LOADING;

  const handlePlayPause = async () => {
    if (!episode?.data) return;

    if (isCurrentEpisode && isPlaying) {
      actions.pause();
    } else if (isCurrentEpisode && !isPlaying) {
      actions.play();
    } else {
      // Load new episode
      await actions.loadEpisode(episode.data, episode.data.podcast);
      actions.play();
    }
  };

  const handleLike = async () => {
    if (!episodeId) return;
    
    try {
      await episodeApi.toggleLike(episodeId);
      toast.success(liked ? 'Removed from favorites' : 'Added to favorites');
    } catch (error) {
      toast.error('Failed to update favorites');
    }
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Loading state
  if (episodeLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Loading episode...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (episodeError || !episode?.data) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🎧</div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
            Episode not found
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            The episode you're looking for doesn't exist or has been removed.
          </p>
          <button
            onClick={() => navigate(-1)}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-24">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors mb-4"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        </div>

        {/* Episode player card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 mb-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-start lg:space-x-8">
            {/* Artwork */}
            <div className="flex-shrink-0 mb-6 lg:mb-0">
              <img
                src={episode.data.artwork || episode.data.podcast?.artworkUrl || '/default-podcast.png'}
                alt={episode.data.title}
                className="w-48 h-48 mx-auto lg:mx-0 rounded-2xl object-cover shadow-lg"
                onError={(e) => {
                  e.target.src = '/default-podcast.png';
                }}
              />
            </div>

            {/* Episode info */}
            <div className="flex-1 min-w-0">
              <div className="mb-6">
                <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
                  {episode.data.title}
                </h1>
                <p className="text-lg text-gray-600 dark:text-gray-400 mb-2">
                  {episode.data.podcast?.title}
                </p>
                <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                  <div className="flex items-center space-x-1">
                    <Calendar className="w-4 h-4" />
                    <span>{formatDate(episode.data.publishedAt)}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Clock className="w-4 h-4" />
                    <span>{formatDuration(episode.data.duration)}</span>
                  </div>
                  {episode.data.episodeNumber && (
                    <span>Episode {episode.data.episodeNumber}</span>
                  )}
                </div>
              </div>

              {/* Player controls */}
              <div className="flex items-center space-x-4 mb-6">
                <button
                  onClick={handlePlayPause}
                  disabled={isLoading}
                  className="flex items-center justify-center w-14 h-14 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white rounded-full transition-colors"
                >
                  {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-6 h-6" />
                  ) : (
                    <Play className="w-6 h-6 ml-1" />
                  )}
                </button>

                <button
                  onClick={handleLike}
                  className={`p-3 rounded-full transition-colors ${
                    liked
                      ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${liked ? 'fill-current' : ''}`} />
                </button>

                <button className="p-3 bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600 rounded-full transition-colors">
                  <Share2 className="w-5 h-5" />
                </button>

                <button className="p-3 bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600 rounded-full transition-colors">
                  <Download className="w-5 h-5" />
                </button>

                <button className="p-3 bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600 rounded-full transition-colors">
                  <Bookmark className="w-5 h-5" />
                </button>
              </div>

              {/* Episode stats */}
              {(episode.data.playCount || episode.data.likeCount) && (
                <div className="flex items-center space-x-6 text-sm text-gray-500 dark:text-gray-400">
                  {episode.data.playCount && (
                    <div className="flex items-center space-x-1">
                      <BarChart3 className="w-4 h-4" />
                      <span>{episode.data.playCount.toLocaleString()} plays</span>
                    </div>
                  )}
                  {episode.data.likeCount && (
                    <div className="flex items-center space-x-1">
                      <Heart className="w-4 h-4" />
                      <span>{episode.data.likeCount.toLocaleString()} likes</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Episode description */}
          {episode.data.description && (
            <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                About this episode
              </h3>
              <div className="prose prose-gray dark:prose-invert max-w-none">
                <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                  {episode.data.description}
                </p>
              </div>
            </div>
          )}

          {/* Show notes */}
          {episode.data.showNotes && (
            <div className="mt-6">
              <h4 className="text-md font-medium text-gray-900 dark:text-gray-100 mb-3">
                Show Notes
              </h4>
              <div className="prose prose-gray dark:prose-invert max-w-none">
                <div 
                  className="text-gray-700 dark:text-gray-300"
                  dangerouslySetInnerHTML={{ __html: episode.data.showNotes }}
                />
              </div>
            </div>
          )}

          {/* Tags */}
          {episode.data.tags && episode.data.tags.length > 0 && (
            <div className="mt-6">
              <h4 className="text-md font-medium text-gray-900 dark:text-gray-100 mb-3">
                Tags
              </h4>
              <div className="flex flex-wrap gap-2">
                {episode.data.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-sm rounded-full"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </motion.div>

        {/* Feedback section */}
        <FeedbackSection 
          episodeId={episodeId} 
          isOwner={episode.data?.podcast?.isOwner || false}
        />
      </div>
    </div>
  );
};

export default EpisodePlayer;