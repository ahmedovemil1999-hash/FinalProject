import React, { useRef, useState } from 'react';
import {
  FlatList,
  ListRenderItem,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  ONBOARDING_SLIDES,
  OnboardingSlide,
} from '../data/onboardingSlides';
import { storageService } from '../services/storageService';

export default function OnboardingScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { isAuthenticated } = useAuth();

  const flatListRef = useRef<FlatList<OnboardingSlide>>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const primaryColor = theme?.colors?.primary ?? '#3B82F6';
  const primaryMuted =
    theme?.colors?.primaryMuted ?? 'rgba(59, 130, 246, 0.14)';
  const backgroundColor = theme?.colors?.background ?? '#0B0F17';
  const textColor = theme?.colors?.text ?? '#F9FAFB';
  const secondaryTextColor = theme?.colors?.textSecondary ?? '#9CA3AF';
  const borderColor = theme?.colors?.border ?? '#27303F';
  const buttonRadius = theme?.radius?.md ?? 12;

  const finishOnboarding = async () => {
    try {
      await storageService.setOnboardingCompleted(true);
    } catch (err) {
      console.error('[OnboardingScreen] finishOnboarding error:', err);
    } finally {
      router.replace(isAuthenticated ? '/(tabs)' : '/(auth)/login');
    }
  };

  const handleNext = async () => {
    const isLast = currentIndex >= ONBOARDING_SLIDES.length - 1;
    if (!isLast) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
      return;
    }
    await finishOnboarding();
  };

  const handleMomentumScrollEnd = (
    e: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    if (!width) return;
    const rawIndex = Math.round(e.nativeEvent.contentOffset.x / width);
    const clamped = Math.max(
      0,
      Math.min(rawIndex, ONBOARDING_SLIDES.length - 1)
    );
    setCurrentIndex(clamped);
  };

  const renderSlide: ListRenderItem<OnboardingSlide> = ({ item }) => (
    <View style={[styles.slide, { width }]}>
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: primaryMuted,
            borderColor: primaryColor,
          },
        ]}
      >
        <Ionicons name={item.icon} size={58} color={primaryColor} />
      </View>

      <Text style={[styles.title, { color: textColor }]}>{item.title}</Text>
      <Text style={[styles.description, { color: secondaryTextColor }]}>
        {item.description}
      </Text>
    </View>
  );

  const isLastSlide = currentIndex === ONBOARDING_SLIDES.length - 1;

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <View
        style={[
          styles.topBar,
          { paddingTop: Math.max(insets.top, 12) + 8 },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => void finishOnboarding()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={[styles.skipText, { color: secondaryTextColor }]}>
            Keç
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        key={String(Math.round(width))}
        ref={flatListRef}
        data={ONBOARDING_SLIDES}
        extraData={width}
        keyExtractor={(item) => item.id}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
      />

      <View
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom, 16) + 16 },
        ]}
      >
        <View style={styles.dotsRow}>
          {ONBOARDING_SLIDES.map((slide, idx) => {
            const active = idx === currentIndex;
            return (
              <View
                key={slide.id}
                style={[
                  styles.dot,
                  {
                    width: active ? 24 : 8,
                    backgroundColor: active ? primaryColor : borderColor,
                  },
                ]}
              />
            );
          })}
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => void handleNext()}
          style={[
            styles.nextButton,
            {
              backgroundColor: primaryColor,
              borderRadius: buttonRadius,
            },
          ]}
        >
          <Text style={styles.nextButtonText}>
            {isLastSlide ? 'Başla' : 'Növbəti'}
          </Text>
          <Ionicons
            name={isLastSlide ? 'checkmark' : 'arrow-forward'}
            size={20}
            color="#FFFFFF"
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 20,
    alignItems: 'flex-end',
  },
  skipText: {
    fontSize: 15,
    fontWeight: '600',
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  iconCircle: {
    width: 126,
    height: 126,
    borderRadius: 63,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  bottomBar: {
    paddingHorizontal: 24,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  nextButton: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginRight: 8,
  },
});