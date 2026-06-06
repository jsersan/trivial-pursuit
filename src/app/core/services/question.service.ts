import { Injectable, inject } from '@angular/core';
import {
  Firestore, collection, addDoc, updateDoc, deleteDoc, doc,
  getDocs, query, where, collectionData,
} from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { Question, CategoryId } from '../models/models';

@Injectable({ providedIn: 'root' })
export class QuestionService {
  private fs = inject(Firestore);
  private col = collection(this.fs, 'questions');

  /** stream en vivo de todas las preguntas (para el admin) */
  list$(): Observable<Question[]> {
    return collectionData(this.col, { idField: 'id' }) as Observable<Question[]>;
  }

  async create(q: Question): Promise<string> {
    const ref = await addDoc(this.col, { ...q, createdAt: Date.now() });
    return ref.id;
  }

  async update(id: string, q: Partial<Question>): Promise<void> {
    await updateDoc(doc(this.fs, 'questions', id), q);
  }

  async remove(id: string): Promise<void> {
    await deleteDoc(doc(this.fs, 'questions', id));
  }

  /**
   * Construye una "tirada" de partida: intenta una pregunta por categoría
   * solicitada, barajadas. Si una categoría no tiene preguntas, se omite.
   */
  async buildGameSet(categories: CategoryId[], perCategory = 2): Promise<Question[]> {
    const result: Question[] = [];
    for (const cat of categories) {
      const q = query(this.col, where('category', '==', cat));
      const snap = await getDocs(q);
      const pool = snap.docs.map(d => ({ id: d.id, ...d.data() } as Question));
      shuffle(pool);
      result.push(...pool.slice(0, perCategory));
    }
    shuffle(result);
    return result;
  }
}

function shuffle<T>(arr: T[]): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}
