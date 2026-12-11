import type { LanguageCode } from '../../common/types/Languages.types';

export const appName: string = 'Hypertube';
export const serverUrl: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
export const moviesPerPage: number = 30;
export const oldestMovieYear: number = 1900;
export const searchDebounceDelayMs: number = 500;
export const maxRating: number = 9;
export const movieCategories: string[] = [
  'Action',
  'Adventure',
  'Animation',
  'Biography',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Family',
  'Fantasy',
  'Film-Noir',
  'Game-Show',
  'History',
  'Horror',
  'Music',
  'Musical',
  'Mystery',
  'News',
  'Reality-TV',
  'Romance',
  'Sci-Fi',
  'Sport',
  'Talk-Show',
  'Thriller',
  'War',
  'Western',
];

export const subtitleLabels: Record<LanguageCode, string> = {
  en: 'English',
  fr: 'Français',
  es: 'Español',
};

export const megabyte: number = 1024 * 1024;

export const landingMinCardsPerRow: number = 20;

export const copiedFeedbackMs: number = 2000;

export const toastDurationMs: number = 4000;
export const tapMaxMovePx: number = 10;
export const commentMaxLength: number = 1000;
export const commentAvatarSizePx: number = 40;
