import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MovieCard } from '../../components/MovieCard';
import { useTheme } from '../../context/ThemeContext';
import { movieApi } from '../../services/api';
import { Genre, Movie } from '../../types/models';

const RATING_FILTERS: { label: string; minRating: number }[] = [
  { label: 'Bütün IMDb', minRating: 0 },
  { label: '7.0+', minRating: 7.0 },
  { label: '8.0+', minRating: 8.0 },
  { label: '8.5+', minRating: 8.5 },
];

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  const [movies, setMovies] = useState<Movie[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string>('ALL');
  const [minRating, setMinRating] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [moviesRes, genresRes] = await Promise.all([
        movieApi.getMovies(),
        movieApi.getGenres(),
      ]);

      const rawMovies = Array.isArray((moviesRes as { items?: unknown })?.items)
        ? (moviesRes as { items: Movie[] }).items
        : Array.isArray(moviesRes)
          ? (moviesRes as Movie[])
          : [];

      const rawGenres = Array.isArray(genresRes) ? genresRes : [];

      setMovies(rawMovies);
      setGenres(rawGenres);
    } catch {
      setError('Axtarış məlumatları yüklənərkən xəta baş verdi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredMovies = useMemo(() => {
    const safeMovies = Array.isArray(movies) ? movies : [];
    const normalized = query.trim().toLowerCase();

    return safeMovies.filter((movie) => {
      const movieGenre = String(movie?.genre ?? '').trim().toLowerCase();
      const matchesGenre =
        selectedGenre === 'ALL' ||
        movieGenre === selectedGenre.trim().toLowerCase();

      if (!matchesGenre) return false;

      const movieRating = Number(movie?.imdbRating ?? 0);
      if (minRating > 0 && movieRating < minRating) {
        return false;
      }

      if (!normalized) return true;

      const titleMatch = String(movie?.title ?? '')
        .toLowerCase()
        .includes(normalized);
      const genreMatch = movieGenre.includes(normalized);
      const castMatch = Array.isArray(movie?.cast)
        ? movie.cast.some((actor) =>
            String(actor ?? '').toLowerCase().includes(normalized)
          )
        : false;

      return titleMatch || genreMatch || castMatch;
    });
  }, [movies, query, selectedGenre, minRating]);

  const handleOpenMovie = (movie: Movie) => {
    router.push({
      pathname: '/movie/[id]',
      params: { id: String(movie.id) },
    });
  };

  const safeGenres = Array.isArray(genres) ? genres : [];

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 14) + 10 },
        ]}
      >
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Axtarış
        </Text>

        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Ionicons
            name="search"
            size={18}
            color={theme.colors.textSecondary}
          />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Film adı, janr və ya aktyor..."
            placeholderTextColor={theme.colors.textSecondary}
            style={[styles.input, { color: theme.colors.text }]}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query.length > 0 ? (
            <TouchableOpacity
              onPress={() => setQuery('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name="close-circle"
                size={18}
                color={theme.colors.textSecondary}
              />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setSelectedGenre('ALL')}
            style={[
              styles.chip,
              {
                backgroundColor:
                  selectedGenre === 'ALL'
                    ? theme.colors.primary
                    : theme.colors.surface,
                borderColor:
                  selectedGenre === 'ALL'
                    ? theme.colors.primary
                    : theme.colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                {
                  color:
                    selectedGenre === 'ALL' ? '#FFFFFF' : theme.colors.text,
                },
              ]}
            >
              Hamısı
            </Text>
          </TouchableOpacity>

          {safeGenres.map((genre) => {
            const isSelected =
              selectedGenre.toLowerCase() === String(genre.name).toLowerCase();
            return (
              <TouchableOpacity
                key={String(genre.id)}
                activeOpacity={0.8}
                onPress={() => setSelectedGenre(String(genre.name))}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isSelected
                      ? theme.colors.primary
                      : theme.colors.surface,
                    borderColor: isSelected
                      ? theme.colors.primary
                      : theme.colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: isSelected ? '#FFFFFF' : theme.colors.text },
                  ]}
                >
                  {genre.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.ratingRow}
        >
          {RATING_FILTERS.map((item) => {
            const active = minRating === item.minRating;
            return (
              <TouchableOpacity
                key={item.label}
                activeOpacity={0.8}
                onPress={() => setMinRating(item.minRating)}
                style={[
                  styles.ratingChip,
                  {
                    backgroundColor: active
                      ? theme.colors.primaryMuted
                      : theme.colors.surface,
                    borderColor: active
                      ? theme.colors.primary
                      : theme.colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="star"
                  size={13}
                  color={active ? theme.colors.primary : theme.colors.warning}
                />
                <Text
                  style={[
                    styles.ratingChipText,
                    {
                      color: active ? theme.colors.primary : theme.colors.text,
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.statusText, { color: theme.colors.textSecondary }]}>
            Yüklənir...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.centerBox}>
          <Text style={[styles.errorText, { color: theme.colors.danger }]}>
            {error}
          </Text>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => void loadData()}
            style={[
              styles.retryButton,
              {
                backgroundColor: theme.colors.primary,
                borderRadius: theme.radius.sm,
              },
            ]}
          >
            <Text style={styles.retryButtonText}>Yenidən yoxla</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredMovies}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 28 },
          ]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <MovieCard
              movie={item}
              variant="grid"
              onPress={handleOpenMovie}
            />
          )}
          ListEmptyComponent={
            <View style={styles.centerBox}>
              <Text
                style={[styles.statusText, { color: theme.colors.textSecondary }]}
              >
                Uyğun film tapılmadı.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 18,
    paddingBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
    marginBottom: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
  },
  chipsRow: {
    gap: 8,
    paddingBottom: 6,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  ratingRow: {
    gap: 8,
    paddingTop: 6,
    paddingBottom: 6,
  },
  ratingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  ratingChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 6,
    gap: 12,
  },
  centerBox: {
    flex: 1,
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  statusText: {
    marginTop: 10,
    fontSize: 14,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 12,
  },
  retryButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});