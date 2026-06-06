import { Injectable, inject } from '@angular/core';
import {
  Firestore, collection, addDoc, query, where,
  orderBy, getDocs, limit,
} from '@angular/fire/firestore';
import { GameRecord } from '../models/models';

@Injectable({ providedIn: 'root' })
export class GameService {
  private fs = inject(Firestore);
  private col = collection(this.fs, 'games');

  async save(record: GameRecord): Promise<string> {
    const ref = await addDoc(this.col, record);
    return ref.id;
  }

  /** historial del usuario, más recientes primero */
  async historyFor(uid: string): Promise<GameRecord[]> {
    const q = query(
      this.col,
      where('uid', '==', uid),
      orderBy('playedAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as GameRecord));
  }

  /** ranking global por puntuación (high scores) */
  async leaderboard(top = 20): Promise<GameRecord[]> {
    const q = query(this.col, orderBy('score', 'desc'), limit(top));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as GameRecord));
  }
}
