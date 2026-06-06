// ===== Categorías clásicas Trivial + temas modernos =====
export type CategoryId =
  | 'geography'
  | 'history'
  | 'art'
  | 'science'
  | 'sports'
  | 'entertainment'
  | 'videogames'
  | 'tvseries'
  | 'music';

export interface Category {
  id: CategoryId;
  /** color del "quesito" clásico */
  color: string;
  icon: string;
  /** clave i18n del nombre */
  labelKey: string;
}

export const CATEGORIES: Category[] = [
  { id: 'geography',     color: '#2196f3', icon: 'public',         labelKey: 'cat.geography' },
  { id: 'entertainment', color: '#ec407a', icon: 'theaters',       labelKey: 'cat.entertainment' },
  { id: 'history',       color: '#ffca28', icon: 'history_edu',    labelKey: 'cat.history' },
  { id: 'art',           color: '#8d6e63', icon: 'palette',        labelKey: 'cat.art' },
  { id: 'science',       color: '#43a047', icon: 'science',        labelKey: 'cat.science' },
  { id: 'sports',        color: '#ff7043', icon: 'sports_soccer',  labelKey: 'cat.sports' },
  { id: 'videogames',    color: '#7e57c2', icon: 'sports_esports', labelKey: 'cat.videogames' },
  { id: 'tvseries',      color: '#26c6da', icon: 'live_tv',        labelKey: 'cat.tvseries' },
  { id: 'music',         color: '#d4e157', icon: 'music_note',     labelKey: 'cat.music' },
];

export type MediaType = 'none' | 'image' | 'audio' | 'video';
export type Difficulty = 'easy' | 'medium' | 'hard';

// ===== Pregunta multimedia =====
export interface Question {
  id?: string;
  category: CategoryId;
  difficulty: Difficulty;
  /** soporta es/eu */
  text: { es: string; eu: string };
  /** 4 opciones; soporta es/eu */
  options: { es: string; eu: string }[];
  /** índice 0-3 de la respuesta correcta */
  correctIndex: number;
  mediaType: MediaType;
  /** URL de imagen/audio/vídeo (opcional) */
  mediaUrl?: string;
  /** segundos para responder (por defecto 30) */
  timeLimit?: number;
  createdAt?: number;
  createdBy?: string;
}

// ===== Usuario =====
export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'player' | 'admin';
  highScore: number;
  gamesPlayed: number;
  createdAt: number;
}

// ===== Registro de partida (single-player) =====
export interface GameRecord {
  id?: string;
  uid: string;
  displayName: string;
  mode: 'single';
  score: number;
  correct: number;
  total: number;
  /** quesitos ganados por categoría */
  wedges: CategoryId[];
  durationSec: number;
  playedAt: number;
}
