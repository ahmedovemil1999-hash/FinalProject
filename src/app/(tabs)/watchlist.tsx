import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StarRating } from '../../components/StarRating';
import { useTheme } from '../../context/ThemeContext';
import { useWatchlist } from '../../context/WatchlistContext';
import { movieApi } from '../../services/api';
import { Movie, WatchlistItem, WatchlistStatus } from '../../types/models';

type FilterTab = 'ALL' | WatchlistStatus;

const STATUS_OPTIONS: { value: WatchlistStatus; label: string }[] = [
  { value: 'plan_to_watch', label: 'İzlənəcək' },
  { value: 'watching', label: 'İzlənir' },
  { value: 'watched', label: 'İzlənildi' },
];

export default function WatchlistScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const {
    items,
    isLoading,
    setMovieStatus,
    setPersonalRating,
    removeItem,
  } = useWatchlist();

  const [activeFilter, setActiveFilter] = useState<FilterTab>('ALL');
  const [catalogById, setCatalogById] = useState<Record<string, Movie>>({});
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const inFlightRef = useRef<Set<string>>(new Set());

  const loadMissingMovies = useCallback(async () => {
    const missingIds = Array.from(
      new Set(
        items
          .filter(
            (item) =>
              !item.movie &&
              !catalogById[item.movieId] &&
              !failedIds[item.movieId] &&
              !inFlightRef.current.has(String(item.movieId))
          )
          .map((item) => String(item.movieId))
      )
    );

    if (missingIds.length === 0) return;

    for (const id of missingIds) {
      inFlightRef.current.add(id);
    }

    try {
      const results = await Promise.all(
        missingIds.map(async (movieId) => {
          try {
            const movie = await movieApi.getMovieById(movieId);
            return { movieId, movie };
          } catch {
            return { movieId, movie: null };
          }
        })
      );

      const nextCatalog: Record<string, Movie> = {};
      const nextFailed: Record<string, boolean> = {};

      for (const res of results) {
        if (res.movie) {
          nextCatalog[res.movieId] = res.movie;
        } else {
          nextFailed[res.movieId] = true;
        }
      }

      if (Object.keys(nextCatalog).length > 0) {
        setCatalogById((prev) => ({ ...prev, ...nextCatalog }));
      }
      if (Object.keys(nextFailed).length > 0) {
        setFailedIds((prev) => ({ ...prev, ...nextFailed }));
      }
    } finally {
      for (const id of missingIds) {
        inFlightRef.current.delete(id);
      }
    }
  }, [items, catalogById, failedIds]);

  useEffect(() => {
    void loadMissingMovies();
  }, [loadMissingMovies]);

  const filteredItems = useMemo(() => {
    if (activeFilter === 'ALL') {
      return items;
    }
    return items.filter((item) => item.status === activeFilter);
  }, [items, activeFilter]);

  const handleOpenMovie = (movieId: string) => {
    router.push({
      pathname: '/movie/[id]',
      params: { id: String(movieId) },
    });
  };

  const renderItem = ({ item }: { item: WatchlistItem }) => {
    const movie: Movie = item.movie ??
      catalogById[item.movieId] ?? {
        id: item.movieId,
        title: `Film (${item.movieId})`,
        year: 0,
        imdbRating: 0,
        genre: 'Drama',
        category: 'popular',
        poster: 'https://via.placeholder.com/400x600?text=No+Poster',
        cast: [],
        description: '',
        trailerUrl: '',
        durationMinutes: 0,
      };

    const isFetchingSingle =
      !item.movie &&
      !catalogById[item.movieId] &&
      !failedIds[item.movieId];

    return (
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            borderRadius: theme.radius.md,
          },
        ]}
      >
        <View style={styles.topRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => handleOpenMovie(item.movieId)}
            style={styles.movieInfoRow}
          >
            <Image
              source={{ uri: movie.poster }}
              style={[styles.poster, { borderRadius: theme.radius.sm }]}
              resizeMode="cover"
            />
            <View style={styles.metaColumn}>
              <Text
                numberOfLines={1}
                style={[styles.movieTitle, { color: theme.colors.text }]}
              >
                {movie.title}
              </Text>
              <Text
                style={[styles.movieSub, { color: theme.colors.textSecondary }]}
              >
                {movie.year ? `${movie.year} • ` : ''}
                {movie.genre}
              </Text>
              {isFetchingSingle ? (
                <View style={styles.fetchingRow}>
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                  <Text
                    style={[
                      styles.fetchingText,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    Yüklənir...
                  </Text>
                </View>
              ) : (
                <View style={styles.imdbRow}>
                  <Ionicons name="star" size={13} color={theme.colors.warning} />
                  <Text style={[styles.imdbText, { color: theme.colors.text }]}>
                    IMDb {Number(movie.imdbRating ?? 0).toFixed(1)}
                  </Text>
                </View>
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => void removeItem(item.movieId)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Siyahıdan sil"
          >
            <Ionicons
              name="trash-outline"
              size={20}
              color={theme.colors.danger}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.statusRow}>
          {STATUS_OPTIONS.map((opt) => {
            const selected = item.status === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                activeOpacity={0.8}
                onPress={() => void setMovieStatus(movie, opt.value)}
                style={[
                  styles.statusChip,
                  {
                    backgroundColor: selected
                      ? theme.colors.primary
                      : theme.colors.background,
                    borderColor: selected
                      ? theme.colors.primary
                      : theme.colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusChipText,
                    { color: selected ? '#FFFFFF' : theme.colors.textSecondary },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View
          style={[
            styles.ratingRow,
            { borderTopColor: theme.colors.border },
          ]}
        >
          <Text
            style={[styles.ratingLabel, { color: theme.colors.textSecondary }]}
          >
            Şəxsi reytinq:
          </Text>
          <StarRating
            rating={item.personalRating ?? 0}
            size={18}
            editable
            onChange={(val) => void setPersonalRating(movie, val)}
          />
        </View>
      </View>
    );
  };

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
          İzləmə Siyahım ({items.length})
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setActiveFilter('ALL')}
            style={[
              styles.filterChip,
              {
                backgroundColor:
                  activeFilter === 'ALL'
                    ? theme.colors.primary
                    : theme.colors.surface,
                borderColor:
                  activeFilter === 'ALL'
                    ? theme.colors.primary
                    : theme.colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.filterChipText,
                {
                  color:
                    activeFilter === 'ALL' ? '#FFFFFF' : theme.colors.text,
                },
              ]}
            >
              Hamısı
            </Text>
          </TouchableOpacity>

          {STATUS_OPTIONS.map((opt) => {
            const active = activeFilter === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                activeOpacity={0.8}
                onPress={() => setActiveFilter(opt.value)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active
                      ? theme.colors.primary
                      : theme.colors.surface,
                    borderColor: active
                      ? theme.colors.primary
                      : theme.colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: active ? '#FFFFFF' : theme.colors.text },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 24 },
          ]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.centerBox}>
              <Ionicons
                name="bookmark-outline"
                size={46}
                color={theme.colors.textSecondary}
              />
              <Text
                style={[styles.emptyTitle, { color: theme.colors.text }]}
              >
                Siyahı boşdur
              </Text>
              <Text
                style={[
                  styles.emptySub,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Filmlərin üzərindəki işarəyə toxunaraq buraya əlavə edə bilərsən.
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
    paddingBottom: 6,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  filterRow: {
    paddingHorizontal: 18,
    paddingBottom: 6,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 8,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
    flexGrow: 1,
  },
  card: {
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  fetchingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fetchingText: {
    marginLeft: 6,
    fontSize: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  movieInfoRow: {
    flex: 1,
    flexDirection: 'row',
    paddingRight: 10,
  },
  poster: {
    width: 60,
    height: 86,
  },
  metaColumn: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  movieTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  movieSub: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 6,
  },
  imdbRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  imdbText: {
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 4,
  },
  statusRow: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 8,
  },
  statusChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 10,
  },
  ratingLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: 28,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
});