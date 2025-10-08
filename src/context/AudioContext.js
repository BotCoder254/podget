import React, { createContext, useContext, useReducer, useRef, useEffect } from 'react';
import { episodeApi } from '../services/api';

const AudioContext = createContext();

// Audio player states
const PLAYER_STATES = {
  IDLE: 'idle',
  LOADING: 'loading',
  PLAYING: 'playing',
  PAUSED: 'paused',
  ENDED: 'ended',
  ERROR: 'error'
};

// Playback speeds
const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 2];

// Initial state
const initialState = {
  // Current episode data
  currentEpisode: null,
  currentPodcast: null,
  
  // Player state
  playerState: PLAYER_STATES.IDLE,
  duration: 0,
  currentTime: 0,
  buffered: 0,
  volume: 1,
  muted: false,
  playbackRate: 1,
  
  // UI state
  showPlayer: false,
  isMinimized: true,
  
  // Play tracking
  playSessionId: null,
  lastHeartbeat: 0,
  totalListenTime: 0,
  
  // Chapter markers
  chapters: [],
  currentChapter: null,
  
  // User interactions
  liked: false,
  
  // Error handling
  error: null
};

// Action types
const ACTIONS = {
  LOAD_EPISODE: 'LOAD_EPISODE',
  PLAY: 'PLAY',
  PAUSE: 'PAUSE',
  STOP: 'STOP',
  SEEK: 'SEEK',
  SET_DURATION: 'SET_DURATION',
  SET_CURRENT_TIME: 'SET_CURRENT_TIME',
  SET_BUFFERED: 'SET_BUFFERED',
  SET_VOLUME: 'SET_VOLUME',
  TOGGLE_MUTE: 'TOGGLE_MUTE',
  SET_PLAYBACK_RATE: 'SET_PLAYBACK_RATE',
  TOGGLE_PLAYER: 'TOGGLE_PLAYER',
  MINIMIZE_PLAYER: 'MINIMIZE_PLAYER',
  MAXIMIZE_PLAYER: 'MAXIMIZE_PLAYER',
  SET_CHAPTERS: 'SET_CHAPTERS',
  SET_CURRENT_CHAPTER: 'SET_CURRENT_CHAPTER',
  TOGGLE_LIKE: 'TOGGLE_LIKE',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  START_PLAY_SESSION: 'START_PLAY_SESSION',
  UPDATE_LISTEN_TIME: 'UPDATE_LISTEN_TIME'
};

// Reducer function
function audioReducer(state, action) {
  switch (action.type) {
    case ACTIONS.LOAD_EPISODE:
      return {
        ...state,
        currentEpisode: action.episode,
        currentPodcast: action.podcast,
        playerState: PLAYER_STATES.LOADING,
        showPlayer: true,
        currentTime: action.startTime || 0,
        chapters: action.episode.chapterMarkers || [],
        liked: action.episode.userHasLiked || false,
        error: null
      };

    case ACTIONS.PLAY:
      return {
        ...state,
        playerState: PLAYER_STATES.PLAYING,
        error: null
      };

    case ACTIONS.PAUSE:
      return {
        ...state,
        playerState: PLAYER_STATES.PAUSED
      };

    case ACTIONS.STOP:
      return {
        ...state,
        playerState: PLAYER_STATES.IDLE,
        currentTime: 0
      };

    case ACTIONS.SEEK:
      return {
        ...state,
        currentTime: action.time
      };

    case ACTIONS.SET_DURATION:
      return {
        ...state,
        duration: action.duration
      };

    case ACTIONS.SET_CURRENT_TIME:
      const newTime = action.time;
      const currentChapter = state.chapters.find(chapter => 
        newTime >= chapter.startTime && newTime < (chapter.endTime || state.duration)
      );
      
      return {
        ...state,
        currentTime: newTime,
        currentChapter: currentChapter || null
      };

    case ACTIONS.SET_BUFFERED:
      return {
        ...state,
        buffered: action.buffered
      };

    case ACTIONS.SET_VOLUME:
      return {
        ...state,
        volume: action.volume,
        muted: action.volume === 0
      };

    case ACTIONS.TOGGLE_MUTE:
      return {
        ...state,
        muted: !state.muted
      };

    case ACTIONS.SET_PLAYBACK_RATE:
      return {
        ...state,
        playbackRate: action.rate
      };

    case ACTIONS.TOGGLE_PLAYER:
      return {
        ...state,
        showPlayer: !state.showPlayer
      };

    case ACTIONS.MINIMIZE_PLAYER:
      return {
        ...state,
        isMinimized: true
      };

    case ACTIONS.MAXIMIZE_PLAYER:
      return {
        ...state,
        isMinimized: false
      };

    case ACTIONS.SET_CHAPTERS:
      return {
        ...state,
        chapters: action.chapters
      };

    case ACTIONS.TOGGLE_LIKE:
      return {
        ...state,
        liked: !state.liked
      };

    case ACTIONS.SET_ERROR:
      return {
        ...state,
        error: action.error,
        playerState: PLAYER_STATES.ERROR
      };

    case ACTIONS.CLEAR_ERROR:
      return {
        ...state,
        error: null
      };

    case ACTIONS.START_PLAY_SESSION:
      return {
        ...state,
        playSessionId: action.sessionId,
        lastHeartbeat: Date.now(),
        totalListenTime: 0
      };

    case ACTIONS.UPDATE_LISTEN_TIME:
      return {
        ...state,
        totalListenTime: state.totalListenTime + action.duration,
        lastHeartbeat: Date.now()
      };

    default:
      return state;
  }
}

// Audio Context Provider
export function AudioProvider({ children }) {
  const [state, dispatch] = useReducer(audioReducer, initialState);
  const audioRef = useRef(null);
  const heartbeatIntervalRef = useRef(null);

  // Create audio element
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = 'metadata';
      
      // Audio event listeners
      const audio = audioRef.current;
      
      const handleLoadedMetadata = () => {
        dispatch({ type: ACTIONS.SET_DURATION, duration: audio.duration });
      };
      
      const handleTimeUpdate = () => {
        dispatch({ type: ACTIONS.SET_CURRENT_TIME, time: audio.currentTime });
      };
      
      const handleProgress = () => {
        if (audio.buffered.length > 0) {
          const buffered = audio.buffered.end(audio.buffered.length - 1);
          dispatch({ type: ACTIONS.SET_BUFFERED, buffered });
        }
      };
      
      const handlePlay = () => {
        dispatch({ type: ACTIONS.PLAY });
      };
      
      const handlePause = () => {
        dispatch({ type: ACTIONS.PAUSE });
      };
      
      const handleEnded = () => {
        dispatch({ type: ACTIONS.STOP });
        stopHeartbeat();
        // Track completion
        if (state.currentEpisode) {
          trackPlayEvent('completed', state.currentTime, state.duration);
        }
      };
      
      const handleError = (e) => {
        dispatch({ type: ACTIONS.SET_ERROR, error: 'Failed to load audio' });
        stopHeartbeat();
      };
      
      const handleVolumeChange = () => {
        dispatch({ type: ACTIONS.SET_VOLUME, volume: audio.volume });
      };
      
      audio.addEventListener('loadedmetadata', handleLoadedMetadata);
      audio.addEventListener('timeupdate', handleTimeUpdate);
      audio.addEventListener('progress', handleProgress);
      audio.addEventListener('play', handlePlay);
      audio.addEventListener('pause', handlePause);
      audio.addEventListener('ended', handleEnded);
      audio.addEventListener('error', handleError);
      audio.addEventListener('volumechange', handleVolumeChange);
      
      return () => {
        audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
        audio.removeEventListener('timeupdate', handleTimeUpdate);
        audio.removeEventListener('progress', handleProgress);
        audio.removeEventListener('play', handlePlay);
        audio.removeEventListener('pause', handlePause);
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('error', handleError);
        audio.removeEventListener('volumechange', handleVolumeChange);
      };
    }
  }, []);

  // Update audio properties when state changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = state.muted ? 0 : state.volume;
      audioRef.current.playbackRate = state.playbackRate;
    }
  }, [state.volume, state.muted, state.playbackRate]);

  // Heartbeat for play tracking
  const startHeartbeat = () => {
    stopHeartbeat(); // Clear any existing interval
    
    heartbeatIntervalRef.current = setInterval(() => {
      if (state.playerState === PLAYER_STATES.PLAYING && state.currentEpisode) {
        trackPlayEvent('heartbeat', state.currentTime, state.duration);
        dispatch({ type: ACTIONS.UPDATE_LISTEN_TIME, duration: 5 }); // 5 second intervals
      }
    }, 5000); // Send heartbeat every 5 seconds
  };

  const stopHeartbeat = () => {
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
      heartbeatIntervalRef.current = null;
    }
  };

  // Track play events
  const trackPlayEvent = async (eventType, position, duration) => {
    if (!state.currentEpisode) return;
    
    try {
      await episodeApi.trackPlay(state.currentEpisode.id, {
        eventType,
        position,
        duration,
        sessionId: state.playSessionId,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to track play event:', error);
    }
  };

  // Action creators
  const actions = {
    loadEpisode: async (episode, podcast, startTime = 0) => {
      try {
        dispatch({ type: ACTIONS.CLEAR_ERROR });
        dispatch({ 
          type: ACTIONS.LOAD_EPISODE, 
          episode, 
          podcast, 
          startTime 
        });
        
        // Load audio source
        if (audioRef.current) {
          audioRef.current.src = episode.audioUrl;
          audioRef.current.currentTime = startTime;
        }
        
        // Start play session
        const sessionId = Date.now().toString();
        dispatch({ type: ACTIONS.START_PLAY_SESSION, sessionId });
        
      } catch (error) {
        dispatch({ type: ACTIONS.SET_ERROR, error: error.message });
      }
    },

    play: async () => {
      if (audioRef.current && state.currentEpisode) {
        try {
          await audioRef.current.play();
          startHeartbeat();
          
          // Track play start
          trackPlayEvent('start', state.currentTime, state.duration);
          
        } catch (error) {
          dispatch({ type: ACTIONS.SET_ERROR, error: 'Failed to play audio' });
        }
      }
    },

    pause: () => {
      if (audioRef.current) {
        audioRef.current.pause();
        stopHeartbeat();
        
        // Track pause
        if (state.currentEpisode) {
          trackPlayEvent('pause', state.currentTime, state.duration);
        }
      }
    },

    stop: () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      stopHeartbeat();
      dispatch({ type: ACTIONS.STOP });
    },

    seek: (time) => {
      if (audioRef.current) {
        audioRef.current.currentTime = Math.max(0, Math.min(time, state.duration));
        dispatch({ type: ACTIONS.SEEK, time });
      }
    },

    skipBackward: (seconds = 15) => {
      const newTime = Math.max(0, state.currentTime - seconds);
      actions.seek(newTime);
    },

    skipForward: (seconds = 30) => {
      const newTime = Math.min(state.duration, state.currentTime + seconds);
      actions.seek(newTime);
    },

    setVolume: (volume) => {
      dispatch({ type: ACTIONS.SET_VOLUME, volume });
    },

    toggleMute: () => {
      dispatch({ type: ACTIONS.TOGGLE_MUTE });
    },

    setPlaybackRate: (rate) => {
      dispatch({ type: ACTIONS.SET_PLAYBACK_RATE, rate });
    },

    togglePlayer: () => {
      dispatch({ type: ACTIONS.TOGGLE_PLAYER });
    },

    minimizePlayer: () => {
      dispatch({ type: ACTIONS.MINIMIZE_PLAYER });
    },

    maximizePlayer: () => {
      dispatch({ type: ACTIONS.MAXIMIZE_PLAYER });
    },

    toggleLike: async () => {
      if (!state.currentEpisode) return;
      
      try {
        // Optimistic update
        dispatch({ type: ACTIONS.TOGGLE_LIKE });
        
        // API call
        await episodeApi.toggleLike(state.currentEpisode.id);
        
      } catch (error) {
        // Revert optimistic update
        dispatch({ type: ACTIONS.TOGGLE_LIKE });
        console.error('Failed to toggle like:', error);
      }
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopHeartbeat();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  return (
    <AudioContext.Provider value={{ 
      ...state, 
      actions, 
      PLAYER_STATES, 
      PLAYBACK_SPEEDS 
    }}>
      {children}
    </AudioContext.Provider>
  );
}

// Hook to use audio context
export function useAudio() {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
}