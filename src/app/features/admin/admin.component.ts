import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';
import { QuestionService } from '../../core/services/question.service';
import { AuthService } from '../../core/services/auth.service';
import {
  Question, CATEGORIES, CategoryId, MediaType,
} from '../../core/models/models';

function emptyQuestion(): Question {
  return {
    category: 'geography', difficulty: 'medium',
    text: { es: '', eu: '' },
    options: [
      { es: '', eu: '' }, { es: '', eu: '' }, { es: '', eu: '' }, { es: '', eu: '' },
    ],
    correctIndex: 0, mediaType: 'none', mediaUrl: '', timeLimit: 30,
  };
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [
    CommonModule, FormsModule, TranslateModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, MatIconModule,
  ],
  template: `
    <div class="admin">
      <header>
        <h1 class="display">{{ 'admin.title' | translate }}</h1>
        @if (!editing()) {
          <button mat-flat-button class="add" (click)="newQuestion()">
            <mat-icon>add</mat-icon> {{ 'admin.new' | translate }}
          </button>
        }
      </header>

      @if (editing(); as q) {
        <div class="editor tp-card">
          <div class="grid2">
            <mat-form-field appearance="outline">
              <mat-label>{{ 'admin.category' | translate }}</mat-label>
              <mat-select [(ngModel)]="q.category">
                @for (c of cats; track c.id) {
                  <mat-option [value]="c.id">{{ c.labelKey | translate }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>{{ 'admin.difficulty' | translate }}</mat-label>
              <mat-select [(ngModel)]="q.difficulty">
                <mat-option value="easy">{{ 'diff.easy' | translate }}</mat-option>
                <mat-option value="medium">{{ 'diff.medium' | translate }}</mat-option>
                <mat-option value="hard">{{ 'diff.hard' | translate }}</mat-option>
              </mat-select>
            </mat-form-field>
          </div>

          <mat-form-field appearance="outline" class="full">
            <mat-label>{{ 'admin.qtext.es' | translate }}</mat-label>
            <input matInput [(ngModel)]="q.text.es">
          </mat-form-field>
          <mat-form-field appearance="outline" class="full">
            <mat-label>{{ 'admin.qtext.eu' | translate }}</mat-label>
            <input matInput [(ngModel)]="q.text.eu">
          </mat-form-field>

          <div class="options-edit">
            @for (opt of q.options; track $index) {
              <div class="opt-row" [class.is-correct]="q.correctIndex === $index">
                <button class="mark" (click)="q.correctIndex = $index"
                        [attr.aria-pressed]="q.correctIndex === $index"
                        [title]="'admin.correct' | translate">
                  <mat-icon>{{ q.correctIndex === $index ? 'check_circle' : 'radio_button_unchecked' }}</mat-icon>
                </button>
                <mat-form-field appearance="outline" class="grow">
                  <mat-label>{{ ('admin.option' | translate) }} {{ letters[$index] }} (ES)</mat-label>
                  <input matInput [(ngModel)]="opt.es">
                </mat-form-field>
                <mat-form-field appearance="outline" class="grow">
                  <mat-label>{{ ('admin.option' | translate) }} {{ letters[$index] }} (EU)</mat-label>
                  <input matInput [(ngModel)]="opt.eu">
                </mat-form-field>
              </div>
            }
          </div>

          <div class="grid2">
            <mat-form-field appearance="outline">
              <mat-label>{{ 'admin.mediaType' | translate }}</mat-label>
              <mat-select [(ngModel)]="q.mediaType">
                <mat-option value="none">{{ 'media.none' | translate }}</mat-option>
                <mat-option value="image">{{ 'media.image' | translate }}</mat-option>
                <mat-option value="audio">{{ 'media.audio' | translate }}</mat-option>
                <mat-option value="video">{{ 'media.video' | translate }}</mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>{{ 'admin.timeLimit' | translate }}</mat-label>
              <input matInput type="number" [(ngModel)]="q.timeLimit">
            </mat-form-field>
          </div>

          @if (q.mediaType !== 'none') {
            <mat-form-field appearance="outline" class="full">
              <mat-label>{{ 'admin.mediaUrl' | translate }}</mat-label>
              <input matInput [(ngModel)]="q.mediaUrl" placeholder="https://...">
            </mat-form-field>
          }

          <div class="editor-actions">
            <button mat-stroked-button (click)="cancel()">{{ 'admin.cancel' | translate }}</button>
            <button mat-flat-button class="save" (click)="save()" [disabled]="!valid()">
              <mat-icon>save</mat-icon> {{ 'admin.save' | translate }}
            </button>
          </div>
        </div>
      }

      <div class="list">
        @for (q of questions(); track q.id) {
          <div class="qrow tp-card" [style.--col]="catColor(q.category)">
            <div class="dot"></div>
            <div class="qinfo">
              <span class="qcat">{{ catLabel(q.category) | translate }} · {{ ('diff.' + q.difficulty) | translate }}
                @if (q.mediaType !== 'none') { <mat-icon class="media-ico">{{ mediaIcon(q.mediaType) }}</mat-icon> }
              </span>
              <span class="qtxt">{{ q.text.es }}</span>
            </div>
            <button mat-icon-button (click)="edit(q)"><mat-icon>edit</mat-icon></button>
            <button mat-icon-button (click)="remove(q)"><mat-icon>delete</mat-icon></button>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .admin { max-width: 820px; margin: 0 auto; padding: 2rem 1.2rem 4rem; position: relative; z-index: 1; }
    header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.6rem; }
    header h1 { font-size: 2rem; font-weight: 900; margin: 0; }
    .add, .save { border-radius: 12px; font-weight: 700;
      background: linear-gradient(90deg, var(--tp-green), var(--tp-cyan)); color: #fff; }
    .editor { padding: 1.8rem; margin-bottom: 2rem; display: flex; flex-direction: column; gap: .4rem; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .full { width: 100%; }
    .options-edit { display: flex; flex-direction: column; gap: .4rem; margin: .6rem 0; }
    .opt-row { display: flex; align-items: center; gap: .6rem; }
    .opt-row .grow { flex: 1; }
    .mark { background: none; border: none; cursor: pointer; color: var(--tp-muted); padding: 0; margin-bottom: 1.3rem; }
    .opt-row.is-correct .mark { color: var(--tp-green); }
    .editor-actions { display: flex; justify-content: flex-end; gap: .8rem; margin-top: .6rem; }
    .list { display: flex; flex-direction: column; gap: .6rem; }
    .qrow { display: flex; align-items: center; gap: .9rem; padding: .9rem 1.1rem; }
    .qrow .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--col); flex: none; }
    .qinfo { flex: 1; display: flex; flex-direction: column; gap: .15rem; min-width: 0; }
    .qcat { font-size: .78rem; color: var(--tp-muted); text-transform: uppercase; letter-spacing: .4px;
      display: inline-flex; align-items: center; gap: .3rem; }
    .media-ico { font-size: 15px; height: 15px; width: 15px; }
    .qtxt { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    @media (max-width: 600px) { .grid2 { grid-template-columns: 1fr; } .opt-row { flex-wrap: wrap; } }
  `],
})
export class AdminComponent {
  private qSvc = inject(QuestionService);
  private auth = inject(AuthService);
  cats = CATEGORIES;
  letters = ['A', 'B', 'C', 'D'];

  questions = signal<Question[]>([]);
  editing = signal<Question | null>(null);
  private editId: string | null = null;

  constructor() {
    this.qSvc.list$().subscribe(qs => this.questions.set(qs));
  }

  newQuestion(): void { this.editId = null; this.editing.set(emptyQuestion()); }

  edit(q: Question): void {
    this.editId = q.id ?? null;
    // copia profunda para no mutar la lista en vivo
    this.editing.set(JSON.parse(JSON.stringify(q)));
  }

  cancel(): void { this.editing.set(null); this.editId = null; }

  valid(): boolean {
    const q = this.editing();
    if (!q) return false;
    return !!q.text.es.trim() && q.options.every(o => o.es.trim().length > 0);
  }

  async save(): Promise<void> {
    const q = this.editing();
    if (!q || !this.valid()) return;
    q.createdBy = this.auth.currentUser()?.uid;
    if (this.editId) {
      const { id, ...rest } = q;
      await this.qSvc.update(this.editId, rest);
    } else {
      await this.qSvc.create(q);
    }
    this.cancel();
  }

  async remove(q: Question): Promise<void> {
    if (!q.id) return;
    const msg = await new Promise<boolean>(res => res(confirm('¿Eliminar esta pregunta? / Galdera hau ezabatu?')));
    if (msg) await this.qSvc.remove(q.id);
  }

  catColor(id: CategoryId): string { return CATEGORIES.find(c => c.id === id)?.color ?? '#fff'; }
  catLabel(id: CategoryId): string { return CATEGORIES.find(c => c.id === id)?.labelKey ?? ''; }
  mediaIcon(m: MediaType): string {
    return m === 'image' ? 'image' : m === 'audio' ? 'music_note' : m === 'video' ? 'movie' : '';
  }
}
