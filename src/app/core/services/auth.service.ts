import { Injectable, inject, signal } from '@angular/core';
import {
  Auth, GoogleAuthProvider, signInWithPopup,
  signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, user, updateProfile,
} from '@angular/fire/auth';
import {
  Firestore, doc, getDoc, setDoc, updateDoc,
} from '@angular/fire/firestore';
import { Router } from '@angular/router';
import { AppUser } from '../models/models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private auth = inject(Auth);
  private fs = inject(Firestore);
  private router = inject(Router);

  /** estado reactivo del usuario de la app (perfil Firestore) */
  readonly currentUser = signal<AppUser | null>(null);
  readonly loading = signal(true);

  constructor() {
    user(this.auth).subscribe(async (fbUser) => {
      if (fbUser) {
        const profile = await this.ensureProfile(
          fbUser.uid, fbUser.email ?? '', fbUser.displayName ?? 'Jugador', fbUser.photoURL ?? undefined,
        );
        this.currentUser.set(profile);
      } else {
        this.currentUser.set(null);
      }
      this.loading.set(false);
    });
  }

  /** Crea el doc de perfil si no existe; devuelve el perfil. */
  private async ensureProfile(
    uid: string, email: string, displayName: string, photoURL?: string,
  ): Promise<AppUser> {
    const ref = doc(this.fs, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) return snap.data() as AppUser;

    // El primer admin se define aquí por email (ajústalo a tu cuenta)
    const ADMIN_EMAILS = ['jsersan@gmail.com'];
    const profile: AppUser = {
      uid, email, displayName, photoURL,
      role: ADMIN_EMAILS.includes(email) ? 'admin' : 'player',
      highScore: 0, gamesPlayed: 0, createdAt: Date.now(),
    };
    await setDoc(ref, profile);
    return profile;
  }

  async loginWithGoogle(): Promise<void> {
    await signInWithPopup(this.auth, new GoogleAuthProvider());
    this.router.navigate(['/']);
  }

  async loginWithEmail(email: string, password: string): Promise<void> {
    await signInWithEmailAndPassword(this.auth, email, password);
    this.router.navigate(['/']);
  }

  async register(email: string, password: string, displayName: string): Promise<void> {
    const cred = await createUserWithEmailAndPassword(this.auth, email, password);
    await updateProfile(cred.user, { displayName });
    await this.ensureProfile(cred.user.uid, email, displayName);
    this.router.navigate(['/']);
  }

  async logout(): Promise<void> {
    await signOut(this.auth);
    this.router.navigate(['/auth']);
  }

  /** Actualiza high score y partidas jugadas tras una partida. */
  async recordGameStats(uid: string, score: number): Promise<void> {
    const u = this.currentUser();
    if (!u) return;
    const ref = doc(this.fs, 'users', uid);
    const newHigh = Math.max(u.highScore, score);
    await updateDoc(ref, { highScore: newHigh, gamesPlayed: u.gamesPlayed + 1 });
    this.currentUser.set({ ...u, highScore: newHigh, gamesPlayed: u.gamesPlayed + 1 });
  }

  get isAdmin(): boolean {
    return this.currentUser()?.role === 'admin';
  }
}
