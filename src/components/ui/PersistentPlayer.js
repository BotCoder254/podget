import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Heart, 
  Share2, 
  Volume2, 
  VolumeX,
  ChevronUp,
  ChevronDown,
  Settings,
  Loader2
} from 'lucide-react';
import { useAudio } from '../../context/AudioContext';
import { toast } from 'react-toastify';

// Format time helper
const formatTime = (seconds) => {
  if (isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// Progress bar component
const ProgressBar = ({ 
  duration, 
  currentTime, 
  buffered, 
  chapters = [], 
  onSeek, 
  className = '' 
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragTime, setDragTime] = useState(0);
  const progressRef = useRef(null);

  const handleMouseDown = (e) => {
    setIsDragging(true);
    updateTime(e);
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      updateTime(e);
    }
  };

  const handleMouseUp = (e) => {
    if (isDragging) {
      updateTime(e);
      onSeek(dragTime);
      setIsDragging(false);
    }
  };

  const updateTime = (e) => {
    if (!progressRef.current) return;
    
    const rect = progressRef.current.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const time = percent * duration;
    setDragTime(time);
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging]);

  const displayTime = isDragging ? dragTime : currentTime;
  const progressPercent = duration > 0 ? (displayTime / duration) * 100 : 0;
  const bufferedPercent = duration > 0 ? (buffered / duration) * 100 : 0;

  return (
    <div className={`relative ${className}`}>
      <div
        ref={progressRef}
        className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full cursor-pointer group"
        onMouseDown={handleMouseDown}
      >
        {/* Buffered progress */}
        <div
          className="absolute top-0 left-0 h-full bg-gray-300 dark:bg-gray-600 rounded-full transition-all"
          style={{ width: `${bufferedPercent}%` }}
        />
        
        {/* Chapter markers */}
        {chapters.map((chapter, index) => (
          <div
            key={index}
            className="absolute top-0 w-0.5 h-full bg-white dark:bg-gray-900 opacity-60"
            style={{ left: `${(chapter.startTime / duration) * 100}%` }}
          />
        ))}
        
        {/* Current progress */}
        <div
          className="absolute top-0 left-0 h-full bg-blue-500 rounded-full transition-all"
          style={{ width: `${progressPercent}%` }}
        />
        
        {/* Scrubber */}
        <div
          className="absolute top-1/2 transform -translate-y-1/2 w-4 h-4 bg-blue-500 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
          style={{ left: `calc(${progressPercent}% - 8px)` }}
        />
      </div>
    </div>
  );
};

// Speed control component
const SpeedControl = ({ currentRate, onRateChange, speeds }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-1 px-2 py-1 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
      >
        <span>{currentRate}x</span>
        <Settings className="w-3 h-3" />
      </button>
      
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute bottom-full left-0 mb-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 min-w-[80px]"
          >
            {speeds.map((speed) => (
              <button
                key={speed}
                onClick={() => {
                  onRateChange(speed);
                  setIsOpen(false);
                }}
                className={`w-full px-3 py-2 text-sm text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                  currentRate === speed ? 'text-blue-500 font-medium' : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                {speed}x
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      
      {isOpen && (
        <div 
          className="fixed inset-0 z-10"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};

// Main persistent player component
const PersistentPlayer = () => {
  const { 
    currentEpisode, 
    currentPodcast, 
    playerState, 
    duration, 
    currentTime, 
    buffered, 
    volume, 
    muted, 
    playbackRate, 
    showPlayer, 
    isMinimized, 
    chapters, 
    currentChapter, 
    liked, 
    actions, 
    PLAYER_STATES, 
    PLAYBACK_SPEEDS 
  } = useAudio();

  const location = useLocation();
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);

  // Don't show player on auth pages or if no episode is loaded
  if (!showPlayer || !currentEpisode || location.pathname === '/auth') return null;

  const isPlaying = playerState === PLAYER_STATES.PLAYING;
  const isLoading = playerState === PLAYER_STATES.LOADING;

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: currentEpisode.title,
          text: `Listen to "${currentEpisode.title}" from ${currentPodcast?.title}`,
          url: `${window.location.origin}/episodes/${currentEpisode.id}`
        });
      } else {
        const shareUrl = `${window.location.origin}/episodes/${currentEpisode.id}`;
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Episode link copied to clipboard!');
      }
    } catch (error) {
      console.error('Failed to share:', error);
    }
  };

  const handleRSSShare = async () => {
    try {
      const rssUrl = `${window.location.origin}/rss/${currentPodcast?.id}`;
      if (navigator.share) {
        await navigator.share({
          title: `${currentPodcast?.title} RSS Feed`,
          text: `Subscribe to ${currentPodcast?.title}`,
          url: rssUrl
        });
      } else {
        await navigator.clipboard.writeText(rssUrl);
        toast.success('RSS feed link copied to clipboard!');
      }
    } catch (error) {
      console.error('Failed to share RSS:', error);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        exit={{ y: 100 }}
        className="fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 shadow-2xl"
      >
        {/* Minimized player */}
        {isMinimized && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="p-2 sm:p-4"
          >
            <div className="flex items-center space-x-2 sm:space-x-4">
              {/* Artwork thumbnail */}
              <div className="flex-shrink-0">
                <img
                  src={currentEpisode.artwork || currentPodcast?.artwork || '/default-podcast.png'}
                  alt={currentEpisode.title}
                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg object-cover"
                />
              </div>

              {/* Episode info and progress */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1 sm:mb-2">
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs sm:text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                      {currentEpisode.title}
                    </h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate hidden sm:block">
                      {currentPodcast?.title}
                    </p>
                  </div>
                  
                  <button
                    onClick={actions.maximizePlayer}
                    className="ml-2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                </div>

                <ProgressBar
                  duration={duration}
                  currentTime={currentTime}
                  buffered={buffered}
                  chapters={chapters}
                  onSeek={actions.seek}
                  className="mb-1 sm:mb-2"
                />

                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              {/* Playback controls */}
              <div className="flex items-center space-x-1 sm:space-x-2">
                <button
                  onClick={() => actions.skipBackward(15)}
                  className="p-1.5 sm:p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors hidden sm:block"
                  disabled={isLoading}
                >
                  <SkipBack className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>

                <button
                  onClick={isPlaying ? actions.pause : actions.play}
                  disabled={isLoading}
                  className="p-2 sm:p-3 bg-primary-500 hover:bg-primary-600 text-white rounded-full transition-colors disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-4 h-4 sm:w-5 sm:h-5" />
                  ) : (
                    <Play className="w-4 h-4 sm:w-5 sm:h-5" />
                  )}
                </button>

                <button
                  onClick={() => actions.skipForward(30)}
                  className="p-1.5 sm:p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors hidden sm:block"
                  disabled={isLoading}
                >
                  <SkipForward className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>

              {/* Action buttons - Hidden on mobile for space */}
              <div className="hidden lg:flex items-center space-x-2">
                <SpeedControl
                  currentRate={playbackRate}
                  onRateChange={actions.setPlaybackRate}
                  speeds={PLAYBACK_SPEEDS}
                />

                <button
                  onClick={actions.toggleLike}
                  className={`p-2 transition-colors ${
                    liked 
                      ? 'text-red-500 hover:text-red-600' 
                      : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                </button>

                <div className="relative">
                  <button
                    onClick={() => setShowVolumeSlider(!showVolumeSlider)}
                    className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  >
                    {muted || volume === 0 ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>

                  <AnimatePresence>
                    {showVolumeSlider && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute bottom-full right-0 mb-2 p-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700"
                      >
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          value={muted ? 0 : volume}
                          onChange={(e) => actions.setVolume(parseFloat(e.target.value))}
                          className="w-20 h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  onClick={handleShare}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Expanded player */}
        {!isMinimized && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-6"
          >
            <div className="max-w-4xl mx-auto">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-4">
                  <img
                    src={currentEpisode.artwork || currentPodcast?.artwork || '/default-podcast.png'}
                    alt={currentEpisode.title}
                    className="w-16 h-16 rounded-xl object-cover"
                  />
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                      {currentEpisode.title}
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">
                      {currentPodcast?.title}
                    </p>
                    {currentChapter && (
                      <p className="text-sm text-blue-500">
                        {currentChapter.title}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  onClick={actions.minimizePlayer}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  <ChevronDown className="w-5 h-5" />
                </button>
              </div>

              {/* Progress and time */}
              <div className="mb-6">
                <ProgressBar
                  duration={duration}
                  currentTime={currentTime}
                  buffered={buffered}
                  chapters={chapters}
                  onSeek={actions.seek}
                  className="mb-2"
                />
                <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center space-x-6 mb-6">
                <button
                  onClick={() => actions.skipBackward(15)}
                  className="p-3 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
                  disabled={isLoading}
                >
                  <SkipBack className="w-6 h-6" />
                </button>

                <button
                  onClick={isPlaying ? actions.pause : actions.play}
                  disabled={isLoading}
                  className="p-4 bg-blue-500 hover:bg-blue-600 text-white rounded-full transition-colors disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="w-8 h-8 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-8 h-8" />
                  ) : (
                    <Play className="w-8 h-8" />
                  )}
                </button>

                <button
                  onClick={() => actions.skipForward(30)}
                  className="p-3 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
                  disabled={isLoading}
                >
                  <SkipForward className="w-6 h-6" />
                </button>
              </div>

              {/* Additional controls and actions */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <SpeedControl
                    currentRate={playbackRate}
                    onRateChange={actions.setPlaybackRate}
                    speeds={PLAYBACK_SPEEDS}
                  />
                  
                  <button
                    onClick={actions.toggleMute}
                    className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  >
                    {muted || volume === 0 ? (
                      <VolumeX className="w-5 h-5" />
                    ) : (
                      <Volume2 className="w-5 h-5" />
                    )}
                  </button>
                  
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={muted ? 0 : volume}
                    onChange={(e) => actions.setVolume(parseFloat(e.target.value))}
                    className="w-24 h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                <div className="flex items-center space-x-3">
                  <button
                    onClick={actions.toggleLike}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
                      liked 
                        ? 'bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400' 
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                    <span className="text-sm">Like</span>
                  </button>

                  <button
                    onClick={handleRSSShare}
                    className="flex items-center space-x-2 px-3 py-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 rounded-lg transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                    <span className="text-sm">Share RSS</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Click outside to close volume slider */}
        {showVolumeSlider && (
          <div 
            className="fixed inset-0 z-10"
            onClick={() => setShowVolumeSlider(false)}
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
};

export default PersistentPlayer;