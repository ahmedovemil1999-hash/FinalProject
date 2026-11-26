import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MovieCard } from '../../components/MovieCard';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { movieApi } from '../../services/api';
import { Movie } from '../../types/models';

const QUICK_GENRES = ['Hamısı', 'Action', 'Drama', 'Comedy', 'Sci-Fi', 'Crime'];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { theme, isDark, toggleTheme } = useTheme();
  const { user } = useAuth();

  const [movies, setMovies] = useState<Movie[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<string>('Hamısı');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMovies = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const response = await movieApi.getMovies();
      const rawItems = Array.isArray((response as { items?: unknown })?.items)
        ? (response as { items: Movie[] }).items
        : Array.isArray(response)
          ? (response as Movie[])
          : [];
      setMovies(rawItems);
    } catch {
      setError('Filmlər yüklənərkən xəta baş verdi. API bağlantısını yoxlayın.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadMovies(false);
  }, [loadMovies]);

  const handleOpenMovie = (movie: Movie) => {
    router.push({
      pathname: '/movie/[id]',
      params: { id: String(movie.id) },
    });
  };

  const safeMovies = Array.isArray(movies) ? movies : [];

  const filteredMovies = useMemo(() => {
    if (selectedGenre === 'Hamısı') return safeMovies;
    const target = selectedGenre.toLowerCase();
    const matched = safeMovies.filter(
      (m) => String(m.genre ?? '').toLowerCase() === target
    );
    return matched.length > 0 ? matched : safeMovies;
  }, [safeMovies, selectedGenre]);

  const heroMovie = useMemo(() => {
    if (filteredMovies.length === 0) return null;
    return [...filteredMovies].sort(
      (a, b) => Number(b.imdbRating ?? 0) - Number(a.imdbRating ?? 0)
    )[0];
  }, [filteredMovies]);

  const trendingMovies = useMemo(() => {
    return [...filteredMovies]
      .sort((a, b) => Number(b.imdbRating ?? 0) - Number(a.imdbRating ?? 0))
      .slice(0, 8);
  }, [filteredMovies]);

  const catalogMovies = useMemo(() => {
    if (!heroMovie || filteredMovies.length <= 1) return filteredMovies;
    return filteredMovies.filter((m) => String(m.id) !== String(heroMovie.id));
  }, [filteredMovies, heroMovie]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 14) + 10,
            paddingBottom: Math.max(insets.bottom, 16) + 24,
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadMovies(true)}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerTextGroup}>
            <Text style={[styles.greeting, { color: theme.colors.textSecondary }]}>
              Xoş gəlmisən{user?.name ? `, ${user.name}` : ''}
            </Text>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              CineVerse
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => void toggleTheme()}
            style={[
              styles.themeButton,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Temanı dəyiş"
          >
            <Ionicons
              name={isDark ? 'sunny-outline' : 'moon-outline'}
              size={20}
              color={theme.colors.primary}
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push('/(tabs)/search')}
          style={[
            styles.searchBar,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Ionicons
            name="search-outline"
            size={18}
            color={theme.colors.textSecondary}
          />
          <Text
            style={[
              styles.searchPlaceholder,
              { color: theme.colors.textSecondary },
            ]}
          >
            Film, janr və ya IMDb üzrə axtar...
          </Text>
          <View
            style={[
              styles.searchFilterBadge,
              { backgroundColor: theme.colors.background },
            ]}
          >
            <Ionicons
              name="sparkles-outline"
              size={15}
              color={theme.colors.primary}
            />
          </View>
        </TouchableOpacity>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.genreRow}
        >
          {QUICK_GENRES.map((genre) => {
            const active = selectedGenre === genre;
            return (
              <TouchableOpacity
                key={genre}
                activeOpacity={0.8}
                onPress={() => setSelectedGenre(genre)}
                style={[
                  styles.genreChip,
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
                    styles.genreChipText,
                    { color: active ? '#FFFFFF' : theme.colors.text },
                  ]}
                >
                  {genre}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.statusText, { color: theme.colors.textSecondary }]}>
              Filmlər yüklənir...
            </Text>
          </View>
        ) : error ? (
          <View
            style={[
              styles.errorCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Ionicons
              name="warning-outline"
              size={28}
              color={theme.colors.danger}
            />
            <Text style={[styles.errorText, { color: theme.colors.text }]}>
              {error}
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => void loadMovies(false)}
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
          <>
            {heroMovie && (
              <TouchableOpacity
                activeOpacity={0.92}
                onPress={() => handleOpenMovie(heroMovie)}
                style={[
                  styles.heroBanner,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <Image
                  source={{ uri: heroMovie.poster }}
                  style={styles.heroBackdrop}
                  resizeMode="cover"
                />
                <View style={styles.heroOverlay}>
                  <View style={styles.heroTopRow}>
                    <View style={styles.heroTag}>
                      <Ionicons name="film" size={12} color="#FFFFFF" />
                      <Text style={styles.heroTagText}>Önə çıxan film</Text>
                    </View>

                    <View style={styles.heroScoreBadge}>
                      <Ionicons name="star" size={13} color="#FBBF24" />
                      <Text style={styles.heroScoreText}>
                        {Number(heroMovie.imdbRating ?? 0).toFixed(1)}
                      </Text>
                    </View>
                  </View>

                  <View>
                    <Text numberOfLines={2} style={styles.heroTitle}>
                      {heroMovie.title}
                    </Text>
                    <Text style={styles.heroSubtitle}>
                      {heroMovie.year} • {heroMovie.genre}
                    </Text>

                    <View style={styles.heroCtaRow}>
                      <View
                        style={[
                          styles.heroCtaBtn,
                          { backgroundColor: theme.colors.primary },
                        ]}
                      >
                        <Text style={styles.heroCtaText}>İndi bax</Text>
                        <Ionicons
                          name="chevron-forward"
                          size={14}
                          color="#FFFFFF"
                        />
                      </View>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            )}

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Yüksək Reytinqli Filmlər
                </Text>
                <TouchableOpacity onPress={() => router.push('/(tabs)/search')}>
                  <Text style={[styles.seeAllText, { color: theme.colors.primary }]}>
                    Hamısı
                  </Text>
                </TouchableOpacity>
              </View>

              <FlatList
                data={trendingMovies}
                keyExtractor={(item) => String(item.id)}
                horizontal
                showsHorizontalScrollIndicator={false}
                renderItem={({ item }) => (
                  <MovieCard
                    movie={item}
                    variant="horizontal"
                    onPress={handleOpenMovie}
                  />
                )}
              />
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Kəşf Et ({filteredMovies.length})
                </Text>
              </View>

              {catalogMovies.map((movie) => (
                <TouchableOpacity
                  key={String(movie.id)}
                  activeOpacity={0.85}
                  onPress={() => handleOpenMovie(movie)}
                  style={[
                    styles.listRow,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.border,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <Image
                    source={{ uri: movie.poster }}
                    style={[styles.rowPoster, { borderRadius: theme.radius.sm }]}
                    resizeMode="cover"
                  />

                  <View style={styles.listRowContent}>
                    <Text
                      numberOfLines={1}
                      style={[styles.listRowTitle, { color: theme.colors.text }]}
                    >
                      {movie.title}
                    </Text>
                    <Text
                      style={[
                        styles.listRowSub,
                        { color: theme.colors.textSecondary },
                      ]}
                    >
                      {movie.year} • {movie.genre}
                    </Text>
                  </View>

                  <View style={styles.ratingPill}>
                    <Ionicons
                      name="star"
                      size={14}
                      color={theme.colors.warning}
                    />
                    <Text style={[styles.ratingText, { color: theme.colors.text }]}>
                      {Number(movie.imdbRating ?? 0).toFixed(1)}
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={theme.colors.textSecondary}
                      style={styles.chevron}
                    />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTextGroup: {
    flex: 1,
    paddingRight: 12,
  },
  greeting: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 2,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  themeButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginBottom: 12,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 13,
    marginLeft: 8,
  },
  searchFilterBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genreRow: {
    paddingBottom: 6,
    marginBottom: 14,
  },
  genreChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 8,
  },
  genreChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  centerBox: {
    paddingVertical: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    marginTop: 12,
    fontSize: 14,
  },
  errorCard: {
    padding: 20,
    borderWidth: 1,
    alignItems: 'center',
    marginTop: 16,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 14,
    lineHeight: 20,
  },
  retryButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  heroBanner: {
    height: 230,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 24,
  },
  heroBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 10, 18, 0.72)',
    padding: 16,
    justifyContent: 'space-between',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroTagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 5,
  },
  heroScoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 15, 23, 0.85)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroScoreText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 4,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 27,
  },
  heroSubtitle: {
    color: 'rgba(255, 255, 255, 0.78)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  heroCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  heroCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  heroCtaText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginRight: 4,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '600',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
  rowPoster: {
    width: 46,
    height: 66,
  },
  listRowContent: {
    flex: 1,
    paddingHorizontal: 12,
  },
  listRowTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 3,
  },
  listRowSub: {
    fontSize: 12,
    fontWeight: '500',
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 4,
  },
  chevron: {
    marginLeft: 6,
  },
});