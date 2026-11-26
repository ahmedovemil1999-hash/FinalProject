import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MovieReviewsSection } from '../../components/MovieReviewsSection';
import { StarRating } from '../../components/StarRating';
import { useTheme } from '../../context/ThemeContext';
import { useWatchlist } from '../../context/WatchlistContext';
import { movieApi } from '../../services/api';
import { Movie, Review, WatchlistStatus } from '../../types/models';

const STATUS_ITEMS: { value: WatchlistStatus; label: string }[] = [
  { value: 'plan_to_watch', label: 'İzlənəcək' },
  { value: 'watching', label: 'İzlənir' },
  { value: 'watched', label: 'İzlənildi' },
];

export default function MovieDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const movieId = String(id ?? '');

  const { theme } = useTheme();
  const {
    getWatchlistItem,
    setMovieStatus,
    setPersonalRating,
    removeItem,
  } = useWatchlist();

  const watchlistItem = getWatchlistItem(movieId);

  const [movie, setMovie] = useState<Movie | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMovieDetail = useCallback(async () => {
    if (!movieId) {
      setError('Film ID-si tapılmadı.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [movieData, reviewsData] = await Promise.all([
        movieApi.getMovieById(movieId),
        movieApi.getReviewsByMovieId(movieId),
      ]);
      setMovie(movieData);
      setReviews(reviewsData);
    } catch {
      setError('Film məlumatları yüklənərkən xəta baş verdi.');
    } finally {
      setLoading(false);
    }
  }, [movieId]);

  useEffect(() => {
    void loadMovieDetail();
  }, [loadMovieDetail]);

  const handleStatusChange = async (status: WatchlistStatus) => {
    if (!movie) return;
    await setMovieStatus(movie, status, watchlistItem?.personalRating);
  };

  const handleRatingChange = async (rating: number) => {
    if (!movie) return;
    await setPersonalRating(movie, rating);
  };

  const handleRemoveFromWatchlist = async () => {
    if (!movie) return;
    await removeItem(movie.id);
  };

  const handleWatchTrailer = async () => {
    if (!movie) return;

    const url =
      movie.trailerUrl?.trim() ||
      `https://www.youtube.com/results?search_query=${encodeURIComponent(
        `${movie.title} trailer`
      )}`;

    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        Alert.alert('Xəta', 'Trailer linkini açmaq mümkün olmadı.');
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('Xəta', 'Trailer açılarkən problem yarandı.');
    }
  };

  const extendedMovie = movie as
    | (Movie & { plot?: string; description?: string; overview?: string })
    | null;
  const movieSummary =
    extendedMovie?.plot ||
    extendedMovie?.description ||
    extendedMovie?.overview ||
    'Bu film üçün qısa məzmun əlavə edilməyib.';

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={[
            styles.topBar,
            {
              borderBottomColor: theme.colors.border,
              paddingTop: Math.max(insets.top, 12) + 8,
            },
          ]}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={22} color={theme.colors.text} />
            <Text style={[styles.backText, { color: theme.colors.text }]}>
              Geri
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : error || !movie ? (
          <View style={styles.centerBox}>
            <Text style={[styles.errorText, { color: theme.colors.danger }]}>
              {error || 'Film tapılmadı.'}
            </Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(insets.bottom, 16) + 28 },
            ]}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.heroRow}>
              <Image
                source={{ uri: movie.poster }}
                style={[styles.poster, { borderRadius: theme.radius.md }]}
                resizeMode="cover"
              />
              <View style={styles.heroMeta}>
                <Text style={[styles.title, { color: theme.colors.text }]}>
                  {movie.title}
                </Text>
                <Text
                  style={[styles.subMeta, { color: theme.colors.textSecondary }]}
                >
                  {movie.year} • {movie.genre}
                </Text>

                <View style={styles.imdbBox}>
                  <Ionicons
                    name="star"
                    size={16}
                    color={theme.colors.warning}
                  />
                  <Text style={[styles.imdbValue, { color: theme.colors.text }]}>
                    {movie.imdbRating.toFixed(1)} / 10 IMDb
                  </Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => void handleWatchTrailer()}
                  style={[
                    styles.trailerButton,
                    {
                      backgroundColor: theme.colors.primary,
                      borderRadius: theme.radius.sm,
                    },
                  ]}
                >
                  <Ionicons name="play-circle" size={17} color="#FFFFFF" />
                  <Text style={styles.trailerButtonText}>Trailerə bax</Text>
                </TouchableOpacity>

                {watchlistItem && (
                  <TouchableOpacity
                    onPress={() => void handleRemoveFromWatchlist()}
                    style={styles.removeLink}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={15}
                      color={theme.colors.danger}
                    />
                    <Text
                      style={[
                        styles.removeLinkText,
                        { color: theme.colors.danger },
                      ]}
                    >
                      Watchlist-dən çıxar
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
                İzləmə Statusu
              </Text>
              <View style={styles.statusRow}>
                {STATUS_ITEMS.map((st) => {
                  const active = watchlistItem?.status === st.value;
                  return (
                    <TouchableOpacity
                      key={st.value}
                      activeOpacity={0.8}
                      onPress={() => void handleStatusChange(st.value)}
                      style={[
                        styles.statusBtn,
                        {
                          backgroundColor: active
                            ? theme.colors.primary
                            : theme.colors.background,
                          borderColor: active
                            ? theme.colors.primary
                            : theme.colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBtnText,
                          {
                            color: active
                              ? '#FFFFFF'
                              : theme.colors.textSecondary,
                          },
                        ]}
                      >
                        {st.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View
                style={[
                  styles.personalRatingBox,
                  { borderTopColor: theme.colors.border },
                ]}
              >
                <Text
                  style={[
                    styles.personalRatingLabel,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  Şəxsi Reytinqin:
                </Text>
                <StarRating
                  rating={watchlistItem?.personalRating ?? 0}
                  size={22}
                  editable
                  onChange={(val) => void handleRatingChange(val)}
                />
              </View>
            </View>

            <View
              style={[
                styles.sectionCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
                Məzmun
              </Text>
              <Text
                style={[styles.plotText, { color: theme.colors.textSecondary }]}
              >
                {movieSummary}
              </Text>
            </View>

            <MovieReviewsSection
              movieId={movie.id}
              reviews={reviews}
              onReviewsChange={setReviews}
            />
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 6,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 15,
    textAlign: 'center',
  },
  scrollContent: {
    padding: 18,
  },
  heroRow: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  poster: {
    width: 112,
    height: 164,
  },
  heroMeta: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 6,
  },
  subMeta: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 10,
  },
  imdbBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  imdbValue: {
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 5,
  },
  trailerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 12,
  },
  trailerButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 6,
  },
  removeLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  removeLinkText: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 5,
  },
  sectionCard: {
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statusBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  statusBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  personalRatingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    marginTop: 14,
    paddingTop: 12,
  },
  personalRatingLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  plotText: {
    fontSize: 14,
    lineHeight: 21,
  },
});