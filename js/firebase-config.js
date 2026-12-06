/**
 * Firebase Configuration for QuizZone Live Classroom Multiplayer.
 *
 * Configuration priority:
 * 1. Local override saved via the in-app "Firebase Setup" modal (localStorage)
 * 2. Server-provided environment config from Render (/api/firebase-config)
 * 3. DEFAULT_FIREBASE_CONFIG below (edit directly if you prefer static config)
 */

export const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  databaseURL: 'https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT_ID.appspot.com',
  messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
  appId: 'YOUR_APP_ID',
};

const STORAGE_KEY = 'quizzone_firebase_config_v1';
let runtimeEnvConfig = null;

export async function loadRuntimeFirebaseConfig() {
  try {
    const res = await fetch('/api/firebase-config', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && data.config && isFirebaseConfigured(data.config)) {
        runtimeEnvConfig = data.config;
      }
    }
  } catch {
    // Ignore when served via plain static hosting without server.js
  }
  return runtimeEnvConfig;
}

export function isFirebaseConfigured(cfg = getActiveFirebaseConfig()) {
  if (!cfg || !cfg.apiKey || !cfg.databaseURL || !cfg.projectId) return false;
  if (cfg.apiKey.includes('YOUR_') || cfg.databaseURL.includes('YOUR_') || cfg.projectId.includes('YOUR_')) {
    return false;
  }
  return cfg.databaseURL.startsWith('https://');
}

export function getActiveFirebaseConfig() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.databaseURL && parsed.apiKey) {
        return parsed;
      }
    }
  } catch {
    // Ignore malformed localStorage
  }
  if (runtimeEnvConfig && isFirebaseConfigured(runtimeEnvConfig)) {
    return runtimeEnvConfig;
  }
  return DEFAULT_FIREBASE_CONFIG;
}

export function saveFirebaseConfigOverride(config) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function clearFirebaseConfigOverride() {
  localStorage.removeItem(STORAGE_KEY);
}
