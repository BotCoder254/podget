import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import {
  Star,
  User,
  Reply,
  Flag,
  ThumbsUp,
  MessageCircle,
  BarChart3,
  Filter,
  Eye,
  EyeOff,
  AlertTriangle
} from 'lucide-react';
import { episodeApi } from '../../services/api';

// Star Rating Component (reused from EpisodePlayer)
const StarRating = ({ rating, maxRating = 5, size = 'md', interactive = false, onChange }) => {
  const [hoverRating, setHoverRating] = useState(0);
  
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  return (
    <div className="flex space-x-1">
      {Array.from({ length: maxRating }, (_, index) => {
        const starValue = index + 1;
        const isActive = interactive 
          ? hoverRating >= starValue || rating >= starValue 
          : rating >= starValue;

        return (
          <button
            key={index}
            onClick={() => interactive && onChange?.(starValue)}
            onMouseEnter={() => interactive && setHoverRating(starValue)}
            onMouseLeave={() => interactive && setHoverRating(0)}
            disabled={!interactive}
            className={`${interactive ? 'cursor-pointer hover:scale-110' : 'cursor-default'} transition-all ${
              interactive ? 'text-yellow-400 hover:text-yellow-500' : ''
            }`}
          >
            <Star 
              className={`${sizeClasses[size]} ${
                isActive 
                  ? 'text-yellow-400 fill-current' 
                  : 'text-gray-300 dark:text-gray-600'
              } transition-colors`} 
            />
          </button>
        );
      })}
    </div>
  );
};

// Comment Component
const Comment = ({ comment, onReply, onFlag, isOwner }) => {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmitReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;

    setIsSubmitting(true);
    try {
      await onReply(comment.id, replyText.trim());
      setReplyText('');
      setShowReplyForm(false);
      toast.success('Reply posted successfully');
    } catch (error) {
      toast.error('Failed to post reply');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFlag = async () => {
    try {
      await onFlag(comment.id);
      toast.success('Comment flagged for review');
    } catch (error) {
      toast.error('Failed to flag comment');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white dark:bg-gray-800 rounded-xl p-6 border ${
        comment.flagged 
          ? 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20' 
          : 'border-gray-200 dark:border-gray-700'
      }`}
    >
      <div className="flex items-start space-x-4">
        <div className="flex-shrink-0">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
            <User className="w-5 h-5 text-white" />
          </div>
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-3 mb-2">
            <span className="font-medium text-gray-900 dark:text-gray-100">
              {comment.userDisplayName || 'Anonymous'}
            </span>
            {comment.rating && (
              <StarRating rating={comment.rating} size="sm" />
            )}
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {formatDate(comment.createdAt)}
            </span>
            {comment.flagged && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300">
                <AlertTriangle className="w-3 h-3 mr-1" />
                Flagged
              </span>
            )}
          </div>
          
          <p className="text-gray-700 dark:text-gray-300 mb-4 whitespace-pre-wrap leading-relaxed">
            {comment.content}
          </p>
          
          {comment.tags && comment.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {comment.tags.map((tag, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-sm rounded-full"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
          
          <div className="flex items-center space-x-6">
            <button
              onClick={() => setShowReplyForm(!showReplyForm)}
              className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <Reply className="w-4 h-4" />
              <span>Reply</span>
            </button>
            
            {!isOwner && (
              <button
                onClick={handleFlag}
                className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400 hover:text-red-500 transition-colors"
              >
                <Flag className="w-4 h-4" />
                <span>Flag</span>
              </button>
            )}

            <button className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400 hover:text-green-600 dark:hover:text-green-400 transition-colors">
              <ThumbsUp className="w-4 h-4" />
              <span>Helpful</span>
            </button>
          </div>
          
          {/* Reply form */}
          <AnimatePresence>
            {showReplyForm && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleSubmitReply}
                className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700"
              >
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a thoughtful reply..."
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  rows={4}
                  disabled={isSubmitting}
                />
                <div className="flex justify-end space-x-3 mt-4">
                  <button
                    type="button"
                    onClick={() => setShowReplyForm(false)}
                    className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                    disabled={isSubmitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!replyText.trim() || isSubmitting}
                    className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white text-sm rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? 'Posting...' : 'Reply'}
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
          
          {/* Replies */}
          {comment.replies && comment.replies.length > 0 && (
            <div className="mt-6 pl-4 border-l-2 border-gray-200 dark:border-gray-700 space-y-4">
              {comment.replies.map((reply) => (
                <Comment 
                  key={reply.id} 
                  comment={reply} 
                  onReply={onReply} 
                  onFlag={onFlag}
                  isOwner={isOwner}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

// Feedback Form Component
const FeedbackForm = ({ onSubmit, isSubmitting }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating && !comment.trim()) {
      toast.error('Please provide either a rating or a comment');
      return;
    }

    const feedbackData = {
      rating: rating || undefined,
      content: comment.trim() || undefined,
      tags: tags.length > 0 ? tags : undefined
    };

    try {
      await onSubmit(feedbackData);
      setRating(0);
      setComment('');
      setTags([]);
      setTagInput('');
      toast.success('Feedback submitted successfully!');
    } catch (error) {
      toast.error('Failed to submit feedback');
    }
  };

  const addTag = (tag) => {
    const trimmedTag = tag.trim().toLowerCase();
    if (trimmedTag && !tags.includes(trimmedTag) && tags.length < 5) {
      setTags([...tags, trimmedTag]);
    }
    setTagInput('');
  };

  const removeTag = (tagToRemove) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === ' ') {
      e.preventDefault();
      if (tagInput.trim()) {
        addTag(tagInput);
      }
    }
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      onSubmit={handleSubmit}
      className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
    >
      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-6">
        Give Feedback
      </h3>
      
      {/* Rating */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
          Rating (optional)
        </label>
        <StarRating 
          rating={rating} 
          interactive 
          onChange={setRating}
          size="lg"
        />
      </div>
      
      {/* Comment */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
          Your thoughts (optional)
        </label>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share your thoughts about this episode..."
          className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          rows={4}
          maxLength={1000}
          disabled={isSubmitting}
        />
        {comment && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            {comment.length}/1000 characters
          </p>
        )}
      </div>
      
      {/* Tags */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
          Tags (optional)
        </label>
        <div className="flex flex-wrap gap-2 mb-3">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-sm rounded-full"
            >
              #{tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="ml-2 text-blue-500 hover:text-blue-700"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <input
          type="text"
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={handleTagKeyDown}
          onBlur={() => tagInput.trim() && addTag(tagInput)}
          placeholder="Add tags (press Enter or space to add)"
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          disabled={isSubmitting || tags.length >= 5}
        />
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
          Up to 5 tags. Press Enter, space, or comma to add.
        </p>
      </div>
      
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={(!rating && !comment.trim()) || isSubmitting}
          className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
        </button>
      </div>
    </motion.form>
  );
};

// Main Feedback Section Component
const FeedbackSection = ({ episodeId, isOwner = false }) => {
  const queryClient = useQueryClient();
  const [filterMode, setFilterMode] = useState('all'); // 'all', 'flagged', 'new'
  
  // Fetch feedback
  const { data: feedback, isLoading } = useQuery({
    queryKey: ['episode-feedback', episodeId],
    queryFn: () => episodeApi.getEpisodeFeedback(episodeId),
    enabled: !!episodeId
  });

  // Submit feedback mutation
  const submitFeedbackMutation = useMutation({
    mutationFn: (feedbackData) => episodeApi.submitFeedback(episodeId, feedbackData),
    onSuccess: () => {
      queryClient.invalidateQueries(['episode-feedback', episodeId]);
    }
  });

  // Reply to comment mutation
  const replyMutation = useMutation({
    mutationFn: ({ commentId, content }) => episodeApi.replyToComment(commentId, content),
    onSuccess: () => {
      queryClient.invalidateQueries(['episode-feedback', episodeId]);
    }
  });

  // Flag comment mutation
  const flagMutation = useMutation({
    mutationFn: (commentId) => episodeApi.flagComment(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries(['episode-feedback', episodeId]);
    }
  });

  const handleReply = (commentId, content) => {
    return replyMutation.mutateAsync({ commentId, content });
  };

  const handleFlag = (commentId) => {
    return flagMutation.mutateAsync(commentId);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
            <div className="h-20 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  const stats = feedback?.stats || {};
  const comments = feedback?.comments || [];
  
  // Filter comments based on mode
  const filteredComments = comments.filter(comment => {
    if (filterMode === 'flagged') return comment.flagged;
    if (filterMode === 'new') {
      const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      return new Date(comment.createdAt) > dayAgo;
    }
    return true;
  });

  const averageRating = stats.averageRating || 0;
  const totalRatings = stats.totalRatings || 0;
  const totalComments = stats.totalComments || 0;

  return (
    <div className="space-y-8">
      {/* Feedback Summary */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-8 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            Listener Feedback
          </h2>
          
          {/* Owner filters */}
          {isOwner && comments.length > 0 && (
            <div className="flex items-center space-x-3">
              <select
                value={filterMode}
                onChange={(e) => setFilterMode(e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              >
                <option value="all">All Comments</option>
                <option value="new">New (24h)</option>
                <option value="flagged">Flagged Only</option>
              </select>
              <Filter className="w-4 h-4 text-gray-500" />
            </div>
          )}
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <StarRating rating={averageRating} size="lg" />
              <span className="ml-3 text-2xl font-bold text-gray-900 dark:text-gray-100">
                {averageRating.toFixed(1)}
              </span>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Average from {totalRatings} ratings
            </p>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <MessageCircle className="w-6 h-6 text-blue-500 mr-2" />
              <span className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {totalComments}
              </span>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Total comments
            </p>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <ThumbsUp className="w-6 h-6 text-green-500 mr-2" />
              <span className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {Math.round((totalRatings / Math.max(totalComments, 1)) * 100)}%
              </span>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Approval rate
            </p>
          </div>
        </div>
      </div>

      {/* Feedback Form */}
      <FeedbackForm 
        onSubmit={submitFeedbackMutation.mutateAsync}
        isSubmitting={submitFeedbackMutation.isPending}
      />

      {/* Comments List */}
      <div className="space-y-6">
        {filteredComments.length > 0 ? (
          <>
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                Comments {filterMode !== 'all' && `(${filteredComments.length})`}
              </h3>
            </div>
            {filteredComments.map((comment) => (
              <Comment
                key={comment.id}
                comment={comment}
                onReply={handleReply}
                onFlag={handleFlag}
                isOwner={isOwner}
              />
            ))}
          </>
        ) : (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
            <MessageCircle className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
              {filterMode === 'all' ? 'No comments yet' : `No ${filterMode} comments`}
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              {filterMode === 'all' 
                ? 'Be the first to leave feedback on this episode!' 
                : `No comments match the ${filterMode} filter.`
              }
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FeedbackSection;