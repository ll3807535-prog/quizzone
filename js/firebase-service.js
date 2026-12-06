/**
 * Real-Time Multiplayer Service backed by Firebase Realtime Database.
 * Handles room creation, atomic 50-student capacity & unique avatar claims,
 * synchronized server-offset timers, answer submission, scoring, and presence.
 */

import { initializeApp, deleteApp, getApps } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getDatabase,
  ref,
  get,
  set,
  update,
  remove,
  onValue,
  onDisconnect,
  runTransaction,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';
import {
  getActiveFirebaseConfig,
  isFirebaseConfigured,
  loadRuntimeFirebaseConfig,
} from './firebase-config.js';
import { generateSecureRoomCode, generateSecretToken, validateNickname, validateRoomCode } from './validation.js';

export const MAX_ROOM_PLAYERS = 50;

class FirebaseMultiplayerService {
  constructor() {
    this.app = null;
    this.db = null;
    this.serverTimeOffsetMs = 0;
    this.connected = false;
    this._offsetUnsub = null;
    this._connUnsub = null;
  }

  isReady() {
    return Boolean(this.db) && isFirebaseConfigured();
  }

  async init() {
    await loadRuntimeFirebaseConfig();
    const cfg = getActiveFirebaseConfig();
    if (!isFirebaseConfigured(cfg)) {
      this.db = null;
      this.connected = false;
      return { configured: false, connected: false };
    }

    // Tear down any previous app instance if user updated config at runtime
    for (const existing of getApps()) {
      await deleteApp(existing);
    }

    this.app = initializeApp(cfg);
    this.db = getDatabase(this.app);

    if (this._offsetUnsub) this._offsetUnsub();
    if (this._connUnsub) this._connUnsub();

    this._offsetUnsub = onValue(ref(this.db, '.info/serverTimeOffset'), (snap) => {
      const val = snap.val();
      if (typeof val === 'number') {
        this.serverTimeOffsetMs = val;
      }
    });

    return new Promise((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve({ configured: true, connected: this.connected });
        }
      }, 3500);

      this._connUnsub = onValue(ref(this.db, '.info/connected'), (snap) => {
        this.connected = Boolean(snap.val());
        if (!settled && this.connected) {
          settled = true;
          clearTimeout(timer);
          resolve({ configured: true, connected: true });
        }
      });
    });
  }

  getEstimatedServerNow() {
    return Date.now() + this.serverTimeOffsetMs;
  }

  assertReady() {
    if (!this.isReady()) {
      throw new Error('Firebase Realtime Database is not configured yet. Click "Firebase Setup" to connect your project.');
    }
  }

  /**
   * Tests read connectivity to the configured Firebase RTDB.
   */
  async testConnection() {
    this.assertReady();
    const probeRef = ref(this.db, '.info/connected');
    const snap = await get(probeRef);
    return Boolean(snap.val()) || this.connected;
  }

  /**
   * Creates a new live classroom room with a unique 6-digit code.
   */
  async createRoom({ hostName, quizTitle, timePerQuestion, questions }) {
    this.assertReady();
    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error('Quiz must contain at least 1 question.');
    }

    const hostSecret = generateSecretToken();
    let code = null;

    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate = generateSecureRoomCode();
      const existingSnap = await get(ref(this.db, `rooms/${candidate}/meta`));
      const existing = existingSnap.val();
      const stale = existing && existing.createdAt && Date.now() - existing.createdAt > 12 * 60 * 60 * 1000;
      if (!existing || stale) {
        code = candidate;
        break;
      }
    }

    if (!code) {
      throw new Error('Could not allocate a unique 6-digit room code. Please try again.');
    }

    const sanitizedQuestions = questions.map((q) => ({
      prompt: String(q.prompt).trim(),
      options: q.options.map((o) => String(o).trim()),
    }));

    const answersKey = questions.map((q) => ({
      correctIndex: Number(q.correctIndex),
      explanation: q.explanation ? String(q.explanation).trim() : '',
    }));

    const roomPayload = {
      meta: {
        code,
        hostName: String(hostName || 'Host').trim().slice(0, 24) || 'Host',
        hostSecret,
        quizTitle: String(quizTitle || 'QuizZone Live').trim().slice(0, 64),
        timePerQuestion: Number(timePerQuestion) || 20,
        maxPlayers: MAX_ROOM_PLAYERS,
        totalQuestions: sanitizedQuestions.length,
        phase: 'lobby',
        currentQuestionIndex: -1,
        questionStartedAt: 0,
        createdAt: serverTimestamp(),
      },
      questions: sanitizedQuestions,
      hostPrivate: {
        answersKey,
      },
      players: {},
      avatarsTaken: {},
    };

    await set(ref(this.db, `rooms/${code}`), roomPayload);
    return { code, hostSecret };
  }

  /**
   * Looks up a room by 6-digit code for the Join screen preview.
   */
  async lookupRoom(rawCode) {
    this.assertReady();
    const { valid, code, error } = validateRoomCode(rawCode);
    if (!valid) throw new Error(error);

    const [metaSnap, playersSnap, avatarsSnap] = await Promise.all([
      get(ref(this.db, `rooms/${code}/meta`)),
      get(ref(this.db, `rooms/${code}/players`)),
      get(ref(this.db, `rooms/${code}/avatarsTaken`)),
    ]);

    const meta = metaSnap.val();
    if (!meta) {
      return { exists: false, code };
    }

    const players = playersSnap.val() || {};
    const avatarsTaken = avatarsSnap.val() || {};
    return {
      exists: true,
      code,
      meta,
      players,
      avatarsTaken,
      playerCount: Object.keys(players).length,
      maxPlayers: meta.maxPlayers || MAX_ROOM_PLAYERS,
    };
  }

  /**
   * Atomically joins a room using an RTDB transaction to enforce:
   * - room exists & is in 'lobby' phase
   * - <= 50 players
   * - unique avatarId
   * - unique validated nickname
   */
  async joinRoom({ code: rawCode, nickname: rawNickname, avatarId }) {
    this.assertReady();
    const codeCheck = validateRoomCode(rawCode);
    if (!codeCheck.valid) throw new Error(codeCheck.error);
    const code = codeCheck.code;

    if (!avatarId) throw new Error('Please choose an animated character.');

    const preNickCheck = validateNickname(rawNickname);
    if (!preNickCheck.valid) throw new Error(preNickCheck.error);

    const playerId = generateSecretToken();
    const roomRef = ref(this.db, `rooms/${code}`);

    let rejectionReason = null;

    const txResult = await runTransaction(roomRef, (room) => {
      if (!room || !room.meta) {
        rejectionReason = 'Room not found. Please verify your 6-digit code.';
        return; // abort
      }
      if (room.meta.phase !== 'lobby') {
        rejectionReason = 'This quiz has already started or ended.';
        return;
      }
      const players = room.players || {};
      const maxCap = room.meta.maxPlayers || MAX_ROOM_PLAYERS;
      if (Object.keys(players).length >= maxCap) {
        rejectionReason = `Classroom is full (${maxCap}/${maxCap} students).`;
        return;
      }

      const avatarsTaken = room.avatarsTaken || {};
      if (avatarsTaken[avatarId]) {
        rejectionReason = 'That character was just picked by another student. Choose another!';
        return;
      }

      const nickCheck = validateNickname(rawNickname, players);
      if (!nickCheck.valid) {
        rejectionReason = nickCheck.error;
        return;
      }

      if (!room.players) room.players = {};
      if (!room.avatarsTaken) room.avatarsTaken = {};

      room.players[playerId] = {
        id: playerId,
        nickname: nickCheck.nickname,
        avatarId,
        score: 0,
        streak: 0,
        correctCount: 0,
        lastRoundDelta: 0,
        online: true,
        joinedAt: Date.now(),
      };
      room.avatarsTaken[avatarId] = playerId;
      return room;
    });

    if (!txResult.committed) {
      throw new Error(rejectionReason || 'Could not join room. Please try again.');
    }

    // Presence cleanup while in lobby
    await this.attachLobbyDisconnect(code, playerId, avatarId);

    return {
      code,
      playerId,
      nickname: preNickCheck.nickname,
      avatarId,
    };
  }

  async attachLobbyDisconnect(code, playerId, avatarId) {
    const pRef = ref(this.db, `rooms/${code}/players/${playerId}`);
    const aRef = ref(this.db, `rooms/${code}/avatarsTaken/${avatarId}`);
    await Promise.all([onDisconnect(pRef).remove(), onDisconnect(aRef).remove()]);
  }

  async switchToActiveQuizPresence(code, playerId, avatarId) {
    const pRef = ref(this.db, `rooms/${code}/players/${playerId}`);
    const aRef = ref(this.db, `rooms/${code}/avatarsTaken/${avatarId}`);
    const onlineRef = ref(this.db, `rooms/${code}/players/${playerId}/online`);
    await Promise.all([onDisconnect(pRef).cancel(), onDisconnect(aRef).cancel()]);
    await onDisconnect(onlineRef).set(false);
    await set(onlineRef, true);
  }

  async leaveLobbyRoom(code, playerId, avatarId) {
    if (!this.isReady() || !code || !playerId) return;
    const pRef = ref(this.db, `rooms/${code}/players/${playerId}`);
    const aRef = ref(this.db, `rooms/${code}/avatarsTaken/${avatarId}`);
    await Promise.all([onDisconnect(pRef).cancel(), onDisconnect(aRef).cancel()]);
    await Promise.all([remove(pRef), remove(aRef)]);
  }

  subscribeRoom(code, onChange) {
    this.assertReady();
    const roomRef = ref(this.db, `rooms/${code}`);
    return onValue(roomRef, (snap) => {
      onChange(snap.val());
    });
  }

  async hostKickPlayer(code, playerId, avatarId) {
    this.assertReady();
    const updates = {};
    updates[`rooms/${code}/players/${playerId}`] = null;
    if (avatarId) updates[`rooms/${code}/avatarsTaken/${avatarId}`] = null;
    await update(ref(this.db), updates);
  }

  async hostCloseRoom(code) {
    if (!this.isReady() || !code) return;
    await remove(ref(this.db, `rooms/${code}`));
  }

  async hostStartQuiz(code) {
    this.assertReady();
    await update(ref(this.db, `rooms/${code}/meta`), {
      phase: 'question',
      currentQuestionIndex: 0,
      questionStartedAt: serverTimestamp(),
    });
  }

  async submitAnswer({ code, qIndex, playerId, optionIndex }) {
    this.assertReady();
    const ansRef = ref(this.db, `rooms/${code}/answers/${qIndex}/${playerId}`);
    await runTransaction(ansRef, (current) => {
      if (current !== null) return; // already answered
      return {
        optionIndex: Number(optionIndex),
        answeredAt: serverTimestamp(),
      };
    });
  }

  /**
   * Host grades all answers for qIndex, updates scores/streaks, writes reveal stats,
   * and transitions room phase to 'stats'.
   */
  async hostRevealQuestionStats(code, qIndex) {
    this.assertReady();
    const roomSnap = await get(ref(this.db, `rooms/${code}`));
    const room = roomSnap.val();
    if (!room || !room.meta || room.meta.phase !== 'question') return;

    const key = room.hostPrivate?.answersKey?.[qIndex];
    if (!key) return;

    const correctIndex = Number(key.correctIndex);
    const explanation = key.explanation || '';
    const players = { ...(room.players || {}) };
    const answers = room.answers?.[qIndex] || {};
    const timeLimitMs = (Number(room.meta.timePerQuestion) || 20) * 1000;
    const startedAt = Number(room.meta.questionStartedAt) || Date.now();

    const optionCounts = [0, 0, 0, 0];
    let totalAnswered = 0;

    for (const [pid, player] of Object.entries(players)) {
      const ans = answers[pid];
      if (!ans || typeof ans.optionIndex !== 'number') {
        players[pid] = {
          ...player,
          streak: 0,
          lastRoundDelta: 0,
          lastRoundCorrect: false,
        };
        continue;
      }

      const opt = ans.optionIndex;
      if (opt >= 0 && opt < 4) {
        optionCounts[opt] += 1;
        totalAnswered += 1;
      }

      if (opt === correctIndex) {
        const answeredAt = Number(ans.answeredAt) || startedAt + timeLimitMs;
        const elapsed = Math.max(0, Math.min(timeLimitMs, answeredAt - startedAt));
        const speedRatio = 1 - elapsed / timeLimitMs;
        const speedBonus = Math.round(500 * speedRatio);
        const newStreak = (Number(player.streak) || 0) + 1;
        const streakBonus = Math.min(newStreak - 1, 5) * 100;
        const roundPoints = 1000 + speedBonus + streakBonus;

        players[pid] = {
          ...player,
          score: (Number(player.score) || 0) + roundPoints,
          streak: newStreak,
          correctCount: (Number(player.correctCount) || 0) + 1,
          lastRoundDelta: roundPoints,
          lastRoundCorrect: true,
        };
      } else {
        players[pid] = {
          ...player,
          streak: 0,
          lastRoundDelta: 0,
          lastRoundCorrect: false,
        };
      }
    }

    const updates = {};
    updates[`rooms/${code}/players`] = players;
    updates[`rooms/${code}/reveal/${qIndex}`] = {
      correctIndex,
      explanation,
      optionCounts,
      totalAnswered,
    };
    updates[`rooms/${code}/meta/phase`] = 'stats';

    await update(ref(this.db), updates);
  }

  async hostShowLeaderboard(code) {
    this.assertReady();
    await update(ref(this.db, `rooms/${code}/meta`), {
      phase: 'leaderboard',
    });
  }

  async hostAdvanceFromLeaderboard(code, currentIndex, totalQuestions) {
    this.assertReady();
    const nextIndex = currentIndex + 1;
    if (nextIndex < totalQuestions) {
      await update(ref(this.db, `rooms/${code}/meta`), {
        phase: 'question',
        currentQuestionIndex: nextIndex,
        questionStartedAt: serverTimestamp(),
      });
    } else {
      await update(ref(this.db, `rooms/${code}/meta`), {
        phase: 'results',
      });
    }
  }
}

export const mpService = new FirebaseMultiplayerService();
