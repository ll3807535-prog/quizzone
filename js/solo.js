/**
 * Classic Individual (Solo) Quiz Mode Controller.
 */

import { QUIZ_PACKS } from './quiz-data.js';

const LETTERS = ['A', 'B', 'C', 'D'];
const BEST_SCORE_KEY = 'quizzone_solo_best_v1';

export class SoloQuizController {
  constructor() {
    this.selectedPackId = QUIZ_PACKS[0].id;
    this.questions = [];
    this.currentIndex = 0;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.correctCount = 0;
    this.timeLimit = 20;
    this.remaining = 20;
    this.timerId = null;
    this.answered = false;

    this.els = {
      setupPanel: document.getElementById('solo-setup-panel'),
      playPanel: document.getElementById('solo-play-panel'),
      resultPanel: document.getElementById('solo-result-panel'),
      categoryList: document.getElementById('solo-category-list'),
      timerSelect: document.getElementById('solo-timer-select'),
      qCount: document.getElementById('solo-q-count'),
      bestScore: document.getElementById('solo-best-score'),
      btnStart: document.getElementById('btn-start-solo'),
      qNum: document.getElementById('solo-q-num'),
      timerPill: document.getElementById('solo-timer-pill'),
      timerVal: document.getElementById('solo-timer-val'),
      timerBar: document.getElementById('solo-timer-bar'),
      scoreVal: document.getElementById('solo-score-val'),
      streakVal: document.getElementById('solo-streak-val'),
      questionText: document.getElementById('solo-question-text'),
      optionsGrid: document.getElementById('solo-options-grid'),
      feedbackBanner: document.getElementById('solo-feedback-banner'),
      btnNext: document.getElementById('btn-solo-next'),
      resultSubtitle: document.getElementById('solo-result-subtitle'),
      finalScore: document.getElementById('solo-final-score'),
      finalAcc: document.getElementById('solo-final-acc'),
      finalStreak: document.getElementById('solo-final-streak'),
      btnRetry: document.getElementById('btn-solo-retry'),
    };

    this.bindEvents();
    this.renderPackSelection();
    this.updateBestScoreDisplay();
  }

  bindEvents() {
    this.els.btnStart.addEventListener('click', () => this.startQuiz());
    this.els.btnNext.addEventListener('click', () => this.nextQuestion());
    this.els.btnRetry.addEventListener('click', () => this.resetToSetup());
  }

  resetToSetup() {
    this.stopTimer();
    this.els.setupPanel.classList.remove('hidden');
    this.els.playPanel.classList.add('hidden');
    this.els.resultPanel.classList.add('hidden');
    this.updateBestScoreDisplay();
  }

  updateBestScoreDisplay() {
    const best = Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
    this.els.bestScore.textContent = `${best} pts`;
  }

  renderPackSelection() {
    this.els.categoryList.innerHTML = '';
    for (const pack of QUIZ_PACKS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pack-card ${pack.id === this.selectedPackId ? 'selected' : ''}`;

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
        this.selectedPackId = pack.id;
        this.renderPackSelection();
      });
      this.els.categoryList.appendChild(btn);
    }

    const active = QUIZ_PACKS.find((p) => p.id === this.selectedPackId) || QUIZ_PACKS[0];
    this.els.qCount.textContent = String(active.questions.length);
  }

  startQuiz() {
    const pack = QUIZ_PACKS.find((p) => p.id === this.selectedPackId) || QUIZ_PACKS[0];
    this.questions = pack.questions.map((q) => ({ ...q }));
    this.currentIndex = 0;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.correctCount = 0;
    this.timeLimit = Number(this.els.timerSelect.value);

    this.els.setupPanel.classList.add('hidden');
    this.els.resultPanel.classList.add('hidden');
    this.els.playPanel.classList.remove('hidden');
    this.renderQuestion();
  }

  renderQuestion() {
    this.stopTimer();
    this.answered = false;
    const q = this.questions[this.currentIndex];
    this.els.qNum.textContent = `${this.currentIndex + 1} / ${this.questions.length}`;
    this.els.scoreVal.textContent = String(this.score);
    this.els.streakVal.textContent = String(this.streak);
    this.els.questionText.textContent = q.prompt;
    this.els.feedbackBanner.classList.add('hidden');
    this.els.btnNext.classList.add('hidden');
    this.els.btnNext.textContent =
      this.currentIndex + 1 < this.questions.length ? 'Next Question →' : 'See Final Results →';

    this.els.optionsGrid.innerHTML = '';
    q.options.forEach((optText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `option-btn opt-color-${idx}`;

      const badge = document.createElement('span');
      badge.className = 'option-letter';
      badge.textContent = LETTERS[idx];

      const label = document.createElement('span');
      label.textContent = optText;

      btn.append(badge, label);
      btn.addEventListener('click', () => this.selectOption(idx));
      this.els.optionsGrid.appendChild(btn);
    });

    if (this.timeLimit > 0) {
      this.remaining = this.timeLimit;
      this.updateTimerUI();
      this.timerId = setInterval(() => {
        this.remaining -= 1;
        this.updateTimerUI();
        if (this.remaining <= 0) {
          this.stopTimer();
          this.selectOption(-1);
        }
      }, 1000);
    } else {
      this.els.timerVal.textContent = '∞';
      this.els.timerPill.classList.remove('warning');
      this.els.timerBar.style.width = '100%';
    }
  }

  updateTimerUI() {
    this.els.timerVal.textContent = `${Math.max(0, this.remaining)}s`;
    const pct = this.timeLimit > 0 ? Math.max(0, (this.remaining / this.timeLimit) * 100) : 100;
    this.els.timerBar.style.width = `${pct}%`;
    this.els.timerPill.classList.toggle('warning', this.remaining <= 5);
  }

  stopTimer() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  selectOption(chosenIdx) {
    if (this.answered) return;
    this.answered = true;
    this.stopTimer();

    const q = this.questions[this.currentIndex];
    const buttons = Array.from(this.els.optionsGrid.querySelectorAll('.option-btn'));
    buttons.forEach((b, idx) => {
      b.disabled = true;
      if (idx === q.correctIndex) b.classList.add('correct');
      else if (idx === chosenIdx) b.classList.add('wrong');
    });

    const isCorrect = chosenIdx === q.correctIndex;
    if (isCorrect) {
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.correctCount += 1;
      const speedBonus = this.timeLimit > 0 ? Math.round((this.remaining / this.timeLimit) * 300) : 150;
      const pts = 1000 + speedBonus + Math.min(this.streak - 1, 5) * 100;
      this.score += pts;
      this.els.feedbackBanner.className = 'feedback-banner ok';
      this.els.feedbackBanner.textContent = `✓ Correct! +${pts} pts${q.explanation ? ' — ' + q.explanation : ''}`;
    } else {
      this.streak = 0;
      this.els.feedbackBanner.className = 'feedback-banner bad';
      const prefix = chosenIdx === -1 ? "Time's up!" : 'Not quite.';
      this.els.feedbackBanner.textContent = `✕ ${prefix} Correct answer: ${LETTERS[q.correctIndex]}. ${q.explanation || ''}`;
    }

    this.els.scoreVal.textContent = String(this.score);
    this.els.streakVal.textContent = String(this.streak);
    this.els.feedbackBanner.classList.remove('hidden');
    this.els.btnNext.classList.remove('hidden');
  }

  nextQuestion() {
    this.currentIndex += 1;
    if (this.currentIndex < this.questions.length) {
      this.renderQuestion();
    } else {
      this.showResults();
    }
  }

  showResults() {
    this.stopTimer();
    this.els.playPanel.classList.add('hidden');
    this.els.resultPanel.classList.remove('hidden');

    const acc = Math.round((this.correctCount / this.questions.length) * 100);
    const prevBest = Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
    if (this.score > prevBest) {
      localStorage.setItem(BEST_SCORE_KEY, String(this.score));
    }

    this.els.resultSubtitle.textContent = `You answered ${this.correctCount} out of ${this.questions.length} questions correctly.`;
    this.els.finalScore.textContent = `${this.score} pts`;
    this.els.finalAcc.textContent = `${acc}%`;
    this.els.finalStreak.textContent = String(this.bestStreak);
  }
}
