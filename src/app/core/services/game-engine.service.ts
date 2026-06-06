import { Injectable, signal, computed, inject } from '@angular/core';
import { Question, CategoryId } from '../models/models';
import { BoardCell, buildBoard, BOARD_SIZE } from '../models/board';
import { QuestionService } from './question.service';

export interface GameState {
  board: BoardCell[];
  pool: Record<string, Question[]>;
  categories: CategoryId[];
  current: Question | null;
  usedIds: Set<string>;
  /** posición de la ficha en el anillo (índice de casilla) */
  position: number;
  /** última tirada del dado (1-6) */
  lastRoll: number;
  index: number;        // nº de preguntas respondidas
  score: number;
  correct: number;
  lives: number;
  wedges: CategoryId[];
  status: 'idle' | 'loading' | 'rolling' | 'choosing' | 'moving' | 'question' | 'answered' | 'finished';
  lastCorrect: boolean | null;
  /** true si la casilla actual es de quesito */
  onWedgeCell: boolean;
  startedAt: number;
}

const BASE_POINTS = 100;
const DIFFICULTY_MULT = { easy: 1, medium: 1.5, hard: 2 } as const;
const START_LIVES = 3;

@Injectable({ providedIn: 'root' })
export class GameEngineService {
  private questionSvc = inject(QuestionService);

  private state = signal<GameState>(this.empty());
  readonly snapshot = this.state.asReadonly();
  readonly current = computed(() => this.state().current);

  private empty(): GameState {
    return {
      board: [], pool: {}, categories: [], current: null, usedIds: new Set(),
      position: 0, lastRoll: 0, index: 0, score: 0, correct: 0,
      lives: START_LIVES, wedges: [], status: 'idle', lastCorrect: null,
      onWedgeCell: false, startedAt: 0,
    };
  }

  async start(categories: CategoryId[], perCategory = 2): Promise<void> {
    this.state.set({ ...this.empty(), status: 'loading' });
    const pool: Record<string, Question[]> = {};
    let total = 0;
    // cargamos preguntas de TODAS las categorías que aparecen en el tablero
    const board = buildBoard();
    const boardCats = Array.from(new Set(
      board.map(c => c.category).filter((c): c is CategoryId => c !== null),
    ));
    for (const cat of boardCats) {
      const qs = await this.questionSvc.buildGameSet([cat], Math.max(perCategory, 10));
      pool[cat] = shuffle(qs);
      total += qs.length;
    }
    this.state.set({
      ...this.empty(),
      board, pool, categories: boardCats,
      status: total ? 'rolling' : 'finished',
      startedAt: Date.now(),
    });
  }

  /** Tira el dado: devuelve 1-6 y deja el estado en 'choosing' (esperando dirección). */
  roll(): number {
    const s = this.state();
    if (s.status !== 'rolling') return 0;
    const dice = 1 + Math.floor(Math.random() * 6);
    this.state.set({ ...s, lastRoll: dice, status: 'choosing' });
    return dice;
  }

  /** Índice de la casilla destino si se mueve 'steps' en la dirección dada. */
  destinationIndex(steps: number, direction: 1 | -1): number {
    const s = this.state();
    return ((s.position + steps * direction) % BOARD_SIZE + BOARD_SIZE) % BOARD_SIZE;
  }

  /** El jugador elige dirección: pasa de 'choosing' a 'moving'. */
  chooseDirection(): void {
    const s = this.state();
    if (s.status !== 'choosing') return;
    this.state.set({ ...s, status: 'moving' });
  }

  /**
   * Mueve la ficha 'steps' casillas y carga la pregunta de la categoría de
   * la casilla de destino. Devuelve la casilla de destino.
   */
  /**
   * Mueve la ficha 'steps' casillas en la dirección dada (+1 horario, -1 antihorario)
   * y carga la pregunta de la casilla de destino. Devuelve la casilla.
   */
  land(steps: number, direction: 1 | -1 = 1): BoardCell | null {
    const s = this.state();
    if (s.status !== 'moving') return null;
    // módulo seguro para que el antihorario no dé índices negativos
    const newPos = ((s.position + steps * direction) % BOARD_SIZE + BOARD_SIZE) % BOARD_SIZE;
    const cell = s.board[newPos];

    // casilla "Roll Again": no hay pregunta, el jugador vuelve a tirar
    if (cell.kind === 'roll') {
      this.state.set({ ...s, position: newPos, current: null, status: 'rolling', lastCorrect: null, onWedgeCell: false });
      return cell;
    }

    const pick = (cat: CategoryId): Question | null => {
      const list = (s.pool[cat] ?? []).filter(q => q.id && !s.usedIds.has(q.id));
      return list.length ? list[0] : null;
    };
    let q = cell.category ? pick(cell.category) : null;
    if (!q) {
      const alt = s.categories.find(c => pick(c));
      q = alt ? pick(alt) : null;
    }
    if (!q) { this.state.set({ ...s, status: 'finished' }); return null; }

    const usedIds = new Set(s.usedIds);
    if (q.id) usedIds.add(q.id);
    this.state.set({
      ...s, position: newPos, current: q, usedIds,
      status: 'question', lastCorrect: null, onWedgeCell: cell.kind === 'wedge',
    });
    return cell;
  }

  /**
   * Evalúa la respuesta. Si la casilla era de quesito y acierta, gana la cuña
   * de esa categoría. Pierde vida si falla.
   */
  answer(optionIndex: number, timeLeftRatio: number): boolean {
    const s = this.state();
    const q = s.current;
    if (!q || s.status !== 'question') return false;

    const isCorrect = optionIndex === q.correctIndex;
    let { score, correct, lives } = s;
    const wedges = [...s.wedges];

    if (isCorrect) {
      const mult = DIFFICULTY_MULT[q.difficulty];
      const speedBonus = 1 + Math.max(0, timeLeftRatio) * 0.5;
      score += Math.round(BASE_POINTS * mult * speedBonus);
      correct += 1;
      // solo se gana quesito al acertar en una CASILLA de quesito de esa categoría
      if (s.onWedgeCell && !wedges.includes(q.category)) wedges.push(q.category);
    } else {
      lives -= 1;
    }

    const dead = lives <= 0;
    this.state.set({
      ...s, score, correct, lives, wedges,
      index: s.index + 1,
      status: dead ? 'finished' : 'answered',
      lastCorrect: isCorrect,
    });
    return isCorrect;
  }

  /** Tras el feedback, vuelve a 'rolling' (o termina si no quedan preguntas). */
  advance(): void {
    const s = this.state();
    if (s.status !== 'answered') return;
    const anyLeft = s.categories.some(c =>
      (s.pool[c] ?? []).some(q => q.id && !s.usedIds.has(q.id)),
    );
    this.state.set({ ...s, current: null, status: anyLeft ? 'rolling' : 'finished' });
  }

  reset(): void { this.state.set(this.empty()); }

  durationSec(): number {
    const s = this.state();
    return s.startedAt ? Math.round((Date.now() - s.startedAt) / 1000) : 0;
  }
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
