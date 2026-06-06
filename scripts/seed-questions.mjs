#!/usr/bin/env node
/**
 * seed-questions.mjs
 * Siembra preguntas de ejemplo (multimedia incluidas) en la colección "questions".
 *
 * Uso:
 *   node scripts/seed-questions.mjs            # DRY-RUN: solo muestra qué insertaría
 *   node scripts/seed-questions.mjs --apply    # inserta de verdad
 *
 * Requiere una service account key. Pásala por variable de entorno:
 *   GOOGLE_APPLICATION_CREDENTIALS=/ruta/serviceAccount.json node scripts/seed-questions.mjs --apply
 *
 * (NO subas la clave al repo; añádela a .gitignore.)
 */
import { initializeApp, cert, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const APPLY = process.argv.includes('--apply');

const SAMPLE = [
  {
    category: 'geography', difficulty: 'easy', mediaType: 'none', timeLimit: 25,
    text: { es: '¿Cuál es la capital de Euskadi?', eu: 'Zein da Euskadiko hiriburua?' },
    options: [
      { es: 'Vitoria-Gasteiz', eu: 'Vitoria-Gasteiz' },
      { es: 'Bilbao', eu: 'Bilbo' },
      { es: 'Donostia', eu: 'Donostia' },
      { es: 'Pamplona', eu: 'Iruñea' },
    ],
    correctIndex: 0,
  },
  {
    category: 'history', difficulty: 'medium', mediaType: 'none', timeLimit: 30,
    text: { es: '¿En qué año se aprobó el Estatuto de Gernika?', eu: 'Zein urtetan onartu zen Gernikako Estatutua?' },
    options: [
      { es: '1979', eu: '1979' }, { es: '1936', eu: '1936' },
      { es: '1981', eu: '1981' }, { es: '1978', eu: '1978' },
    ],
    correctIndex: 0,
  },
  {
    category: 'science', difficulty: 'easy', mediaType: 'none', timeLimit: 25,
    text: { es: '¿Cuál es el símbolo químico del oro?', eu: 'Zein da urrearen ikur kimikoa?' },
    options: [
      { es: 'Au', eu: 'Au' }, { es: 'Ag', eu: 'Ag' },
      { es: 'Or', eu: 'Or' }, { es: 'Go', eu: 'Go' },
    ],
    correctIndex: 0,
  },
  {
    category: 'videogames', difficulty: 'medium', mediaType: 'none', timeLimit: 30,
    text: { es: '¿Qué empresa creó la consola "Switch"?', eu: '"Switch" kontsola zein enpresak sortu zuen?' },
    options: [
      { es: 'Nintendo', eu: 'Nintendo' }, { es: 'Sony', eu: 'Sony' },
      { es: 'Microsoft', eu: 'Microsoft' }, { es: 'Sega', eu: 'Sega' },
    ],
    correctIndex: 0,
  },
  {
    category: 'art', difficulty: 'hard', mediaType: 'image', timeLimit: 35,
    mediaUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Guggenheim-bilbao-jan05.jpg/640px-Guggenheim-bilbao-jan05.jpg',
    text: { es: '¿Quién diseñó este museo?', eu: 'Nork diseinatu zuen museo hau?' },
    options: [
      { es: 'Frank Gehry', eu: 'Frank Gehry' }, { es: 'Santiago Calatrava', eu: 'Santiago Calatrava' },
      { es: 'Norman Foster', eu: 'Norman Foster' }, { es: 'Zaha Hadid', eu: 'Zaha Hadid' },
    ],
    correctIndex: 0,
  },
  {
    category: 'music', difficulty: 'medium', mediaType: 'none', timeLimit: 30,
    text: { es: '¿Cuántas cuerdas tiene una txalaparta tradicional?', eu: 'Zenbat haga ditu txalaparta tradizional batek?' },
    options: [
      { es: 'No tiene cuerdas, son tablas', eu: 'Ez du hagarik, oholak dira' },
      { es: 'Cuatro', eu: 'Lau' }, { es: 'Seis', eu: 'Sei' }, { es: 'Ocho', eu: 'Zortzi' },
    ],
    correctIndex: 0,
  },
];

async function main() {
  // Usa applicationDefault() si GOOGLE_APPLICATION_CREDENTIALS está definida.
  initializeApp({ credential: applicationDefault() });
  const db = getFirestore();

  console.log(`\n${APPLY ? '🟢 APLICANDO' : '🟡 DRY-RUN (usa --apply para insertar)'} — ${SAMPLE.length} preguntas\n`);

  for (const q of SAMPLE) {
    console.log(`  • [${q.category}/${q.difficulty}] ${q.text.es}`);
    if (APPLY) {
      await db.collection('questions').add({ ...q, createdAt: Date.now(), createdBy: 'seed' });
    }
  }
  console.log(`\n${APPLY ? '✅ Insertadas.' : 'ℹ️  Nada insertado (dry-run).'}\n`);
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
