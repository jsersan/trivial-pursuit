import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { MatTabsModule } from '@angular/material/tabs';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { GameService } from '../../core/services/game.service';
import { AuthService } from '../../core/services/auth.service';
import { GameRecord, CATEGORIES } from '../../core/models/models';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [
    CommonModule, DatePipe, TranslateModule,
    MatTabsModule, MatIconModule, MatProgressSpinnerModule,
  ],
  template: `
    <div class="history">
      <h1 class="display">{{ 'history.title' | translate }}</h1>

      <mat-tab-group>
        <mat-tab [label]="'history.title' | translate">
          @if (loading()) { <div class="load"><mat-spinner diameter="40"></mat-spinner></div> }
          @else if (!mine().length) {
            <div class="empty"><mat-icon>sports_esports</mat-icon><p>{{ 'history.empty' | translate }}</p></div>
          }
          @else {
            <div class="list">
              @for (g of mine(); track g.id) {
                <div class="row tp-card">
                  <div class="score">{{ g.score }}</div>
                  <div class="info">
                    <div class="meta">{{ g.correct }}/{{ g.total }} · {{ g.durationSec }}s</div>
                    <div class="date">{{ g.playedAt | date:'short' }}</div>
                  </div>
                  <div class="mini-pie">
                    @for (c of cats; track c.id) {
                      <span [class.on]="g.wedges.includes(c.id)" [style.background]="c.color"></span>
                    }
                  </div>
                </div>
              }
            </div>
          }
        </mat-tab>

        <mat-tab [label]="'history.leaderboard' | translate">
          @if (loading()) { <div class="load"><mat-spinner diameter="40"></mat-spinner></div> }
          @else {
            <div class="list">
              @for (g of board(); track g.id; let i = $index) {
                <div class="row tp-card" [class.me]="g.uid === myUid">
                  <div class="rank" [class.top]="i < 3">{{ i + 1 }}</div>
                  <div class="info">
                    <div class="player">{{ g.displayName }}
                      @if (g.uid === myUid) { <span class="you">({{ 'history.you' | translate }})</span> }
                    </div>
                    <div class="meta">{{ g.correct }}/{{ g.total }}</div>
                  </div>
                  <div class="score">{{ g.score }}</div>
                </div>
              }
            </div>
          }
        </mat-tab>
      </mat-tab-group>
    </div>
  `,
  styles: [`
    .history { max-width: 720px; margin: 0 auto; padding: 2rem 1.2rem 4rem; position: relative; z-index: 1; }
    .history h1 { font-size: 2rem; font-weight: 900; margin-bottom: 1.4rem; }
    .load, .empty { display: flex; flex-direction: column; align-items: center; gap: 1rem; padding: 4rem 0; color: var(--tp-muted); }
    .empty mat-icon { font-size: 44px; height: 44px; width: 44px; opacity: .4; }
    .list { display: flex; flex-direction: column; gap: .7rem; padding-top: 1.4rem; }
    .row { display: flex; align-items: center; gap: 1rem; padding: 1rem 1.2rem; }
    .row.me { box-shadow: 0 0 0 1.5px var(--tp-yellow), 0 24px 60px rgba(0,0,0,.45); }
    .score { font-family: 'Fraunces', serif; font-size: 1.6rem; font-weight: 900; color: var(--tp-yellow); min-width: 70px; }
    .info { flex: 1; }
    .player { font-weight: 600; }
    .you { color: var(--tp-yellow); font-size: .85rem; }
    .meta { color: var(--tp-muted); font-size: .88rem; }
    .date { color: var(--tp-muted); font-size: .8rem; }
    .rank { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center;
      background: rgba(255,255,255,.08); font-weight: 700; }
    .rank.top { background: linear-gradient(135deg, var(--tp-yellow), var(--tp-orange)); color: #1a1a1a; }
    .mini-pie { display: flex; gap: 3px; }
    .mini-pie span { width: 10px; height: 10px; border-radius: 50%; opacity: .2; }
    .mini-pie span.on { opacity: 1; }
  `],
})
export class HistoryComponent implements OnInit {
  private gameSvc = inject(GameService);
  private auth = inject(AuthService);
  cats = CATEGORIES;

  mine = signal<GameRecord[]>([]);
  board = signal<GameRecord[]>([]);
  loading = signal(true);
  myUid = this.auth.currentUser()?.uid ?? '';

  async ngOnInit(): Promise<void> {
    const uid = this.auth.currentUser()?.uid;
    if (!uid) return;
    const [mine, board] = await Promise.all([
      this.gameSvc.historyFor(uid),
      this.gameSvc.leaderboard(20),
    ]);
    this.mine.set(mine);
    this.board.set(board);
    this.loading.set(false);
  }
}
