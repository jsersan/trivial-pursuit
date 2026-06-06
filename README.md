# Trivial Pursuit Euskadi 🎲

Juego tipo Trivial Pursuit construido con **Angular 20 (standalone)** + **Firebase**,
con interfaz bilingüe (es/eu), Angular Material y diseño tipo "mesa de casino".

## Qué incluye esta primera entrega

- **Autenticación** con Firebase Auth (Google + email/contraseña). El primer admin se
  define por email en `auth.service.ts` (`ADMIN_EMAILS`).
- **Modo Un Solo Jugador** completo: selección de categorías, nº de preguntas por categoría,
  temporizador circular con bonus por rapidez, preguntas multimedia (texto/imagen/audio/vídeo),
  cálculo de puntuación por dificultad y pantalla de resultados con los 6 "quesitos".
- **Registro de partidas** en Firestore (`games`) + récord personal y partidas jugadas en el perfil.
- **Historial** del jugador y **ranking mundial**.
- **Panel de admin** para crear/editar/borrar preguntas multimedia bilingües.

> El **multijugador en línea** queda como siguiente fase (las tarjetas ya están en la home
> marcadas como "Próximamente"). Es la parte más compleja y conviene abordarla aparte.

## Puesta en marcha

1. `npm install`
2. Crea un proyecto en Firebase, activa **Authentication** (Google + Email/Password) y
   **Cloud Firestore**.
3. Copia la config del SDK en `src/environments/environment.ts` y `environment.prod.ts`.
4. Publica las reglas de `firestore.rules` en la consola de Firebase.
5. Pon tu email en `ADMIN_EMAILS` (en `src/app/core/services/auth.service.ts`).
6. `npm start` → http://localhost:4200

## Sembrar preguntas de ejemplo (opcional)

```bash
# DRY-RUN (no escribe nada):
GOOGLE_APPLICATION_CREDENTIALS=./serviceAccount.json node scripts/seed-questions.mjs
# Aplicar de verdad:
GOOGLE_APPLICATION_CREDENTIALS=./serviceAccount.json node scripts/seed-questions.mjs --apply
```
(Necesitas `npm i -D firebase-admin` y una service account key. No subas la clave al repo.)

## Estructura

```
src/app/
  core/
    models/      modelos (Question, AppUser, GameRecord, categorías)
    services/    auth, question, game, game-engine
    guards/      authGuard, adminGuard
  features/
    auth/        login + registro
    home/        modos de juego + selección de categorías
    game/        motor de partida single-player
    history/     mis partidas + ranking
    admin/       CRUD de preguntas multimedia
```

## Despliegue

`ng build` genera `dist/`. Para servir bajo subruta (como txemaserrano.com):
`ng build --base-href /angular/trivial/`
# trivial-pursuit
