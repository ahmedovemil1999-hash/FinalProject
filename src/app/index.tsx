import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, useFocusEffect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { storageService } from '../services/storageService';

function IndexScreen() {
  const { theme, isThemeReady } = useTheme();
  const { isAuthenticated, isAuthReady } = useAuth();

  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function checkOnboarding() {
        try {
          const completed = await storageService.isOnboardingCompleted();
          if (active) {
            setOnboardingDone(completed);
          }
        } catch (err) {
          console.error('[IndexScreen] checkOnboarding error:', err);
          if (active) {
            setOnboardingDone(false);
          }
        } finally {
          if (active) {
            setOnboardingChecked(true);
          }
        }
      }

      void checkOnboarding();

      return () => {
        active = false;
      };
    }, [])
  );

  if (!isThemeReady || !isAuthReady || !onboardingChecked) {
    return (
      <View
        style={[
          styles.placeholder,
          { backgroundColor: theme.colors.background },
        ]}
      />
    );
  }

  if (!onboardingDone) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href={isAuthenticated ? '/(tabs)' : '/(auth)/login'} />;
}

const styles = StyleSheet.create({
  placeholder: {
    flex: 1,
  },
});

export default IndexScreen;