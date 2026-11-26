export type MovieCategory = 'trending' | 'popular' | 'top_rated';

export type WatchlistStatus = 'plan_to_watch' | 'watching' | 'watched';

export interface Movie {
  id: string;
  title: string;
  year: number;
  imdbRating: number;
  genre: string;
  category: MovieCategory;
  poster: string;
  backdrop?: string;
  cast: string[];
  description: string;
  trailerUrl?: string;
  durationMinutes?: number;
}

export interface Genre {
  id: string;
  name: string;
}

export interface Review {
  id: string;
  movieId: string;
  userName: string;
  rating: number; 
  comment: string;
  createdAt: string;
}

export interface WatchlistItem {
  id: string;
  movieId: string;
  status: WatchlistStatus;
  personalRating?: number; 
  addedAt: string;
  movie?: Movie;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUri?: string;
}

export interface UserStats {
  totalWatched: number;
  favoriteGenre: string;
  averagePersonalRating: number;
}

export type ThemeMode = 'dark' | 'light';

export interface NotificationSettings {
  newReleases: boolean;
  watchlistReminders: boolean;
  reviewReplies: boolean;
}