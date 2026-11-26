import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { storageService } from '../services/storageService';
import { UserProfile } from '../types/models';

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isAuthReady: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (patch: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function deriveNameFromEmail(email: string): string {
  const localPart = email.split('@')[0] || 'CineVerse User';
  return localPart
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      try {
        const [savedToken, savedProfile] = await Promise.all([
          storageService.getAuthToken(),
          storageService.getUserProfile(),
        ]);

        if (isMounted && savedToken && savedProfile) {
          setToken(savedToken);
          setUser(savedProfile);
        }
      } finally {
        if (isMounted) {
          setIsAuthReady(true);
        }
      }
    }

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (email: string, _password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const existingProfile = await storageService.getUserProfile();

    const isSameUser =
      Boolean(existingProfile) &&
      existingProfile!.email.trim().toLowerCase() === cleanEmail;

    const profile: UserProfile = isSameUser
      ? {
          ...existingProfile!,
          email: cleanEmail,
        }
      : {
          id: `user_${Date.now()}`,
          name: deriveNameFromEmail(cleanEmail),
          email: cleanEmail,
          avatarUri: undefined,
        };

    const sessionToken = `cv_token_${Date.now()}`;
    await Promise.all([
      storageService.saveAuthToken(sessionToken),
      storageService.saveUserProfile(profile),
    ]);

    setToken(sessionToken);
    setUser(profile);
  }, []);

  const register = useCallback(
    async (name: string, email: string, _password: string) => {
      const cleanEmail = email.trim().toLowerCase();

      const profile: UserProfile = {
        id: `user_${Date.now()}`,
        name: name.trim() || deriveNameFromEmail(cleanEmail),
        email: cleanEmail,
        avatarUri: undefined,
      };

      const sessionToken = `cv_token_${Date.now()}`;
      await Promise.all([
        storageService.saveAuthToken(sessionToken),
        storageService.saveUserProfile(profile),
      ]);

      setToken(sessionToken);
      setUser(profile);
    },
    []
  );

  const logout = useCallback(async () => {
    await storageService.clearAuthToken();
    setToken(null);
    setUser(null);
  }, []);

  const updateUserProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      setUser((prev) => {
        if (!prev) return prev;
        const nextProfile: UserProfile = { ...prev, ...patch };
        void storageService.saveUserProfile(nextProfile);
        return nextProfile;
      });
    },
    []
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isAuthReady,
      login,
      register,
      logout,
      updateUserProfile,
    }),
    [user, token, isAuthReady, login, register, logout, updateUserProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth mütləq AuthProvider daxilində istifadə olunmalıdır.');
  }
  return ctx;
}