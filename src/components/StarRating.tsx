import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface StarRatingProps {
  rating: number;
  maxStars?: number;
  size?: number;
  editable?: boolean;
  onChange?: (rating: number) => void;
  showValue?: boolean;
}

export function StarRating({
  rating,
  maxStars = 5,
  size = 20,
  editable = false,
  onChange,
  showValue = false,
}: StarRatingProps) {
  const { theme } = useTheme();

  const stars = Array.from({ length: maxStars }, (_, index) => index + 1);

  return (
    <View style={styles.container}>
      {stars.map((starValue) => {
        const isFilled = starValue <= rating;
        const iconName = isFilled ? 'star' : 'star-outline';
        const iconColor = isFilled
          ? theme.colors.warning
          : theme.colors.textSecondary;

        if (editable && onChange) {
          return (
            <TouchableOpacity
              key={starValue}
              onPress={() => onChange(starValue)}
              activeOpacity={0.7}
              style={styles.starButton}
              accessibilityRole="button"
              accessibilityLabel={`${starValue} ulduz`}
            >
              <Ionicons name={iconName} size={size} color={iconColor} />
            </TouchableOpacity>
          );
        }

        return (
          <View key={starValue} style={styles.starButton}>
            <Ionicons name={iconName} size={size} color={iconColor} />
          </View>
        );
      })}

      {showValue && (
        <Text
          style={[
            styles.valueText,
            { color: theme.colors.textSecondary, fontSize: Math.max(12, size - 4) },
          ]}
        >
          {rating.toFixed(1)}/{maxStars}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  starButton: {
    marginRight: 4,
  },
  valueText: {
    marginLeft: 6,
    fontWeight: '600',
  },
});