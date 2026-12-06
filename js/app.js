/**
 * QuizZone Main Application Orchestrator
 * Coordinates Home, Solo Quiz, Host Setup, Join Room, Virtual Classroom Lobby,
 * Synchronized Live Multiplayer Quiz, and Animated Podium Results.
 */

import { AVATARS, getAvatarById, renderAvatarSVG } from './avatars.js';
import { QUIZ_PACKS } from './quiz-data.js';
import { SoloQuizController } from './solo.js';
import { ConfettiController } from './confetti.js';
import {
  clearFirebaseConfigOverride,
  getActiveFirebaseConfig,
  isFirebaseConfigured,
  saveFirebaseConfigOverride,
} from './firebase-config.js';
import { MAX_ROOM_PLAYERS, mpService } from './firebase-service.js';
import { parseFirebaseConfigInput, validateNickname, validateRoomCode } from './validation.js';

const LETTERS = ['A', 'B', 'C', 'D'];

class QuizZoneApp {
  constructor() {
    this.activeView = 'home';
    this.solo = new SoloQuizController();
    this.confetti = new ConfettiController(document.getElementById('confetti-canvas'));

    // Host Setup State
    this.hostSelectedPackId = QUIZ_PACKS[0].id;
    this.customQuestions = [];
    this.usingCustomQuiz = false;

    // Join Room State
    this.selectedAvatarId = AVATARS[0].id;
    this.lookupPreview = null;
    this.joinPreviewUnsub = null;

    // Active Live Session State
    this.session = {
      role: null, // 'host' | 'student'
      code: null,
      hostSecret: null,
      playerId: null,
      nickname: null,
      avatarId: null,
      roomData: null,
      unsubscribe: null,
      activePresenceSwitched: false,
      lastPhase: null,
      lastQIndex: -1,
      autoRevealTriggeredForQ: -1,
      timerInterval: null,
      confettiPlayed: false,
    };

    this.initUI();
    this.bootstrapFirebase();
    this.handleUrlQueryParams();
  }

  initUI() {
    // Navigation
    document.getElementById('nav-home-btn').addEventListener('click', () => this.confirmLeaveOrNavigate('home'));
    document.querySelectorAll('.back-home-btn').forEach((btn) =>
      btn.addEventListener('click', () => this.confirmLeaveOrNavigate('home')),
    );
    document.querySelectorAll('[data-nav]').forEach((btn) =>
      btn.addEventListener('click', () => this.confirmLeaveOrNavigate(btn.dataset.nav)),
    );

    document.getElementById('btn-go-host').addEventListener('click', () => this.navigate('host-setup'));
    document.getElementById('btn-go-join').addEventListener('click', () => this.navigate('join'));
    document.getElementById('btn-go-solo').addEventListener('click', () => this.navigate('solo'));

    // Home Avatar Showcase & Modal
    this.renderHomeAvatarStrip();
    const avModal = document.getElementById('modal-avatars');
    document.getElementById('btn-preview-avatars').addEventListener('click', () => {
      this.renderAvatarGalleryModal();
      avModal.classList.remove('hidden');
    });
    document.getElementById('btn-close-av-modal').addEventListener('click', () => avModal.classList.add('hidden'));

    // Firebase Setup Modal
    this.initFirebaseModal();

    // Host Setup
    this.initHostSetupUI();

    // Join Room
    this.initJoinUI();

    // Lobby Controls
    this.initLobbyUI();

    // Live Quiz Controls
    this.initLiveQuizUI();

    // Results Controls
    document.getElementById('btn-host-play-again').addEventListener('click', async () => {
      await this.cleanupSession(true);
      this.navigate('host-setup');
    });
    document.getElementById('btn-results-home').addEventListener('click', async () => {
      await this.cleanupSession(false);
      this.navigate('home');
    });
  }

  async bootstrapFirebase() {
    this.updateFirebaseStatusUI('checking');
    try {
      const res = await mpService.init();
      if (!res.configured) {
        this.updateFirebaseStatusUI('unconfigured');
      } else if (res.connected) {
        this.updateFirebaseStatusUI('online');
      } else {
        this.updateFirebaseStatusUI('configured');
      }
    } catch (err) {
      console.error(err);
      this.updateFirebaseStatusUI('error');
    }
  }

  updateFirebaseStatusUI(state) {
    const dot = document.getElementById('fb-status-dot');
    const label = document.getElementById('fb-status-label');
    const hostHint = document.getElementById('host-fb-hint');

    dot.className = 'status-dot';
    if (state === 'online' || state === 'configured') {
      dot.classList.add('online');
      label.textContent = state === 'online' ? 'Firebase Live' : 'Firebase Ready';
      if (hostHint) hostHint.textContent = 'Real-time Firebase sync is connected.';
    } else if (state === 'error') {
      dot.classList.add('error');
      label.textContent = 'Firebase Error';
      if (hostHint) hostHint.textContent = 'Could not reach Firebase RTDB. Check Firebase Setup.';
    } else if (state === 'checking') {
      label.textContent = 'Connecting...';
    } else {
      label.textContent = 'Firebase Setup Needed';
      if (hostHint) hostHint.textContent = 'Click "Firebase Setup" in the top bar to connect your Firebase RTDB.';
    }
  }

  initFirebaseModal() {
    const modal = document.getElementById('modal-firebase');
    const textarea = document.getElementById('fb-config-textarea');

    document.getElementById('fb-config-trigger').addEventListener('click', () => {
      const active = getActiveFirebaseConfig();
      textarea.value = isFirebaseConfigured(active) ? JSON.stringify(active, null, 2) : '';
      modal.classList.remove('hidden');
    });

    document.getElementById('btn-close-fb-modal').addEventListener('click', () => modal.classList.add('hidden'));

    document.getElementById('btn-save-fb-config').addEventListener('click', async () => {
      try {
        const cfg = parseFirebaseConfigInput(textarea.value);
        saveFirebaseConfigOverride(cfg);
        await this.bootstrapFirebase();
        modal.classList.add('hidden');
        this.toast('Firebase configuration saved and initialized!', 'success');
      } catch (err) {
        this.toast(err.message, 'error');
      }
    });

    document.getElementById('btn-test-fb-config').addEventListener('click', async () => {
      try {
        if (textarea.value.trim()) {
          const cfg = parseFirebaseConfigInput(textarea.value);
          saveFirebaseConfigOverride(cfg);
          await this.bootstrapFirebase();
        }
        const ok = await mpService.testConnection();
        if (ok) this.toast('Connected to Firebase Realtime Database!', 'success');
        else this.toast('Config saved, awaiting active socket connection...', 'info');
      } catch (err) {
        this.toast(err.message, 'error');
      }
    });

    document.getElementById('btn-reset-fb-config').addEventListener('click', async () => {
      clearFirebaseConfigOverride();
      textarea.value = '';
      await this.bootstrapFirebase();
      this.toast('Cleared custom Firebase override.', 'info');
    });
  }

  handleUrlQueryParams() {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    if (code && /^\d{6}$/.test(code)) {
      document.getElementById('join-code-input').value = code;
      this.navigate('join');
      this.performRoomLookup(code);
    }
  }

  renderHomeAvatarStrip() {
    const container = document.getElementById('home-avatar-marquee');
    container.innerHTML = '';
    AVATARS.slice(0, 10).forEach((av, i) => {
      const card = document.createElement('div');
      card.className = 'gallery-item';
      card.innerHTML = renderAvatarSVG(av.id, { seedIndex: i });
      const name = document.createElement('span');
      name.textContent = av.name;
      card.appendChild(name);
      container.appendChild(card);
    });
  }

  renderAvatarGalleryModal() {
    const grid = document.getElementById('modal-avatars-grid');
    grid.innerHTML = '';
    AVATARS.forEach((av, i) => {
      const card = document.createElement('div');
      card.className = 'gallery-item';
      card.innerHTML = renderAvatarSVG(av.id, { seedIndex: i });
      const name = document.createElement('span');
      name.textContent = av.name;
      card.appendChild(name);
      grid.appendChild(card);
    });
  }

  navigate(viewId) {
    if (viewId !== 'results') {
      this.confetti.stop();
    }
    if (viewId !== 'join' && this.joinPreviewUnsub) {
      this.joinPreviewUnsub();
      this.joinPreviewUnsub = null;
    }

    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const target = document.getElementById(`view-${viewId}`);
    if (target) target.classList.add('active');
    this.activeView = viewId;

    document.querySelectorAll('.nav-pill').forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.nav === viewId);
    });

    if (viewId === 'solo') this.solo.resetToSetup();
    if (viewId === 'join') this.renderJoinAvatarGrid();
  }

  async confirmLeaveOrNavigate(targetView) {
    if (this.session.code && ['lobby', 'live-quiz'].includes(this.activeView)) {
      const msg =
        this.session.role === 'host'
          ? 'Leaving now will close this live classroom for all students. Continue?'
          : 'Leave the current live classroom?';
      if (!window.confirm(msg)) return;
      await this.cleanupSession(this.session.role === 'host');
    } else if (this.activeView === 'results' && this.session.code) {
      await this.cleanupSession(false);
    }
    this.navigate(targetView);
  }

  /* ==================== HOST SETUP ==================== */
  initHostSetupUI() {
    this.renderHostPackList();

    const builder = document.getElementById('custom-quiz-builder');
    document.getElementById('btn-toggle-custom-builder').addEventListener('click', () => {
      this.usingCustomQuiz = !this.usingCustomQuiz;
      builder.classList.toggle('hidden', !this.usingCustomQuiz);
      this.updateHostSelectedPreview();
    });

    document.getElementById('btn-add-custom-q').addEventListener('click', () => {
      const prompt = document.getElementById('cq-prompt').value.trim();
      const opts = [0, 1, 2, 3].map((i) => document.getElementById(`cq-opt-${i}`).value.trim());
      const correctIndex = Number(document.getElementById('cq-correct').value);

      if (prompt.length < 4 || opts.some((o) => !o)) {
        this.toast('Enter a question prompt and all 4 answer options.', 'error');
        return;
      }
      this.customQuestions.push({ prompt, options: opts, correctIndex, explanation: '' });
      document.getElementById('cq-prompt').value = '';
      [0, 1, 2, 3].forEach((i) => (document.getElementById(`cq-opt-${i}`).value = ''));
      this.renderCustomQuestionsList();
      this.updateHostSelectedPreview();
    });

    document.getElementById('btn-create-room').addEventListener('click', () => this.handleCreateRoom());
  }

  renderHostPackList() {
    const container = document.getElementById('host-pack-list');
    container.innerHTML = '';
    for (const pack of QUIZ_PACKS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pack-card ${!this.usingCustomQuiz && pack.id === this.hostSelectedPackId ? 'selected' : ''}`;

      const icon = document.createElement('div');
      icon.className = 'pack-card-icon';
      icon.textContent = pack.icon;

      const title = document.createElement('div');
      title.className = 'pack-card-title';
      title.textContent = pack.title;

      const meta = document.createElement('div');
      meta.className = 'pack-card-meta';
      meta.textContent = `${pack.questions.length} questions`;

      btn.append(icon, title, meta);
      btn.addEventListener('click', () => {
        this.usingCustomQuiz = false;
        document.getElementById('custom-quiz-builder').classList.add('hidden');
        this.hostSelectedPackId = pack.id;
        this.renderHostPackList();
        this.updateHostSelectedPreview();
      });
      container.appendChild(btn);
    }
    this.updateHostSelectedPreview();
  }

  renderCustomQuestionsList() {
    const list = document.getElementById('custom-questions-list');
    list.innerHTML = '';
    this.customQuestions.forEach((q, idx) => {
      const row = document.createElement('div');
      row.className = 'custom-q-item';

      const txt = document.createElement('span');
      txt.textContent = `${idx + 1}. ${q.prompt} (${LETTERS[q.correctIndex]})`;

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'icon-btn';
      del.textContent = '✕';
      del.addEventListener('click', () => {
        this.customQuestions.splice(idx, 1);
        this.renderCustomQuestionsList();
        this.updateHostSelectedPreview();
      });

      row.append(txt, del);
      list.appendChild(row);
    });
  }

  updateHostSelectedPreview() {
    const nameEl = document.getElementById('host-selected-pack-name');
    const countEl = document.getElementById('host-selected-pack-count');
    if (this.usingCustomQuiz) {
      const customTitle = document.getElementById('custom-quiz-title').value.trim() || 'Custom Classroom Quiz';
      nameEl.textContent = customTitle;
      countEl.textContent = `${this.customQuestions.length} custom questions`;
    } else {
      const pack = QUIZ_PACKS.find((p) => p.id === this.hostSelectedPackId) || QUIZ_PACKS[0];
      nameEl.textContent = pack.title;
      countEl.textContent = `${pack.questions.length} questions`;
    }
  }

  async handleCreateRoom() {
    if (!mpService.isReady()) {
      document.getElementById('fb-config-trigger').click();
      this.toast('Configure Firebase Realtime Database first to host a live room.', 'error');
      return;
    }

    const hostName = document.getElementById('host-name-input').value.trim() || 'Prof. Alex';
    const timePerQuestion = Number(document.getElementById('host-time-select').value);

    let quizTitle;
    let questions;
    if (this.usingCustomQuiz) {
      if (this.customQuestions.length === 0) {
        this.toast('Add at least 1 custom question first.', 'error');
        return;
      }
      quizTitle = document.getElementById('custom-quiz-title').value.trim() || 'Custom Classroom Quiz';
      questions = this.customQuestions;
    } else {
      const pack = QUIZ_PACKS.find((p) => p.id === this.hostSelectedPackId) || QUIZ_PACKS[0];
      quizTitle = pack.title;
      questions = pack.questions;
    }

    const btn = document.getElementById('btn-create-room');
    btn.disabled = true;
    btn.textContent = 'Creating Room...';

    try {
      const { code, hostSecret } = await mpService.createRoom({
        hostName,
        quizTitle,
        timePerQuestion,
        questions,
      });

      this.startRoomSession({
        role: 'host',
        code,
        hostSecret,
      });
      this.toast(`Classroom ${code} created!`, 'success');
    } catch (err) {
      this.toast(err.message || 'Failed to create room.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Create Live Classroom →';
    }
  }

  /* ==================== JOIN ROOM ==================== */
  initJoinUI() {
    const codeInput = document.getElementById('join-code-input');
    const nickInput = document.getElementById('join-nickname-input');

    codeInput.addEventListener('input', () => {
      codeInput.value = codeInput.value.replace(/\D/g, '').slice(0, 6);
      if (codeInput.value.length === 6 && mpService.isReady()) {
        this.performRoomLookup(codeInput.value);
      } else {
        this.lookupPreview = null;
        if (this.joinPreviewUnsub) {
          this.joinPreviewUnsub();
          this.joinPreviewUnsub = null;
        }
        document.getElementById('join-room-status').className = 'room-lookup-status';
        document.getElementById('join-room-status').textContent = 'Enter the 6-digit code shared by your host.';
        this.renderJoinAvatarGrid();
        this.updateJoinButtonState();
      }
    });

    nickInput.addEventListener('input', () => this.updateJoinButtonState());
    document.getElementById('btn-lookup-room').addEventListener('click', () => {
      this.performRoomLookup(codeInput.value);
    });
    document.getElementById('btn-join-classroom').addEventListener('click', () => this.handleJoinClassroom());

    this.updateSelectedAvatarPreview();
  }

  async performRoomLookup(rawCode) {
    const statusEl = document.getElementById('join-room-status');
    if (!mpService.isReady()) {
      statusEl.className = 'room-lookup-status error';
      statusEl.textContent = 'Configure Firebase Setup first to connect to live rooms.';
      return;
    }

    const check = validateRoomCode(rawCode);
    if (!check.valid) {
      statusEl.className = 'room-lookup-status error';
      statusEl.textContent = check.error;
      return;
    }

    statusEl.className = 'room-lookup-status';
    statusEl.textContent = 'Checking classroom...';

    try {
      const info = await mpService.lookupRoom(check.code);
      if (!info.exists) {
        this.lookupPreview = null;
        statusEl.className = 'room-lookup-status error';
        statusEl.textContent = `No active classroom found with code ${check.code}.`;
        this.renderJoinAvatarGrid();
        this.updateJoinButtonState();
        return;
      }

      // Subscribe live to the room preview so taken avatars update immediately while student picks!
      if (this.joinPreviewUnsub) this.joinPreviewUnsub();
      this.joinPreviewUnsub = mpService.subscribeRoom(check.code, (room) => {
        if (!room || !room.meta) {
          this.lookupPreview = null;
          statusEl.className = 'room-lookup-status error';
          statusEl.textContent = 'This room was closed by the host.';
          this.renderJoinAvatarGrid();
          this.updateJoinButtonState();
          return;
        }

        const players = room.players || {};
        const count = Object.keys(players).length;
        const max = room.meta.maxPlayers || MAX_ROOM_PLAYERS;
        this.lookupPreview = {
          code: check.code,
          meta: room.meta,
          players,
          avatarsTaken: room.avatarsTaken || {},
          playerCount: count,
          maxPlayers: max,
        };

        if (room.meta.phase !== 'lobby') {
          statusEl.className = 'room-lookup-status error';
          statusEl.textContent = `Room "${room.meta.quizTitle}" has already started.`;
        } else if (count >= max) {
          statusEl.className = 'room-lookup-status error';
          statusEl.textContent = `Room "${room.meta.quizTitle}" is full (${count}/${max}).`;
        } else {
          statusEl.className = 'room-lookup-status found';
          statusEl.textContent = `Found "${room.meta.quizTitle}" by ${room.meta.hostName} • ${count}/${max} students`;
        }

        // Auto-switch selected avatar if someone just claimed it
        if (this.lookupPreview.avatarsTaken[this.selectedAvatarId]) {
          const firstFree = AVATARS.find((a) => !this.lookupPreview.avatarsTaken[a.id]);
          this.selectedAvatarId = firstFree ? firstFree.id : null;
          this.updateSelectedAvatarPreview();
        }
        this.renderJoinAvatarGrid();
        this.updateJoinButtonState();
      });
    } catch (err) {
      statusEl.className = 'room-lookup-status error';
      statusEl.textContent = err.message;
    }
  }

  renderJoinAvatarGrid() {
    const grid = document.getElementById('join-avatar-grid');
    const availBadge = document.getElementById('avatar-avail-count');
    const takenMap = this.lookupPreview?.avatarsTaken || {};

    let availCount = 0;
    grid.innerHTML = '';

    AVATARS.forEach((av, i) => {
      const isTaken = Boolean(takenMap[av.id]);
      if (!isTaken) availCount += 1;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `avatar-choice ${av.id === this.selectedAvatarId ? 'selected' : ''} ${isTaken ? 'taken' : ''}`;
      btn.disabled = isTaken;
      btn.innerHTML = renderAvatarSVG(av.id, { seedIndex: i });

      const name = document.createElement('span');
      name.className = 'avatar-choice-name';
      name.textContent = av.name;
      btn.appendChild(name);

      if (isTaken) {
        const tag = document.createElement('span');
        tag.className = 'avatar-taken-tag';
        tag.textContent = 'Taken';
        btn.appendChild(tag);
      } else {
        btn.addEventListener('click', () => {
          this.selectedAvatarId = av.id;
          this.updateSelectedAvatarPreview();
          this.renderJoinAvatarGrid();
          this.updateJoinButtonState();
        });
      }

      grid.appendChild(btn);
    });

    availBadge.textContent = `${availCount} / ${AVATARS.length} Available`;
  }

  updateSelectedAvatarPreview() {
    const preview = document.getElementById('join-selected-avatar-preview');
    const nameEl = document.getElementById('join-selected-avatar-name');
    const badgeEl = document.getElementById('join-selected-avatar-badge');

    if (!this.selectedAvatarId) {
      preview.innerHTML = '';
      nameEl.textContent = 'No avatar available';
      badgeEl.textContent = 'All 24 characters are taken';
      return;
    }
    const av = getAvatarById(this.selectedAvatarId);
    preview.innerHTML = renderAvatarSVG(av.id, { seedIndex: 0 });
    nameEl.textContent = av.name;
    badgeEl.textContent = `Accessory: ${av.accessory} • Animated`;
  }

  updateJoinButtonState() {
    const btn = document.getElementById('btn-join-classroom');
    const codeOk = validateRoomCode(document.getElementById('join-code-input').value).valid;
    const nickOk = validateNickname(
      document.getElementById('join-nickname-input').value,
      this.lookupPreview?.players || {},
    ).valid;
    const roomOpen = !this.lookupPreview || (this.lookupPreview.meta?.phase === 'lobby' && this.lookupPreview.playerCount < this.lookupPreview.maxPlayers);
    btn.disabled = !(codeOk && nickOk && this.selectedAvatarId && roomOpen);
  }

  async handleJoinClassroom() {
    if (!mpService.isReady()) {
      document.getElementById('fb-config-trigger').click();
      this.toast('Configure Firebase Realtime Database first.', 'error');
      return;
    }

    const rawCode = document.getElementById('join-code-input').value;
    const rawNick = document.getElementById('join-nickname-input').value;
    const btn = document.getElementById('btn-join-classroom');

    btn.disabled = true;
    btn.textContent = 'Joining Classroom...';

    try {
      const joined = await mpService.joinRoom({
        code: rawCode,
        nickname: rawNick,
        avatarId: this.selectedAvatarId,
      });

      if (this.joinPreviewUnsub) {
        this.joinPreviewUnsub();
        this.joinPreviewUnsub = null;
      }

      this.startRoomSession({
        role: 'student',
        code: joined.code,
        playerId: joined.playerId,
        nickname: joined.nickname,
        avatarId: joined.avatarId,
      });

      this.toast(`Welcome to the classroom, ${joined.nickname}!`, 'success');
    } catch (err) {
      this.toast(err.message || 'Could not join classroom.', 'error');
      this.updateJoinButtonState();
    } finally {
      btn.textContent = 'Enter Virtual Classroom →';
    }
  }

  /* ==================== LIVE SESSION SUBSCRIPTION ==================== */
  startRoomSession({ role, code, hostSecret = null, playerId = null, nickname = null, avatarId = null }) {
    if (this.session.unsubscribe) this.session.unsubscribe();
    this.stopLiveTimer();

    this.session = {
      role,
      code,
      hostSecret,
      playerId,
      nickname,
      avatarId,
      roomData: null,
      unsubscribe: null,
      activePresenceSwitched: false,
      lastPhase: null,
      lastQIndex: -1,
      autoRevealTriggeredForQ: -1,
      timerInterval: null,
      confettiPlayed: false,
    };

    this.session.unsubscribe = mpService.subscribeRoom(code, (room) => {
      this.handleRoomSnapshot(room);
    });
  }

  async cleanupSession(deleteRoomIfHost = false) {
    this.stopLiveTimer();
    this.confetti.stop();

    if (this.session.unsubscribe) {
      this.session.unsubscribe();
      this.session.unsubscribe = null;
    }

    const { role, code, playerId, avatarId } = this.session;
    if (code) {
      try {
        if (role === 'host' && deleteRoomIfHost) {
          await mpService.hostCloseRoom(code);
        } else if (role === 'student' && playerId && this.session.lastPhase === 'lobby') {
          await mpService.leaveLobbyRoom(code, playerId, avatarId);
        }
      } catch (err) {
        console.warn('Cleanup error:', err);
      }
    }

    this.session = {
      role: null,
      code: null,
      hostSecret: null,
      playerId: null,
      nickname: null,
      avatarId: null,
      roomData: null,
      unsubscribe: null,
      activePresenceSwitched: false,
      lastPhase: null,
      lastQIndex: -1,
      autoRevealTriggeredForQ: -1,
      timerInterval: null,
      confettiPlayed: false,
    };
  }

  handleRoomSnapshot(room) {
    if (!room || !room.meta) {
      // Room closed or student kicked
      if (this.session.code) {
        this.toast('The classroom session has ended.', 'info');
        this.cleanupSession(false);
        this.navigate('home');
      }
      return;
    }

    // Check if student was kicked in lobby
    if (this.session.role === 'student' && !room.players?.[this.session.playerId]) {
      this.toast('You were removed from the classroom.', 'error');
      this.cleanupSession(false);
      this.navigate('home');
      return;
    }

    this.session.roomData = room;
    const phase = room.meta.phase;
    const qIdx = Number(room.meta.currentQuestionIndex ?? -1);

    // Switch student disconnect mode once quiz begins so scores persist across brief disconnects
    if (
      this.session.role === 'student' &&
      phase !== 'lobby' &&
      !this.session.activePresenceSwitched
    ) {
      this.session.activePresenceSwitched = true;
      mpService
        .switchToActiveQuizPresence(this.session.code, this.session.playerId, this.session.avatarId)
        .catch(() => {});
    }

    if (phase === 'lobby') {
      if (this.activeView !== 'lobby') this.navigate('lobby');
      this.renderLobby(room);
    } else if (phase === 'question' || phase === 'stats' || phase === 'leaderboard') {
      if (this.activeView !== 'live-quiz') this.navigate('live-quiz');
      this.renderLiveQuiz(room, phase, qIdx);
    } else if (phase === 'results') {
      if (this.activeView !== 'results') this.navigate('results');
      this.renderFinalResults(room);
    }

    this.session.lastPhase = phase;
    this.session.lastQIndex = qIdx;
  }

  /* ==================== VIRTUAL CLASSROOM LOBBY ==================== */
  initLobbyUI() {
    document.getElementById('btn-copy-code').addEventListener('click', () => {
      if (!this.session.code) return;
      navigator.clipboard?.writeText(this.session.code);
      this.toast(`Copied game code ${this.session.code}!`, 'success');
    });

    document.getElementById('btn-copy-link').addEventListener('click', () => {
      if (!this.session.code) return;
      const url = `${window.location.origin}${window.location.pathname}?code=${this.session.code}`;
      navigator.clipboard?.writeText(url);
      this.toast('Copied direct classroom invite link!', 'success');
    });

    document.getElementById('btn-start-live-quiz').addEventListener('click', async () => {
      const players = this.session.roomData?.players || {};
      if (Object.keys(players).length === 0) {
        this.toast('Wait for at least 1 student to join before starting.', 'error');
        return;
      }
      try {
        await mpService.hostStartQuiz(this.session.code);
      } catch (err) {
        this.toast(err.message, 'error');
      }
    });

    document.getElementById('btn-close-room').addEventListener('click', async () => {
      await this.cleanupSession(true);
      this.navigate('home');
      this.toast('Classroom closed.', 'info');
    });

    document.getElementById('btn-leave-room').addEventListener('click', async () => {
      await this.cleanupSession(false);
      this.navigate('home');
    });
  }

  renderLobby(room) {
    const meta = room.meta;
    const players = Object.values(room.players || {}).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
    const maxCap = meta.maxPlayers || MAX_ROOM_PLAYERS;

    const roleBadge = document.getElementById('lobby-role-badge');
    roleBadge.textContent = this.session.role === 'host' ? 'Host' : 'Student';
    roleBadge.className = `role-badge ${this.session.role === 'student' ? 'student' : ''}`;

    document.getElementById('lobby-quiz-title').textContent = meta.quizTitle;
    document.getElementById('lobby-host-subtitle').textContent = `Hosted by ${meta.hostName} • ${meta.totalQuestions} questions`;
    document.getElementById('lobby-capacity-count').textContent = `${players.length} / ${maxCap}`;
    document.getElementById('lobby-game-code').textContent = meta.code;
    document.getElementById('board-code-text').textContent = meta.code;
    document.getElementById('empty-code-hint').textContent = meta.code;

    const waitingText = document.getElementById('lobby-waiting-text');
    waitingText.textContent =
      players.length === 0
        ? 'Waiting for students to join and pick their seats...'
        : `${players.length} ${players.length === 1 ? 'student' : 'students'} seated in the classroom — ready when host starts!`;

    document.getElementById('lobby-host-controls').classList.toggle('hidden', this.session.role !== 'host');
    document.getElementById('lobby-student-controls').classList.toggle('hidden', this.session.role !== 'student');

    const startBtn = document.getElementById('btn-start-live-quiz');
    startBtn.disabled = players.length === 0;

    const grid = document.getElementById('classroom-students-grid');
    const emptyState = document.getElementById('classroom-empty-state');
    emptyState.classList.toggle('hidden', players.length > 0);

    grid.innerHTML = '';
    players.forEach((p, idx) => {
      const isMe = this.session.role === 'student' && p.id === this.session.playerId;
      const seat = document.createElement('div');
      seat.className = `student-seat ${isMe ? 'is-me' : ''}`;

      if (this.session.role === 'host') {
        const kickBtn = document.createElement('button');
        kickBtn.type = 'button';
        kickBtn.className = 'kick-student-btn';
        kickBtn.title = `Remove ${p.nickname}`;
        kickBtn.textContent = '✕';
        kickBtn.addEventListener('click', () => {
          mpService.hostKickPlayer(this.session.code, p.id, p.avatarId);
        });
        seat.appendChild(kickBtn);
      }

      const pod = document.createElement('div');
      pod.className = 'student-desk-pod';

      const avatarWrap = document.createElement('div');
      avatarWrap.className = 'student-avatar-wrap';
      avatarWrap.innerHTML = renderAvatarSVG(p.avatarId, { seedIndex: idx });

      const desk = document.createElement('div');
      desk.className = 'desk-surface';

      pod.append(avatarWrap, desk);

      const plate = document.createElement('div');
      plate.className = 'student-nickname-plate';
      plate.textContent = isMe ? `${p.nickname} (You)` : p.nickname;

      seat.append(pod, plate);
      grid.appendChild(seat);
    });
  }

  /* ==================== LIVE MULTIPLAYER QUIZ ==================== */
  initLiveQuizUI() {
    document.getElementById('btn-host-reveal-now').addEventListener('click', async () => {
      const qIdx = Number(this.session.roomData?.meta?.currentQuestionIndex ?? 0);
      await mpService.hostRevealQuestionStats(this.session.code, qIdx);
    });

    document.getElementById('btn-host-show-leaderboard').addEventListener('click', async () => {
      await mpService.hostShowLeaderboard(this.session.code);
    });

    document.getElementById('btn-host-next-question').addEventListener('click', async () => {
      const meta = this.session.roomData?.meta;
      if (!meta) return;
      await mpService.hostAdvanceFromLeaderboard(
        this.session.code,
        Number(meta.currentQuestionIndex),
        Number(meta.totalQuestions),
      );
    });
  }

  renderLiveQuiz(room, phase, qIdx) {
    const meta = room.meta;
    const questions = room.questions || [];
    const question = questions[qIdx];
    const players = room.players || {};
    const playerList = Object.values(players);
    const answersForQ = room.answers?.[qIdx] || {};
    const answeredCount = Object.keys(answersForQ).length;
    const totalPlayers = playerList.length;

    document.getElementById('live-role-pill').textContent = this.session.role === 'host' ? 'HOST VIEW' : 'LIVE QUIZ';
    document.getElementById('live-q-counter').textContent = `Question ${qIdx + 1} / ${meta.totalQuestions}`;
    document.getElementById('live-answers-progress').textContent = `${answeredCount} / ${totalPlayers} answered`;

    const myScorePill = document.getElementById('live-student-score-pill');
    if (this.session.role === 'student') {
      myScorePill.classList.remove('hidden');
      const me = players[this.session.playerId];
      document.getElementById('live-my-score').textContent = String(me?.score || 0);
    } else {
      myScorePill.classList.add('hidden');
    }

    const qPanel = document.getElementById('live-phase-question');
    const statsPanel = document.getElementById('live-phase-stats');
    const lbPanel = document.getElementById('live-phase-leaderboard');

    qPanel.classList.toggle('hidden', phase !== 'question');
    statsPanel.classList.toggle('hidden', phase !== 'stats');
    lbPanel.classList.toggle('hidden', phase !== 'leaderboard');

    if (phase === 'question' && question) {
      this.renderQuestionPhase(room, question, qIdx, answersForQ, answeredCount, totalPlayers);
    } else {
      this.stopLiveTimer();
    }

    if (phase === 'stats' && question) {
      this.renderStatsPhase(room, question, qIdx, answersForQ);
    }

    if (phase === 'leaderboard') {
      this.renderLeaderboardPhase(room, qIdx);
    }
  }

  renderQuestionPhase(room, question, qIdx, answersForQ, answeredCount, totalPlayers) {
    const meta = room.meta;
    document.getElementById('live-q-category').textContent = meta.quizTitle;
    document.getElementById('live-question-text').textContent = question.prompt;

    const myAnswer = this.session.role === 'student' ? answersForQ[this.session.playerId] : null;
    const hasAnswered = Boolean(myAnswer);

    const optionsGrid = document.getElementById('live-options-grid');
    optionsGrid.innerHTML = '';

    question.options.forEach((optText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `option-btn opt-color-${idx} ${myAnswer?.optionIndex === idx ? 'selected' : ''}`;
      btn.disabled = this.session.role === 'host' || hasAnswered;

      const badge = document.createElement('span');
      badge.className = 'option-letter';
      badge.textContent = LETTERS[idx];

      const label = document.createElement('span');
      label.textContent = optText;

      btn.append(badge, label);

      if (this.session.role === 'student' && !hasAnswered) {
        btn.addEventListener('click', async () => {
          btn.classList.add('selected');
          optionsGrid.querySelectorAll('.option-btn').forEach((b) => (b.disabled = true));
          try {
            await mpService.submitAnswer({
              code: this.session.code,
              qIndex: qIdx,
              playerId: this.session.playerId,
              optionIndex: idx,
            });
          } catch (err) {
            this.toast(err.message, 'error');
          }
        });
      }

      optionsGrid.appendChild(btn);
    });

    const lockedBanner = document.getElementById('live-student-locked-banner');
    if (this.session.role === 'student' && hasAnswered) {
      lockedBanner.classList.remove('hidden');
      document.getElementById('live-locked-avatar').innerHTML = renderAvatarSVG(this.session.avatarId, { seedIndex: 1 });
    } else {
      lockedBanner.classList.add('hidden');
    }

    document.getElementById('live-host-question-controls').classList.toggle('hidden', this.session.role !== 'host');

    // Synchronized countdown timer
    this.startLiveTimer(Number(meta.questionStartedAt), Number(meta.timePerQuestion), qIdx);

    // Auto-reveal on Host when all online players have answered
    const onlineCount = Object.values(room.players || {}).filter((p) => p.online !== false).length || totalPlayers;
    if (
      this.session.role === 'host' &&
      onlineCount > 0 &&
      answeredCount >= onlineCount &&
      this.session.autoRevealTriggeredForQ !== qIdx
    ) {
      this.session.autoRevealTriggeredForQ = qIdx;
      setTimeout(() => {
        if (
          this.session.roomData?.meta?.phase === 'question' &&
          Number(this.session.roomData?.meta?.currentQuestionIndex) === qIdx
        ) {
          mpService.hostRevealQuestionStats(this.session.code, qIdx).catch(() => {});
        }
      }, 500);
    }
  }

  startLiveTimer(questionStartedAt, timePerQuestion, qIdx) {
    this.stopLiveTimer();

    const updateTick = () => {
      const now = mpService.getEstimatedServerNow();
      const elapsedSec = Math.max(0, (now - questionStartedAt) / 1000);
      const remaining = Math.max(0, timePerQuestion - elapsedSec);
      const ceilSec = Math.ceil(remaining);
      const pct = Math.max(0, Math.min(100, (remaining / timePerQuestion) * 100));

      document.getElementById('live-timer-seconds').textContent = String(ceilSec);
      document.getElementById('live-timer-bar').style.width = `${pct}%`;
      document.querySelector('.countdown-ring-wrap').classList.toggle('urgent', ceilSec <= 5);

      if (
        remaining <= 0 &&
        this.session.role === 'host' &&
        this.session.autoRevealTriggeredForQ !== qIdx &&
        this.session.roomData?.meta?.phase === 'question'
      ) {
        this.session.autoRevealTriggeredForQ = qIdx;
        mpService.hostRevealQuestionStats(this.session.code, qIdx).catch(() => {});
      }
    };

    updateTick();
    this.session.timerInterval = setInterval(updateTick, 200);
  }

  stopLiveTimer() {
    if (this.session.timerInterval) {
      clearInterval(this.session.timerInterval);
      this.session.timerInterval = null;
    }
  }

  renderStatsPhase(room, question, qIdx) {
    const reveal = room.reveal?.[qIdx] || {
      correctIndex: 0,
      optionCounts: [0, 0, 0, 0],
      totalAnswered: 0,
      explanation: '',
    };

    document.getElementById('stats-question-title').textContent = question.prompt;

    const outcomeEl = document.getElementById('student-round-outcome');
    if (this.session.role === 'student') {
      const me = room.players?.[this.session.playerId];
      outcomeEl.classList.remove('hidden', 'win', 'miss');
      if (me?.lastRoundCorrect) {
        outcomeEl.classList.add('win');
        outcomeEl.textContent = `✓ Correct! +${me.lastRoundDelta} pts (Streak: ${me.streak}🔥)`;
      } else {
        outcomeEl.classList.add('miss');
        outcomeEl.textContent = `✕ Missed! Correct: ${LETTERS[reveal.correctIndex]}`;
      }
    } else {
      outcomeEl.classList.add('hidden');
    }

    const container = document.getElementById('stats-bars-container');
    container.innerHTML = '';
    const total = Math.max(1, Number(reveal.totalAnswered) || 0);

    question.options.forEach((optText, idx) => {
      const count = Number(reveal.optionCounts?.[idx] || 0);
      const pct = reveal.totalAnswered > 0 ? Math.round((count / total) * 100) : 0;
      const isCorrect = idx === Number(reveal.correctIndex);

      const row = document.createElement('div');
      row.className = `stat-bar-row ${isCorrect ? 'is-correct' : ''}`;

      const top = document.createElement('div');
      top.className = 'stat-bar-top';

      const left = document.createElement('span');
      left.textContent = `${LETTERS[idx]}. ${optText} ${isCorrect ? '✓' : ''}`;

      const right = document.createElement('span');
      right.textContent = `${count} (${pct}%)`;

      top.append(left, right);

      const track = document.createElement('div');
      track.className = 'stat-bar-track';

      const fill = document.createElement('div');
      fill.className = `stat-bar-fill stat-fill-${idx}`;
      track.appendChild(fill);

      row.append(top, track);
      container.appendChild(row);

      requestAnimationFrame(() => {
        fill.style.width = `${pct}%`;
      });
    });

    document.getElementById('live-host-stats-controls').classList.toggle('hidden', this.session.role !== 'host');
  }

  renderLeaderboardPhase(room, qIdx) {
    const ranked = this.getSortedPlayers(room.players);
    const listEl = document.getElementById('live-leaderboard-list');
    this.renderLeaderboardRows(listEl, ranked, 10);

    const rankChip = document.getElementById('student-rank-banner');
    if (this.session.role === 'student') {
      const idx = ranked.findIndex((p) => p.id === this.session.playerId);
      if (idx !== -1) {
        rankChip.classList.remove('hidden');
        rankChip.textContent = `Your Rank: #${idx + 1} • ${ranked[idx].score} pts`;
      }
    } else {
      rankChip.classList.add('hidden');
    }

    const hostLbControls = document.getElementById('live-host-lb-controls');
    hostLbControls.classList.toggle('hidden', this.session.role !== 'host');
    const nextBtn = document.getElementById('btn-host-next-question');
    nextBtn.textContent =
      qIdx + 1 < Number(room.meta.totalQuestions) ? 'Next Question →' : 'Reveal Final Podium 🏆';
  }

  /* ==================== ANIMATED RESULTS & PODIUM ==================== */
  renderFinalResults(room) {
    const ranked = this.getSortedPlayers(room.players);
    document.getElementById('results-quiz-title').textContent = `${room.meta.quizTitle} — Final Podium`;

    const podiumStage = document.getElementById('podium-stage');
    podiumStage.innerHTML = '';

    // Display order: 2nd (left), 1st (center), 3rd (right)
    const slots = [
      { rank: 2, medal: '🥈', player: ranked[1] },
      { rank: 1, medal: '🥇', player: ranked[0] },
      { rank: 3, medal: '🥉', player: ranked[2] },
    ];

    slots.forEach(({ rank, medal, player }) => {
      if (!player) return;
      const slot = document.createElement('div');
      slot.className = `podium-slot place-${rank}`;

      const medalEl = document.createElement('div');
      medalEl.className = 'podium-medal';
      medalEl.textContent = medal;

      const avWrap = document.createElement('div');
      avWrap.className = 'podium-avatar';
      avWrap.innerHTML = renderAvatarSVG(player.avatarId, { celebrate: true, seedIndex: rank });

      const nameEl = document.createElement('div');
      nameEl.className = 'podium-name';
      nameEl.textContent = player.nickname;

      const scoreEl = document.createElement('div');
      scoreEl.className = 'podium-score';
      scoreEl.textContent = `${player.score} pts`;

      const pillar = document.createElement('div');
      pillar.className = 'podium-pillar';
      pillar.textContent = `#${rank}`;

      slot.append(medalEl, avWrap, nameEl, scoreEl, pillar);
      podiumStage.appendChild(slot);
    });

    const personalCard = document.getElementById('results-personal-card');
    if (this.session.role === 'student') {
      const idx = ranked.findIndex((p) => p.id === this.session.playerId);
      if (idx !== -1) {
        const me = ranked[idx];
        personalCard.classList.remove('hidden');
        personalCard.textContent = `You finished #${idx + 1} out of ${ranked.length} students with ${me.score} pts (${me.correctCount || 0}/${room.meta.totalQuestions} correct)!`;
      }
    } else {
      personalCard.classList.add('hidden');
    }

    this.renderLeaderboardRows(document.getElementById('results-full-list'), ranked, 50);
    document.getElementById('btn-host-play-again').classList.toggle('hidden', this.session.role !== 'host');

    if (!this.session.confettiPlayed) {
      this.session.confettiPlayed = true;
      this.confetti.start(6000);
    }
  }

  getSortedPlayers(playersMap = {}) {
    return Object.values(playersMap || {}).sort((a, b) => {
      if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
      if ((b.correctCount || 0) !== (a.correctCount || 0)) return (b.correctCount || 0) - (a.correctCount || 0);
      return (a.joinedAt || 0) - (b.joinedAt || 0);
    });
  }

  renderLeaderboardRows(container, ranked, limit = 50) {
    container.innerHTML = '';
    ranked.slice(0, limit).forEach((p, idx) => {
      const rank = idx + 1;
      const isMe = this.session.role === 'student' && p.id === this.session.playerId;

      const row = document.createElement('div');
      row.className = `lb-row ${isMe ? 'is-me' : ''}`;

      const left = document.createElement('div');
      left.className = 'lb-left';

      const rankBox = document.createElement('div');
      rankBox.className = `lb-rank ${rank <= 3 ? `r${rank}` : ''}`;
      rankBox.textContent = `#${rank}`;

      const av = document.createElement('div');
      av.className = 'lb-avatar';
      av.innerHTML = renderAvatarSVG(p.avatarId, { seedIndex: idx });

      const info = document.createElement('div');
      const name = document.createElement('div');
      name.className = 'lb-name';
      name.textContent = isMe ? `${p.nickname} (You)` : p.nickname;

      const meta = document.createElement('div');
      meta.className = 'lb-meta';
      meta.textContent = `${p.correctCount || 0} correct • Streak ${p.streak || 0}🔥`;

      info.append(name, meta);
      left.append(rankBox, av, info);

      const score = document.createElement('div');
      score.className = 'lb-score';
      score.textContent = `${p.score || 0} pts`;

      row.append(left, score);
      container.appendChild(row);
    });
  }

  toast(message, type = 'info') {
    const stack = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3600);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new QuizZoneApp();
});
