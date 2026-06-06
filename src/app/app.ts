import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet, RouterLink, CommonModule, TranslateModule,
    MatToolbarModule, MatButtonModule, MatIconModule, MatMenuModule,
  ],
  template: `
    <div class="tp-shell">
      @if (auth.currentUser(); as user) {
        <mat-toolbar class="tp-toolbar">
          <a routerLink="/" class="brand">
            <span class="brand-pie"></span>
            <span class="brand-text">Trivial<strong>Pursuit</strong></span>
          </a>
          <span class="spacer"></span>

          <a mat-button routerLink="/history">
            <mat-icon>military_tech</mat-icon>
            <span class="hide-sm">{{ 'nav.history' | translate }}</span>
          </a>

          @if (auth.isAdmin) {
            <a mat-button routerLink="/admin">
              <mat-icon>admin_panel_settings</mat-icon>
              <span class="hide-sm">{{ 'nav.admin' | translate }}</span>
            </a>
          }

          <button mat-icon-button [matMenuTriggerFor]="langMenu" aria-label="idioma">
            <mat-icon>translate</mat-icon>
          </button>
          <mat-menu #langMenu="matMenu">
            <button mat-menu-item (click)="setLang('es')">Español</button>
            <button mat-menu-item (click)="setLang('eu')">Euskara</button>
          </mat-menu>

          <button mat-button [matMenuTriggerFor]="userMenu">
            @if (user.photoURL) {
              <img [src]="user.photoURL" class="avatar" alt="">
            } @else {
              <mat-icon>account_circle</mat-icon>
            }
            <span class="hide-sm">{{ user.displayName }}</span>
          </button>
          <mat-menu #userMenu="matMenu">
            <div class="menu-stats">
              <div><mat-icon>emoji_events</mat-icon> {{ 'nav.high' | translate }}: <strong>{{ user.highScore }}</strong></div>
              <div><mat-icon>casino</mat-icon> {{ 'nav.games' | translate }}: <strong>{{ user.gamesPlayed }}</strong></div>
            </div>
            <button mat-menu-item (click)="auth.logout()">
              <mat-icon>logout</mat-icon> {{ 'nav.logout' | translate }}
            </button>
          </mat-menu>
        </mat-toolbar>
      }
      <main class="tp-main"><router-outlet /></main>
    </div>
  `,
  styles: [`
    .tp-shell { min-height: 100vh; display: flex; flex-direction: column; }
    .tp-toolbar {
      background: rgba(15, 18, 38, 0.85);
      backdrop-filter: blur(14px);
      border-bottom: 1px solid rgba(255,255,255,0.08);
      color: #fff; position: sticky; top: 0; z-index: 100;
      box-shadow: 0 8px 30px rgba(0,0,0,0.35);
    }
    .brand { display: flex; align-items: center; gap: .6rem; text-decoration: none; color: #fff; }
    .brand-pie {
      width: 28px; height: 28px; border-radius: 50%;
      background: conic-gradient(#2196f3 0 60deg, #ec407a 60deg 120deg, #ffca28 120deg 180deg,
        #43a047 180deg 240deg, #ff7043 240deg 300deg, #7e57c2 300deg 360deg);
      box-shadow: 0 0 14px rgba(255,255,255,.35);
    }
    .brand-text { font-family: 'Fraunces', serif; font-size: 1.25rem; letter-spacing: .5px; }
    .brand-text strong { color: #ffca28; }
    .spacer { flex: 1; }
    .avatar { width: 28px; height: 28px; border-radius: 50%; margin-right: 6px; }
    .menu-stats { padding: 10px 16px; font-size: .85rem; color: #555; border-bottom: 1px solid #eee; }
    .menu-stats div { display: flex; align-items: center; gap: 6px; margin: 4px 0; }
    .menu-stats mat-icon { font-size: 18px; height: 18px; width: 18px; }
    .tp-main { flex: 1; }
    @media (max-width: 640px) { .hide-sm { display: none; } }
  `],
})
export class App {
  auth = inject(AuthService);
  private translate = inject(TranslateService);

  constructor() {
    this.translate.addLangs(['es', 'eu']);
    this.translate.use(localStorage.getItem('lang') ?? 'es');
  }

  setLang(lang: string): void {
    this.translate.use(lang);
    localStorage.setItem('lang', lang);
  }
}
