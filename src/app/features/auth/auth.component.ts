import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth.service';
import { CATEGORIES } from '../../core/models/models';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [
    CommonModule, FormsModule, TranslateModule,
    MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule,
  ],
  template: `
    <div class="auth-wrap">
      <div class="wheel" aria-hidden="true">
        @for (c of cats; track c.id) {
          <span class="seg" [style.--col]="c.color" [style.--rot.deg]="$index * 40"></span>
        }
        <span class="hub"></span>
      </div>

      <div class="auth-card tp-card">
        <div class="head">
          <h1 class="display">{{ 'auth.title' | translate }}</h1>
          <p>{{ 'auth.subtitle' | translate }}</p>
        </div>

        @if (mode() === 'register') {
          <mat-form-field appearance="outline" class="full">
            <mat-label>{{ 'auth.name' | translate }}</mat-label>
            <input matInput [(ngModel)]="name">
          </mat-form-field>
        }

        <mat-form-field appearance="outline" class="full">
          <mat-label>{{ 'auth.email' | translate }}</mat-label>
          <input matInput type="email" [(ngModel)]="email">
        </mat-form-field>

        <mat-form-field appearance="outline" class="full">
          <mat-label>{{ 'auth.password' | translate }}</mat-label>
          <input matInput type="password" [(ngModel)]="password">
        </mat-form-field>

        @if (error()) { <p class="err">{{ 'auth.error' | translate }}</p> }

        <button mat-flat-button class="primary" (click)="submit()" [disabled]="busy()">
          @if (busy()) { <mat-spinner diameter="20"></mat-spinner> }
          @else { {{ (mode() === 'login' ? 'auth.login' : 'auth.register') | translate }} }
        </button>

        <div class="divider"><span>{{ 'auth.or' | translate }}</span></div>

        <button mat-stroked-button class="google" (click)="google()" [disabled]="busy()">
          <mat-icon>account_circle</mat-icon> {{ 'auth.google' | translate }}
        </button>

        <button mat-button class="switch" (click)="toggle()">
          {{ (mode() === 'login' ? 'auth.toRegister' : 'auth.toLogin') | translate }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .auth-wrap {
      min-height: 100vh; display: grid; place-items: center;
      position: relative; padding: 2rem 1rem; overflow: hidden;
    }
    .wheel {
      position: absolute; width: 520px; height: 520px; border-radius: 50%;
      opacity: .18; filter: blur(2px); animation: spin 40s linear infinite;
    }
    .seg {
      position: absolute; inset: 0; border-radius: 50%;
      background: conic-gradient(var(--col) 0 40deg, transparent 40deg);
      transform: rotate(calc(var(--rot) * 1deg));
    }
    .hub { position: absolute; inset: 44%; border-radius: 50%; background: #fff; }
    @keyframes spin { to { transform: rotate(360deg); } }

    .auth-card {
      position: relative; z-index: 2; width: min(420px, 92vw);
      padding: 2.4rem 2rem; display: flex; flex-direction: column; gap: .4rem;
      animation: rise .6s cubic-bezier(.2,.8,.2,1) both;
    }
    @keyframes rise { from { opacity: 0; transform: translateY(24px) scale(.98); } }
    .head { text-align: center; margin-bottom: 1rem; }
    .head h1 { margin: 0; font-size: 2.1rem; font-weight: 900;
      background: linear-gradient(90deg, var(--tp-yellow), var(--tp-pink));
      -webkit-background-clip: text; background-clip: text; color: transparent; }
    .head p { margin: .3rem 0 0; color: var(--tp-muted); }
    .full { width: 100%; }
    .primary {
      width: 100%; height: 48px; margin-top: .4rem; font-weight: 600; font-size: 1rem;
      background: linear-gradient(90deg, var(--tp-pink), var(--tp-purple)); color: #fff;
      border-radius: 12px; display: grid; place-items: center;
    }
    .google { width: 100%; height: 46px; border-radius: 12px; }
    .switch { margin-top: .4rem; color: var(--tp-muted); }
    .divider { display: flex; align-items: center; gap: 1rem; color: var(--tp-muted); margin: .8rem 0; }
    .divider::before, .divider::after { content: ''; flex: 1; height: 1px; background: rgba(255,255,255,.12); }
    .err { color: #ff7b8a; text-align: center; margin: .2rem 0; font-size: .9rem; }
  `],
})
export class AuthComponent {
  private auth = inject(AuthService);
  cats = CATEGORIES.slice(0, 9);

  mode = signal<'login' | 'register'>('login');
  busy = signal(false);
  error = signal(false);
  email = ''; password = ''; name = '';

  toggle(): void { this.mode.set(this.mode() === 'login' ? 'register' : 'login'); this.error.set(false); }

  async submit(): Promise<void> {
    this.busy.set(true); this.error.set(false);
    try {
      if (this.mode() === 'login') await this.auth.loginWithEmail(this.email, this.password);
      else await this.auth.register(this.email, this.password, this.name || 'Jugador');
    } catch { this.error.set(true); }
    finally { this.busy.set(false); }
  }

  async google(): Promise<void> {
    this.busy.set(true); this.error.set(false);
    try { await this.auth.loginWithGoogle(); }
    catch { this.error.set(true); }
    finally { this.busy.set(false); }
  }
}
