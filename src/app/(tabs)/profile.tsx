import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useWatchlist } from '../../context/WatchlistContext';
import { storageService } from '../../services/storageService';

function getAvatarStorageKey(
  userId?: string | null,
  email?: string | null
): string | null {
  const cleanKey = (userId || email || '').trim().toLowerCase();
  if (!cleanKey) return null;
  return `@cineverse_profile_avatar_uri:${cleanKey}`;
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { theme, isDark, toggleTheme } = useTheme();
  const { user, logout, updateUserProfile } = useAuth();
  const { stats, items } = useWatchlist();

  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [pickingImage, setPickingImage] = useState(false);
  const [openingOnboarding, setOpeningOnboarding] = useState(false);

  const avatarStorageKey = getAvatarStorageKey(user?.id, user?.email);

  useEffect(() => {
    let mounted = true;

    async function loadAvatar() {
      setAvatarUri(null);

      if (!avatarStorageKey) {
        return;
      }

      try {
        const savedUri = await AsyncStorage.getItem(avatarStorageKey);
        if (mounted) {
          setAvatarUri(savedUri || user?.avatarUri || null);
        }
      } catch {
        if (mounted) {
          setAvatarUri(user?.avatarUri || null);
        }
      }
    }

    void loadAvatar();

    return () => {
      mounted = false;
    };
  }, [avatarStorageKey, user?.avatarUri]);

  const handlePickAvatar = async () => {
    if (pickingImage) return;
    if (!avatarStorageKey) {
      Alert.alert(
        'Hesab tapılmadı',
        'Profil şəkli əlavə etmək üçün əvvəlcə hesaba daxil olun.'
      );
      return;
    }

    setPickingImage(true);
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'İcazə tələb olunur',
          'Profil şəkli seçmək üçün qalereya icazəsi lazımdır.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]?.uri) {
        const selectedUri = result.assets[0].uri;
        setAvatarUri(selectedUri);
        await AsyncStorage.setItem(avatarStorageKey, selectedUri);
        await updateUserProfile({ avatarUri: selectedUri });
      }
    } catch {
      Alert.alert('Xəta', 'Şəkil seçilərkən problem yarandı.');
    } finally {
      setPickingImage(false);
    }
  };

  const handleOpenOnboarding = async () => {
    if (openingOnboarding) return;
    setOpeningOnboarding(true);
    try {
      await storageService.setOnboardingCompleted(false);
      router.push('/onboarding');
    } catch {
      Alert.alert('Xəta', 'Təlimat slaydları açılarkən problem yarandı.');
    } finally {
      setOpeningOnboarding(false);
    }
  };

  const handleLogout = async () => {
    setAvatarUri(null);
    await logout();
    router.replace('/(auth)/login');
  };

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
            paddingBottom: Math.max(insets.bottom, 16) + 28,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.pageTitle, { color: theme.colors.text }]}>
          Profil
        </Text>

        <View
          style={[
            styles.profileCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => void handlePickAvatar()}
            accessibilityRole="button"
            accessibilityLabel="Profil şəklini dəyiş"
            style={styles.avatarWrapper}
          >
            {avatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                style={[
                  styles.avatarImage,
                  { borderColor: theme.colors.primary },
                ]}
                resizeMode="cover"
              />
            ) : (
              <View
                style={[
                  styles.avatar,
                  {
                    backgroundColor: theme.colors.primaryMuted,
                    borderColor: theme.colors.primary,
                  },
                ]}
              >
                <Ionicons
                  name="person"
                  size={32}
                  color={theme.colors.primary}
                />
              </View>
            )}

            <View
              style={[
                styles.cameraBadge,
                {
                  backgroundColor: theme.colors.primary,
                  borderColor: theme.colors.surface,
                },
              ]}
            >
              <Ionicons name="camera" size={13} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          <View style={styles.userInfo}>
            <Text style={[styles.userName, { color: theme.colors.text }]}>
              {user?.name || 'CineVerse İstifadəçisi'}
            </Text>
            <Text
              style={[styles.userEmail, { color: theme.colors.textSecondary }]}
            >
              {user?.email || 'email daxil edilməyib'}
            </Text>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => void handlePickAvatar()}
              style={styles.changePhotoBtn}
            >
              <Text
                style={[
                  styles.changePhotoText,
                  { color: theme.colors.primary },
                ]}
              >
                {pickingImage ? 'Seçilir...' : 'Şəkli dəyiş'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          İzləmə Statistikası
        </Text>

        <View style={styles.statsGrid}>
          <View
            style={[
              styles.statCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={[styles.statValue, { color: theme.colors.primary }]}>
              {stats.totalWatched}
            </Text>
            <Text
              style={[styles.statLabel, { color: theme.colors.textSecondary }]}
            >
              İzlənilən film
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={[styles.statValue, { color: theme.colors.primary }]}>
              {stats.averagePersonalRating > 0
                ? stats.averagePersonalRating.toFixed(1)
                : '0.0'}
            </Text>
            <Text
              style={[styles.statLabel, { color: theme.colors.textSecondary }]}
            >
              Orta reytinq
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[styles.statValueSmall, { color: theme.colors.primary }]}
            >
              {stats.favoriteGenre}
            </Text>
            <Text
              style={[styles.statLabel, { color: theme.colors.textSecondary }]}
            >
              Sevimli janr
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={[styles.statValue, { color: theme.colors.primary }]}>
              {items.length}
            </Text>
            <Text
              style={[styles.statLabel, { color: theme.colors.textSecondary }]}
            >
              Siyahıdakı cəmi
            </Text>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Tənzimləmələr
        </Text>

        <View
          style={[
            styles.settingRow,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <View style={styles.settingLeft}>
            <Ionicons
              name={isDark ? 'moon-outline' : 'sunny-outline'}
              size={22}
              color={theme.colors.primary}
            />
            <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
              Qaranlıq rejim (Dark Mode)
            </Text>
          </View>

          <Switch
            value={isDark}
            onValueChange={() => void toggleTheme()}
            trackColor={{
              false: theme.colors.border,
              true: theme.colors.primary,
            }}
            thumbColor="#FFFFFF"
          />
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          disabled={openingOnboarding}
          onPress={() => void handleOpenOnboarding()}
          style={[
            styles.settingRow,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.md,
              opacity: openingOnboarding ? 0.7 : 1,
            },
          ]}
        >
          <View style={styles.settingLeft}>
            <Ionicons
              name="sparkles-outline"
              size={22}
              color={theme.colors.primary}
            />
            <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
              {openingOnboarding ? 'Açılır...' : 'Təlimat slaydlarına bax'}
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={20}
            color={theme.colors.textSecondary}
          />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => void handleLogout()}
          style={[
            styles.logoutButton,
            {
              backgroundColor: 'rgba(239, 68, 68, 0.14)',
              borderColor: theme.colors.danger,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Ionicons
            name="log-out-outline"
            size={20}
            color={theme.colors.danger}
          />
          <Text style={[styles.logoutText, { color: theme.colors.danger }]}>
            Hesabdan çıx
          </Text>
        </TouchableOpacity>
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
  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 16,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
  avatarWrapper: {
    position: 'relative',
    width: 64,
    height: 64,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
  },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInfo: {
    flex: 1,
    marginLeft: 14,
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 3,
  },
  userEmail: {
    fontSize: 13,
  },
  changePhotoBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  changePhotoText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    width: '48.2%',
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  statValueSmall: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 12,
  },
  logoutButton: {
    height: 50,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 8,
  },
});