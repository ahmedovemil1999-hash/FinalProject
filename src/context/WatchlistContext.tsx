import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { getApiErrorMessage, movieApi } from '../services/api';
import { storageService } from '../services/storageService';
import {
  Movie,
  UserStats,
  WatchlistItem,
  WatchlistStatus,
} from '../types/models';

interface WatchlistContextValue {
  items: WatchlistItem[];
  watchedMovies: Movie[];
  stats: UserStats;
  isLoading: boolean;
  error: string | null;
  refreshWatchlist: (catalog?: Movie[]) => Promise<void>;
  isInWatchlist: (movieId: string) => boolean;
  getWatchlistItem: (movieId: string) => WatchlistItem | undefined;
  toggleWatchlist: (movie: Movie) => Promise<void>;
  setMovieStatus: (
    movie: Movie,
    status: WatchlistStatus,
    personalRating?: number
  ) => Promise<void>;
  setPersonalRating: (movie: Movie, rating: number) => Promise<void>;
  removeItem: (movieId: string) => Promise<void>;
}

const WatchlistContext = createContext<WatchlistContextValue | undefined>(
  undefined
);

function calculateUserStats(
  items: WatchlistItem[],
  catalogById: Record<string, Movie>
): UserStats {
  const safeItems = Array.isArray(items) ? items : [];
  const watchedItems = safeItems.filter((item) => item?.status === 'watched');
  const totalWatched = watchedItems.length;

  const genreCounts: Record<string, number> = {};
  for (const item of watchedItems) {
    const movie = item.movie || catalogById[item.movieId];
    const genre = movie?.genre?.trim();
    if (genre) {
      genreCounts[genre] = (genreCounts[genre] || 0) + 1;
    }
  }

  let favoriteGenre = 'Yoxdur';
  let maxCount = 0;
  for (const [genre, count] of Object.entries(genreCounts)) {
    if (count > maxCount) {
      maxCount = count;
      favoriteGenre = genre;
    }
  }

  const ratedItems = safeItems.filter(
    (item) => typeof item?.personalRating === 'number' && item.personalRating > 0
  );

  const averagePersonalRating =
    ratedItems.length > 0
      ? Number(
          (
            ratedItems.reduce(
              (sum, item) => sum + (item.personalRating || 0),
              0
            ) / ratedItems.length
          ).toFixed(1)
        )
      : 0;

  return {
    totalWatched,
    favoriteGenre,
    averagePersonalRating,
  };
}

export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [catalogById, setCatalogById] = useState<Record<string, Movie>>({});
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const safeItems = Array.isArray(items) ? items : [];

  const enrichWithMovies = useCallback(
    async (rawItems: WatchlistItem[], externalCatalog?: Movie[]) => {
      const safeRaw = Array.isArray(rawItems) ? rawItems : [];
      const cachedRaw =
        Array.isArray(externalCatalog) && externalCatalog.length > 0
          ? externalCatalog
          : await storageService.getCachedMovies();
      const cached = Array.isArray(cachedRaw) ? cachedRaw : [];

      const map: Record<string, Movie> = {};
      for (const m of cached) {
        if (m && m.id != null) {
          map[String(m.id)] = m;
        }
      }

      setCatalogById((prev) => ({ ...prev, ...map }));

      return safeRaw.map((item) => ({
        ...item,
        movie: item.movie || map[String(item.movieId)],
      }));
    },
    []
  );

  const refreshWatchlist = useCallback(
    async (catalog?: Movie[]) => {
      setIsLoading(true);
      setError(null);
      try {
        const remoteItems = await movieApi.getWatchlist();
        const enriched = await enrichWithMovies(remoteItems, catalog);
        setItems(Array.isArray(enriched) ? enriched : []);
      } catch (err) {
        setError(getApiErrorMessage(err));
      } finally {
        setIsLoading(false);
      }
    },
    [enrichWithMovies]
  );

  useEffect(() => {
    void refreshWatchlist();
  }, [refreshWatchlist]);

  const isInWatchlist = useCallback(
    (movieId: string) =>
      safeItems.some((item) => String(item.movieId) === String(movieId)),
    [safeItems]
  );

  const getWatchlistItem = useCallback(
    (movieId: string) =>
      safeItems.find((item) => String(item.movieId) === String(movieId)),
    [safeItems]
  );

  const setMovieStatus = useCallback(
    async (
      movie: Movie,
      status: WatchlistStatus,
      personalRating?: number
    ) => {
      const movieIdStr = String(movie.id);
      setCatalogById((prev) => ({ ...prev, [movieIdStr]: movie }));
      setError(null);

      const currentItems = Array.isArray(items) ? items : [];
      const previousItems = currentItems;
      const existing = currentItems.find(
        (item) => String(item.movieId) === movieIdStr
      );

      if (existing) {
        const nextRating =
          typeof personalRating === 'number'
            ? personalRating
            : existing.personalRating;

        setItems((prev) => {
          const arr = Array.isArray(prev) ? prev : [];
          return arr.map((item) =>
            String(item.movieId) === movieIdStr
              ? { ...item, status, personalRating: nextRating, movie }
              : item
          );
        });

        try {
          const updated = await movieApi.updateWatchlistItem(existing.id, {
            status,
            personalRating: nextRating,
          });
          setItems((prev) => {
            const arr = Array.isArray(prev) ? prev : [];
            return arr.map((item) =>
              String(item.movieId) === movieIdStr
                ? { ...existing, ...updated, movie }
                : item
            );
          });
        } catch (err) {
          setItems(previousItems);
          setError(getApiErrorMessage(err));
        }
        return;
      }

      const tempItem: WatchlistItem = {
        id: `temp_${Date.now()}`,
        movieId: movieIdStr,
        status,
        personalRating,
        addedAt: new Date().toISOString(),
        movie,
      };

      setItems((prev) => {
        const arr = Array.isArray(prev) ? prev : [];
        return [tempItem, ...arr];
      });

      try {
        const created = await movieApi.addToWatchlist({
          movieId: movieIdStr,
          status,
          personalRating,
        });
        setItems((prev) => {
          const arr = Array.isArray(prev) ? prev : [];
          return arr.map((item) =>
            String(item.id) === String(tempItem.id)
              ? { ...created, movie }
              : item
          );
        });
      } catch (err) {
        setItems(previousItems);
        setError(getApiErrorMessage(err));
      }
    },
    [items]
  );

  const toggleWatchlist = useCallback(
    async (movie: Movie) => {
      const movieIdStr = String(movie.id);
      const currentItems = Array.isArray(items) ? items : [];
      const existing = currentItems.find(
        (item) => String(item.movieId) === movieIdStr
      );

      if (existing) {
        const previousItems = currentItems;
        setItems((prev) => {
          const arr = Array.isArray(prev) ? prev : [];
          return arr.filter((item) => String(item.movieId) !== movieIdStr);
        });
        try {
          if (!String(existing.id).startsWith('temp_')) {
            await movieApi.removeFromWatchlist(existing.id);
          }
        } catch (err) {
          setItems(previousItems);
          setError(getApiErrorMessage(err));
        }
        return;
      }

      await setMovieStatus(movie, 'plan_to_watch');
    },
    [items, setMovieStatus]
  );

  const setPersonalRating = useCallback(
    async (movie: Movie, rating: number) => {
      const movieIdStr = String(movie.id);
      const currentItems = Array.isArray(items) ? items : [];
      const existing = currentItems.find(
        (item) => String(item.movieId) === movieIdStr
      );
      await setMovieStatus(movie, existing?.status || 'watched', rating);
    },
    [items, setMovieStatus]
  );

  const removeItem = useCallback(
    async (movieId: string) => {
      const movieIdStr = String(movieId);
      const currentItems = Array.isArray(items) ? items : [];
      const existing = currentItems.find(
        (item) => String(item.movieId) === movieIdStr
      );
      if (!existing) return;

      const previousItems = currentItems;
      setItems((prev) => {
        const arr = Array.isArray(prev) ? prev : [];
        return arr.filter((item) => String(item.movieId) !== movieIdStr);
      });

      try {
        if (!String(existing.id).startsWith('temp_')) {
          await movieApi.removeFromWatchlist(existing.id);
        }
      } catch (err) {
        setItems(previousItems);
        setError(getApiErrorMessage(err));
      }
    },
    [items]
  );

  const watchedMovies = useMemo<Movie[]>(() => {
    return safeItems
      .filter((item) => item?.status === 'watched')
      .map((item) => item.movie || catalogById[String(item.movieId)])
      .filter((m): m is Movie => Boolean(m));
  }, [safeItems, catalogById]);

  const stats = useMemo<UserStats>(() => {
    return calculateUserStats(safeItems, catalogById);
  }, [safeItems, catalogById]);

  const value = useMemo<WatchlistContextValue>(
    () => ({
      items: safeItems,
      watchedMovies,
      stats,
      isLoading,
      error,
      refreshWatchlist,
      isInWatchlist,
      getWatchlistItem,
      toggleWatchlist,
      setMovieStatus,
      setPersonalRating,
      removeItem,
    }),
    [
      safeItems,
      watchedMovies,
      stats,
      isLoading,
      error,
      refreshWatchlist,
      isInWatchlist,
      getWatchlistItem,
      toggleWatchlist,
      setMovieStatus,
      setPersonalRating,
      removeItem,
    ]
  );

  return (
    <WatchlistContext.Provider value={value}>
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlist(): WatchlistContextValue {
  const ctx = useContext(WatchlistContext);
  if (!ctx) {
    throw new Error(
      'useWatchlist mütləq WatchlistProvider daxilində istifadə olunmalıdır.'
    );
  }
  return ctx;
}