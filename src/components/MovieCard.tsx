import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useWatchlist } from '../context/WatchlistContext';
import { Movie } from '../types/models';

interface MovieCardProps {
  movie: Movie;
  onPress: (movie: Movie) => void;
  variant?: 'horizontal' | 'grid';
}

export function MovieCard({
  movie,
  onPress,
  variant = 'horizontal',
}: MovieCardProps) {
  const { theme } = useTheme();
  const { isInWatchlist, toggleWatchlist } = useWatchlist();

  const saved = typeof isInWatchlist === 'function' ? isInWatchlist(movie.id) : false;
  const isGrid = variant === 'grid';
  const ratingValue = Number(movie?.imdbRating ?? 0);
  const formattedRating = Number.isFinite(ratingValue) ? ratingValue.toFixed(1) : '0.0';

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => onPress(movie)}
      style={[
        styles.card,
        isGrid ? styles.gridCard : styles.horizontalCard,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
        },
      ]}
    >
      <View style={[styles.posterWrapper, isGrid && styles.gridPosterWrapper]}>
        <Image
          source={{ uri: movie.poster }}
          style={styles.poster}
          resizeMode="cover"
        />

        <View
          style={[
            styles.imdbBadge,
            { backgroundColor: theme.colors.overlay },
          ]}
        >
          <Ionicons name="star" size={12} color={theme.colors.warning} />
          <Text style={styles.imdbText}>{formattedRating}</Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={(e) => {
            e.stopPropagation();
            if (typeof toggleWatchlist === 'function') {
              void toggleWatchlist(movie);
            }
          }}
          style={[
            styles.bookmarkButton,
            {
              backgroundColor: saved
                ? theme.colors.primary
                : theme.colors.overlay,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={
            saved ? 'Watchlist-dən çıxar' : 'Watchlist-ə əlavə et'
          }
        >
          <Ionicons
            name={saved ? 'bookmark' : 'bookmark-outline'}
            size={16}
            color="#FFFFFF"
          />
        </TouchableOpacity>
      </View>

      <View style={styles.info}>
        <Text
          numberOfLines={1}
          style={[styles.title, { color: theme.colors.text }]}
        >
          {movie.title}
        </Text>

        <View style={styles.metaRow}>
          <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
            {movie.year}
          </Text>
          <Text style={[styles.dot, { color: theme.colors.textSecondary }]}>
            •
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.genreText, { color: theme.colors.primary }]}
          >
            {movie.genre}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  horizontalCard: {
    width: 156,
    marginRight: 12,
  },
  gridCard: {
    flex: 1,
    marginBottom: 12,
  },
  posterWrapper: {
    width: '100%',
    height: 220,
    position: 'relative',
  },
  gridPosterWrapper: {
    height: 205,
  },
  poster: {
    width: '100%',
    height: '100%',
  },
  imdbBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  imdbText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 3,
  },
  bookmarkButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    padding: 10,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
  },
  dot: {
    marginHorizontal: 5,
    fontSize: 12,
  },
  genreText: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
});