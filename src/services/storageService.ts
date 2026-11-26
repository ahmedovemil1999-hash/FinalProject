import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import {
  Movie,
  NotificationSettings,
  ThemeMode,
  UserProfile,
} from '../types/models';

const KEYS = {
  THEME_MODE: '@cineverse_theme_mode',
  ONBOARDING_DONE: '@cineverse_onboarding_done',
  RECENT_SEARCHES: '@cineverse_recent_searches',
  RECENTLY_VIEWED: '@cineverse_recently_viewed',
  CACHED_MOVIES: '@cineverse_cached_movies',
  NOTIFICATIONS: '@cineverse_notifications',
  USER_PROFILE: '@cineverse_user_profile',
  AUTH_TOKEN: 'cineverse_auth_token',
};

const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  newReleases: true,
  watchlistReminders: true,
  reviewReplies: false,
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const storageService = {
  async saveAuthToken(token: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(KEYS.AUTH_TOKEN, token);
    } catch (err) {
      console.error('saveAuthToken error:', err);
    }
  },

  async getAuthToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(KEYS.AUTH_TOKEN);
    } catch (err) {
      console.error('getAuthToken error:', err);
      return null;
    }
  },

  async clearAuthToken(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(KEYS.AUTH_TOKEN);
    } catch (err) {
      console.error('clearAuthToken error:', err);
    }
  },

  async saveThemeMode(mode: ThemeMode): Promise<void> {
    try {
      await AsyncStorage.setItem(KEYS.THEME_MODE, mode);
    } catch (err) {
      console.error('saveThemeMode error:', err);
    }
  },

  async getThemeMode(): Promise<ThemeMode | null> {
    try {
      const val = await AsyncStorage.getItem(KEYS.THEME_MODE);
      return val === 'light' || val === 'dark' ? val : null;
    } catch (err) {
      console.error('getThemeMode error:', err);
      return null;
    }
  },

  async setOnboardingCompleted(completed: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(
        KEYS.ONBOARDING_DONE,
        JSON.stringify(completed)
      );
    } catch (err) {
      console.error('setOnboardingCompleted error:', err);
    }
  },

  async isOnboardingCompleted(): Promise<boolean> {
    try {
      const raw = await AsyncStorage.getItem(KEYS.ONBOARDING_DONE);
      return safeParse<boolean>(raw, false) === true;
    } catch (err) {
      console.error('isOnboardingCompleted error:', err);
      return false;
    }
  },

  async addRecentSearch(query: string): Promise<string[]> {
    const clean = query.trim();
    if (!clean) return await this.getRecentSearches();

    const current = await this.getRecentSearches();
    const updated = [
      clean,
      ...current.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
    ].slice(0, 8);

    try {
      await AsyncStorage.setItem(KEYS.RECENT_SEARCHES, JSON.stringify(updated));
    } catch (err) {
      console.error('addRecentSearch error:', err);
    }
    return updated;
  },

  async getRecentSearches(): Promise<string[]> {
    try {
      const raw = await AsyncStorage.getItem(KEYS.RECENT_SEARCHES);
      return safeParse<string[]>(raw, []);
    } catch (err) {
      console.error('getRecentSearches error:', err);
      return [];
    }
  },

  async clearRecentSearches(): Promise<void> {
    try {
      await AsyncStorage.removeItem(KEYS.RECENT_SEARCHES);
    } catch (err) {
      console.error('clearRecentSearches error:', err);
    }
  },

  async addRecentlyViewedMovie(movie: Movie): Promise<Movie[]> {
    const current = await this.getRecentlyViewedMovies();
    const updated = [
      movie,
      ...current.filter((m) => m.id !== movie.id),
    ].slice(0, 10);

    try {
      await AsyncStorage.setItem(KEYS.RECENTLY_VIEWED, JSON.stringify(updated));
    } catch (err) {
      console.error('addRecentlyViewedMovie error:', err);
    }
    return updated;
  },

  async getRecentlyViewedMovies(): Promise<Movie[]> {
    try {
      const raw = await AsyncStorage.getItem(KEYS.RECENTLY_VIEWED);
      return safeParse<Movie[]>(raw, []);
    } catch (err) {
      console.error('getRecentlyViewedMovies error:', err);
      return [];
    }
  },

  async cacheMovies(movies: Movie[]): Promise<void> {
    try {
      await AsyncStorage.setItem(KEYS.CACHED_MOVIES, JSON.stringify(movies));
    } catch (err) {
      console.error('cacheMovies error:', err);
    }
  },

  async getCachedMovies(): Promise<Movie[]> {
    try {
      const raw = await AsyncStorage.getItem(KEYS.CACHED_MOVIES);
      return safeParse<Movie[]>(raw, []);
    } catch (err) {
      console.error('getCachedMovies error:', err);
      return [];
    }
  },

  async saveNotificationSettings(settings: NotificationSettings): Promise<void> {
    try {
      await AsyncStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(settings));
    } catch (err) {
      console.error('saveNotificationSettings error:', err);
    }
  },

  async getNotificationSettings(): Promise<NotificationSettings> {
    try {
      const raw = await AsyncStorage.getItem(KEYS.NOTIFICATIONS);
      return safeParse<NotificationSettings>(raw, DEFAULT_NOTIFICATIONS);
    } catch (err) {
      console.error('getNotificationSettings error:', err);
      return DEFAULT_NOTIFICATIONS;
    }
  },

  async saveUserProfile(profile: UserProfile): Promise<void> {
    try {
      await AsyncStorage.setItem(KEYS.USER_PROFILE, JSON.stringify(profile));
    } catch (err) {
      console.error('saveUserProfile error:', err);
    }
  },

  async getUserProfile(): Promise<UserProfile | null> {
    try {
      const raw = await AsyncStorage.getItem(KEYS.USER_PROFILE);
      return safeParse<UserProfile | null>(raw, null);
    } catch (err) {
      console.error('getUserProfile error:', err);
      return null;
    }
  },

  async clearUserProfile(): Promise<void> {
    try {
      await AsyncStorage.removeItem(KEYS.USER_PROFILE);
    } catch (err) {
      console.error('clearUserProfile error:', err);
    }
  },
};