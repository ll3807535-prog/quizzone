/**
 * Security & input validation helpers for QuizZone multiplayer rooms.
 */

const RESERVED_NAMES = new Set([
  'host', 'admin', 'administrator', 'system', 'quizzone', 'moderator', 'mod', 'teacher', 'server',
]);

const BLOCKED_TERMS = ['fuck', 'shit', 'bitch', 'asshole', 'nigger', 'faggot', 'cunt', 'slut', 'whore'];

/**
 * Generates a cryptographically random 6-digit numeric room code (100000 - 999999).
 */
export function generateSecureRoomCode() {
  const buf = new Uint32Array(1);
  const range = 900000;
  const maxValid = Math.floor(0xffffffff / range) * range;
  let rand;
  do {
    window.crypto.getRandomValues(buf);
    rand = buf[0];
  } while (rand >= maxValid);
  return String(100000 + (rand % range));
}

/**
 * Generates a 128-bit random token for host or player identity verification.
 */
export function generateSecretToken() {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Validates and normalizes a 6-digit room code.
 */
export function validateRoomCode(raw) {
  const cleaned = String(raw ?? '').replace(/\D/g, '').slice(0, 6);
  if (!/^\d{6}$/.test(cleaned)) {
    return { valid: false, code: cleaned, error: 'Room code must be exactly 6 digits.' };
  }
  return { valid: true, code: cleaned, error: null };
}

/**
 * Validates and sanitizes a student nickname.
 */
export function validateNickname(raw, existingPlayers = {}) {
  const normalized = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (normalized.length < 2 || normalized.length > 18) {
    return { valid: false, nickname: normalized, error: 'Nickname must be 2 to 18 characters.' };
  }
  if (!/^[A-Za-z0-9 _-]+$/.test(normalized)) {
    return {
      valid: false,
      nickname: normalized,
      error: 'Use only letters, numbers, spaces, underscores (_) or hyphens (-).',
    };
  }
  const lower = normalized.toLowerCase();
  if (RESERVED_NAMES.has(lower)) {
    return { valid: false, nickname: normalized, error: 'That nickname is reserved.' };
  }
  if (BLOCKED_TERMS.some((term) => lower.includes(term))) {
    return { valid: false, nickname: normalized, error: 'Please choose an appropriate classroom nickname.' };
  }

  const taken = Object.values(existingPlayers || {}).some(
    (p) => p && typeof p.nickname === 'string' && p.nickname.trim().toLowerCase() === lower,
  );
  if (taken) {
    return { valid: false, nickname: normalized, error: 'That nickname is already taken in this room.' };
  }

  return { valid: true, nickname: normalized, error: null };
}

/**
 * Parses either strict JSON or pasted JS `const firebaseConfig = { ... };` snippet.
 */
export function parseFirebaseConfigInput(rawText) {
  const trimmed = String(rawText ?? '').trim();
  if (!trimmed) {
    throw new Error('Please paste your Firebase configuration.');
  }

  let candidate = trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('Could not find a configuration object `{ ... }`.');
  }
  candidate = candidate.slice(firstBrace, lastBrace + 1);

  try {
    const parsed = JSON.parse(candidate);
    return validateParsedFirebaseConfig(parsed);
  } catch {
    // Convert unquoted JS object keys and single-quoted strings to JSON safely
    const jsonLike = candidate
      .replace(/\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/'([^'\\]*(\\.[^'\\]*)*)'/g, '"$1"')
      .replace(/([{,]\s*)([A-Za-z0-9_]+)\s*:/g, '$1"$2":')
      .replace(/,\s*}/g, '}');

    const parsed = JSON.parse(jsonLike);
    return validateParsedFirebaseConfig(parsed);
  }
}

function validateParsedFirebaseConfig(cfg) {
  if (!cfg || typeof cfg !== 'object') {
    throw new Error('Invalid Firebase configuration object.');
  }
  if (!cfg.databaseURL || typeof cfg.databaseURL !== 'string' || !cfg.databaseURL.startsWith('https://')) {
    throw new Error('Firebase config must include a valid https:// `databaseURL` for Realtime Database.');
  }
  if (!cfg.apiKey || !cfg.projectId) {
    throw new Error('Firebase config must include `apiKey` and `projectId`.');
  }
  return {
    apiKey: String(cfg.apiKey).trim(),
    authDomain: cfg.authDomain ? String(cfg.authDomain).trim() : `${String(cfg.projectId).trim()}.firebaseapp.com`,
    databaseURL: String(cfg.databaseURL).trim().replace(/\/+$/, ''),
    projectId: String(cfg.projectId).trim(),
    storageBucket: cfg.storageBucket ? String(cfg.storageBucket).trim() : '',
    messagingSenderId: cfg.messagingSenderId ? String(cfg.messagingSenderId).trim() : '',
    appId: cfg.appId ? String(cfg.appId).trim() : '',
  };
}
