import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSliderModule } from '@angular/material/slider';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth.service';
import { CATEGORIES, CategoryId } from '../../core/models/models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule, FormsModule, TranslateModule,
    MatButtonModule, MatIconModule, MatSliderModule,
  ],
  template: `
    <div class="home">
      <header class="hero">
        <h1 class="display">
          {{ 'home.welcome' | translate }}, <span class="name">{{ auth.currentUser()?.displayName }}</span>
        </h1>
        <p>{{ 'home.tagline' | translate }}</p>
      </header>

      <section class="modes">
        <article class="mode tp-card single" (click)="scrollToSetup()">
          <div class="ico"><mat-icon>casino</mat-icon></div>
          <h2>{{ 'home.mode.single' | translate }}</h2>
          <p>{{ 'home.mode.single.desc' | translate }}</p>
        </article>

        <article class="mode tp-card multi disabled">
          <span class="badge">{{ 'home.soon' | translate }}</span>
          <div class="ico"><mat-icon>groups</mat-icon></div>
          <h2>{{ 'home.mode.multi' | translate }}</h2>
          <p>{{ 'home.mode.multi.desc' | translate }}</p>
        </article>
      </section>

      <section class="setup tp-card" #setup>
        <h3>{{ 'home.selectCats' | translate }}</h3>
        <div class="cats">
          @for (c of cats; track c.id) {
            <button class="cat" [class.on]="selected().includes(c.id)"
                    [style.--col]="c.color" (click)="toggle(c.id)">
              <mat-icon>{{ c.icon }}</mat-icon>
              <span>{{ c.labelKey | translate }}</span>
            </button>
          }
        </div>

        <div class="per">
          <label>{{ 'home.perCat' | translate }}: <strong>{{ perCat }}</strong></label>
          <mat-slider min="1" max="5" step="1" discrete>
            <input matSliderThumb [(ngModel)]="perCat">
          </mat-slider>
        </div>

        @if (showWarn()) { <p class="warn">{{ 'home.needCat' | translate }}</p> }

        <button mat-flat-button class="play" (click)="play()">
          <mat-icon>play_arrow</mat-icon> {{ 'home.start' | translate }}
        </button>
      </section>
    </div>
  `,
  styles: [`
    .home { max-width: 980px; margin: 0 auto; padding: 2.5rem 1.2rem 4rem; position: relative; z-index: 1; }
    .hero { text-align: center; margin-bottom: 2.4rem; }
    .hero h1 { font-size: clamp(2rem, 5vw, 3rem); margin: 0; font-weight: 900; }
    .hero .name { color: var(--tp-yellow); }
    .hero p { color: var(--tp-muted); max-width: 540px; margin: .6rem auto 0; }

    .modes { display: grid; grid-template-columns: 1fr 1fr; gap: 1.2rem; margin-bottom: 2.4rem; }
    .mode { padding: 1.8rem; cursor: pointer; transition: transform .25s, box-shadow .25s; position: relative; overflow: hidden; }
    .mode:hover:not(.disabled) { transform: translateY(-6px); box-shadow: 0 30px 70px rgba(0,0,0,.55); }
    .mode .ico { width: 56px; height: 56px; border-radius: 16px; display: grid; place-items: center; margin-bottom: 1rem; }
    .mode .ico mat-icon { font-size: 30px; height: 30px; width: 30px; }
    .mode h2 { margin: 0 0 .4rem; font-size: 1.4rem; }
    .mode p { color: var(--tp-muted); margin: 0; line-height: 1.5; }
    .single .ico { background: linear-gradient(135deg, var(--tp-pink), var(--tp-purple)); }
    .multi .ico { background: linear-gradient(135deg, var(--tp-blue), var(--tp-cyan)); }
    .disabled { opacity: .55; cursor: not-allowed; }
    .badge { position: absolute; top: 14px; right: 14px; background: var(--tp-yellow); color: #1a1a1a;
      font-size: .72rem; font-weight: 700; padding: 3px 10px; border-radius: 20px; }

    .setup { padding: 1.8rem; }
    .setup h3 { margin: 0 0 1.2rem; font-size: 1.3rem; }
    .cats { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: .7rem; }
    .cat {
      display: flex; align-items: center; gap: .55rem; padding: .7rem .9rem; cursor: pointer;
      background: rgba(255,255,255,.04); border: 1.5px solid rgba(255,255,255,.1);
      border-radius: 12px; color: var(--tp-text); font: inherit; transition: all .2s; text-align: left;
    }
    .cat mat-icon { color: var(--col); }
    .cat.on { border-color: var(--col); background: color-mix(in srgb, var(--col) 18%, transparent);
      box-shadow: 0 0 0 1px var(--col), 0 8px 24px color-mix(in srgb, var(--col) 30%, transparent); }
    .per { margin: 1.6rem 0 .6rem; }
    .per label { display: block; margin-bottom: .2rem; color: var(--tp-muted); }
    .per mat-slider { width: 100%; }
    .warn { color: #ff7b8a; margin: .4rem 0; }
    .play { width: 100%; height: 54px; margin-top: 1rem; font-size: 1.1rem; font-weight: 700; border-radius: 14px;
      background: linear-gradient(90deg, var(--tp-yellow), var(--tp-orange)); color: #1a1a1a; }

    @media (max-width: 640px) { .modes { grid-template-columns: 1fr; } }
  `],
})
export class HomeComponent {
  auth = inject(AuthService);
  private router = inject(Router);
  cats = CATEGORIES;

  selected = signal<CategoryId[]>(['geography', 'history', 'entertainment']);
  perCat = 2;
  showWarn = signal(false);

  toggle(id: CategoryId): void {
    const cur = this.selected();
    this.selected.set(cur.includes(id) ? cur.filter(c => c !== id) : [...cur, id]);
    if (this.selected().length) this.showWarn.set(false);
  }

  scrollToSetup(): void {
    document.querySelector('.setup')?.scrollIntoView({ behavior: 'smooth' });
  }

  play(): void {
    if (!this.selected().length) { this.showWarn.set(true); return; }
    this.router.navigate(['/game'], {
      queryParams: { cats: this.selected().join(','), per: this.perCat },
    });
  }
}
