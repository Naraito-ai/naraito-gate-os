/**
 * NARAITO GATE OS — Real GATE Exam Simulator (mocktest.js)
 * Built by Naraito
 *
 * Features:
 *  - Exactly 65 questions (10 GA + 55 CS) sampled from dataset
 *  - 3-hour countdown timer (10800 seconds)
 *  - Question palette with colour-coded status
 *  - Next / Previous navigation
 *  - Mark for Review
 *  - Auto-submit when timer hits zero
 *  - Detailed result report after submission
 */

'use strict';

window.NaraitoMockTest = (function () {

  const TOTAL_TIME  = 10800; // 3 hours in seconds
  const TOTAL_QS    = 65;
  const MARKS_PLUS  = 3;     // +3 for correct
  const MARKS_NEG   = 1;     // -1 for wrong (1/3 negative marking)

  // palette status codes
  const STATUS = { NOT_VISITED: 0, NOT_ANSWERED: 1, ANSWERED: 2, MARKED: 3, MARKED_ANSWERED: 4 };
  const STATUS_COLOR = { 0:'#666', 1:'#e74c3c', 2:'#27ae60', 3:'#8e44ad', 4:'#2980b9' };
  const STATUS_LABEL = { 0:'Not Visited', 1:'Not Answered', 2:'Answered', 3:'Marked for Review', 4:'Answered & Marked' };

  let timerInterval = null;

  const state = {
    questions:    [],
    answers:      {},  // qIdx → chosen option
    status:       {},  // qIdx → STATUS code
    current:      0,
    timeLeft:     TOTAL_TIME,
    submitted:    false,
    startTime:    null,
  };

  // ── Data Loading ────────────────────────────────────────────────────────────
  async function loadQuestions() {
    let pool = [];
    try {
      const res = await fetch('data/questions.json');
      pool = await res.json();
    } catch {
      pool = window.GATE_QUESTIONS || [];
    }
    if (!pool.length) pool = getFallbackQuestions();

    // Simulate GATE paper: 10 GA + 55 CS (or best available)
    const ga = pool.filter(q => q.subject === 'General Aptitude');
    const cs = pool.filter(q => q.subject !== 'General Aptitude');

    const gaQ = sampleN(ga, 10);
    const csQ = sampleN(cs, 55);
    state.questions = [...gaQ, ...csQ].slice(0, TOTAL_QS);

    // Pad if fewer than 65
    while (state.questions.length < TOTAL_QS && pool.length) {
      state.questions.push(pool[state.questions.length % pool.length]);
    }

    // Init status
    state.questions.forEach((_, i) => { state.status[i] = STATUS.NOT_VISITED; });
  }

  function sampleN(arr, n) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, n);
  }

  // ── Timer ───────────────────────────────────────────────────────────────────
  function startTimer() {
    state.startTime = Date.now();
    timerInterval = setInterval(() => {
      state.timeLeft--;
      updateTimerDisplay();
      if (state.timeLeft <= 0) {
        clearInterval(timerInterval);
        autoSubmit();
      }
    }, 1000);
  }

  function updateTimerDisplay() {
    const el = document.getElementById('mt-timer');
    if (!el) return;
    const h = Math.floor(state.timeLeft / 3600);
    const m = Math.floor((state.timeLeft % 3600) / 60);
    const s = state.timeLeft % 60;
    const str = `${pad(h)}:${pad(m)}:${pad(s)}`;
    el.textContent = str;
    el.className = 'mt-timer' + (state.timeLeft < 300 ? ' mt-timer-danger' : state.timeLeft < 900 ? ' mt-timer-warn' : '');
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function autoSubmit() {
    if (state.submitted) return;
    showNotification('⏰ Time is up! Your test has been auto-submitted.', 'warning');
    submitTest(true);
  }

  // ── Navigation ──────────────────────────────────────────────────────────────
  function goToQuestion(idx) {
    if (idx < 0 || idx >= state.questions.length || state.submitted) return;
    // Mark current as NOT_ANSWERED if still NOT_VISITED
    if (state.status[state.current] === STATUS.NOT_VISITED) {
      state.status[state.current] = STATUS.NOT_ANSWERED;
    }
    state.current = idx;
    if (state.status[idx] === STATUS.NOT_VISITED) state.status[idx] = STATUS.NOT_ANSWERED;
    renderQuestion();
    renderPalette();
  }

  function nextQ() { goToQuestion(state.current + 1); }
  function prevQ() { goToQuestion(state.current - 1); }

  // ── Answer Handling ─────────────────────────────────────────────────────────
  function selectOption(optText) {
    if (state.submitted) return;
    const i = state.current;
    state.answers[i] = optText;
    const s = state.status[i];
    state.status[i] = (s === STATUS.MARKED || s === STATUS.MARKED_ANSWERED) ? STATUS.MARKED_ANSWERED : STATUS.ANSWERED;
    renderQuestion();
    renderPalette();
    updateProgress();
  }

  function clearResponse() {
    const i = state.current;
    delete state.answers[i];
    state.status[i] = STATUS.NOT_ANSWERED;
    renderQuestion();
    renderPalette();
    updateProgress();
  }

  function toggleMark() {
    const i = state.current;
    const s = state.status[i];
    if (s === STATUS.MARKED || s === STATUS.MARKED_ANSWERED) {
      state.status[i] = state.answers[i] ? STATUS.ANSWERED : STATUS.NOT_ANSWERED;
    } else {
      state.status[i] = state.answers[i] ? STATUS.MARKED_ANSWERED : STATUS.MARKED;
    }
    renderQuestion();
    renderPalette();
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  function renderQuestion() {
    const qEl = document.getElementById('mt-question-area');
    if (!qEl || !state.questions.length) return;

    const q   = state.questions[state.current];
    const ans = state.answers[state.current];
    const s   = state.status[state.current];
    const isMarked = s === STATUS.MARKED || s === STATUS.MARKED_ANSWERED;

    const opts = (q.options || []).map(opt => `
      <label class="mt-option ${ans === opt ? 'mt-option-selected' : ''}">
        <input type="radio" name="mt-opt" value="${esc(opt)}" ${ans===opt?'checked':''} ${state.submitted?'disabled':''} />
        <span>${esc(opt)}</span>
      </label>`).join('');

    qEl.innerHTML = `
      <div class="mt-q-meta">
        <span class="mt-q-num">Q${state.current + 1} / ${state.questions.length}</span>
        <span class="mt-q-subject">${esc(q.subject)}</span>
        <span class="mt-q-topic">${esc(q.topic)}</span>
        <span class="mt-q-year">${q.year}</span>
        <span class="mt-q-diff diff-${q.difficulty}">${q.difficulty}</span>
      </div>
      <div class="mt-question-text">${esc(q.question)}</div>
      <div class="mt-options">${opts}</div>
      <div class="mt-q-controls">
        <button onclick="NaraitoMockTest.prevQ()" ${state.current===0?'disabled':''}>‹ Previous</button>
        <button onclick="NaraitoMockTest.clearResponse()" class="btn-ghost">Clear Response</button>
        <button onclick="NaraitoMockTest.toggleMark()" class="btn-secondary ${isMarked?'btn-marked':''}">
          ${isMarked ? '🟣 Marked' : '🔖 Mark for Review'}
        </button>
        <button onclick="NaraitoMockTest.nextQ()" class="btn-primary" ${state.current===state.questions.length-1?'disabled':''}>Save & Next ›</button>
      </div>`;

    // Attach radio listeners
    qEl.querySelectorAll('input[type=radio]').forEach(r => {
      r.addEventListener('change', e => { if (!state.submitted) selectOption(e.target.value); });
    });
  }

  function renderPalette() {
    const el = document.getElementById('mt-palette');
    if (!el) return;
    el.innerHTML = `
      <div class="mt-palette-title">Question Palette</div>
      <div class="mt-palette-grid">${state.questions.map((_,i) => `
        <button class="mt-pal-btn ${i===state.current?'mt-pal-current':''}"
          style="background:${STATUS_COLOR[state.status[i]]}"
          onclick="NaraitoMockTest.goToQuestion(${i})">${i+1}</button>`).join('')}
      </div>
      <div class="mt-palette-legend">${Object.entries(STATUS_COLOR).map(([code, color]) => `
        <div class="mt-legend-item"><span style="background:${color}"></span>${STATUS_LABEL[code]}</div>`).join('')}
      </div>
      <button class="btn-danger mt-submit-btn" onclick="NaraitoMockTest.confirmSubmit()">
        🏁 Submit Test
      </button>`;
  }

  function updateProgress() {
    const answered = Object.values(state.status).filter(s => s === STATUS.ANSWERED || s === STATUS.MARKED_ANSWERED).length;
    const el = document.getElementById('mt-progress-text');
    if (el) el.textContent = `Answered: ${answered} / ${state.questions.length}`;
  }

  // ── Submit ───────────────────────────────────────────────────────────────────
  function confirmSubmit() {
    const answered = Object.values(state.status).filter(s => s === STATUS.ANSWERED || s === STATUS.MARKED_ANSWERED).length;
    const unanswered = state.questions.length - answered;
    const msg = unanswered > 0
      ? `⚠️  You have ${unanswered} unanswered question(s).\n\nAre you sure you want to submit?`
      : `You have answered all ${answered} questions. Submit now?`;
    if (confirm(msg)) submitTest(false);
  }

  function submitTest(auto) {
    if (state.submitted) return;
    state.submitted = true;
    clearInterval(timerInterval);

    let correct = 0, wrong = 0, skipped = 0, marks = 0;
    state.questions.forEach((q, i) => {
      const chosen = state.answers[i];
      if (!chosen) { skipped++; return; }
      if (chosen === q.answer) { correct++; marks += MARKS_PLUS; }
      else { wrong++; marks -= MARKS_NEG; }
    });

    const timeTaken = TOTAL_TIME - state.timeLeft;
    showResults({ correct, wrong, skipped, marks, timeTaken, auto });
  }

  function showResults({ correct, wrong, skipped, marks, timeTaken, auto }) {
    const root = document.getElementById('mt-root');
    if (!root) return;

    const total   = state.questions.length;
    const maxMark = total * MARKS_PLUS;
    const pct     = Math.round(100 * marks / maxMark);
    const grade   = pct >= 90?'S':pct>=75?'A':pct>=60?'B':pct>=45?'C':pct>=30?'D':'F';
    const h = Math.floor(timeTaken/3600), m = Math.floor((timeTaken%3600)/60), s = timeTaken%60;

    root.innerHTML = `
      <div class="mt-result">
        <div class="mt-result-header">
          <h2>📊 Test Results</h2>
          ${auto ? '<p class="mt-auto-note">⏰ Auto-submitted — time expired</p>' : ''}
          <p class="mt-tagline">Naraito GATE OS — Built by Naraito</p>
        </div>
        <div class="mt-result-grade grade-${grade.toLowerCase()}">${grade}</div>
        <div class="mt-result-stats">
          <div class="mt-stat-box"><div class="mt-stat-val">${marks.toFixed(0)}</div><div class="mt-stat-lbl">Score / ${maxMark}</div></div>
          <div class="mt-stat-box"><div class="mt-stat-val">${correct}</div><div class="mt-stat-lbl">Correct (+${MARKS_PLUS})</div></div>
          <div class="mt-stat-box wrong-box"><div class="mt-stat-val">${wrong}</div><div class="mt-stat-lbl">Wrong (−${MARKS_NEG})</div></div>
          <div class="mt-stat-box"><div class="mt-stat-val">${skipped}</div><div class="mt-stat-lbl">Skipped (0)</div></div>
          <div class="mt-stat-box"><div class="mt-stat-val">${pct}%</div><div class="mt-stat-lbl">Percentage</div></div>
          <div class="mt-stat-box"><div class="mt-stat-val">${pad(h)}:${pad(m)}:${pad(s)}</div><div class="mt-stat-lbl">Time Taken</div></div>
        </div>
        <div class="mt-review-section">
          <h3>Question Review</h3>
          ${state.questions.map((q,i) => buildReviewCard(q,i)).join('')}
        </div>
      </div>`;
  }

  function buildReviewCard(q, i) {
    const chosen  = state.answers[i];
    const correct = chosen === q.answer;
    const cls     = !chosen ? 'rev-skip' : correct ? 'rev-correct' : 'rev-wrong';
    const icon    = !chosen ? '⬜' : correct ? '✅' : '❌';
    return `
      <div class="mt-review-card ${cls}">
        <div class="mt-rev-header">
          <span>${icon} Q${i+1}</span>
          <span>${esc(q.subject)} → ${esc(q.topic)}</span>
          <span class="mt-rev-year">${q.year}</span>
        </div>
        <div class="mt-rev-question">${esc(q.question)}</div>
        ${chosen ? `<p class="mt-rev-your-ans">Your answer: <strong>${esc(chosen)}</strong></p>` : '<p class="mt-rev-your-ans">Not answered</p>'}
        <p class="mt-rev-correct-ans">Correct answer: <strong>${esc(q.answer)}</strong></p>
        <p class="mt-rev-explanation">${esc(q.explanation||'')}</p>
      </div>`;
  }

  // ── Init ─────────────────────────────────────────────────────────────────────
  async function init(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `<div id="mt-root" class="mt-root"><div class="mt-loading">⚙️ Loading test… Please wait.</div></div>`;

    await loadQuestions();

    if (!state.questions.length) {
      document.getElementById('mt-root').innerHTML = '<p class="mt-error">⚠️ Could not load questions. Please ensure questions.json is present.</p>';
      return;
    }

    document.getElementById('mt-root').innerHTML = `
      <div class="mt-topbar">
        <div class="mt-branding">
          <span class="mt-brand-name">Naraito GATE OS</span>
          <span class="mt-brand-sub">Mock Test — GATE CSE Pattern</span>
        </div>
        <div id="mt-progress-text" class="mt-progress-text">Answered: 0 / ${state.questions.length}</div>
        <div class="mt-timer-wrap">
          <span class="mt-timer-label">⏱ Time Left</span>
          <span id="mt-timer" class="mt-timer">03:00:00</span>
        </div>
      </div>
      <div class="mt-body">
        <div class="mt-main">
          <div id="mt-question-area"></div>
        </div>
        <div class="mt-sidebar">
          <div id="mt-palette"></div>
        </div>
      </div>`;

    state.current   = 0;
    state.timeLeft  = TOTAL_TIME;
    state.submitted = false;
    state.status[0] = STATUS.NOT_ANSWERED;

    renderQuestion();
    renderPalette();
    startTimer();
  }

  // ── Notification helper ───────────────────────────────────────────────────
  function showNotification(msg, type='info') {
    const n = document.createElement('div');
    n.className = `mt-notif mt-notif-${type}`;
    n.textContent = msg;
    document.body.appendChild(n);
    setTimeout(() => n.remove(), 5000);
  }

  // ── Fallback questions ────────────────────────────────────────────────────
  function getFallbackQuestions() {
    return Array.from({length: 20}, (_, i) => ({
      id: i+1, subject: ['Operating Systems','Data Structures','Algorithms','General Aptitude'][i%4],
      topic: 'Core Concepts', year: 2020, difficulty: 'medium',
      question: `Sample GATE question ${i+1}: Load questions.json to see real PYQs.`,
      options: ['Option A','Option B','Option C','Option D'],
      answer: 'Option A',
      explanation: 'This is a placeholder. Add questions.json with real PYQs.',
    }));
  }

  function esc(str) {
    if (str == null) return '';
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  return { init, goToQuestion, nextQ, prevQ, clearResponse, toggleMark, confirmSubmit };
})();
