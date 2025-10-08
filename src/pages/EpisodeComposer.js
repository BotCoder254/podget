import React, { useState, useRef, useCallback } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  UploadCloud,
  File,
  Play,
  Pause,
  Loader2,
  Check,
  X,
  Calendar,
  Clock,
  AlertTriangle,
  FileAudio,
  Hash,
  Type,
  AlignLeft,
  Tag,
  Bookmark
} from 'lucide-react';
import { podcastApi, uploadApi, episodeApi } from '../services/api';

const EpisodeComposer = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { podcastId } = useParams();
  const fileInputRef = useRef(null);
  const audioRef = useRef(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    showNotes: '',
    transcript: '',
    duration: 0,
    episodeNumber: 0,
    season: 1,
    status: 'draft',
    explicitContent: false,
    scheduledAt: null,
    tags: [],
    chapterMarkers: []
  });

  const [audioFile, setAudioFile] = useState(null);
  const [audioPreview, setAudioPreview] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedS3Key, setUploadedS3Key] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [newChapter, setNewChapter] = useState({ timestamp: '', title: '' });
  const [showSchedule, setShowSchedule] = useState(false);

  // Get podcast info
  const { data: podcast } = useQuery({
    queryKey: ['podcast', podcastId],
    queryFn: () => podcastApi.getPodcast(podcastId),
    enabled: !!podcastId
  });

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: ({ file, options }) => uploadApi.uploadAudio(file, options),
    onSuccess: (data) => {
      console.log('Upload success data:', data);
      setUploadedS3Key(data.s3Key);
      toast.success('Audio file uploaded successfully!');
    },
    onError: (error) => {
      console.error('Upload mutation error:', error);
      toast.error(`Upload failed: ${error.message}`);
      setIsUploading(false);
      setUploadProgress(0);
    }
  });

  // Create episode mutation
  const createEpisodeMutation = useMutation({
    mutationFn: (episodeData) => episodeApi.createEpisode(podcastId, episodeData),
    onSuccess: (data) => {
      toast.success('Episode created successfully!');
      queryClient.invalidateQueries(['podcast-episodes', podcastId]);
      queryClient.invalidateQueries(['podcast', podcastId]);
      navigate(`/podcasts/${podcastId}/episodes`);
    },
    onError: (error) => {
      toast.error(`Failed to create episode: ${error.message}`);
    }
  });

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    const audioFile = files.find(file => file.type.startsWith('audio/'));
    if (audioFile) {
      handleFileSelect(audioFile);
    }
  }, []);

  const handleFileSelect = async (file) => {
    if (!file.type.startsWith('audio/')) {
      toast.error('Please select an audio file');
      return;
    }

    setAudioFile(file);
    setIsUploading(true);
    setUploadProgress(0);

    // Create audio preview
    const url = URL.createObjectURL(file);
    setAudioPreview(url);

    // Get audio duration
    const audio = new Audio(url);
    audio.addEventListener('loadedmetadata', () => {
      setFormData(prev => ({
        ...prev,
        duration: Math.floor(audio.duration)
      }));
    });

    try {
      // Upload with progress tracking
      const uploadData = await uploadMutation.mutateAsync({
        file,
        options: {
          onUploadProgress: (progressEvent) => {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(progress);
          }
        }
      });
      setIsUploading(false);
    } catch (error) {
      console.error('Upload error:', error);
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const toggleAudioPlayback = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const addChapterMarker = () => {
    if (newChapter.timestamp && newChapter.title) {
      const timestamp = parseInt(newChapter.timestamp);
      if (timestamp >= 0 && timestamp <= formData.duration) {
        setFormData(prev => ({
          ...prev,
          chapterMarkers: [...prev.chapterMarkers, { timestamp, title: newChapter.title }]
        }));
        setNewChapter({ timestamp: '', title: '' });
      }
    }
  };

  const removeChapterMarker = (index) => {
    setFormData(prev => ({
      ...prev,
      chapterMarkers: prev.chapterMarkers.filter((_, i) => i !== index)
    }));
  };

  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSaveDraft = () => {
    if (!formData.title.trim()) {
      toast.error('Episode title is required');
      return;
    }
    if (!uploadedS3Key) {
      toast.error('Please upload an audio file');
      return;
    }

    const episodeData = {
      ...formData,
      s3Key: uploadedS3Key,
      status: 'draft',
      episodeNumber: parseInt(formData.episodeNumber) || 0,
      season: parseInt(formData.season) || 1,
      duration: parseInt(formData.duration) || 0
    };

    createEpisodeMutation.mutate(episodeData);
  };

  const handlePublish = () => {
    if (!formData.title.trim() || !formData.description.trim()) {
      toast.error('Title and description are required for publishing');
      return;
    }
    if (!uploadedS3Key) {
      toast.error('Please upload an audio file');
      return;
    }

    const episodeData = {
      ...formData,
      s3Key: uploadedS3Key,
      status: showSchedule && formData.scheduledAt ? 'scheduled' : 'published',
      episodeNumber: parseInt(formData.episodeNumber) || 0,
      season: parseInt(formData.season) || 1,
      duration: parseInt(formData.duration) || 0
    };

    createEpisodeMutation.mutate(episodeData);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Create New Episode
              </h1>
              {podcast && (
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                  Adding episode to "{podcast.data.title}"
                </p>
              )}
            </div>
          </div>
        </motion.div>

        {/* Audio Upload Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-8"
        >
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Audio File
          </h2>

          {!audioFile && (
            <div
              className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                isDragOver
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
                  : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                onChange={handleFileInputChange}
                className="hidden"
              />
              
              <UploadCloud 
                className={`mx-auto h-12 w-12 ${
                  isDragOver ? 'text-indigo-500' : 'text-gray-400'
                }`} 
              />
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500"
                >
                  Click to upload
                </button>{' '}
                or drag and drop your audio file
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                Supports MP3, WAV, FLAC up to 500MB
              </p>
            </div>
          )}

          {isUploading && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <FileAudio className="h-5 w-5 text-indigo-500" />
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {audioFile?.name}
                  </span>
                </div>
                <span className="text-sm text-gray-500">{uploadProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${uploadProgress}%` }}
                  className="bg-indigo-500 h-2 rounded-full"
                  transition={{ duration: 0.3 }}
                />
              </div>
            </motion.div>
          )}

          {audioFile && !isUploading && uploadedS3Key && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0">
                    <Check className="h-5 w-5 text-green-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-green-800 dark:text-green-200">
                      {audioFile.name}
                    </p>
                    <p className="text-sm text-green-600 dark:text-green-300">
                      Duration: {formatDuration(formData.duration)} • File uploaded successfully
                    </p>
                  </div>
                </div>
                {audioPreview && (
                  <button
                    onClick={toggleAudioPlayback}
                    className="ml-4 p-2 bg-green-100 dark:bg-green-800 rounded-full hover:bg-green-200 dark:hover:bg-green-700"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4 text-green-600 dark:text-green-300" />
                    ) : (
                      <Play className="h-4 w-4 text-green-600 dark:text-green-300" />
                    )}
                  </button>
                )}
              </div>
              {audioPreview && (
                <audio
                  ref={audioRef}
                  src={audioPreview}
                  onEnded={() => setIsPlaying(false)}
                  className="hidden"
                />
              )}
            </motion.div>
          )}
        </motion.div>

        {/* Episode Details Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-8"
        >
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
            Episode Details
          </h2>

          <div className="space-y-6">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <Type className="inline h-4 w-4 mr-2" />
                Episode Title *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="Enter episode title"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                         focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            {/* Episode Number & Season */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  <Hash className="inline h-4 w-4 mr-2" />
                  Episode Number
                </label>
                <input
                  type="number"
                  name="episodeNumber"
                  value={formData.episodeNumber}
                  onChange={handleInputChange}
                  min="0"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                           bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                           focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Season
                </label>
                <input
                  type="number"
                  name="season"
                  value={formData.season}
                  onChange={handleInputChange}
                  min="1"
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                           bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                           focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <AlignLeft className="inline h-4 w-4 mr-2" />
                Description *
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={4}
                placeholder="Describe your episode..."
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                         focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
              />
            </div>

            {/* Show Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <Bookmark className="inline h-4 w-4 mr-2" />
                Show Notes (Markdown supported)
              </label>
              <textarea
                name="showNotes"
                value={formData.showNotes}
                onChange={handleInputChange}
                rows={6}
                placeholder="# Episode Show Notes

## Links
- [Link 1](https://example.com)

## Topics Covered
- Topic 1
- Topic 2"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                         focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none font-mono text-sm"
              />
            </div>

            {/* Transcript */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Transcript (Optional)
              </label>
              <textarea
                name="transcript"
                value={formData.transcript}
                onChange={handleInputChange}
                rows={4}
                placeholder="Paste episode transcript here..."
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                         focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
              />
            </div>

            {/* Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <Tag className="inline h-4 w-4 mr-2" />
                Tags
              </label>
              <div className="flex flex-wrap gap-2 mb-2">
                {formData.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium 
                             bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200"
                  >
                    {tag}
                    <button
                      onClick={() => removeTag(tag)}
                      className="ml-1 hover:text-indigo-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                  placeholder="Add a tag..."
                  className="flex-1 px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-lg 
                           bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                           focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
                <button
                  onClick={addTag}
                  className="px-3 py-1 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Explicit Content */}
            <div className="flex items-center space-x-3">
              <input
                type="checkbox"
                name="explicitContent"
                id="explicitContent"
                checked={formData.explicitContent}
                onChange={handleInputChange}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
              <label htmlFor="explicitContent" className="flex items-center text-sm text-gray-700 dark:text-gray-300">
                <AlertTriangle className="h-4 w-4 mr-2 text-orange-500" />
                This episode contains explicit content
              </label>
            </div>

            {/* Schedule Publishing */}
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <input
                  type="checkbox"
                  id="schedulePublish"
                  checked={showSchedule}
                  onChange={(e) => setShowSchedule(e.target.checked)}
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                />
                <label htmlFor="schedulePublish" className="flex items-center text-sm text-gray-700 dark:text-gray-300">
                  <Calendar className="h-4 w-4 mr-2" />
                  Schedule for later
                </label>
              </div>
              
              {showSchedule && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                >
                  <input
                    type="datetime-local"
                    name="scheduledAt"
                    value={formData.scheduledAt || ''}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      scheduledAt: e.target.value ? new Date(e.target.value).toISOString() : null
                    }))}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                             bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                             focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </motion.div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex flex-col sm:flex-row gap-4 justify-end"
        >
          <button
            onClick={() => navigate(`/podcasts/${podcastId}`)}
            className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 
                     rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            Cancel
          </button>
          
          <button
            onClick={handleSaveDraft}
            disabled={createEpisodeMutation.isLoading || !uploadedS3Key || !formData.title.trim()}
            className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 
                     disabled:opacity-50 disabled:cursor-not-allowed
                     flex items-center space-x-2 transition-colors"
          >
            {createEpisodeMutation.isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <File className="h-4 w-4" />
            )}
            <span>Save Draft</span>
          </button>

          <button
            onClick={handlePublish}
            disabled={createEpisodeMutation.isLoading || !uploadedS3Key || !formData.title.trim() || !formData.description.trim()}
            className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 
                     disabled:opacity-50 disabled:cursor-not-allowed
                     flex items-center space-x-2 transition-colors"
          >
            {createEpisodeMutation.isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : showSchedule && formData.scheduledAt ? (
              <Calendar className="h-4 w-4" />
            ) : (
              <UploadCloud className="h-4 w-4" />
            )}
            <span>
              {showSchedule && formData.scheduledAt ? 'Schedule Episode' : 'Publish Now'}
            </span>
          </button>
        </motion.div>
      </div>
    </div>
  );
};

export default EpisodeComposer;