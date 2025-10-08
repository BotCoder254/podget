import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  Upload,
  Globe,
  Lock,
  AlertTriangle,
  ImageIcon,
  Loader2,
  Check,
  X
} from 'lucide-react';
import { podcastApi, uploadApi } from '../services/api';

const categories = [
  'Arts', 'Business', 'Comedy', 'Education', 'Fiction', 'Government', 'Health & Fitness',
  'History', 'Kids & Family', 'Leisure', 'Music', 'News', 'Religion & Spirituality',
  'Science', 'Society & Culture', 'Sports', 'Technology', 'True Crime', 'TV & Film'
];

const languages = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'ar', name: 'Arabic' },
];

const CreatePodcast = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    shortDescription: '',
    category: '',
    language: 'en',
    website: '',
    isPublic: true,
    explicitContent: false,
    artworkUrl: ''
  });

  const [artwork, setArtwork] = useState(null);
  const [artworkPreview, setArtworkPreview] = useState(null);
  const [uploadingArtwork, setUploadingArtwork] = useState(false);

  // Create podcast mutation
  const createPodcastMutation = useMutation({
    mutationFn: podcastApi.createPodcast,
    onSuccess: (response) => {
      toast.success('Podcast created successfully!');
      queryClient.invalidateQueries(['podcasts']);
      navigate('/podcasts');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to create podcast');
    },
  });

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleArtworkChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be smaller than 5MB');
      return;
    }

    setArtwork(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => setArtworkPreview(e.target.result);
    reader.readAsDataURL(file);

    // Upload artwork
    try {
      setUploadingArtwork(true);
      
      // Get presigned URL
      const { uploadUrl, path } = await uploadApi.getPresignedUrl('artwork');
      
      // Upload file
      await uploadApi.uploadFile(uploadUrl, file);
      
      // Update form data with artwork path
      setFormData(prev => ({
        ...prev,
        artworkUrl: path
      }));
      
      toast.success('Artwork uploaded successfully');
    } catch (error) {
      toast.error('Failed to upload artwork');
      console.error('Upload error:', error);
    } finally {
      setUploadingArtwork(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title || !formData.description || !formData.category) {
      toast.error('Please fill in all required fields');
      return;
    }

    createPodcastMutation.mutate(formData);
  };

  return (
    <div className="min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 sm:mb-8"
        >
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Create New Podcast
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Set up your podcast channel and start sharing your content with the world
          </p>
        </motion.div>

        <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
            {/* Main Form Fields */}
            <div className="lg:col-span-2 space-y-6">
              {/* Title */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Podcast Title *
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
                  placeholder="Enter your podcast title"
                  required
                />
              </motion.div>

              {/* Short Description */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Short Description
                </label>
                <input
                  type="text"
                  name="shortDescription"
                  value={formData.shortDescription}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
                  placeholder="Brief tagline for your podcast"
                  maxLength={150}
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {formData.shortDescription.length}/150 characters
                </p>
              </motion.div>

              {/* Long Description */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Description *
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={6}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent resize-none"
                  placeholder="Describe what your podcast is about, who it's for, and what listeners can expect"
                  required
                />
              </motion.div>

              {/* Category and Language */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                    Category *
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
                    required
                  >
                    <option value="">Select a category</option>
                    {categories.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                    Language
                  </label>
                  <select
                    name="language"
                    value={formData.language}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
                  >
                    {languages.map((lang) => (
                      <option key={lang.code} value={lang.code}>{lang.name}</option>
                    ))}
                  </select>
                </motion.div>
              </div>

              {/* Website */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
              >
                <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Website URL
                </label>
                <input
                  type="url"
                  name="website"
                  value={formData.website}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
                  placeholder="https://your-website.com"
                />
              </motion.div>

              {/* Settings */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
                className="space-y-4"
              >
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Settings</h3>
                
                {/* Public/Private */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-gray-800">
                  <div className="flex items-center space-x-3">
                    {formData.isPublic ? (
                      <Globe size={20} className="text-green-500" />
                    ) : (
                      <Lock size={20} className="text-gray-500" />
                    )}
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">
                        {formData.isPublic ? 'Public' : 'Private'}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {formData.isPublic 
                          ? 'Anyone can discover and listen to your podcast'
                          : 'Only you can access this podcast'
                        }
                      </div>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      name="isPublic"
                      checked={formData.isPublic}
                      onChange={handleInputChange}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                {/* Explicit Content */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-gray-800">
                  <div className="flex items-center space-x-3">
                    <AlertTriangle size={20} className={formData.explicitContent ? "text-red-500" : "text-gray-500"} />
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">
                        Explicit Content
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        Mark if your podcast contains explicit language or adult content
                      </div>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      name="explicitContent"
                      checked={formData.explicitContent}
                      onChange={handleInputChange}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-red-300 dark:peer-focus:ring-red-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-red-600"></div>
                  </label>
                </div>
              </motion.div>
            </div>

            {/* Artwork Upload */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.8 }}
              className="space-y-4"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Artwork</h3>
              
              <div className="relative">
                <input
                  type="file"
                  id="artwork"
                  accept="image/*"
                  onChange={handleArtworkChange}
                  className="hidden"
                />
                
                <label
                  htmlFor="artwork"
                  className={`
                    relative block w-full aspect-square rounded-xl border-2 border-dashed cursor-pointer transition-colors
                    ${artworkPreview 
                      ? 'border-gray-300 dark:border-gray-600' 
                      : 'border-gray-300 dark:border-gray-600 hover:border-blue-400 dark:hover:border-blue-500'
                    }
                  `}
                >
                  {artworkPreview ? (
                    <div className="relative w-full h-full">
                      <img
                        src={artworkPreview}
                        alt="Artwork preview"
                        className="w-full h-full object-cover rounded-xl"
                      />
                      {uploadingArtwork && (
                        <div className="absolute inset-0 bg-black bg-opacity-50 rounded-xl flex items-center justify-center">
                          <Loader2 size={32} className="text-white animate-spin" />
                        </div>
                      )}
                      {formData.artworkUrl && !uploadingArtwork && (
                        <div className="absolute top-2 right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                          <Check size={16} className="text-white" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400">
                      <ImageIcon size={48} className="mb-4" />
                      <span className="text-sm font-medium">Upload Artwork</span>
                      <span className="text-xs mt-1 text-center px-2">
                        Square image recommended<br />
                        (1400x1400px minimum)
                      </span>
                    </div>
                  )}
                </label>
              </div>
              
              <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
                <p>• Square aspect ratio required</p>
                <p>• Minimum 1400x1400px</p>
                <p>• JPG or PNG format</p>
                <p>• Maximum 5MB</p>
              </div>
            </motion.div>
          </div>

          {/* Submit Button */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="flex flex-col sm:flex-row justify-end space-y-4 sm:space-y-0 sm:space-x-4 pt-6 border-t border-gray-200 dark:border-gray-700"
          >
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-6 py-3 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Cancel
            </button>
            
            <button
              type="submit"
              disabled={createPodcastMutation.isLoading || uploadingArtwork}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {createPodcastMutation.isLoading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <span>Create Podcast</span>
              )}
            </button>
          </motion.div>
        </form>
      </div>
    </div>
  );
};

export default CreatePodcast;