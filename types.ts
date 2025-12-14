export type Difficulty = 'easy' | 'medium' | 'hard';

export type Language = 'sv' | 'en' | 'es' | 'de' | 'fr' | 'it' | 'pt' | 'nl' | 'pl' | 'ru' | 'ja' | 'zh' | 'ko' | 'ar' | 'hi' | 'tr';

export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
  LEADERBOARD = 'LEADERBOARD',
  RULES = 'RULES',
}

export interface Question {
  questionText: string;
  options: string[];
  correctAnswer: string;
  explanation: string; // Fun fact shown after answering
  difficulty: Difficulty;
  imageUrl?: string; // Base64 data string for the image
}

export interface ScoreEntry {
  name: string;
  score: number;
  date: string;
  difficulty: string; // Added to track difficulty in leaderboard
}

export interface GameSession {
  score: number;
  lives: number;
  questionCount: number;
}

export interface UILabels {
  score: string;
  lives: string;
  quit: string;
  quitConfirmTitle: string;
  quitConfirmText: string;
  cancel: string;
  confirm: string;
  menuTitle: string;
  menuSubtitle: string;
  selectDifficulty: string;
  easy: string;
  easyDesc: string;
  medium: string;
  mediumDesc: string;
  hard: string;
  hardDesc: string;
  howToPlay: string;
  leaderboard: string;
  rulesTitle: string;
  rulesGoalTitle: string;
  rulesGoalText: string;
  rulesLivesTitle: string;
  rulesLivesText: string;
  rulesControlsTitle: string;
  rulesControlsText: string;
  rulesPointsTitle: string;
  rulesPointsText: string;
  backToMenu: string;
  loading: string;
  error: string;
  gameOver: string;
  gameOverText: string;
  finalScore: string;
  playAgain: string;
  leaderboardTitle: string;
  noScores: string;
  seconds: string;
  correct: string;
  wrong: string;
  timeout: string;
  nextQuestion: string;
  seeResults: string;
  language: string;
}