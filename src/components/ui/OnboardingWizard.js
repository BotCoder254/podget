import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Upload, 
  Image as ImageIcon, 
  Mic,
  Check,
  Sparkles
} from 'lucide-react';
import { toast } from 'react-toastify';

const OnboardingWizard = ({ isOpen, onClose, onComplete }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    artworkFile: null,
    artworkPreview: null,
    episodeTitle: '',
    episodeDescription: '',
    audioFile: null,
    skipFirstEpisode: false
  });

  const steps = [
    {
      id: 'basic-info',
      title: 'Basic Information',
      description: 'Tell us about your podcast',
      icon: Mic
    },
    {
      id: 'artwork',
      title: 'Upload Artwork',
      description: 'Make your podcast stand out',
      icon: ImageIcon
    },
    {
      id: 'first-episode',
      title: 'First Episode',
      description: 'Upload your first episode or skip for now',
      icon: Upload
    }
  ];

  const categories = [
    'Technology', 'Business', 'Health & Fitness', 'Education',
    'Comedy', 'News & Politics', 'Society & Culture', 'Science',
    'Arts', 'Sports', 'Music', 'True Crime'
  ];

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = (field, file) => {
    if (field === 'artworkFile' && file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setFormData(prev => ({
          ...prev,
          [field]: file,
          artworkPreview: e.target.result
        }));
      };
      reader.readAsDataURL(file);
    } else {
      setFormData(prev => ({ ...prev, [field]: file }));
    }
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    try {
      // Here you would typically call your API to create the podcast
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate API call
      
      toast.success('🎉 Podcast created successfully!', {
        position: 'top-right',
        autoClose: 5000,
        hideProgressBar: false,
      });
      
      onComplete(formData);
      onClose();
    } catch (error) {
      toast.error('Failed to create podcast. Please try again.', {
        position: 'top-right',
        autoClose: 5000,
        hideProgressBar: false,
      });
    }
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 0:
        return formData.title && formData.description && formData.category;
      case 1:
        return formData.artworkFile;
      case 2:
        return formData.skipFirstEpisode || (formData.episodeTitle && formData.episodeDescription);
      default:
        return true;
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-primary-500 rounded-xl flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Create Your First Podcast
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Step {currentStep + 1} of {steps.length}
                </p>
              </div>
            </div>
            
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800">
            <div className="flex justify-between mb-2">
              {steps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div key={step.id} className="flex items-center">
                    <motion.div
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        index <= currentStep
                          ? 'bg-primary-500 text-white'
                          : 'bg-gray-200 dark:bg-gray-700 text-gray-500'
                      }`}
                      animate={{
                        scale: index === currentStep ? 1.1 : 1,
                      }}
                    >
                      {index < currentStep ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Icon className="w-4 h-4" />
                      )}
                    </motion.div>
                    {index < steps.length - 1 && (
                      <div
                        className={`w-16 h-1 mx-2 ${
                          index < currentStep
                            ? 'bg-primary-500'
                            : 'bg-gray-200 dark:bg-gray-700'
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
            
            <div className="text-center">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                {steps[currentStep].title}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {steps[currentStep].description}
              </p>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-96">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                {currentStep === 0 && (
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Podcast Title *
                      </label>
                      <input
                        type="text"
                        value={formData.title}
                        onChange={(e) => handleInputChange('title', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                        placeholder="Your Amazing Podcast"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Description *
                      </label>
                      <textarea
                        value={formData.description}
                        onChange={(e) => handleInputChange('description', e.target.value)}
                        rows={4}
                        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                        placeholder="Tell your audience what your podcast is about..."
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Category *
                      </label>
                      <select
                        value={formData.category}
                        onChange={(e) => handleInputChange('category', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                      >
                        <option value="">Select a category</option>
                        {categories.map(category => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {currentStep === 1 && (
                  <div className="space-y-6">
                    <div className="text-center">
                      <p className="text-gray-600 dark:text-gray-400 mb-6">
                        Upload artwork for your podcast. Recommended size: 3000x3000px
                      </p>
                      
                      <div className="flex justify-center">
                        <motion.div
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className="relative"
                        >
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleFileUpload('artworkFile', e.target.files[0])}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                          
                          {formData.artworkPreview ? (
                            <div className="w-48 h-48 rounded-2xl overflow-hidden border-4 border-primary-500 shadow-lg">
                              <img
                                src={formData.artworkPreview}
                                alt="Artwork preview"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="w-48 h-48 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-2xl flex flex-col items-center justify-center hover:border-primary-500 transition-colors">
                              <Upload className="w-12 h-12 text-gray-400 mb-4" />
                              <p className="text-gray-600 dark:text-gray-400 font-medium">
                                Click to upload
                              </p>
                              <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                                PNG, JPG up to 10MB
                              </p>
                            </div>
                          )}
                        </motion.div>
                      </div>
                    </div>
                  </div>
                )}

                {currentStep === 2 && (
                  <div className="space-y-6">
                    <div className="text-center mb-6">
                      <p className="text-gray-600 dark:text-gray-400">
                        Upload your first episode to get started, or skip for now
                      </p>
                    </div>

                    <div className="flex items-center justify-center mb-6">
                      <label className="flex items-center space-x-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.skipFirstEpisode}
                          onChange={(e) => handleInputChange('skipFirstEpisode', e.target.checked)}
                          className="w-5 h-5 text-primary-500 border-gray-300 dark:border-gray-600 rounded focus:ring-primary-500"
                        />
                        <span className="text-gray-700 dark:text-gray-300">
                          Skip for now, I'll add episodes later
                        </span>
                      </label>
                    </div>

                    {!formData.skipFirstEpisode && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Episode Title
                          </label>
                          <input
                            type="text"
                            value={formData.episodeTitle}
                            onChange={(e) => handleInputChange('episodeTitle', e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                            placeholder="Episode 1: Introduction"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Episode Description
                          </label>
                          <textarea
                            value={formData.episodeDescription}
                            onChange={(e) => handleInputChange('episodeDescription', e.target.value)}
                            rows={3}
                            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                            placeholder="What's this episode about?"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Audio File
                          </label>
                          <motion.div
                            whileHover={{ scale: 1.01 }}
                            className="relative"
                          >
                            <input
                              type="file"
                              accept="audio/*"
                              onChange={(e) => handleFileUpload('audioFile', e.target.files[0])}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                            
                            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-primary-500 transition-colors">
                              {formData.audioFile ? (
                                <div className="flex items-center justify-center space-x-3">
                                  <Mic className="w-6 h-6 text-primary-500" />
                                  <span className="text-gray-900 dark:text-white font-medium">
                                    {formData.audioFile.name}
                                  </span>
                                </div>
                              ) : (
                                <div>
                                  <Mic className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                                  <p className="text-gray-600 dark:text-gray-400">
                                    Click to upload audio file
                                  </p>
                                  <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                                    MP3, WAV, M4A up to 500MB
                                  </p>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-6 border-t border-gray-200 dark:border-gray-700">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={prevStep}
              disabled={currentStep === 0}
              className="flex items-center space-x-2 px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </motion.button>

            <div className="flex space-x-3">
              {currentStep < steps.length - 1 ? (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={nextStep}
                  disabled={!isStepValid()}
                  className="flex items-center space-x-2 bg-primary-500 text-white px-6 py-2 rounded-lg font-medium hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </motion.button>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSubmit}
                  disabled={!isStepValid()}
                  className="flex items-center space-x-2 bg-primary-500 text-white px-6 py-2 rounded-lg font-medium hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Check className="w-4 h-4" />
                  <span>Create Podcast</span>
                </motion.button>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default OnboardingWizard;