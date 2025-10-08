import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authService, podcastService, episodeService, searchService } from '../services';

// Query keys
export const queryKeys = {
  featuredPodcasts: ['podcasts', 'featured'],
  podcast: (id) => ['podcasts', id],
  userPodcasts: ['podcasts', 'user'],
  podcastEpisodes: (podcastId) => ['podcasts', podcastId, 'episodes'],
  episode: (podcastId, episodeId) => ['podcasts', podcastId, 'episodes', episodeId],
  searchPodcasts: (query) => ['search', 'podcasts', query],
  searchEpisodes: (query) => ['search', 'episodes', query],
};

// Podcast queries
export const useFeaturedPodcasts = (params = {}) => {
  return useQuery({
    queryKey: [...queryKeys.featuredPodcasts, params],
    queryFn: () => podcastService.getFeaturedPodcasts(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: false, // Don't retry on error for public endpoints
    refetchOnWindowFocus: false, // Don't refetch when window gains focus
  });
};

export const usePodcast = (id) => {
  return useQuery({
    queryKey: queryKeys.podcast(id),
    queryFn: () => podcastService.getPodcastById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
};

export const useUserPodcasts = () => {
  return useQuery({
    queryKey: queryKeys.userPodcasts,
    queryFn: podcastService.getUserPodcasts,
    staleTime: 1 * 60 * 1000, // 1 minute
  });
};

export const usePodcastEpisodes = (podcastId, params = {}) => {
  return useQuery({
    queryKey: [...queryKeys.podcastEpisodes(podcastId), params],
    queryFn: () => episodeService.getPodcastEpisodes(podcastId, params),
    enabled: !!podcastId,
    staleTime: 5 * 60 * 1000,
  });
};

export const useEpisode = (podcastId, episodeId) => {
  return useQuery({
    queryKey: queryKeys.episode(podcastId, episodeId),
    queryFn: () => episodeService.getEpisodeById(podcastId, episodeId),
    enabled: !!(podcastId && episodeId),
    staleTime: 5 * 60 * 1000,
  });
};

// Search queries
export const useSearchPodcasts = (query, params = {}) => {
  return useQuery({
    queryKey: [...queryKeys.searchPodcasts(query), params],
    queryFn: () => searchService.searchPodcasts(query, params),
    enabled: !!query && query.trim().length > 0,
    staleTime: 30 * 1000, // 30 seconds
  });
};

export const useSearchEpisodes = (query, params = {}) => {
  return useQuery({
    queryKey: [...queryKeys.searchEpisodes(query), params],
    queryFn: () => searchService.searchEpisodes(query, params),
    enabled: !!query && query.trim().length > 0,
    staleTime: 30 * 1000,
  });
};

// Auth mutations
export const useLogin = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: authService.login,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.userPodcasts });
    },
  });
};

export const useRegister = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: authService.register,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.userPodcasts });
    },
  });
};

export const useLogout = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: authService.logout,
    onSuccess: () => {
      queryClient.clear();
    },
  });
};

// Podcast mutations
export const useCreatePodcast = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: podcastService.createPodcast,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.userPodcasts });
      queryClient.invalidateQueries({ queryKey: queryKeys.featuredPodcasts });
    },
  });
};

export const useUpdatePodcast = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }) => podcastService.updatePodcast(id, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.podcast(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.userPodcasts });
      queryClient.invalidateQueries({ queryKey: queryKeys.featuredPodcasts });
    },
  });
};

export const useDeletePodcast = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: podcastService.deletePodcast,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.userPodcasts });
      queryClient.invalidateQueries({ queryKey: queryKeys.featuredPodcasts });
    },
  });
};

// Episode mutations
export const useCreateEpisode = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ podcastId, data }) => episodeService.createEpisode(podcastId, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ 
        queryKey: queryKeys.podcastEpisodes(variables.podcastId) 
      });
      queryClient.invalidateQueries({ 
        queryKey: queryKeys.podcast(variables.podcastId) 
      });
    },
  });
};

export const useUpdateEpisode = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ podcastId, episodeId, data }) => 
      episodeService.updateEpisode(podcastId, episodeId, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ 
        queryKey: queryKeys.episode(variables.podcastId, variables.episodeId) 
      });
      queryClient.invalidateQueries({ 
        queryKey: queryKeys.podcastEpisodes(variables.podcastId) 
      });
    },
  });
};

export const useDeleteEpisode = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ podcastId, episodeId }) => 
      episodeService.deleteEpisode(podcastId, episodeId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ 
        queryKey: queryKeys.podcastEpisodes(variables.podcastId) 
      });
      queryClient.invalidateQueries({ 
        queryKey: queryKeys.podcast(variables.podcastId) 
      });
    },
  });
};