import React from 'react';
import { Ionicons } from '@expo/vector-icons';

export type IoniconsIconName = React.ComponentProps<typeof Ionicons>['name'];

export interface OnboardingSlide {
  id: string;
  title: string;
  description: string;
  icon: IoniconsIconName;
}

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    id: 'slide-1',
    title: 'Filmləri Kəşf Et',
    description:
      'Janra və IMDb reytinqinə görə filmləri süzgəcdən keçir, önə çıxan və trend filmləri dərhal tap.',
    icon: 'film-outline',
  },
  {
    id: 'slide-2',
    title: 'Şəxsi Watchlist Qur',
    description:
      'İzləmək istədiyin filmləri yadda saxla, siyahını rahat idarə et və heç nəyi qaçırma.',
    icon: 'bookmark-outline',
  },
  {
    id: 'slide-3',
    title: 'Rəy Yaz və Tətbiqi Qur',
    description:
      'Filmlər haqqında rəyini paylaş, detallara bax və tətbiqi açıq ya da qaranlıq rejimdə istifadə et.',
    icon: 'star-outline',
  },
];