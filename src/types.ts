export interface Flashcard {
  id: string;
  english: string;
  portuguese: string;
  createdAt: number;
  nextReviewAt: number; // timestamp in milliseconds
  lastReviewedAt?: number;
  intervalType?: '2m' | '1d' | '5d' | '20d';
  streak?: number;
}

export interface UserProfile {
  id: string;
  name: string;
  createdAt: number;
}

export interface NativePhrase {
  id: string;
  english: string;
  portuguese: string;
  level: 'facil' | 'medio' | 'dificil';
}
