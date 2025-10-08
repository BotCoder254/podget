import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAudio } from '../context/AudioContext';
import {
  Plus,
  Play,
  Pause,
  Edit,
  Trash2,
  Clock,
  Calendar,
  Eye,
  EyeOff,
  MoreHorizontal,
  FileText,
  AlertTriangle,
  BarChart3
} from 'lucide-react';
import { episodeApi, podcastApi } from '../services/api';

const EpisodesList = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { podcastId } = useParams();
  const [includeUnpublished, setIncludeUnpublished] = useState(true);
  const [selectedEpisodes, setSelectedEpisodes] = useState([]);
  
  // Audio player context
  const { currentEpisode, playerState, actions, PLAYER_STATES } = useAudio();

  // Handle playing an episode
  const handlePlayEpisode = async (episode, event) => {
    event.stopPropagation(); // Prevent navigation when clicking play
    
    const isCurrentEpisode = currentEpisode?.id === episode.id;
    const isPlaying = isCurrentEpisode && playerState === PLAYER_STATES.PLAYING;
    
    if (isCurrentEpisode && isPlaying) {
      actions.pause();
    } else if (isCurrentEpisode && !isPlaying) {
      actions.play();
    } else {
      // Load new episode
      await actions.loadEpisode(episode, podcast?.data);
      actions.play();
    }
  };

  // Get podcast info
  const { data: podcast } = useQuery({
    queryKey: ['podcast', podcastId],
    queryFn: () => podcastApi.getPodcast(podcastId),
    enabled: !!podcastId
  });

  // Get episodes
  const { data: episodes, isLoading } = useQuery({
    queryKey: ['podcast-episodes', podcastId, includeUnpublished],
    queryFn: () => episodeApi.getPodcastEpisodes(podcastId, includeUnpublished),
    enabled: !!podcastId
  });

  // Delete episode mutation
  const deleteEpisodeMutation = useMutation({
    mutationFn: episodeApi.deleteEpisode,
    onSuccess: () => {
      toast.success('Episode deleted successfully!');
      queryClient.invalidateQueries(['podcast-episodes', podcastId]);
      queryClient.invalidateQueries(['podcast', podcastId]);
    },
    onError: (error) => {
      toast.error(`Failed to delete episode: ${error.message}`);
    }
  });

  // Publish episode mutation
  const publishEpisodeMutation = useMutation({
    mutationFn: episodeApi.publishEpisode,
    onSuccess: () => {
      toast.success('Episode published successfully!');
      queryClient.invalidateQueries(['podcast-episodes', podcastId]);
      queryClient.invalidateQueries(['podcast', podcastId]);
    },
    onError: (error) => {
      toast.error(`Failed to publish episode: ${error.message}`);
    }
  });

  const formatDuration = (seconds) => {
    if (!seconds) return '0:00';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not published';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusBadge = (episode) => {
    if (episode.status === 'published' && episode.isPublished) {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200">
          <Eye className="h-3 w-3 mr-1" />
          Published
        </span>
      );
    } else if (episode.status === 'scheduled') {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
          <Calendar className="h-3 w-3 mr-1" />
          Scheduled
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200">
          <FileText className="h-3 w-3 mr-1" />
          Draft
        </span>
      );
    }
  };

  const handleDeleteEpisode = (episodeId) => {
    if (window.confirm('Are you sure you want to delete this episode? This action cannot be undone.')) {
      deleteEpisodeMutation.mutate(episodeId);
    }
  };

  const handlePublishEpisode = (episodeId) => {
    publishEpisodeMutation.mutate(episodeId);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-4"></div>
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Episodes
              </h1>
              {podcast && (
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                  Managing episodes for "{podcast.data.title}"
                </p>
              )}
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 mt-4 md:mt-0">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="includeUnpublished"
                  checked={includeUnpublished}
                  onChange={(e) => setIncludeUnpublished(e.target.checked)}
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                />
                <label htmlFor="includeUnpublished" className="text-sm text-gray-700 dark:text-gray-300">
                  Show drafts
                </label>
              </div>
              
              <button
                onClick={() => navigate(`/podcasts/${podcastId}/episodes/create`)}
                className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Episode
              </button>
            </div>
          </div>
        </motion.div>

        {/* Episodes Grid */}
        {episodes?.data?.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-12"
          >
            <FileText className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-white">
              No episodes yet
            </h3>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Get started by creating your first episode.
            </p>
            <button
              onClick={() => navigate(`/podcasts/${podcastId}/episodes/create`)}
              className="mt-4 inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Episode
            </button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {episodes?.data?.map((episode, index) => (
              <motion.div
                key={episode.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 cursor-pointer" onClick={() => navigate(`/episodes/${episode.id}`)}>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                            {episode.episodeNumber && (
                              <span className="text-gray-500 dark:text-gray-400 mr-2">
                                #{episode.episodeNumber}
                              </span>
                            )}
                            {episode.title}
                          </h3>
                          {getStatusBadge(episode)}
                          {episode.explicitContent && (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200">
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              Explicit
                            </span>
                          )}
                        </div>
                        
                        <p className="text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
                          {episode.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                          {episode.duration > 0 && (
                            <div className="flex items-center">
                              <Clock className="h-4 w-4 mr-1" />
                              {formatDuration(episode.duration)}
                            </div>
                          )}
                          
                          {episode.season && (
                            <div>Season {episode.season}</div>
                          )}
                          
                          <div className="flex items-center">
                            <Calendar className="h-4 w-4 mr-1" />
                            {episode.isPublished && episode.publishedAt ? 
                              `Published ${formatDate(episode.publishedAt)}` : 
                              episode.status === 'scheduled' && episode.scheduledAt ?
                              `Scheduled for ${formatDate(episode.scheduledAt)}` :
                              `Created ${formatDate(episode.createdAt)}`
                            }
                          </div>
                        </div>

                        {/* Tags */}
                        {episode.tags && episode.tags.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-3">
                            {episode.tags.map((tag, tagIndex) => (
                              <span
                                key={tagIndex}
                                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium 
                                         bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center space-x-2 ml-4">
                        {/* Play button - only show for published episodes */}
                        {episode.isPublished && episode.audioUrl && (
                          <button
                            onClick={(e) => handlePlayEpisode(episode, e)}
                            className={`p-2 rounded-lg transition-colors ${
                              currentEpisode?.id === episode.id && playerState === PLAYER_STATES.PLAYING
                                ? 'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900'
                                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                            }`}
                            title={currentEpisode?.id === episode.id && playerState === PLAYER_STATES.PLAYING ? 'Pause' : 'Play'}
                          >
                            {currentEpisode?.id === episode.id && playerState === PLAYER_STATES.PLAYING ? (
                              <Pause className="h-4 w-4" />
                            ) : (
                              <Play className="h-4 w-4" />
                            )}
                          </button>
                        )}
                        
                        {!episode.isPublished && episode.status === 'draft' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePublishEpisode(episode.id);
                            }}
                            disabled={publishEpisodeMutation.isLoading}
                            className="p-2 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900 rounded-lg transition-colors"
                            title="Publish episode"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        )}
                        
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/episodes/${episode.id}/edit`);
                          }}
                          className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900 rounded-lg transition-colors"
                          title="Edit episode"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/episodes/${episode.id}/analytics`);
                          }}
                          className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900 rounded-lg transition-colors"
                          title="View analytics"
                        >
                          <BarChart3 className="h-4 w-4" />
                        </button>
                        
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteEpisode(episode.id);
                          }}
                          disabled={deleteEpisodeMutation.isLoading}
                          className="p-2 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900 rounded-lg transition-colors"
                          title="Delete episode"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default EpisodesList;