# GymRoutine - Product Requirements

## Overview
GymRoutine is a mobile-first Italian gym workout tracking app built with React Native (Expo Router) and FastAPI/MongoDB.

## Core Features
- **Schede (Routines)**: Create/edit/delete workout routines with exercises, target sets, reps, and rest time
- **Esercizi (Exercise Library)**: 42 predefined exercises in 6 muscle groups (petto, schiena, gambe, spalle, braccia, core) + custom exercises
- **Allenamento Attivo**: Active workout session with set logging (weight, reps), per-exercise notes, auto rest timer with vibration+haptics
- **Storico (History)**: List of completed workouts with stats (esercizi, serie, durata, volume)

## Architecture
- Backend: FastAPI + MongoDB (motor)
  - `/api/exercises` (GET/POST/DELETE) — auto-seeds 42 exercises on startup
  - `/api/routines` (GET/POST/PUT/DELETE)
  - `/api/workouts` (GET/POST/DELETE)
- Frontend: Expo Router file-based routing
  - `(tabs)/index` — Schede
  - `(tabs)/library` — Esercizi
  - `(tabs)/history` — Storico
  - `routine/new` & `routine/[id]` — Routine editor (shared component)
  - `workout/[id]` — Active workout session
  - `workout-detail/[id]` — Completed workout details

## Design
- Dark "Performance Pro" theme, Bebas Neue (headings) + Manrope (body)
- Primary accent: #FF3B30 (Electric Blaze red)
- Big touch targets (≥44pt), high-contrast for sweaty hands

## Integrations
None (single-user, no auth, no third-party APIs). Uses local expo-haptics + Vibration API for rest-timer feedback.

## Notable Business Enhancement
Each completed workout records `volume_kg` derivable on client → enables future progressive-overload insights and weekly volume trends without schema changes.
