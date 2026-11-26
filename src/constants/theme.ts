import { ThemeMode } from '../types/models';

export interface AppTheme {
  mode: ThemeMode;
  colors: {
    background: string;
    surface: string;
    surfaceElevated: string;
    primary: string;
    primaryMuted: string;
    text: string;
    textSecondary: string;
    border: string;
    success: string;
    warning: string;
    danger: string;
    overlay: string;
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    pill: number;
  };
}

export const DARK_THEME: AppTheme = {
  mode: 'dark',
  colors: {
    background: '#090D16',
    surface: '#111827',
    surfaceElevated: '#1B2538',
    primary: '#3B82F6',
    primaryMuted: 'rgba(59, 130, 246, 0.18)',
    text: '#F8FAFC',
    textSecondary: '#94A3B8',
    border: '#233044',
    success: '#22C55E',
    warning: '#F59E0B',
    danger: '#EF4444',
    overlay: 'rgba(9, 13, 22, 0.80)',
  },
  spacing: {
    xs: 6,
    sm: 10,
    md: 16,
    lg: 24,
    xl: 32,
  },
  radius: {
    sm: 8,
    md: 14,
    lg: 20,
    pill: 999,
  },
};

export const LIGHT_THEME: AppTheme = {
  mode: 'light',
  colors: {
    background: '#F4F7FB',
    surface: '#FFFFFF',
    surfaceElevated: '#EBF1FA',
    primary: '#2563EB',
    primaryMuted: 'rgba(37, 99, 235, 0.14)',
    text: '#0F172A',
    textSecondary: '#475569',
    border: '#DCE4F0',
    success: '#16A34A',
    warning: '#D97706',
    danger: '#DC2626',
    overlay: 'rgba(15, 23, 42, 0.55)',
  },
  spacing: {
    xs: 6,
    sm: 10,
    md: 16,
    lg: 24,
    xl: 32,
  },
  radius: {
    sm: 8,
    md: 14,
    lg: 20,
    pill: 999,
  },
};