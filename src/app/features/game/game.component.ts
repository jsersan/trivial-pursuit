import { Component, inject, signal, computed, OnInit, OnDestroy, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { GameEngineService } from '../../core/services/game-engine.service';
import { GameService } from '../../core/services/game.service';
import { AuthService } from '../../core/services/auth.service';
import { CATEGORIES, CategoryId, Question } from '../../core/models/models';
import { BOARD_SIZE } from '../../core/models/board';
import { BoardComponent } from './board.component';
import { WedgePieComponent } from './wedge-pie.component';

@Component({
  selector: 'app-game',
  standalone: true,
  imports: [
    CommonModule, TranslateModule, BoardComponent, WedgePieComponent,
    MatButtonModule, MatIconModule, MatProgressSpinnerModule,
  ],
  template: `
    <div class="game">
      @if (engine.snapshot().status === 'loading') {
        <div class="center"><mat-spinner diameter="56"></mat-spinner>
          <p>{{ 'game.loading' | translate }}</p></div>
      }

      @else if (engine.snapshot().status === 'finished') {
        <div class="result tp-card">
          <div class="trophy"><mat-icon>{{ engine.snapshot().lives > 0 ? 'emoji_events' : 'sentiment_dissatisfied' }}</mat-icon></div>
          <h1 class="display">{{ (engine.snapshot().lives > 0 ? 'result.title' : 'result.gameover') | translate }}</h1>
          @if (isRecord()) { <p class="record">🎉 {{ 'result.newRecord' | translate }}</p> }
          <div class="big-score">{{ engine.snapshot().score }}</div>
          <div class="stats">
            <div><span>{{ 'result.correct' | translate }}</span>
              <strong>{{ engine.snapshot().correct }} / {{ engine.snapshot().index }}</strong></div>
            <div><span>{{ 'result.time' | translate }}</span><strong>{{ engine.durationSec() }}s</strong></div>
          </div>
          <div class="wedges">
            <p>{{ 'result.wedges' | translate }} — {{ engine.snapshot().wedges.length }}/6</p>
            <app-wedge-pie [won]="engine.snapshot().wedges" [size]="130" />
          </div>
          <div class="actions">
            <button mat-flat-button class="again" (click)="playAgain()">
              <mat-icon>replay</mat-icon> {{ 'result.again' | translate }}</button>
            <button mat-stroked-button (click)="goHome()">{{ 'result.home' | translate }}</button>
          </div>
        </div>
      }

      @else {
        <!-- HUD -->
        <div class="hud">
          <div class="lives">
            @for (n of [0,1,2]; track n) {
              <mat-icon [class.lost]="n >= engine.snapshot().lives">favorite</mat-icon>
            }
          </div>
          <div class="hud-pie">
            <app-wedge-pie [won]="engine.snapshot().wedges" [size]="68" />
            <span class="pie-count">{{ engine.snapshot().wedges.length }}/6</span>
          </div>
          <div class="score-pill"><mat-icon>stars</mat-icon> {{ engine.snapshot().score }}</div>
        </div>

        <div class="layout">
          <!-- TABLERO -->
          <div class="board-wrap">
            <app-board [cells]="engine.snapshot().board"
                       [position]="boardPosition()"
                       [wedges]="engine.snapshot().wedges"
                       [highlightCW]="destCW()"
                       [highlightCCW]="destCCW()"
                       (destClick)="onDestClick($event)" />
          </div>

          <!-- PANEL DERECHO: dado o pregunta -->
          <div class="panel">
            @if (engine.snapshot().status === 'rolling' || engine.snapshot().status === 'choosing' || engine.snapshot().status === 'moving') {
              <div class="dice-stage">
                <p class="roll-hint">
                  @switch (true) {
                    @case (rolling()) { {{ 'game.rolling' | translate }} }
                    @case (engine.snapshot().status === 'choosing') { {{ 'game.chooseDir' | translate }} }
                    @case (engine.snapshot().status === 'moving') { {{ 'game.moving' | translate }} }
                    @default { {{ 'game.tapDice' | translate }} }
                  }
                </p>

                <button class="dice" [class.spin]="rolling()" (click)="rollDice()"
                        [disabled]="engine.snapshot().status !== 'rolling' || rolling()">
                  <span class="pips">{{ diceFace() }}</span>
                </button>

                @if (engine.snapshot().status === 'choosing') {
                  <p class="roll-result">{{ 'game.rolled' | translate }}: <strong>{{ engine.snapshot().lastRoll }}</strong></p>
                  <p class="tap-cell"><mat-icon>touch_app</mat-icon> {{ 'game.tapCell' | translate }}</p>
                }
              </div>
            }

            @else if (engine.current()) {
              <div class="qcard tp-card" [style.--col]="catColor(q.category)">
                <div class="cat-tag">
                  <mat-icon>{{ catIcon(q.category) }}</mat-icon>
                  {{ catLabel(q.category) | translate }}
                  <span class="diff">· {{ ('diff.' + q.difficulty) | translate }}</span>
                  @if (engine.snapshot().onWedgeCell) {
                    <span class="wedge-badge"><mat-icon>workspace_premium</mat-icon> {{ 'game.wedgeCell' | translate }}</span>
                  }
                </div>

                <div class="timer" [class.danger]="timeLeft() <= 5 && !answered()">
                  <svg viewBox="0 0 80 80">
                    <circle class="track" cx="40" cy="40" r="34"></circle>
                    <circle class="fill" cx="40" cy="40" r="34" [style.stroke-dashoffset]="dashOffset()"></circle>
                  </svg>
                  <span>{{ timeLeft() }}</span>
                </div>

                @if (q.mediaType !== 'none' && q.mediaUrl) {
                  <div class="media">
                    @switch (q.mediaType) {
                      @case ('image') { <img [src]="q.mediaUrl" alt=""> }
                      @case ('audio') { <audio [src]="q.mediaUrl" controls autoplay></audio> }
                      @case ('video') { <video [src]="q.mediaUrl" controls autoplay></video> }
                    }
                  </div>
                }

                <h2 class="qtext">{{ qText(q) }}</h2>

                <div class="options">
                  @for (opt of qOptions(q); track $index) {
                    <button class="opt"
                      [class.correct]="answered() && $index === currentCorrect()"
                      [class.wrong]="answered() && $index === chosen() && $index !== currentCorrect()"
                      [disabled]="answered()" (click)="choose($index)">
                      <span class="letter">{{ letters[$index] }}</span>{{ opt }}
                    </button>
                  }
                </div>

                @if (answered()) {
                  <div class="feedback" [class.ok]="engine.snapshot().lastCorrect" [class.ko]="!engine.snapshot().lastCorrect">
                    <mat-icon>{{ engine.snapshot().lastCorrect ? 'check_circle' : 'cancel' }}</mat-icon>
                    {{ (engine.snapshot().lastCorrect ? 'game.correct' : 'game.wrong') | translate }}
                    @if (engine.snapshot().lastCorrect && engine.snapshot().onWedgeCell) {
                      <span class="got-wedge">🧀 {{ 'game.gotWedge' | translate }}</span>
                    }
                    @if (!engine.snapshot().lastCorrect) {
                      <span class="lives-left">· {{ 'game.livesLeft' | translate }}: {{ engine.snapshot().lives }}</span>
                    }
                  </div>
                  <button mat-flat-button class="next" (click)="next()">
                    {{ 'game.next' | translate }} <mat-icon>arrow_forward</mat-icon>
                  </button>
                }
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styleUrl: './game.component.scss',
})
export class GameComponent implements OnInit, OnDestroy {
  @Input() catsParam = '';
  @Input() per = '2';

  engine = inject(GameEngineService);
  private gameSvc = inject(GameService);
  private auth = inject(AuthService);
  private translate = inject(TranslateService);
  private router = inject(Router);

  wedgeCats = CATEGORIES.filter(c =>
    ['geography', 'entertainment', 'history', 'art', 'science', 'sports'].includes(c.id));
  letters = ['A', 'B', 'C', 'D'];

  answered = signal(false);
  chosen = signal(-1);
  timeLeft = signal(30);
  rolling = signal(false);
  diceFace = signal('⚀');

  private total = 30;
  private tick?: ReturnType<typeof setInterval>;
  private rollAnim?: ReturnType<typeof setInterval>;
  private savedThisGame = false;
  isRecord = signal(false);

  private pips = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

  ngOnInit(): void {
    const categories = (this.catsParam || 'geography,history').split(',') as CategoryId[];
    const per = Math.max(1, +this.per || 2);
    this.engine.start(categories, per);
  }

  ngOnDestroy(): void { this.clearTimer(); this.clearRoll(); this.engine.reset(); }

  // ---------- DADO + MOVIMIENTO ----------
  rollDice(): void {
    if (this.rolling() || this.engine.snapshot().status !== 'rolling') return;
    this.rolling.set(true);

    let ticks = 0;
    this.rollAnim = setInterval(() => {
      this.diceFace.set(this.pips[Math.floor(Math.random() * 6)]);
      if (++ticks >= 12) this.stopRoll();
    }, 90);
  }

  private stopRoll(): void {
    this.clearRoll();
    this.rolling.set(false);
    const dice = this.engine.roll();          // 1-6, estado -> 'choosing'
    this.diceFace.set(this.pips[dice - 1]);
    // ya NO movemos aquí: esperamos a que el jugador elija dirección
  }

  /** El jugador hace clic en una casilla destino: deduce la dirección y mueve. */
  onDestClick(cellIndex: number): void {
    if (this.engine.snapshot().status !== 'choosing') return;
    const dir: 1 | -1 = cellIndex === this.destCW() ? 1 : -1;
    this.direction.set(dir);
    this.engine.chooseDirection();            // estado -> 'moving'
    this.animateMove(this.engine.snapshot().lastRoll);
  }

  /** casilla destino para cada sentido (para resaltarlas en el tablero) */
  destCW = computed(() =>
    this.engine.snapshot().status === 'choosing'
      ? this.engine.destinationIndex(this.engine.snapshot().lastRoll, 1) : -1);
  destCCW = computed(() =>
    this.engine.snapshot().status === 'choosing'
      ? this.engine.destinationIndex(this.engine.snapshot().lastRoll, -1) : -1);

  /** Avanza la ficha casilla a casilla en la dirección elegida. */
  private animateMove(steps: number): void {
    const start = this.engine.snapshot().position;
    const dir = this.direction();
    let done = 0;
    const stepTimer = setInterval(() => {
      done++;
      // posición visual intermedia (módulo seguro para el antihorario)
      this.visualPosition.set(((start + done * dir) % BOARD_SIZE + BOARD_SIZE) % BOARD_SIZE);
      if (done >= steps) {
        clearInterval(stepTimer);
        // aterrizaje real: el motor fija la posición y carga la pregunta
        const cell = this.engine.land(steps, dir);
        this.visualPosition.set(null);
        // si cayó en "Roll Again", el motor vuelve a 'rolling': no hay pregunta
        if (cell && this.engine.snapshot().status === 'question') this.armQuestion();
      }
    }, 320);
  }

  /** sentido de la marcha: +1 horario, -1 antihorario */
  direction = signal<1 | -1>(1);

  /** posición visual durante la animación (null = usa la del motor) */
  visualPosition = signal<number | null>(null);
  boardPosition = computed(() =>
    this.visualPosition() ?? this.engine.snapshot().position);

  private clearRoll(): void { if (this.rollAnim) clearInterval(this.rollAnim); }

  // ---------- PREGUNTA ----------
  private armQuestion(): void {
    const q = this.engine.current();
    if (!q) return;
    this.answered.set(false);
    this.chosen.set(-1);
    this.total = q.timeLimit ?? 30;
    this.timeLeft.set(this.total);
    this.startTimer();
  }

  private startTimer(): void {
    this.clearTimer();
    this.tick = setInterval(() => {
      this.timeLeft.set(this.timeLeft() - 1);
      if (this.timeLeft() <= 0) { this.clearTimer(); this.choose(-1); }
    }, 1000);
  }
  private clearTimer(): void { if (this.tick) clearInterval(this.tick); }

  choose(index: number): void {
    if (this.answered()) return;
    this.clearTimer();
    this.answered.set(true);
    this.chosen.set(index);
    this.engine.answer(index, this.timeLeft() / this.total);
    if (this.engine.snapshot().status === 'finished') this.finish();
  }

  next(): void {
    if (this.engine.snapshot().status === 'finished') { this.finish(); return; }
    this.engine.advance();
    if (this.engine.snapshot().status === 'finished') this.finish();
  }

  // ---------- FIN ----------
  private async finish(): Promise<void> {
    this.clearTimer();
    if (this.savedThisGame) return;
    this.savedThisGame = true;
    const u = this.auth.currentUser();
    const s = this.engine.snapshot();
    if (!u) return;
    this.isRecord.set(s.score > u.highScore);
    await this.gameSvc.save({
      uid: u.uid, displayName: u.displayName, mode: 'single',
      score: s.score, correct: s.correct, total: s.index,
      wedges: s.wedges, durationSec: this.engine.durationSec(), playedAt: Date.now(),
    });
    await this.auth.recordGameStats(u.uid, s.score);
  }

  // ---------- HELPERS ----------
  dashOffset = computed(() => {
    const c = 2 * Math.PI * 34;
    return c * (1 - this.timeLeft() / this.total);
  });

  currentCorrect(): number { return this.engine.current()?.correctIndex ?? -1; }
  get q(): Question { return this.engine.current()!; }
  qText(q: Question): string { return this.translate.currentLang === 'eu' ? q.text.eu : q.text.es; }
  qOptions(q: Question): string[] {
    return q.options.map(o => this.translate.currentLang === 'eu' ? o.eu : o.es);
  }
  catColor(id: CategoryId): string { return CATEGORIES.find(c => c.id === id)?.color ?? '#fff'; }
  catIcon(id: CategoryId): string { return CATEGORIES.find(c => c.id === id)?.icon ?? 'help'; }
  catLabel(id: CategoryId): string { return CATEGORIES.find(c => c.id === id)?.labelKey ?? ''; }

  playAgain(): void { this.engine.reset(); this.router.navigate(['/']); }
  goHome(): void { this.engine.reset(); this.router.navigate(['/']); }
}