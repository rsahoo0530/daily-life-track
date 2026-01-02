import { Category } from './types';

export const QUOTES = [
  "The secret of your future is hidden in your daily routine.",
  "Small steps in the right direction can turn out to be the biggest step of your life.",
  "Don't watch the clock; do what it does. Keep going.",
  "Success is the sum of small efforts, repeated day in and day out.",
  "Your life does not get better by chance, it gets better by change."
];

export const CATEGORIES: Category[] = ['Wealth', 'Health', 'Personal', 'Career', 'Other'];

export const MOOD_OPTIONS = [
  { key: 'radiant', label: 'Radiant', emoji: '🤩' },
  { key: 'happy', label: 'Happy', emoji: '😊' },
  { key: 'steady', label: 'Steady', emoji: '😐' },
  { key: 'tired', label: 'Tired', emoji: '😴' },
  { key: 'pensive', label: 'Pensive', emoji: '🤔' },
  { key: 'gloomy', label: 'Gloomy', emoji: '😢' },
  { key: 'angry', label: 'Angry', emoji: '😡' },
  { key: 'festive', label: 'Festive', emoji: '🥳' }
];

export const MOODS = MOOD_OPTIONS.map(m => m.emoji);

export const EXPENSE_CATEGORIES = ['Food', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Health', 'Other'];

export const SOUNDS = {
    click: 'data:audio/wav;base64,UklGRjIAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YRAAAACAAAAAgAAAAIAAAACAAAA=', 
    success: 'data:audio/wav;base64,UklGRl9vT1BXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU', 
    error: 'data:audio/wav;base64,UklGRjIAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YRAAAACAAAAAgAAAAIAAAACAAAA=',
    sparkle: 'data:audio/wav;base64,UklGRl9vT1BXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YU'
};