import axios, { AxiosError } from 'axios';
import {
  Genre,
  Movie,
  Review,
  WatchlistItem,
  WatchlistStatus,
} from '../types/models';

const LOCAL_API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://192.168.100.9:3000';
const OMDB_API_KEY = process.env.EXPO_PUBLIC_OMDB_API_KEY || '9fe3186c';
const OMDB_BASE_URL = 'https://www.omdbapi.com/';

const DISCOVERY_KEYWORDS = [
  'movie',
  'cinema',
  'star',
  'dark',
  'night',
  'world',
  'hero',
  'love',
  'space',
  'city',
  'life',
  'time',
];

export const apiClient = axios.create({
  baseURL: LOCAL_API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const omdbClient = axios.create({
  baseURL: OMDB_BASE_URL,
  timeout: 12000,
});

interface OmdbSearchItem {
  Title?: string;
  Year?: string;
  imdbID: string;
  Type?: string;
  Poster?: string;
}

interface OmdbSearchResponse {
  Search?: OmdbSearchItem[];
  totalResults?: string;
  Response?: string;
  Error?: string;
}

interface OmdbDetailResponse {
  Title?: string;
  Year?: string;
  Runtime?: string;
  Genre?: string;
  Plot?: string;
  Poster?: string;
  Actors?: string;
  imdbRating?: string;
  imdbID: string;
  Response?: string;
  Error?: string;
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{ message?: string; Error?: string }>;
    if (axiosErr.response?.data?.message) {
      return axiosErr.response.data.message;
    }
    if (axiosErr.response?.data?.Error) {
      return axiosErr.response.data.Error;
    }
    if (axiosErr.code === 'ECONNABORTED') {
      return 'Sorğu vaxtı bitdi. İnternet bağlantısını yoxlayın.';
    }
    if (!axiosErr.response) {
      return 'API serverinə qoşulmaq mümkün olmadı. İnterneti və API açarını yoxlayın.';
    }
    return `Server xətası (${axiosErr.response.status}).`;
  }
  return 'Gözlənilməz xəta baş verdi.';
}

export interface MovieQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  genre?: string;
  minImdbRating?: number;
}

function parseYear(yearStr?: string): number {
  if (!yearStr) return 0;
  const match = yearStr.match(/\d{4}/);
  return match ? parseInt(match[0], 10) : 0;
}

function parseRuntime(runtimeStr?: string): number {
  if (!runtimeStr) return 120;
  const match = runtimeStr.match(/\d+/);
  return match ? parseInt(match[0], 10) : 120;
}

function parseRating(ratingStr?: string): number {
  if (!ratingStr || ratingStr === 'N/A') return 7.5;
  const val = parseFloat(ratingStr);
  return Number.isNaN(val) ? 7.5 : val;
}

function parsePoster(posterStr?: string): string {
  if (!posterStr || posterStr === 'N/A') {
    return 'https://via.placeholder.com/400x600?text=No+Poster';
  }
  return posterStr;
}

function getRandomDiscoveryKeyword(): string {
  const index = Math.floor(Math.random() * DISCOVERY_KEYWORDS.length);
  return DISCOVERY_KEYWORDS[index] || 'movie';
}

function mapOmdbDetailToMovie(
  item: OmdbDetailResponse,
  category: Movie['category'] = 'popular'
): Movie {
  const genresList = (item.Genre || 'Drama')
    .split(',')
    .map((g) => g.trim())
    .filter(Boolean);
  const primaryGenre = genresList[0] || 'Drama';

  const castList = (item.Actors || '')
    .split(',')
    .map((actor) => actor.trim())
    .filter((actor) => actor && actor !== 'N/A');

  const title = item.Title || 'Adsız Film';

  return {
    id: item.imdbID,
    title,
    year: parseYear(item.Year),
    imdbRating: parseRating(item.imdbRating),
    genre: primaryGenre,
    category,
    poster: parsePoster(item.Poster),
    cast: castList.length > 0 ? castList : ['Naməlum aktyor'],
    description:
      item.Plot && item.Plot !== 'N/A'
        ? item.Plot
        : `${title} filmi haqqında ətraflı məlumat.`,
    trailerUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(
      `${title} trailer`
    )}`,
    durationMinutes: parseRuntime(item.Runtime),
  };
}

async function fetchOmdbDetailById(
  imdbID: string,
  category: Movie['category'] = 'popular'
): Promise<Movie | null> {
  if (!OMDB_API_KEY) return null;

  try {
    const { data } = await omdbClient.get<OmdbDetailResponse>('/', {
      params: {
        apikey: OMDB_API_KEY,
        i: imdbID,
        plot: 'full',
      },
    });

    if (!data || data.Response === 'False') {
      return null;
    }

    return mapOmdbDetailToMovie(data, category);
  } catch {
    return null;
  }
}

export const movieApi = {
  async getMovies(params: MovieQueryParams = {}): Promise<{
    items: Movie[];
    totalCount: number;
  }> {
    if (!OMDB_API_KEY) {
      throw new Error('EXPO_PUBLIC_OMDB_API_KEY təyin edilməyib.');
    }

    const { page = 1, limit = 10, search, genre, minImdbRating } = params;
    const searchTerm =
      search && search.trim() ? search.trim() : getRandomDiscoveryKeyword();

    const { data } = await omdbClient.get<OmdbSearchResponse>('/', {
      params: {
        apikey: OMDB_API_KEY,
        s: searchTerm,
        type: 'movie',
        page,
      },
    });

    if (data.Response === 'False' || !Array.isArray(data.Search)) {
      return {
        items: [],
        totalCount: 0,
      };
    }

    const slicedSearch = data.Search.slice(0, Math.min(limit, 10));

    const detailedMovies = await Promise.all(
      slicedSearch.map((entry, index) => {
        const category: Movie['category'] =
          index < 2 ? 'trending' : index < 5 ? 'top_rated' : 'popular';
        return fetchOmdbDetailById(entry.imdbID, category);
      })
    );

    let items = detailedMovies.filter((m): m is Movie => m !== null);

    if (genre && genre !== 'All' && genre !== 'ALL') {
      const targetGenre = genre.trim().toLowerCase();
      items = items.filter(
        (m) => String(m.genre ?? '').toLowerCase() === targetGenre
      );
    }

    if (typeof minImdbRating === 'number' && minImdbRating > 0) {
      items = items.filter((m) => Number(m.imdbRating ?? 0) >= minImdbRating);
    }

    const parsedTotal = data.totalResults ? parseInt(data.totalResults, 10) : NaN;
    const totalCount =
      search || (genre && genre !== 'All' && genre !== 'ALL') || minImdbRating
        ? items.length
        : !Number.isNaN(parsedTotal)
          ? parsedTotal
          : items.length;

    return {
      items,
      totalCount,
    };
  },

  async getMovieById(id: string): Promise<Movie> {
    if (!OMDB_API_KEY) {
      throw new Error('EXPO_PUBLIC_OMDB_API_KEY təyin edilməyib.');
    }

    const { data } = await omdbClient.get<OmdbDetailResponse>('/', {
      params: {
        apikey: OMDB_API_KEY,
        i: id,
        plot: 'full',
      },
    });

    if (!data || data.Response === 'False') {
      throw new Error(data?.Error || 'Film tapılmadı.');
    }

    return mapOmdbDetailToMovie(data, 'popular');
  },

  async getGenres(): Promise<Genre[]> {
    return [
      { id: '1', name: 'Action' },
      { id: '2', name: 'Sci-Fi' },
      { id: '3', name: 'Drama' },
      { id: '4', name: 'Thriller' },
      { id: '5', name: 'Adventure' },
      { id: '6', name: 'Comedy' },
    ];
  },

  async getReviewsByMovieId(movieId: string): Promise<Review[]> {
    const response = await apiClient.get<Review[]>('/reviews', {
      params: { movieId, _sort: 'createdAt', _order: 'desc' },
    });
    return Array.isArray(response.data) ? response.data : [];
  },

  async createReview(payload: Omit<Review, 'id' | 'createdAt'>): Promise<Review> {
    const response = await apiClient.post<Review>('/reviews', {
      ...payload,
      createdAt: new Date().toISOString(),
    });
    return response.data;
  },

  async updateReview(
    id: string,
    payload: Partial<Pick<Review, 'rating' | 'comment'>>
  ): Promise<Review> {
    const response = await apiClient.put<Review>(`/reviews/${id}`, payload);
    return response.data;
  },

  async deleteReview(id: string): Promise<void> {
    await apiClient.delete(`/reviews/${id}`);
  },

  async getWatchlist(): Promise<WatchlistItem[]> {
    const response = await apiClient.get<WatchlistItem[]>('/watchlist');
    return Array.isArray(response.data) ? response.data : [];
  },

  async addToWatchlist(payload: {
    movieId: string;
    status: WatchlistStatus;
    personalRating?: number;
  }): Promise<WatchlistItem> {
    const response = await apiClient.post<WatchlistItem>('/watchlist', {
      ...payload,
      addedAt: new Date().toISOString(),
    });
    return response.data;
  },

  async updateWatchlistItem(
    id: string,
    payload: Partial<Pick<WatchlistItem, 'status' | 'personalRating'>>
  ): Promise<WatchlistItem> {
    const response = await apiClient.patch<WatchlistItem>(
      `/watchlist/${id}`,
      payload
    );
    return response.data;
  },

  async removeFromWatchlist(id: string): Promise<void> {
    await apiClient.delete(`/watchlist/${id}`);
  },
};