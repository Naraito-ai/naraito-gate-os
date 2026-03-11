// ============================================================
// NARAITO GATE OS — Desktop Manager
// Built by Naraito
// ============================================================

'use strict';

// ── Desktop Apps Registry ──
const DESKTOP_APPS = [
  { id: 'pyq',        icon: '📁', label: 'PYQ Explorer',       color: 'linear-gradient(135deg,#0066ff,#0099ff)', desc: 'Browse & solve PYQs' },
  { id: 'resources',  icon: '📚', label: 'Resource Hub',       color: 'linear-gradient(135deg,#7c3aed,#a855f7)', desc: 'Videos, books & notes' },
  { id: 'mocktest',   icon: '🧪', label: 'Mock Test',          color: 'linear-gradient(135deg,#dc2626,#f97316)', desc: 'Full mock tests' },
  { id: 'progress',   icon: '📊', label: 'Progress Tracker',   color: 'linear-gradient(135deg,#059669,#10b981)', desc: 'Analytics & insights' },
  { id: 'planner',    icon: '🧠', label: 'Study Planner',      color: 'linear-gradient(135deg,#d97706,#f59e0b)', desc: 'Plan your schedule' },
  { id: 'notes',      icon: '📘', label: 'Notes Library',      color: 'linear-gradient(135deg,#0891b2,#06b6d4)', desc: 'Study notes & refs' },
  { id: 'leaderboard',icon: '🏆', label: 'Leaderboard',        color: 'linear-gradient(135deg,#b45309,#d97706)', desc: 'Top performers' },
  { id: 'achievements',icon:'🎯', label: 'Achievements',       color: 'linear-gradient(135deg,#be185d,#ec4899)', desc: 'Your badges' },
  { id: 'search',     icon: '🔍', label: 'Global Search',      color: 'linear-gradient(135deg,#1e40af,#3b82f6)', desc: 'Search everything' },
  { id: 'practice',   icon: '⚡', label: 'Quick Practice',     color: 'linear-gradient(135deg,#065f46,#10b981)', desc: 'Rapid fire mode' },
];

// ── Window State ──
let openWindows = {};
let windowZIndex = 200;
let activeWindow = null;

// ── User ──
let currentUser = null;

// ── Boot Sequence ──
const bootMessages = [
  'Loading GATE OS kernel...',
  'Mounting subject modules...',
  'Initializing question bank...',
  'Loading user session...',
  'Starting desktop environment...',
  'Welcome!'
];

window.addEventListener('DOMContentLoaded', () => {
  currentUser = requireAuth();
  if (!currentUser) return;

  // Boot animation
  let msgIdx = 0;
  const statusEl = document.getElementById('bootStatus');
  const bootInterval = setInterval(() => {
    statusEl.textContent = bootMessages[msgIdx++];
    if (msgIdx >= bootMessages.length) {
      clearInterval(bootInterval);
      setTimeout(launchDesktop, 400);
    }
  }, 280);
});

function launchDesktop() {
  document.getElementById('boot-screen').style.animation = 'fadeOut 0.5s ease forwards';
  setTimeout(() => {
    document.getElementById('boot-screen').style.display = 'none';
    document.getElementById('desktop').style.display = 'block';
    initDesktop();
  }, 500);
}

// Add fadeOut animation
const style = document.createElement('style');
style.textContent = '@keyframes fadeOut { to { opacity: 0; } }';
document.head.appendChild(style);

function initDesktop() {
  renderDesktopIcons();
  updateTaskbarUser();
  startClock();
  loadWidgetStats();
  setupContextMenu();
  setupGlobalSearch();
}

// ── Render Icons ──
function renderDesktopIcons() {
  const grid = document.getElementById('desktopGrid');
  grid.innerHTML = '';
  DESKTOP_APPS.forEach(app => {
    const icon = document.createElement('div');
    icon.className = 'desktop-icon';
    icon.setAttribute('data-app', app.id);
    icon.title = app.desc;
    icon.innerHTML = `
      <div class="icon-graphic" style="background:${app.color};box-shadow:0 8px 24px rgba(0,0,0,0.4);">
        ${app.icon}
      </div>
      <div class="icon-label">${app.label}</div>
    `;
    icon.addEventListener('dblclick', () => openApp(app.id));
    icon.addEventListener('click', () => selectIcon(icon));
    grid.appendChild(icon);
  });
}

function selectIcon(icon) {
  document.querySelectorAll('.desktop-icon').forEach(i => i.classList.remove('selected'));
  icon.classList.add('selected');
}

// ── Open Application ──
function openApp(appId) {
  // If already open, bring to front
  if (openWindows[appId]) {
    focusWindow(appId);
    const win = document.getElementById(`win-${appId}`);
    if (win && win.classList.contains('minimized')) {
      win.classList.remove('minimized');
      updateTaskbarBtn(appId, false);
    }
    return;
  }

  const app = DESKTOP_APPS.find(a => a.id === appId);
  if (!app) return;

  createWindow(appId, app);
}

// ── Create Window ──
function createWindow(appId, app) {
  const win = document.createElement('div');
  win.className = 'os-window';
  win.id = `win-${appId}`;
  win.style.zIndex = ++windowZIndex;

  // Smart positioning — stagger windows
  const openCount = Object.keys(openWindows).length;
  const offset = openCount * 30;
  const defaultSizes = getDefaultSize(appId);

  win.style.width  = defaultSizes.w + 'px';
  win.style.height = defaultSizes.h + 'px';
  win.style.left   = (Math.max(20, (window.innerWidth  - defaultSizes.w) / 2 + offset)) + 'px';
  win.style.top    = (Math.max(20, (window.innerHeight - defaultSizes.h - 56) / 2 + offset)) + 'px';

  win.innerHTML = `
    <div class="window-titlebar" onmousedown="startDrag(event, '${appId}')">
      <div class="window-title">
        <span class="window-title-icon">${app.icon}</span>
        <span>${app.label}</span>
      </div>
      <div class="window-controls">
        <button class="wc-btn wc-close" onclick="closeWindow('${appId}')" title="Close">✕</button>
        <button class="wc-btn wc-min"   onclick="minimizeWindow('${appId}')" title="Minimize">−</button>
        <button class="wc-btn wc-max"   onclick="toggleMaximize('${appId}')" title="Maximize">+</button>
      </div>
    </div>
    <div class="window-body" id="winbody-${appId}">
      <div class="loading-spinner"></div>
    </div>
    <div class="window-resize-handle" onmousedown="startResize(event, '${appId}')"></div>
  `;

  document.getElementById('windowsContainer').appendChild(win);
  win.addEventListener('mousedown', () => focusWindow(appId));

  openWindows[appId] = { app, minimized: false, maximized: false };
  addTaskbarBtn(appId, app);

  // Load app content
  setTimeout(() => loadAppContent(appId), 50);
}

function getDefaultSize(appId) {
  const sizes = {
    pyq:         { w: 900, h: 600 },
    resources:   { w: 880, h: 580 },
    mocktest:    { w: 1050, h: 640 },
    progress:    { w: 820, h: 560 },
    planner:     { w: 800, h: 560 },
    notes:       { w: 760, h: 520 },
    leaderboard: { w: 620, h: 500 },
    achievements:{ w: 680, h: 520 },
    search:      { w: 700, h: 500 },
    practice:    { w: 780, h: 560 },
  };
  return sizes[appId] || { w: 800, h: 560 };
}

// ── Window Controls ──
function closeWindow(appId) {
  const win = document.getElementById(`win-${appId}`);
  if (!win) return;
  win.style.animation = 'windowClose 0.2s ease forwards';
  setTimeout(() => {
    win.remove();
    delete openWindows[appId];
    removeTaskbarBtn(appId);
  }, 180);
}

const st2 = document.createElement('style');
st2.textContent = '@keyframes windowClose { to { opacity:0; transform:scale(0.92) translateY(10px); } }';
document.head.appendChild(st2);

function minimizeWindow(appId) {
  const win = document.getElementById(`win-${appId}`);
  if (!win) return;
  win.classList.add('minimized');
  openWindows[appId].minimized = true;
  updateTaskbarBtn(appId, true);
}

function toggleMaximize(appId) {
  const win = document.getElementById(`win-${appId}`);
  if (!win) return;
  if (openWindows[appId].maximized) {
    win.classList.remove('maximized');
    openWindows[appId].maximized = false;
    // Restore size
    const defaultSizes = getDefaultSize(appId);
    win.style.width  = defaultSizes.w + 'px';
    win.style.height = defaultSizes.h + 'px';
    win.style.left   = ((window.innerWidth - defaultSizes.w) / 2) + 'px';
    win.style.top    = ((window.innerHeight - defaultSizes.h - 56) / 2) + 'px';
  } else {
    win.classList.add('maximized');
    openWindows[appId].maximized = true;
  }
}

function focusWindow(appId) {
  const win = document.getElementById(`win-${appId}`);
  if (!win) return;
  win.style.zIndex = ++windowZIndex;
  activeWindow = appId;
  document.querySelectorAll('.taskbar-app-btn').forEach(b => b.classList.remove('active'));
  const tbBtn = document.getElementById(`tb-${appId}`);
  if (tbBtn) tbBtn.classList.add('active');
}

// ── Drag ──
let dragState = null;

function startDrag(e, appId) {
  if (e.target.classList.contains('wc-btn')) return;
  const win = document.getElementById(`win-${appId}`);
  if (!win || openWindows[appId]?.maximized) return;
  dragState = {
    appId,
    startX: e.clientX - win.offsetLeft,
    startY: e.clientY - win.offsetTop
  };
  focusWindow(appId);
  e.preventDefault();
}

document.addEventListener('mousemove', e => {
  if (!dragState) return;
  const win = document.getElementById(`win-${dragState.appId}`);
  if (!win) return;
  const x = Math.max(0, Math.min(e.clientX - dragState.startX, window.innerWidth - win.offsetWidth));
  const y = Math.max(0, Math.min(e.clientY - dragState.startY, window.innerHeight - 56 - win.offsetHeight));
  win.style.left = x + 'px';
  win.style.top  = y + 'px';
});

document.addEventListener('mouseup', () => { dragState = null; resizeState = null; });

// ── Resize ──
let resizeState = null;

function startResize(e, appId) {
  const win = document.getElementById(`win-${appId}`);
  if (!win) return;
  resizeState = { appId, startX: e.clientX, startY: e.clientY, startW: win.offsetWidth, startH: win.offsetHeight };
  e.preventDefault(); e.stopPropagation();
}

document.addEventListener('mousemove', e => {
  if (!resizeState) return;
  const win = document.getElementById(`win-${resizeState.appId}`);
  if (!win) return;
  const newW = Math.max(400, resizeState.startW + e.clientX - resizeState.startX);
  const newH = Math.max(300, resizeState.startH + e.clientY - resizeState.startY);
  win.style.width  = newW + 'px';
  win.style.height = newH + 'px';
});

// ── Taskbar ──
function addTaskbarBtn(appId, app) {
  const tbApps = document.getElementById('taskbarApps');
  const btn = document.createElement('div');
  btn.className = 'taskbar-app-btn active';
  btn.id = `tb-${appId}`;
  btn.textContent = `${app.icon} ${app.label}`;
  btn.onclick = () => {
    const win = document.getElementById(`win-${appId}`);
    if (!win) return;
    if (openWindows[appId]?.minimized) {
      win.classList.remove('minimized');
      openWindows[appId].minimized = false;
      focusWindow(appId);
    } else if (activeWindow === appId) {
      minimizeWindow(appId);
    } else {
      focusWindow(appId);
    }
  };
  tbApps.appendChild(btn);
}

function removeTaskbarBtn(appId) {
  const btn = document.getElementById(`tb-${appId}`);
  if (btn) btn.remove();
}

function updateTaskbarBtn(appId, minimized) {
  const btn = document.getElementById(`tb-${appId}`);
  if (!btn) return;
  btn.classList.toggle('active', !minimized);
}

// ── Clock ──
function startClock() {
  const el = document.getElementById('taskbarTime');
  const tick = () => {
    const now = new Date();
    el.textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };
  tick();
  setInterval(tick, 1000);
}

// ── Taskbar User ──
function updateTaskbarUser() {
  if (!currentUser) return;
  document.getElementById('taskbarAvatar').textContent  = currentUser.avatar || currentUser.name[0];
  document.getElementById('taskbarUsername').textContent = currentUser.username;
  document.getElementById('taskbarRole').textContent     = currentUser.role === 'admin' ? 'ADMIN' : 'STUDENT';
}

// ── Widget Stats ──
function loadWidgetStats() {
  if (!currentUser) return;
  const stats = getUserStats(currentUser.username);
  document.getElementById('wSolved').textContent   = stats.totalSolved;
  document.getElementById('wAccuracy').textContent = stats.totalSolved > 0
    ? Math.round((stats.correct / stats.totalSolved) * 100) + '%' : '0%';
  document.getElementById('wStreak').textContent   = stats.streak + ' days';
  document.getElementById('wTarget').textContent   = `GATE ${currentUser.gateYear || 2026}`;

  // Days remaining to GATE (approx first Sunday of Feb)
  const gateYear = currentUser.gateYear || 2026;
  const gateDate = new Date(`${gateYear}-02-01`);
  const today    = new Date();
  const diff     = Math.ceil((gateDate - today) / (1000*60*60*24));
  document.getElementById('wDays').textContent = diff > 0 ? diff + ' days' : 'Passed';
}

// ── Context Menu ──
function setupContextMenu() {
  const desktop = document.getElementById('desktop');
  const ctxMenu = document.getElementById('ctxMenu');

  desktop.addEventListener('contextmenu', e => {
    if (e.target.closest('.os-window') || e.target.closest('#taskbar')) return;
    e.preventDefault();
    ctxMenu.style.left = Math.min(e.clientX, window.innerWidth - 200) + 'px';
    ctxMenu.style.top  = Math.min(e.clientY, window.innerHeight - 200) + 'px';
    ctxMenu.classList.add('show');
  });

  document.addEventListener('click', () => ctxMenu.classList.remove('show'));
}

function ctxRefresh() {
  document.getElementById('ctxMenu').classList.remove('show');
  loadWidgetStats();
  showToast('Desktop refreshed', 'info');
}

function toggleWidget() {
  const w = document.getElementById('welcomeWidget');
  w.style.display = w.style.display === 'none' ? 'block' : 'none';
}

// ── Global Search ──
function setupGlobalSearch() {
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      openApp('search');
    }
  });
}

// ── Toast Notifications ──
function showToast(message, type = 'info', duration = 3000) {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  toast.innerHTML = `${icons[type] || 'ℹ️'} ${message}`;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

const st3 = document.createElement('style');
st3.textContent = '@keyframes toastOut { to { opacity:0; transform:translateX(20px); } }';
document.head.appendChild(st3);

// ── Load App Content ──
function loadAppContent(appId) {
  const body = document.getElementById(`winbody-${appId}`);
  if (!body) return;

  switch (appId) {
    case 'pyq':         renderPYQExplorer(body);   break;
    case 'resources':   renderResourceHub(body);   break;
    case 'mocktest':    renderMockTest(body);       break;
    case 'progress':    renderProgress(body);       break;
    case 'planner':     renderPlanner(body);        break;
    case 'notes':       renderNotes(body);          break;
    case 'leaderboard': renderLeaderboard(body);    break;
    case 'achievements':renderAchievements(body);   break;
    case 'search':      renderSearch(body);         break;
    case 'practice':    renderPractice(body);       break;
    default: body.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:40px;">App coming soon!</p>';
  }
}

// ============================================================
// PYQ EXPLORER
// ============================================================
async function renderPYQExplorer(container) {
  const subjects  = await fetchJSON('data/subjects.json');
  const questions = await fetchJSON('data/questions.json');

  let currentSubject = 'all';
  let currentDiff    = 'all';
  let currentYear    = 'all';
  let topicSearch    = '';
  let currentIdx     = 0;
  let filteredQs     = [];
  let selectedAnswer = null;
  let answered       = false;
  let sessionSolved  = 0;
  let sessionCorrect = 0;
  let streak         = 0;

  function filterQuestions() {
    const tq = topicSearch.toLowerCase().trim();
    filteredQs = questions.filter(q =>
      (currentSubject === 'all' || q.subject === currentSubject) &&
      (currentDiff    === 'all' || q.difficulty === currentDiff) &&
      (currentYear    === 'all' || String(q.year) === currentYear) &&
      (!tq || (q.topic||'').toLowerCase().includes(tq) ||
              q.question.toLowerCase().includes(tq) ||
              (q.subject||'').toLowerCase().includes(tq))
    );
    currentIdx = 0;
    selectedAnswer = null;
    answered = false;
    updateCountBadge();
    renderQuestion();
  }

  function updateCountBadge() {
    const el = document.getElementById('pyq-count');
    if (el) el.textContent = filteredQs.length
      ? `${currentIdx+1} / ${filteredQs.length}`
      : '0 results';
  }

  function renderQuestion() {
    updateCountBadge();
    const prevBtn = document.getElementById('pyq-nav-prev');
    const nextBtn = document.getElementById('pyq-nav-next');
    if (prevBtn) prevBtn.disabled = currentIdx === 0;
    if (nextBtn) nextBtn.disabled = currentIdx >= filteredQs.length - 1;

    const q = filteredQs[currentIdx];
    if (!q) {
      document.getElementById('pyq-question-area').innerHTML = `
        <div style="text-align:center;padding:60px 20px;color:var(--text-muted);">
          <div style="font-size:48px;margin-bottom:16px;">🔍</div>
          <div style="font-size:15px;">No questions match the current filters.</div>
          <div style="font-size:12px;margin-top:8px;">Try adjusting subject, year, difficulty, or topic search.</div>
        </div>`;
      return;
    }

    const letters    = ['A','B','C','D','E'];
    const diffClass  = { easy:'tag-easy', medium:'tag-medium', hard:'tag-hard' };

    document.getElementById('pyq-question-area').innerHTML = `
      <div class="question-card">
        <div class="question-meta" style="flex-wrap:wrap;gap:6px;">
          <span class="tag ${diffClass[q.difficulty]||'tag-medium'}">${q.difficulty}</span>
          <span style="font-size:12px;color:var(--text-muted);">📚 ${q.subject}</span>
          <span style="font-size:12px;color:var(--text-muted);">🏷 ${q.topic||'General'}</span>
          ${q.year ? `<span style="font-size:12px;color:var(--accent-cyan);font-family:var(--font-mono);">GATE ${q.year}</span>` : ''}
          <span style="margin-left:auto;font-size:11px;color:var(--text-muted);">
            🔥 Streak: <strong style="color:var(--accent-orange);">${streak}</strong>
            &nbsp;·&nbsp; ✅ ${sessionCorrect}/${sessionSolved}
          </span>
        </div>

        <div class="question-text" style="white-space:pre-line;">${q.question}</div>

        <div class="options-grid" id="optionsGrid">
          ${q.options.map((opt, i) => `
            <button class="option-btn" id="opt-${i}" onclick="pyqSelectOpt(${i})" ${answered?'disabled':''}>
              <span class="option-letter">${letters[i]}</span>
              <span>${opt}</span>
            </button>
          `).join('')}
        </div>

        <div class="explanation-box" id="explanationBox">
          <strong>💡 Explanation:</strong><br>${q.explanation || 'No explanation available.'}
        </div>

        <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" id="pyqSubmitBtn" onclick="pyqSubmitAnswer()">
            Submit Answer
          </button>
          <button class="btn btn-ghost btn-sm" onclick="pyqNext()">Next →</button>
          <button class="btn btn-ghost btn-sm" onclick="pyqSkip()">Skip</button>
          <button class="btn btn-ghost btn-sm" onclick="pyqShuffle()" style="margin-left:auto;">🔀 Shuffle</button>
        </div>
      </div>`;

    if (answered) highlightAnswer(q.answer);
  }

  window.pyqSelectOpt = (idx) => {
    if (answered) return;
    document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
    document.getElementById(`opt-${idx}`).classList.add('selected');
    selectedAnswer = filteredQs[currentIdx].options[idx];
  };

  window.pyqSubmitAnswer = () => {
    if (!selectedAnswer) { showToast('Please select an answer!', 'warning'); return; }
    const q = filteredQs[currentIdx];
    answered = true;
    sessionSolved++;
    const isCorrect = selectedAnswer === q.answer;
    if (isCorrect) { sessionCorrect++; streak++; } else { streak = 0; }

    highlightAnswer(q.answer);
    document.getElementById('explanationBox').classList.add('show');
    document.getElementById('pyqSubmitBtn').disabled = true;

    const stats = getUserStats(currentUser.username);
    stats.totalSolved++;
    if (isCorrect) stats.correct++; else stats.wrong++;
    if (!stats.subjectStats[q.subject]) stats.subjectStats[q.subject] = { solved:0, correct:0 };
    stats.subjectStats[q.subject].solved++;
    if (isCorrect) stats.subjectStats[q.subject].correct++;
    stats.lastActivity = new Date().toISOString().split('T')[0];
    saveUserStats(currentUser.username, stats);
    loadWidgetStats();

    showToast(isCorrect ? '🎉 Correct! Keep going!' : `❌ Wrong! Answer: ${q.answer}`, isCorrect?'success':'error');
  };

  function highlightAnswer(correctAnswer) {
    const q = filteredQs[currentIdx];
    q.options.forEach((opt, i) => {
      const btn = document.getElementById(`opt-${i}`);
      if (!btn) return;
      if (opt === correctAnswer)              btn.classList.add('correct');
      else if (opt === selectedAnswer && opt !== correctAnswer) btn.classList.add('wrong');
      btn.disabled = true;
    });
  }

  function nextQ() {
    if (currentIdx < filteredQs.length - 1) {
      currentIdx++;
      selectedAnswer = null;
      answered = false;
      renderQuestion();
    }
  }

  window.pyqNext    = nextQ;
  window.pyqSkip    = nextQ;
  window.pyqShuffle = () => {
    filteredQs = shuffleArray(filteredQs);
    currentIdx = 0;
    selectedAnswer = null;
    answered = false;
    renderQuestion();
  };
  window.pyqPrev    = () => {
    if (currentIdx > 0) { currentIdx--; selectedAnswer = null; answered = false; renderQuestion(); }
  };

  // Build year list from data
  const years = [...new Set(questions.map(q=>q.year).filter(Boolean))].sort((a,b)=>b-a);

  container.innerHTML = `
    <div class="section-header">
      <div>
        <div class="section-title">📁 PYQ Explorer</div>
        <div class="section-subtitle">GATE Previous Year Questions · Topic-wise Filter</div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <span id="pyq-count" style="font-family:var(--font-mono);font-size:13px;color:var(--text-muted);white-space:nowrap;"></span>
      </div>
    </div>

    <div class="filter-row" style="flex-wrap:wrap;gap:8px;">
      <select class="form-select" id="pyqSubjectFilter" onchange="pyqSubjectChange(this.value)">
        <option value="all">All Subjects</option>
        ${subjects.map(s=>`<option value="${s.name}">${s.icon||''} ${s.name}</option>`).join('')}
      </select>
      <select class="form-select" id="pyqYearFilter" onchange="pyqYearChange(this.value)">
        <option value="all">All Years</option>
        ${years.map(y=>`<option value="${y}">${y}</option>`).join('')}
      </select>
      <select class="form-select" id="pyqDiffFilter" onchange="pyqDiffChange(this.value)">
        <option value="all">All Difficulties</option>
        <option value="easy">Easy</option>
        <option value="medium">Medium</option>
        <option value="hard">Hard</option>
      </select>
      <div class="search-bar" style="flex:1;min-width:160px;padding:0 12px;">
        <span>🔍</span>
        <input type="text" id="pyqTopicSearch" placeholder="Search topic / keyword..."
          oninput="pyqTopicChange(this.value)"
          style="background:transparent;border:none;outline:none;color:var(--text-primary);font-size:13px;width:100%;"/>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="pyqReset()">↺ Reset</button>
    </div>

    <div id="pyq-question-area" style="margin-top:4px;"></div>

    <div style="display:flex;gap:8px;justify-content:center;margin-top:16px;">
      <button class="btn btn-ghost btn-sm" id="pyq-nav-prev" onclick="pyqPrev()">← Prev</button>
      <button class="btn btn-ghost btn-sm" id="pyq-nav-next" onclick="pyqNext()">Next →</button>
    </div>
  `;

  window.pyqSubjectChange = v => { currentSubject = v; filterQuestions(); };
  window.pyqDiffChange    = v => { currentDiff = v;    filterQuestions(); };
  window.pyqYearChange    = v => { currentYear = v;    filterQuestions(); };
  window.pyqTopicChange   = v => { topicSearch = v;    filterQuestions(); };
  window.pyqReset = () => {
    currentSubject = currentDiff = currentYear = 'all';
    topicSearch = '';
    document.getElementById('pyqSubjectFilter').value = 'all';
    document.getElementById('pyqDiffFilter').value    = 'all';
    document.getElementById('pyqYearFilter').value    = 'all';
    document.getElementById('pyqTopicSearch').value   = '';
    filterQuestions();
  };

  filterQuestions();
}

// ============================================================
// RESOURCE HUB
// ============================================================
async function renderResourceHub(container) {
  const resources = await fetchJSON('data/resources.json');
  const subjects  = await fetchJSON('data/subjects.json');

  const categories = ['All', 'YouTube Lectures', 'NPTEL Lectures', 'Textbooks', 'Topicwise PYQs', 'Practice Tests', 'Notes'];
  let currentCat = 'All';
  let currentSub = 'all';
  let searchTerm  = '';

  function getFiltered() {
    return resources.filter(r =>
      (currentCat === 'All' || r.category === currentCat) &&
      (currentSub === 'all' || r.subject === currentSub) &&
      (!searchTerm || r.title.toLowerCase().includes(searchTerm.toLowerCase()) || r.subject.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }

  function renderCards() {
    const filtered = getFiltered();
    const grid = document.getElementById('res-grid');
    if (!filtered.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-muted);">No resources found for the selected filters.</div>`;
      return;
    }
    grid.innerHTML = filtered.map(r => {
      const typeIcon = { video: '🎬', book: '📖', pyq: '📝', default: '🔗' };
      const icon = typeIcon[r.type] || typeIcon.default;
      const sub = subjects.find(s => s.name === r.subject);
      const color = sub?.color || '#00d4ff';
      return `
        <div class="card" style="cursor:pointer;" onclick="window.open('${r.url}','_blank')">
          <div style="display:flex;align-items:flex-start;gap:12px;">
            <div style="width:44px;height:44px;border-radius:10px;background:${color}18;border:1px solid ${color}40;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">
              ${icon}
            </div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:13px;font-weight:600;color:var(--text-primary);margin-bottom:4px;line-height:1.4;">${r.title}</div>
              <div style="font-size:11px;color:var(--text-secondary);">📚 ${r.subject}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-top:12px;padding-top:10px;border-top:1px solid var(--border-glow);">
            <span style="font-size:10px;padding:2px 8px;border-radius:4px;background:${color}12;color:${color};border:1px solid ${color}30;">${r.category}</span>
            ${r.rating ? `<span style="font-size:11px;color:#ffd700;">★ ${r.rating}</span>` : ''}
            ${r.duration ? `<span style="font-size:11px;color:var(--text-muted);">⏱ ${r.duration}</span>` : ''}
            ${r.count ? `<span style="font-size:11px;color:var(--text-muted);">${r.count} items</span>` : ''}
          </div>
        </div>`;
    }).join('');
  }

  container.innerHTML = `
    <div class="section-header">
      <div><div class="section-title">📚 Resource Hub</div><div class="section-subtitle">Curated GATE CSE learning resources</div></div>
    </div>

    <div class="search-bar">
      <span>🔍</span>
      <input type="text" placeholder="Search resources, topics..." id="resSearch" oninput="resDoSearch(this.value)"/>
    </div>

    <div class="filter-row">
      <select class="form-select" onchange="resSubjectFilter(this.value)">
        <option value="all">All Subjects</option>
        ${subjects.map(s => `<option value="${s.name}">${s.name}</option>`).join('')}
      </select>
    </div>

    <div class="tabs" id="resCatTabs">
      ${categories.map(c => `<button class="tab-btn ${c==='All'?'active':''}" onclick="resCatFilter('${c}',this)">${c}</button>`).join('')}
    </div>

    <div class="grid-3" id="res-grid">
      <div class="loading-spinner"></div>
    </div>
  `;

  window.resSubjectFilter = v => { currentSub = v; renderCards(); };
  window.resDoSearch = v => { searchTerm = v; renderCards(); };
  window.resCatFilter = (cat, btn) => {
    currentCat = cat;
    document.querySelectorAll('#resCatTabs .tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderCards();
  };

  renderCards();
}

// ============================================================
// GATE EXAM SIMULATOR — Full 3-Hour Exam Mode
// Built by Naraito
// ============================================================
async function renderMockTest(container) {
  const allQuestions = await fetchJSON('data/questions.json');
  const subjects     = await fetchJSON('data/subjects.json');

  // ── Exam State ──
  let examConfig    = null; // set on start
  let testQuestions = [];
  let currentQ      = 0;
  let answers       = {};   // { qIndex: optionIndex }
  let markedReview  = {};   // { qIndex: true } — marked for review
  let timerInterval = null;
  let timeLeft      = 0;    // seconds
  let examStarted   = false;
  let examSubmitted = false;

  // ── GATE Marking Scheme ──
  // 1-mark: correct +1, wrong -1/3
  // 2-mark: correct +2, wrong -2/3
  function calcScore() {
    let total = 0;
    testQuestions.forEach((q, i) => {
      const sel = answers[i];
      if (sel === undefined) return;
      const isCorrect = q.options[sel] === q.answer;
      const m = q.marks || 1;
      if (isCorrect) {
        total += m;
      } else {
        total -= (m === 2) ? (2/3) : (1/3);
      }
    });
    return Math.round(total * 100) / 100;
  }

  // ── Status Counts ──
  function getStatusCounts() {
    const total     = testQuestions.length;
    let answered    = 0, notVisited = 0, markedOnly = 0, answeredMarked = 0;
    for (let i = 0; i < total; i++) {
      const ans = answers[i] !== undefined;
      const marked = !!markedReview[i];
      if (!ans && !marked) notVisited++;
      else if (ans && !marked) answered++;
      else if (!ans && marked) markedOnly++;
      else if (ans && marked) answeredMarked++;
    }
    const notAnswered = total - answered - notVisited - markedOnly - answeredMarked;
    return { answered, notVisited, notAnswered: Math.max(0, notAnswered), markedOnly, answeredMarked };
  }

  // ── Palette button color ──
  function paletteBtnStyle(i) {
    const isCurrent = i === currentQ;
    const isAnswered = answers[i] !== undefined;
    const isMarked   = !!markedReview[i];
    const border = isCurrent ? '2px solid var(--accent-cyan)' : '1px solid var(--border-glow)';

    if (isAnswered && isMarked)  return `background:#8b5cf6;color:white;border:${border};`;
    if (isAnswered)              return `background:#059669;color:white;border:${border};`;
    if (isMarked)                return `background:#d97706;color:white;border:${border};`;
    if (i < currentQ || answers[i] === undefined && i !== currentQ)
                                 return `background:rgba(255,51,102,0.15);color:var(--accent-red);border:${border};`;
    return `background:var(--bg-card);color:var(--text-secondary);border:${border};`;
  }

  // ── Format time ──
  function formatTime(secs) {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return h > 0
      ? `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`
      : `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  }

  // ── Start Timer ──
  function startTimer() {
    timerInterval = setInterval(() => {
      if (timeLeft <= 0) { clearInterval(timerInterval); if (!examSubmitted) submitExam(true); return; }
      timeLeft--;
      const el = document.getElementById('examTimer');
      if (!el) { clearInterval(timerInterval); return; }
      el.textContent = formatTime(timeLeft);
      const cls = timeLeft < 300 ? 'danger' : timeLeft < 900 ? 'warning' : '';
      el.className = 'timer-display' + (cls ? ' ' + cls : '');
      // Flash warning
      if (timeLeft === 600) showToast('⚠️ 10 minutes remaining!', 'warning', 4000);
      if (timeLeft === 300) showToast('🔴 5 minutes remaining! Finish up!', 'error', 5000);
    }, 1000);
  }

  // ── Start Exam ──
  function startExam(cfg) {
    examConfig = cfg;
    const pool = cfg.subject === 'all'
      ? allQuestions
      : allQuestions.filter(q => q.subject === cfg.subject);

    if (pool.length === 0) {
      showToast('No questions available for selected subject!', 'error');
      return;
    }

    testQuestions = shuffleArray(pool).slice(0, Math.min(cfg.qCount, pool.length));
    currentQ      = 0;
    answers       = {};
    markedReview  = {};
    timeLeft      = cfg.duration * 60;
    examStarted   = true;
    examSubmitted = false;

    renderExamInterface();
    startTimer();
  }

  // ── Main Exam Layout ──
  function renderExamInterface() {
    container.innerHTML = `
      <style>
        .exam-layout { display:flex; gap:12px; height:calc(100% - 0px); }
        .exam-main   { flex:1; min-width:0; display:flex; flex-direction:column; gap:12px; }
        .exam-sidebar{ width:220px; flex-shrink:0; display:flex; flex-direction:column; gap:10px; }
        .exam-header { display:flex; align-items:center; justify-content:space-between; padding:10px 14px;
                       background:rgba(0,212,255,0.04); border:1px solid var(--border-glow);
                       border-radius:10px; flex-shrink:0; }
        .exam-qbody  { flex:1; overflow-y:auto; padding:4px; }
        .palette-grid{ display:grid; grid-template-columns:repeat(5,1fr); gap:4px; }
        .pal-btn     { width:100%;aspect-ratio:1;border-radius:6px;cursor:pointer;
                       font-size:11px;font-family:var(--font-mono);font-weight:700;
                       transition:all 0.15s;display:flex;align-items:center;justify-content:center; }
        .exam-legend-dot { width:12px;height:12px;border-radius:3px;flex-shrink:0; }
        .exam-nav-row { display:flex; gap:8px; align-items:center; justify-content:space-between; flex-shrink:0; }
      </style>

      <!-- Header bar -->
      <div class="exam-header">
        <div>
          <span style="font-family:var(--font-display);font-size:12px;font-weight:700;color:var(--accent-cyan);letter-spacing:1px;">
            🎯 NARAITO GATE OS — EXAM SIMULATOR
          </span>
          <span style="font-size:11px;color:var(--text-muted);margin-left:10px;">
            ${examConfig.subject === 'all' ? 'All Subjects' : examConfig.subject}
          </span>
        </div>
        <div style="display:flex;align-items:center;gap:14px;">
          <div style="text-align:center;">
            <div class="timer-display" id="examTimer" style="font-size:22px;">${formatTime(timeLeft)}</div>
            <div style="font-size:9px;color:var(--text-muted);letter-spacing:1px;">TIME REMAINING</div>
          </div>
          <button class="btn btn-danger btn-sm" onclick="examConfirmSubmit()" style="white-space:nowrap;">
            ✔ Submit Test
          </button>
        </div>
      </div>

      <!-- Body -->
      <div class="exam-layout">

        <!-- Left: Question area -->
        <div class="exam-main">
          <div class="exam-qbody" id="examQBody"></div>
          <div class="exam-nav-row">
            <button class="btn btn-ghost btn-sm" onclick="examPrev()" id="examPrevBtn">← Previous</button>
            <div style="display:flex;gap:6px;">
              <button class="btn btn-sm" id="examMarkBtn" onclick="examToggleMark()"
                style="background:rgba(217,119,6,0.15);border:1px solid rgba(217,119,6,0.4);color:#d97706;">
                🚩 Mark for Review
              </button>
              <button class="btn btn-ghost btn-sm" onclick="examClearResponse()">✕ Clear</button>
            </div>
            <button class="btn btn-primary btn-sm" onclick="examNext()" id="examNextBtn">
              Save & Next →
            </button>
          </div>
        </div>

        <!-- Right: Sidebar -->
        <div class="exam-sidebar">
          <!-- Question Palette -->
          <div style="background:var(--bg-card);border:1px solid var(--border-glow);border-radius:10px;padding:12px;">
            <div style="font-family:var(--font-display);font-size:10px;color:var(--accent-cyan);letter-spacing:1px;margin-bottom:8px;">
              QUESTION PALETTE
            </div>
            <div class="palette-grid" id="examPalette"></div>
          </div>

          <!-- Legend -->
          <div style="background:var(--bg-card);border:1px solid var(--border-glow);border-radius:10px;padding:12px;">
            <div style="font-family:var(--font-display);font-size:10px;color:var(--text-muted);letter-spacing:1px;margin-bottom:8px;">LEGEND</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${[
                ['#059669','Answered'],
                ['rgba(255,51,102,0.5)','Not Answered'],
                ['var(--bg-card)','Not Visited'],
                ['#d97706','Marked for Review'],
                ['#8b5cf6','Answered + Marked'],
              ].map(([bg,label]) => `
                <div style="display:flex;align-items:center;gap:8px;">
                  <div class="exam-legend-dot" style="background:${bg};border:1px solid var(--border-glow);"></div>
                  <span style="font-size:11px;color:var(--text-secondary);">${label}</span>
                </div>`).join('')}
            </div>
          </div>

          <!-- Status -->
          <div style="background:var(--bg-card);border:1px solid var(--border-glow);border-radius:10px;padding:12px;" id="examStatusBox">
          </div>
        </div>
      </div>
    `;

    renderExamQuestion();
    renderPalette();
    renderStatus();
  }

  // ── Render Question ──
  function renderExamQuestion() {
    const q = testQuestions[currentQ];
    const letters = ['A','B','C','D','E'];
    const sel = answers[currentQ];
    const isMarked = !!markedReview[currentQ];

    // Update mark button
    const markBtn = document.getElementById('examMarkBtn');
    if (markBtn) {
      markBtn.style.background   = isMarked ? 'rgba(217,119,6,0.35)' : 'rgba(217,119,6,0.15)';
      markBtn.style.borderColor  = isMarked ? '#d97706' : 'rgba(217,119,6,0.4)';
      markBtn.innerHTML = isMarked ? '🚩 Marked' : '🚩 Mark for Review';
    }

    const prevBtn = document.getElementById('examPrevBtn');
    const nextBtn = document.getElementById('examNextBtn');
    if (prevBtn) prevBtn.disabled = currentQ === 0;
    if (nextBtn) nextBtn.textContent = currentQ === testQuestions.length - 1 ? '✔ Save & Finish' : 'Save & Next →';

    document.getElementById('examQBody').innerHTML = `
      <div class="question-card" style="margin-bottom:0;">
        <!-- Q meta row -->
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
          <span style="font-family:var(--font-display);font-size:12px;color:var(--text-muted);">
            Q.${currentQ + 1} of ${testQuestions.length}
          </span>
          <span class="tag ${q.difficulty==='easy'?'tag-easy':q.difficulty==='hard'?'tag-hard':'tag-medium'}">${q.difficulty}</span>
          <span style="font-size:11px;padding:2px 8px;background:rgba(0,212,255,0.08);border:1px solid rgba(0,212,255,0.2);border-radius:4px;color:var(--accent-cyan);">
            ${q.marks || 1} Mark${(q.marks||1)>1?'s':''}
          </span>
          ${q.year ? `<span style="font-size:11px;color:var(--text-muted);">GATE ${q.year}</span>` : ''}
        </div>

        <!-- Subject/Topic -->
        <div style="font-size:11px;color:var(--text-secondary);margin-bottom:14px;">
          📚 <strong>${q.subject}</strong> &nbsp;·&nbsp; 🏷 ${q.topic}
        </div>

        <!-- Question Text -->
        <div class="question-text" style="font-size:15px;margin-bottom:20px;">${q.question}</div>

        <!-- Options -->
        <div class="options-grid">
          ${q.options.map((opt, i) => `
            <button class="option-btn ${sel === i ? 'selected' : ''}"
              id="examOpt-${i}"
              onclick="examSelectOpt(${i})"
              style="${sel === i ? 'border-color:var(--accent-cyan);background:rgba(0,212,255,0.12);' : ''}">
              <span class="option-letter" style="${sel === i ? 'background:var(--accent-cyan);color:var(--bg-deep);' : ''}">${letters[i]}</span>
              <span>${opt}</span>
            </button>
          `).join('')}
        </div>

        <!-- Negative marking note -->
        <div style="margin-top:12px;padding:8px 12px;background:rgba(255,170,0,0.06);border:1px solid rgba(255,170,0,0.2);border-radius:6px;font-size:11px;color:#ffaa00;">
          ⚠️ Negative marking: ${(q.marks||1) === 2 ? '+2 correct / −0.67 wrong' : '+1 correct / −0.33 wrong'}
        </div>
      </div>
    `;
  }

  // ── Render Palette ──
  function renderPalette() {
    const palette = document.getElementById('examPalette');
    if (!palette) return;
    palette.innerHTML = testQuestions.map((_, i) => `
      <button class="pal-btn" id="palBtn-${i}" onclick="examGotoQ(${i})"
        style="${paletteBtnStyle(i)}">${i + 1}</button>
    `).join('');
  }

  function updatePaletteBtn(i) {
    const btn = document.getElementById(`palBtn-${i}`);
    if (btn) btn.style.cssText += paletteBtnStyle(i);
  }

  // ── Render Status ──
  function renderStatus() {
    const el = document.getElementById('examStatusBox');
    if (!el) return;
    const c = getStatusCounts();
    el.innerHTML = `
      <div style="font-family:var(--font-display);font-size:10px;color:var(--text-muted);letter-spacing:1px;margin-bottom:8px;">STATUS</div>
      ${[
        [c.answered,       '#059669', 'Answered'],
        [c.notAnswered,    'rgba(255,51,102,0.7)', 'Not Answered'],
        [c.notVisited,     'var(--text-muted)', 'Not Visited'],
        [c.markedOnly,     '#d97706', 'Marked Only'],
        [c.answeredMarked, '#8b5cf6', 'Ans. + Marked'],
      ].map(([n, color, label]) => `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
          <span style="font-size:11px;color:var(--text-secondary);">${label}</span>
          <span style="font-family:var(--font-mono);font-size:13px;font-weight:700;color:${color};">${n}</span>
        </div>
      `).join('')}
      <div style="height:1px;background:var(--border-glow);margin:8px 0;"></div>
      <div style="display:flex;justify-content:space-between;">
        <span style="font-size:11px;color:var(--text-secondary);">Total</span>
        <span style="font-family:var(--font-mono);font-size:13px;font-weight:700;color:var(--accent-cyan);">${testQuestions.length}</span>
      </div>
    `;
  }

  // ── Navigation ──
  window.examSelectOpt = (optIdx) => {
    answers[currentQ] = optIdx;
    renderExamQuestion();
    updatePaletteBtn(currentQ);
    renderStatus();
  };

  window.examPrev = () => {
    if (currentQ > 0) { currentQ--; renderExamQuestion(); renderPalette(); renderStatus(); }
  };

  window.examNext = () => {
    if (currentQ < testQuestions.length - 1) {
      currentQ++;
      renderExamQuestion();
      renderPalette();
      renderStatus();
    } else {
      examConfirmSubmit();
    }
  };

  window.examGotoQ = (i) => {
    currentQ = i;
    renderExamQuestion();
    renderPalette();
    renderStatus();
  };

  window.examToggleMark = () => {
    if (markedReview[currentQ]) delete markedReview[currentQ];
    else markedReview[currentQ] = true;
    renderExamQuestion();
    updatePaletteBtn(currentQ);
    renderStatus();
  };

  window.examClearResponse = () => {
    delete answers[currentQ];
    renderExamQuestion();
    updatePaletteBtn(currentQ);
    renderStatus();
  };

  // ── Confirm Submit Dialog ──
  window.examConfirmSubmit = () => {
    const counts = getStatusCounts();
    const unanswered = counts.notAnswered + counts.notVisited + counts.markedOnly;
    const projectedScore = calcScore();

    // Inline confirm modal
    const overlay = document.createElement('div');
    overlay.id = 'examConfirmOverlay';
    overlay.style.cssText = `
      position:fixed;inset:0;z-index:9998;
      background:rgba(0,0,0,0.7);backdrop-filter:blur(6px);
      display:flex;align-items:center;justify-content:center;`;

    overlay.innerHTML = `
      <div style="background:rgba(8,16,32,0.97);border:1px solid var(--border-glow);
                  border-radius:20px;padding:32px;max-width:420px;width:90%;
                  box-shadow:0 0 60px rgba(0,212,255,0.15);">
        <div style="text-align:center;margin-bottom:20px;">
          <div style="font-size:40px;margin-bottom:12px;">⚠️</div>
          <div style="font-family:var(--font-display);font-size:16px;font-weight:700;color:var(--accent-cyan);letter-spacing:1px;">
            SUBMIT EXAM?
          </div>
          <div style="font-size:13px;color:var(--text-secondary);margin-top:6px;">This action cannot be undone.</div>
        </div>
        <div style="padding:14px;background:rgba(0,212,255,0.04);border:1px solid var(--border-glow);border-radius:10px;margin-bottom:20px;">
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
            <span style="font-size:13px;color:var(--text-secondary);">Answered</span>
            <span style="font-size:13px;font-weight:700;color:var(--accent-green);">${counts.answered}</span>
          </div>
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
            <span style="font-size:13px;color:var(--text-secondary);">Unanswered</span>
            <span style="font-size:13px;font-weight:700;color:var(--accent-red);">${unanswered}</span>
          </div>
          <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
            <span style="font-size:13px;color:var(--text-secondary);">Marked for Review</span>
            <span style="font-size:13px;font-weight:700;color:#d97706;">${counts.markedOnly + counts.answeredMarked}</span>
          </div>
          <div style="height:1px;background:var(--border-glow);margin:8px 0;"></div>
          <div style="display:flex;justify-content:space-between;">
            <span style="font-size:13px;color:var(--text-secondary);">Projected Score</span>
            <span style="font-size:14px;font-weight:700;color:var(--accent-cyan);font-family:var(--font-mono);">${projectedScore}</span>
          </div>
        </div>
        <div style="display:flex;gap:10px;">
          <button class="btn btn-ghost" style="flex:1;" onclick="document.getElementById('examConfirmOverlay').remove()">
            Cancel
          </button>
          <button class="btn btn-danger" style="flex:1;" onclick="document.getElementById('examConfirmOverlay').remove();submitExam(false);">
            ✔ Submit Now
          </button>
        </div>
      </div>`;

    document.body.appendChild(overlay);
  };

  // ── Submit & Results ──
  function submitExam(autoSubmit = false) {
    clearInterval(timerInterval);
    examSubmitted = true;

    // Remove any lingering overlay
    document.getElementById('examConfirmOverlay')?.remove();

    // Compute result details
    const letters = ['A','B','C','D','E'];
    let correct = 0, wrong = 0, skipped = 0;
    let rawScore = 0;

    const details = testQuestions.map((q, i) => {
      const selIdx = answers[i];
      const selected = selIdx !== undefined ? q.options[selIdx] : null;
      const isCorrect = selected === q.answer;
      const marks = q.marks || 1;

      if (selected === null) {
        skipped++;
      } else if (isCorrect) {
        correct++;
        rawScore += marks;
      } else {
        wrong++;
        rawScore -= marks === 2 ? (2/3) : (1/3);
      }
      return { q, selIdx, selected, isCorrect, marks };
    });

    const finalScore = Math.round(rawScore * 100) / 100;
    const maxScore   = testQuestions.reduce((a, q) => a + (q.marks || 1), 0);
    const pct        = Math.round(Math.max(0, finalScore) / maxScore * 100);
    const grade      = pct >= 85 ? 'A+' : pct >= 70 ? 'A' : pct >= 55 ? 'B' : pct >= 40 ? 'C' : 'F';
    const gradeColor = pct >= 70 ? 'var(--accent-green)' : pct >= 40 ? '#ffaa00' : 'var(--accent-red)';
    const emoji      = pct >= 85 ? '🏆' : pct >= 70 ? '🥇' : pct >= 55 ? '🎉' : pct >= 40 ? '📚' : '💪';

    // Save to stats
    const stats = getUserStats(currentUser.username);
    stats.testHistory.push({
      date: new Date().toISOString(),
      score: finalScore,
      total: maxScore,
      pct,
      correct,
      wrong,
      skipped,
      duration: examConfig.duration
    });
    stats.totalSolved += testQuestions.length;
    stats.correct     += correct;
    stats.wrong       += wrong;
    saveUserStats(currentUser.username, stats);
    loadWidgetStats();

    // ── Result Screen ──
    container.innerHTML = `
      <div style="max-width:700px;margin:0 auto;">

        ${autoSubmit ? `
          <div style="padding:10px 16px;background:rgba(255,51,102,0.1);border:1px solid rgba(255,51,102,0.3);border-radius:8px;text-align:center;margin-bottom:16px;font-size:13px;color:var(--accent-red);">
            ⏰ Time's up! Exam auto-submitted.
          </div>` : ''}

        <!-- Score card -->
        <div style="background:var(--bg-card);border:1px solid var(--border-glow);border-radius:20px;padding:32px;text-align:center;margin-bottom:16px;position:relative;overflow:hidden;">
          <div style="position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(0,212,255,0.04),transparent);pointer-events:none;"></div>
          <div style="font-size:56px;margin-bottom:12px;">${emoji}</div>
          <div style="font-family:var(--font-display);font-size:13px;letter-spacing:2px;color:var(--text-muted);margin-bottom:8px;">EXAM COMPLETE · BUILT BY NARAITO</div>
          <div style="font-family:var(--font-display);font-size:52px;font-weight:900;color:${gradeColor};text-shadow:0 0 30px ${gradeColor}50;line-height:1;margin:12px 0;">
            ${finalScore < 0 ? finalScore.toFixed(2) : '+' + finalScore.toFixed(2)}
          </div>
          <div style="font-size:14px;color:var(--text-secondary);margin-bottom:4px;">out of ${maxScore} marks</div>
          <div style="font-size:22px;font-weight:700;color:${gradeColor};margin-top:8px;">Grade ${grade} · ${pct}%</div>
        </div>

        <!-- Breakdown grid -->
        <div class="grid-4" style="margin-bottom:16px;">
          <div class="stat-card" style="padding:14px;">
            <div class="stat-value" style="font-size:24px;color:var(--accent-green);">${correct}</div>
            <div class="stat-label">Correct</div>
          </div>
          <div class="stat-card" style="padding:14px;">
            <div class="stat-value" style="font-size:24px;color:var(--accent-red);">${wrong}</div>
            <div class="stat-label">Wrong</div>
          </div>
          <div class="stat-card" style="padding:14px;">
            <div class="stat-value" style="font-size:24px;color:var(--text-muted);">${skipped}</div>
            <div class="stat-label">Skipped</div>
          </div>
          <div class="stat-card" style="padding:14px;">
            <div class="stat-value" style="font-size:24px;color:var(--accent-cyan);">${Math.round(correct/testQuestions.length*100)}%</div>
            <div class="stat-label">Accuracy</div>
          </div>
        </div>

        <!-- Marking breakdown -->
        <div style="padding:14px 16px;background:rgba(0,212,255,0.04);border:1px solid var(--border-glow);border-radius:10px;margin-bottom:16px;font-size:13px;">
          <div style="font-family:var(--font-display);font-size:11px;color:var(--accent-cyan);letter-spacing:1px;margin-bottom:10px;">GATE MARKING SCHEME APPLIED</div>
          <div style="display:flex;gap:20px;flex-wrap:wrap;">
            <span style="color:var(--accent-green);">✔ Correct: +${correct} × (1 or 2) = +${details.filter(d=>d.isCorrect).reduce((a,d)=>a+d.marks,0)}</span>
            <span style="color:var(--accent-red);">✕ Wrong: −${wrong} × (1/3 or 2/3) = −${(wrong > 0 ? Math.abs(rawScore - details.filter(d=>d.isCorrect).reduce((a,d)=>a+d.marks,0)).toFixed(2) : 0)}</span>
            <span style="color:var(--text-muted);">◯ Skipped: ±0</span>
          </div>
        </div>

        <!-- Action buttons -->
        <div style="display:flex;gap:10px;margin-bottom:20px;flex-wrap:wrap;">
          <button class="btn btn-primary" onclick="examShowReview()" style="flex:1;">
            📝 Review All Answers
          </button>
          <button class="btn btn-ghost" onclick="examStartNew()" style="flex:1;">
            🔄 New Exam
          </button>
          <button class="btn btn-ghost" onclick="openApp('progress')" style="flex:1;">
            📊 View Progress
          </button>
        </div>

        <!-- Review section (hidden initially) -->
        <div id="examReviewSection" style="display:none;"></div>
      </div>
    `;

    window.examShowReview = () => {
      const sec = document.getElementById('examReviewSection');
      sec.style.display = 'block';
      sec.innerHTML = `
        <div style="font-family:var(--font-display);font-size:13px;font-weight:700;color:var(--accent-cyan);margin-bottom:14px;letter-spacing:1px;">
          📝 ANSWER REVIEW
        </div>
        ${details.map((d, i) => `
          <div style="padding:14px;margin-bottom:10px;border-radius:10px;
               border:1px solid ${d.selected===null?'var(--border-glow)':d.isCorrect?'rgba(0,255,136,0.3)':'rgba(255,51,102,0.3)'};
               background:${d.selected===null?'var(--bg-card)':d.isCorrect?'rgba(0,255,136,0.04)':'rgba(255,51,102,0.04)'};">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
              <span style="font-family:var(--font-mono);font-size:12px;color:var(--text-muted);">Q.${i+1}</span>
              <span class="tag ${d.q.difficulty==='easy'?'tag-easy':d.q.difficulty==='hard'?'tag-hard':'tag-medium'}">${d.q.difficulty}</span>
              <span style="font-size:11px;padding:1px 7px;border-radius:4px;background:rgba(0,212,255,0.08);color:var(--accent-cyan);">${d.marks}M</span>
              <span style="font-size:11px;color:var(--text-secondary);">${d.q.subject}</span>
              <span style="margin-left:auto;font-weight:700;font-size:13px;color:${d.selected===null?'var(--text-muted)':d.isCorrect?'var(--accent-green)':'var(--accent-red)'};">
                ${d.selected===null ? '—' : d.isCorrect ? `+${d.marks}` : d.marks===2 ? '−0.67' : '−0.33'}
              </span>
            </div>
            <div style="font-size:13px;margin-bottom:8px;line-height:1.5;">${d.q.question}</div>
            <div style="font-size:12px;display:flex;gap:16px;flex-wrap:wrap;">
              ${d.selected !== null ? `
                <span>Your answer: <strong style="color:${d.isCorrect?'var(--accent-green)':'var(--accent-red)'};">
                  ${letters[d.selIdx]}. ${d.selected}
                </strong></span>` : '<span style="color:var(--text-muted);">Not answered</span>'}
              ${!d.isCorrect ? `
                <span>Correct: <strong style="color:var(--accent-green);">
                  ${letters[d.q.options.indexOf(d.q.answer)]}. ${d.q.answer}
                </strong></span>` : ''}
            </div>
            ${d.q.explanation ? `
              <div style="margin-top:8px;padding:8px 10px;background:rgba(0,102,255,0.06);border-left:2px solid var(--accent-blue);border-radius:0 6px 6px 0;font-size:12px;color:var(--text-secondary);line-height:1.5;">
                💡 ${d.q.explanation}
              </div>` : ''}
          </div>
        `).join('')}
      `;
      sec.scrollIntoView({ behavior: 'smooth' });
    };

    window.examStartNew = renderMockSetup;
  }
  window.mockSubmitTest = () => examConfirmSubmit();

  // ── Setup Screen ──
  function renderMockSetup() {
    // Reset state
    examStarted = examSubmitted = false;
    clearInterval(timerInterval);

    const totalQ  = allQuestions.length;
    const subjects1M = allQuestions.filter(q => (q.marks||1) === 1).length;
    const subjects2M = allQuestions.filter(q => q.marks === 2).length;

    container.innerHTML = `
      <style>
        .setup-mode-card { flex:1;padding:16px;background:var(--bg-card);border:1px solid var(--border-glow);
          border-radius:12px;cursor:pointer;transition:all 0.2s;text-align:center; }
        .setup-mode-card:hover,.setup-mode-card.selected {
          border-color:var(--accent-cyan);background:rgba(0,212,255,0.08); }
        .setup-mode-card .mode-icon { font-size:28px;margin-bottom:8px; }
        .setup-mode-card .mode-name { font-family:var(--font-display);font-size:13px;
          font-weight:700;color:var(--accent-cyan);letter-spacing:1px;margin-bottom:4px; }
        .setup-mode-card .mode-desc { font-size:11px;color:var(--text-secondary); }
      </style>

      <div style="max-width:640px;margin:0 auto;">
        <!-- Branding header -->
        <div style="text-align:center;margin-bottom:24px;">
          <div style="font-family:var(--font-display);font-size:18px;font-weight:900;color:var(--accent-cyan);letter-spacing:2px;text-shadow:0 0 20px rgba(0,212,255,0.4);">
            🎯 GATE EXAM SIMULATOR
          </div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:4px;letter-spacing:1px;">
            NARAITO GATE OS · Real GATE Experience
          </div>
          <div style="font-size:12px;color:var(--text-secondary);margin-top:6px;">
            Question Bank: <strong style="color:var(--accent-cyan);">${totalQ}</strong> PYQs loaded
            &nbsp;·&nbsp; 1M: ${subjects1M} &nbsp;·&nbsp; 2M: ${subjects2M}
          </div>
        </div>

        <!-- Exam Modes -->
        <div style="font-family:var(--font-display);font-size:11px;color:var(--text-muted);letter-spacing:1px;margin-bottom:8px;">SELECT MODE</div>
        <div style="display:flex;gap:10px;margin-bottom:20px;" id="modeCards">
          <div class="setup-mode-card selected" id="modeCard-full" onclick="selectMode('full')">
            <div class="mode-icon">🎓</div>
            <div class="mode-name">FULL EXAM</div>
            <div class="mode-desc">65 Q · 3 Hours<br>Real GATE experience</div>
          </div>
          <div class="setup-mode-card" id="modeCard-mini" onclick="selectMode('mini')">
            <div class="mode-icon">⚡</div>
            <div class="mode-name">MINI TEST</div>
            <div class="mode-desc">20 Q · 45 Minutes<br>Quick practice</div>
          </div>
          <div class="setup-mode-card" id="modeCard-custom" onclick="selectMode('custom')">
            <div class="mode-icon">🔧</div>
            <div class="mode-name">CUSTOM</div>
            <div class="mode-desc">Set your own Q count<br>and duration</div>
          </div>
        </div>

        <!-- Subject Filter -->
        <div class="form-group" style="margin-bottom:16px;">
          <label class="form-label">SUBJECT</label>
          <select class="form-select" id="mockSubjectSelect" style="width:100%;padding:12px 16px;font-size:14px;">
            <option value="all">All Subjects (Mixed — Recommended)</option>
            ${subjects.map(s => `<option value="${s.name}">${s.icon} ${s.name}</option>`).join('')}
          </select>
        </div>

        <!-- Custom config (hidden initially) -->
        <div id="customConfig" style="display:none;margin-bottom:16px;">
          <div class="grid-2" style="gap:12px;">
            <div class="form-group">
              <label class="form-label">NUMBER OF QUESTIONS</label>
              <input type="number" class="form-input" id="customQCount" value="30" min="5" max="${Math.min(totalQ, 100)}" />
            </div>
            <div class="form-group">
              <label class="form-label">DURATION (minutes)</label>
              <input type="number" class="form-input" id="customDuration" value="60" min="10" max="180" />
            </div>
          </div>
        </div>

        <!-- Stat preview -->
        <div class="grid-3" style="margin-bottom:20px;" id="modeStats">
          <div class="stat-card" style="padding:12px;">
            <div class="stat-value" id="statQ" style="font-size:28px;">65</div>
            <div class="stat-label">Questions</div>
          </div>
          <div class="stat-card" style="padding:12px;">
            <div class="stat-value" id="statDur" style="font-size:28px;">180</div>
            <div class="stat-label">Minutes</div>
          </div>
          <div class="stat-card" style="padding:12px;">
            <div class="stat-value" id="statMark" style="font-size:28px;">100</div>
            <div class="stat-label">Max Marks</div>
          </div>
        </div>

        <!-- Instructions -->
        <div style="padding:16px;background:rgba(0,212,255,0.04);border:1px solid var(--border-glow);border-radius:12px;margin-bottom:20px;">
          <div style="font-family:var(--font-display);font-size:11px;color:var(--accent-cyan);letter-spacing:1px;margin-bottom:10px;">📋 INSTRUCTIONS</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:12px;color:var(--text-secondary);">
            <div>✅ 1-mark Q: +1 correct, −⅓ wrong</div>
            <div>✅ 2-mark Q: +2 correct, −⅔ wrong</div>
            <div>⭕ Unanswered questions: no penalty</div>
            <div>🚩 Mark questions for review</div>
            <div>🔀 Navigate freely between questions</div>
            <div>⏰ Auto-submit when time expires</div>
          </div>
        </div>

        <!-- Start button -->
        <button class="btn btn-primary" style="width:100%;font-size:16px;padding:18px;letter-spacing:2px;" onclick="startFromSetup()">
          🚀 START EXAM
        </button>
      </div>
    `;

    // Mode selection logic
    let selectedMode = 'full';
    const modeConfigs = {
      full:   { qCount: 65,  duration: 180 },
      mini:   { qCount: 20,  duration: 45  },
      custom: { qCount: 30,  duration: 60  }
    };

    window.selectMode = (mode) => {
      selectedMode = mode;
      document.querySelectorAll('.setup-mode-card').forEach(c => c.classList.remove('selected'));
      document.getElementById(`modeCard-${mode}`).classList.add('selected');
      document.getElementById('customConfig').style.display = mode === 'custom' ? 'block' : 'none';
      const cfg = modeConfigs[mode];
      document.getElementById('statQ').textContent   = cfg.qCount;
      document.getElementById('statDur').textContent = cfg.duration;
      document.getElementById('statMark').textContent = mode === 'full' ? '100' : mode === 'mini' ? '~40' : '—';
    };

    window.startFromSetup = () => {
      const sub = document.getElementById('mockSubjectSelect').value;
      let qCount   = modeConfigs[selectedMode].qCount;
      let duration = modeConfigs[selectedMode].duration;

      if (selectedMode === 'custom') {
        qCount   = parseInt(document.getElementById('customQCount').value)   || 30;
        duration = parseInt(document.getElementById('customDuration').value) || 60;
        if (qCount < 5 || qCount > 200 || duration < 5 || duration > 360) {
          showToast('Invalid custom config values.', 'warning'); return;
        }
      }

      startExam({ subject: sub, qCount, duration });
    };
  }

  renderMockSetup();
}

// ============================================================
// PROGRESS TRACKER
// ============================================================
async function renderProgress(container) {
  const subjects = await fetchJSON('data/subjects.json');
  const stats    = getUserStats(currentUser.username);

  const accuracy = stats.totalSolved > 0 ? Math.round((stats.correct / stats.totalSolved) * 100) : 0;
  const testPct  = stats.testHistory.length > 0
    ? Math.round(stats.testHistory.reduce((a,t) => a+t.pct, 0) / stats.testHistory.length) : 0;

  container.innerHTML = `
    <div class="section-header">
      <div><div class="section-title">📊 Progress Tracker</div><div class="section-subtitle">Your GATE preparation analytics</div></div>
    </div>

    <div class="grid-4" style="margin-bottom:20px;">
      <div class="stat-card">
        <div class="stat-value">${stats.totalSolved}</div>
        <div class="stat-label">Total Solved</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color:var(--accent-green);">${accuracy}%</div>
        <div class="stat-label">Accuracy</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color:var(--accent-orange);">${stats.streak}</div>
        <div class="stat-label">Day Streak</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color:var(--accent-purple);">${stats.testHistory.length}</div>
        <div class="stat-label">Tests Taken</div>
      </div>
    </div>

    <div class="grid-2">
      <div>
        <div style="font-family:var(--font-display);font-size:12px;color:var(--accent-cyan);letter-spacing:1px;margin-bottom:12px;">SUBJECT PROGRESS</div>
        ${subjects.map(s => {
          const ss = stats.subjectStats?.[s.name] || { solved: 0, correct: 0 };
          const pct = ss.solved > 0 ? Math.round((ss.correct / ss.solved) * 100) : 0;
          return `
            <div style="margin-bottom:12px;">
              <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
                <span style="font-size:12px;">${s.icon} ${s.name}</span>
                <span style="font-size:12px;color:var(--accent-cyan);font-family:var(--font-mono);">${ss.solved} Q · ${pct}%</span>
              </div>
              <div class="progress-bar-wrap">
                <div class="progress-bar-fill" style="width:${pct}%;background:linear-gradient(90deg,${s.color}88,${s.color});"></div>
              </div>
            </div>`;
        }).join('')}
      </div>

      <div>
        <div style="font-family:var(--font-display);font-size:12px;color:var(--accent-cyan);letter-spacing:1px;margin-bottom:12px;">TEST HISTORY</div>
        ${stats.testHistory.length === 0 ? `
          <div style="text-align:center;padding:40px;color:var(--text-muted);">
            No tests taken yet.<br>Take a mock test to see results here!
          </div>` : stats.testHistory.slice(-8).reverse().map((t, i) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;margin-bottom:6px;background:var(--bg-card);border:1px solid var(--border-glow);border-radius:8px;">
            <div>
              <div style="font-size:12px;font-weight:600;">Test ${stats.testHistory.length - i}</div>
              <div style="font-size:11px;color:var(--text-muted);">${new Date(t.date).toLocaleDateString()}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-family:var(--font-mono);font-size:15px;font-weight:700;color:${t.pct>=60?'var(--accent-green)':'var(--accent-red)'};">${t.score}/${t.total}</div>
              <div style="font-size:11px;color:var(--text-muted);">${t.pct}%</div>
            </div>
          </div>`).join('')}

        <div style="margin-top:20px;">
          <div style="font-family:var(--font-display);font-size:12px;color:var(--accent-cyan);letter-spacing:1px;margin-bottom:10px;">ACCURACY OVERVIEW</div>
          <div style="padding:16px;background:var(--bg-card);border:1px solid var(--border-glow);border-radius:10px;">
            <div style="display:flex;height:120px;align-items:flex-end;gap:8px;justify-content:center;">
              ${[stats.correct, stats.wrong, stats.totalSolved - stats.correct - stats.wrong].map((v, i) => {
                const labels = ['Correct', 'Wrong', 'Skipped'];
                const colors = ['var(--accent-green)', 'var(--accent-red)', 'var(--text-muted)'];
                const maxV = Math.max(stats.totalSolved, 1);
                const h = Math.round((v/maxV)*100);
                return `
                  <div style="display:flex;flex-direction:column;align-items:center;gap:4px;flex:1;">
                    <div style="font-size:11px;font-family:var(--font-mono);color:${colors[i]};">${v}</div>
                    <div style="width:100%;height:${Math.max(4,h)}px;background:${colors[i]};border-radius:4px 4px 0 0;opacity:0.8;"></div>
                    <div style="font-size:10px;color:var(--text-muted);">${labels[i]}</div>
                  </div>`;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ============================================================
// STUDY PLANNER
// ============================================================
async function renderPlanner(container) {
  const subjects = await fetchJSON('data/subjects.json');

  let plannerData = JSON.parse(localStorage.getItem(`gate_planner_${currentUser.username}`) || 'null');

  function savePlanner(data) {
    plannerData = data;
    localStorage.setItem(`gate_planner_${currentUser.username}`, JSON.stringify(data));
  }

  function generateSchedule(examDate, hoursPerDay, prioritySubjects) {
    const today  = new Date();
    const target = new Date(examDate);
    const days   = Math.ceil((target - today) / (1000*60*60*24));
    const schedule = [];

    if (days <= 0) return [];

    const subjectsToStudy = prioritySubjects.length > 0
      ? subjects.filter(s => prioritySubjects.includes(s.id))
      : subjects;

    const weekDays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    let subIdx = 0;

    for (let d = 0; d < Math.min(days, 90); d++) {
      const date = new Date(today);
      date.setDate(today.getDate() + d);
      const dayPlan = [];
      let hoursLeft = hoursPerDay;

      while (hoursLeft > 0 && subjectsToStudy.length > 0) {
        const sub = subjectsToStudy[subIdx % subjectsToStudy.length];
        const sessionHrs = Math.min(hoursLeft, 2);
        dayPlan.push({ subject: sub.name, icon: sub.icon, color: sub.color, hours: sessionHrs });
        hoursLeft -= sessionHrs;
        subIdx++;
      }

      schedule.push({
        date: date.toISOString().split('T')[0],
        dayName: weekDays[date.getDay()],
        dayNum: date.getDate(),
        month: date.toLocaleString('default', { month: 'short' }),
        plan: dayPlan,
        isToday: date.toDateString() === today.toDateString()
      });
    }

    return schedule;
  }

  function renderPlannerSetup() {
    const today = new Date();
    const defaultExam = `${today.getFullYear()+1}-02-01`;

    container.innerHTML = `
      <div class="section-header">
        <div><div class="section-title">🧠 Study Planner</div><div class="section-subtitle">AI-generated personalized schedule</div></div>
        ${plannerData ? `<button class="btn btn-ghost btn-sm" onclick="plannerViewSchedule()">📅 View Schedule</button>` : ''}
      </div>

      <div class="grid-2">
        <div>
          <div class="form-group">
            <label class="form-label">GATE Exam Date</label>
            <input type="date" class="form-input" id="plannerExamDate" value="${defaultExam}" />
          </div>
          <div class="form-group">
            <label class="form-label">Study Hours Per Day</label>
            <input type="range" id="plannerHours" min="2" max="12" value="6" style="width:100%;accent-color:var(--accent-cyan);" oninput="plannerHoursUpdate(this.value)"/>
            <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-muted);margin-top:4px;">
              <span>2 hrs</span>
              <span id="plannerHoursVal" style="color:var(--accent-cyan);font-family:var(--font-mono);font-weight:700;">6 hrs/day</span>
              <span>12 hrs</span>
            </div>
          </div>
        </div>
        <div>
          <div class="form-group">
            <label class="form-label">Priority Subjects (optional)</label>
            <div style="max-height:200px;overflow-y:auto;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px;background:rgba(0,212,255,0.02);border:1px solid var(--border-glow);border-radius:8px;">
              ${subjects.map(s => `
                <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;padding:4px;">
                  <input type="checkbox" value="${s.id}" class="planner-sub-check" style="accent-color:var(--accent-cyan);" />
                  ${s.icon} ${s.name.split(' ').slice(-1)[0]}
                </label>
              `).join('')}
            </div>
          </div>
        </div>
      </div>

      <button class="btn btn-primary" style="width:100%;" onclick="plannerGenerate()">
        🗓️ GENERATE STUDY SCHEDULE
      </button>
    `;

    window.plannerHoursUpdate = v => { document.getElementById('plannerHoursVal').textContent = v + ' hrs/day'; };

    window.plannerGenerate = () => {
      const examDate = document.getElementById('plannerExamDate').value;
      const hours    = parseInt(document.getElementById('plannerHours').value);
      const checked  = [...document.querySelectorAll('.planner-sub-check:checked')].map(c => c.value);

      if (!examDate) { showToast('Please select an exam date', 'warning'); return; }

      const schedule = generateSchedule(examDate, hours, checked);
      if (!schedule.length) { showToast('Exam date is in the past!', 'error'); return; }

      const data = { examDate, hours, schedule, generated: new Date().toISOString() };
      savePlanner(data);
      plannerViewSchedule();
    };

    window.plannerViewSchedule = () => {
      if (plannerData) renderScheduleView();
    };
  }

  function renderScheduleView() {
    const today = new Date().toDateString();
    const next30 = plannerData.schedule.slice(0, 30);
    const daysLeft = Math.ceil((new Date(plannerData.examDate) - new Date()) / (1000*60*60*24));

    container.innerHTML = `
      <div class="section-header">
        <div>
          <div class="section-title">🧠 Study Schedule</div>
          <div class="section-subtitle">Target: ${new Date(plannerData.examDate).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})} · ${daysLeft} days left</div>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="plannerNewSchedule()">🔄 Regenerate</button>
      </div>

      <div class="planner-week-grid" style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;">
        ${next30.slice(0,7).map(day => `
          <div class="planner-day ${day.isToday ? 'today' : ''}">
            <div class="planner-day-name">${day.dayName}</div>
            <div class="planner-day-num">${day.dayNum}</div>
            ${day.plan.map(p => `
              <div class="planner-subject-chip" style="background:${p.color}22;color:${p.color};">
                ${p.icon} ${p.subject.split(' ')[0]}
              </div>
            `).join('')}
          </div>
        `).join('')}
      </div>

      <div style="margin-top:16px;max-height:300px;overflow-y:auto;">
        ${next30.map(day => `
          <div style="display:flex;gap:12px;align-items:flex-start;padding:10px 12px;margin-bottom:4px;background:var(--bg-card);border:1px solid ${day.isToday?'var(--accent-cyan)':'var(--border-glow)'};border-radius:8px;">
            <div style="min-width:80px;font-size:12px;color:${day.isToday?'var(--accent-cyan)':'var(--text-secondary)'};">
              <div style="font-weight:600;">${day.dayName} ${day.dayNum} ${day.month}</div>
              <div style="color:var(--text-muted);">${day.plan.reduce((a,p)=>a+p.hours,0)} hrs</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${day.plan.map(p => `
                <span style="font-size:11px;padding:2px 8px;border-radius:4px;background:${p.color}18;color:${p.color};border:1px solid ${p.color}30;">
                  ${p.icon} ${p.subject} (${p.hours}h)
                </span>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;

    window.plannerNewSchedule = renderPlannerSetup;
  }

  if (plannerData) renderScheduleView();
  else renderPlannerSetup();
}

// ============================================================
// NOTES LIBRARY
// ============================================================
async function renderNotes(container) {
  const subjects = await fetchJSON('data/subjects.json');

  const noteData = subjects.map(s => ({
    subject: s,
    notes: [
      { title: `${s.name} — Quick Revision`, content: `Key formulas and concepts for GATE ${s.name}. Topics: ${s.topics.join(', ')}.`, type: 'revision' },
      { title: `${s.name} — Important Theorems`, content: `Critical theorems and lemmas tested in GATE. Focus on application-based questions.`, type: 'theory' },
      { title: `${s.name} — PYQ Patterns`, content: `Analysis of GATE 2018–2024 question patterns. Most asked: ${s.topics.slice(0,3).join(', ')}.`, type: 'pyq' },
    ]
  }));

  const typeColors = { revision: 'var(--accent-cyan)', theory: 'var(--accent-purple)', pyq: 'var(--accent-orange)' };
  let currentSubIdx = 0;

  function render() {
    const sub = noteData[currentSubIdx];
    container.innerHTML = `
      <div class="section-header">
        <div><div class="section-title">📘 Notes Library</div><div class="section-subtitle">Concise study notes for all subjects</div></div>
      </div>

      <div style="display:flex;gap:12px;">
        <div style="width:180px;flex-shrink:0;">
          <div style="font-size:11px;font-family:var(--font-display);letter-spacing:1px;color:var(--text-muted);margin-bottom:8px;padding-left:8px;">SUBJECTS</div>
          ${noteData.map((nd, i) => `
            <div onclick="notesSelectSub(${i})" style="
              padding:8px 12px;border-radius:8px;cursor:pointer;margin-bottom:4px;
              background:${i===currentSubIdx?'rgba(0,212,255,0.1)':'transparent'};
              border:1px solid ${i===currentSubIdx?'rgba(0,212,255,0.4)':'transparent'};
              color:${i===currentSubIdx?'var(--accent-cyan)':'var(--text-secondary)'};
              font-size:13px;transition:all 0.2s;
            ">
              ${nd.subject.icon} ${nd.subject.name.split(' ').slice(-1)}
            </div>
          `).join('')}
        </div>

        <div style="flex:1;min-width:0;">
          <div style="font-family:var(--font-display);font-size:14px;font-weight:700;color:${sub.subject.color};margin-bottom:16px;">
            ${sub.subject.icon} ${sub.subject.name}
          </div>

          ${sub.notes.map(n => `
            <div class="note-card" style="margin-bottom:12px;">
              <div style="font-size:13px;font-weight:700;color:var(--text-primary);margin-bottom:6px;">${n.title}</div>
              <div style="font-size:12px;color:var(--text-secondary);line-height:1.6;margin-bottom:10px;">${n.content}</div>
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <span style="font-size:10px;padding:2px 8px;border-radius:4px;background:${typeColors[n.type]}18;color:${typeColors[n.type]};border:1px solid ${typeColors[n.type]}30;text-transform:uppercase;letter-spacing:0.5px;">${n.type}</span>
                <button class="btn btn-ghost btn-sm" style="font-size:11px;">📋 Copy</button>
              </div>
            </div>
          `).join('')}

          <div style="padding:14px;background:rgba(0,212,255,0.03);border:1px solid var(--border-glow);border-radius:10px;margin-top:12px;">
            <div style="font-size:12px;font-family:var(--font-display);color:var(--accent-cyan);margin-bottom:8px;">KEY TOPICS</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${sub.subject.topics.map(t => `<span style="font-size:11px;padding:3px 10px;border-radius:4px;background:rgba(255,255,255,0.04);border:1px solid var(--border-glow);color:var(--text-secondary);">${t}</span>`).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    window.notesSelectSub = i => { currentSubIdx = i; render(); };
  }

  render();
}

// ============================================================
// LEADERBOARD
// ============================================================
async function renderLeaderboard(container) {
  const users = getUsers();
  const leaderboard = users.map(u => {
    const stats = getUserStats(u.username);
    return {
      name: u.name || u.username,
      username: u.username,
      avatar: u.avatar || u.name?.[0] || 'U',
      solved: stats.totalSolved,
      accuracy: stats.totalSolved > 0 ? Math.round((stats.correct / stats.totalSolved) * 100) : 0,
      tests: stats.testHistory.length,
      score: stats.correct * 4 + stats.totalSolved * 1
    };
  }).sort((a, b) => b.score - a.score);

  const avatarColors = ['#0066ff','#7c3aed','#059669','#d97706','#dc2626','#0891b2'];

  container.innerHTML = `
    <div class="section-header">
      <div><div class="section-title">🏆 Leaderboard</div><div class="section-subtitle">Top GATE CSE performers</div></div>
      <div style="font-size:12px;color:var(--text-muted);">${leaderboard.length} students</div>
    </div>

    <div style="display:flex;gap:16px;margin-bottom:20px;">
      ${leaderboard.slice(0,3).map((u,i) => {
        const medals = ['🥇','🥈','🥉'];
        const colors = ['#ffd700','#c0c0c0','#cd7f32'];
        return `
          <div style="flex:1;text-align:center;padding:20px 12px;background:var(--bg-card);border:1px solid ${colors[i]}40;border-radius:12px;">
            <div style="font-size:24px;margin-bottom:8px;">${medals[i]}</div>
            <div style="width:40px;height:40px;border-radius:50%;background:${avatarColors[i]};display:flex;align-items:center;justify-content:center;font-weight:700;font-size:16px;color:white;margin:0 auto 8px;">${u.avatar}</div>
            <div style="font-size:12px;font-weight:700;color:${colors[i]};">${u.name}</div>
            <div style="font-family:var(--font-mono);font-size:16px;font-weight:700;color:${colors[i]};margin-top:4px;">${u.score}</div>
            <div style="font-size:10px;color:var(--text-muted);">pts</div>
          </div>`;
      }).join('')}
    </div>

    <div>
      ${leaderboard.map((u, i) => `
        <div class="leaderboard-item rank-${i<3?i+1:''}">
          <div class="rank-number">${i+1}</div>
          <div class="rank-avatar" style="background:${avatarColors[i%avatarColors.length]};">${u.avatar}</div>
          <div class="rank-name">
            <div>${u.name} ${u.username === currentUser.username ? '<span style="font-size:10px;color:var(--accent-cyan);padding:1px 6px;background:rgba(0,212,255,0.1);border-radius:4px;margin-left:4px;">YOU</span>' : ''}</div>
            <div style="font-size:11px;color:var(--text-muted);">${u.solved} solved · ${u.accuracy}% accuracy</div>
          </div>
          <div class="rank-score">${u.score} <span style="font-size:10px;color:var(--text-muted);">pts</span></div>
        </div>
      `).join('')}
    </div>

    <div style="margin-top:12px;padding:10px 14px;background:rgba(0,212,255,0.04);border:1px solid var(--border-glow);border-radius:8px;font-size:12px;color:var(--text-muted);">
      💡 Score = Correct × 4 + Total Solved × 1. Practice more to climb the leaderboard!
    </div>
  `;
}

// ============================================================
// ACHIEVEMENTS
// ============================================================
async function renderAchievements(container) {
  const stats = getUserStats(currentUser.username);

  const allAchievements = [
    { id: 'first_q',    icon: '🌟', name: 'First Steps',      desc: 'Solve your first question',              unlock: stats.totalSolved >= 1 },
    { id: 'q_10',       icon: '💫', name: 'Warming Up',       desc: 'Solve 10 questions',                    unlock: stats.totalSolved >= 10 },
    { id: 'q_50',       icon: '⚡', name: 'Electrified',      desc: 'Solve 50 questions',                    unlock: stats.totalSolved >= 50 },
    { id: 'q_100',      icon: '🎯', name: 'Century!',         desc: 'Solve 100 questions',                   unlock: stats.totalSolved >= 100 },
    { id: 'q_500',      icon: '🚀', name: 'Gate Ready',       desc: 'Solve 500 questions',                   unlock: stats.totalSolved >= 500 },
    { id: 'acc_70',     icon: '🎓', name: 'Sharp Mind',       desc: 'Achieve 70%+ accuracy',                 unlock: stats.totalSolved>0 && (stats.correct/stats.totalSolved)>=0.7 },
    { id: 'acc_90',     icon: '🏅', name: 'GATE Topper',      desc: 'Achieve 90%+ accuracy',                 unlock: stats.totalSolved>0 && (stats.correct/stats.totalSolved)>=0.9 },
    { id: 'test_1',     icon: '📝', name: 'Test Taker',       desc: 'Complete your first mock test',         unlock: stats.testHistory.length >= 1 },
    { id: 'test_5',     icon: '📊', name: 'Regular Tester',   desc: 'Complete 5 mock tests',                 unlock: stats.testHistory.length >= 5 },
    { id: 'test_10',    icon: '🏆', name: 'Mock Master',      desc: 'Complete 10 mock tests',                unlock: stats.testHistory.length >= 10 },
    { id: 'streak_3',   icon: '🔥', name: 'On Fire!',         desc: '3-day practice streak',                 unlock: stats.streak >= 3 },
    { id: 'streak_7',   icon: '⚔️', name: 'Week Warrior',     desc: '7-day practice streak',                 unlock: stats.streak >= 7 },
    { id: 'streak_30',  icon: '💎', name: 'Diamond Grinder',  desc: '30-day practice streak',                unlock: stats.streak >= 30 },
    { id: 'perfect',    icon: '✨', name: 'Perfectionist',    desc: 'Score 100% on a mock test',             unlock: stats.testHistory.some(t => t.pct === 100) },
  ];

  const unlocked = allAchievements.filter(a => a.unlock).length;

  container.innerHTML = `
    <div class="section-header">
      <div><div class="section-title">🎯 Achievements</div><div class="section-subtitle">${unlocked}/${allAchievements.length} unlocked</div></div>
    </div>

    <div style="margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
        <span style="font-size:12px;color:var(--text-secondary);">Overall Progress</span>
        <span style="font-size:12px;font-family:var(--font-mono);color:var(--accent-cyan);">${Math.round((unlocked/allAchievements.length)*100)}%</span>
      </div>
      <div class="progress-bar-wrap" style="height:8px;">
        <div class="progress-bar-fill" style="width:${Math.round((unlocked/allAchievements.length)*100)}%;"></div>
      </div>
    </div>

    <div class="achievement-grid">
      ${allAchievements.map(a => `
        <div class="achievement-item ${a.unlock ? 'unlocked' : 'locked'}">
          <div class="achievement-icon">${a.icon}</div>
          <div class="achievement-name">${a.name}</div>
          <div style="font-size:10px;color:var(--text-muted);line-height:1.3;text-align:center;">${a.desc}</div>
          ${a.unlock ? '<div style="font-size:9px;color:#ffd700;margin-top:2px;">✓ UNLOCKED</div>' : '<div style="font-size:9px;color:var(--text-muted);margin-top:2px;">🔒 LOCKED</div>'}
        </div>
      `).join('')}
    </div>
  `;
}

// ============================================================
// GLOBAL SEARCH
// ============================================================
async function renderSearch(container) {
  const subjects  = await fetchJSON('data/subjects.json');
  const resources = await fetchJSON('data/resources.json');
  const questions = await fetchJSON('data/questions.json');

  let searchTimeout = null;

  function doSearch(raw) {
    const q = raw.toLowerCase().trim();
    const out = document.getElementById('searchResults');
    if (!q) {
      out.innerHTML = `
        <div style="text-align:center;padding:40px;color:var(--text-muted);">
          <div style="font-size:40px;margin-bottom:12px;">🔍</div>
          <div>Type to search questions, resources, and subjects...</div>
          <div style="font-size:12px;margin-top:8px;">Shortcut: <kbd style="background:rgba(0,212,255,0.1);padding:2px 6px;border-radius:4px;border:1px solid rgba(0,212,255,0.3);">Ctrl+K</kbd> from anywhere</div>
        </div>`;
      return;
    }

    const qResults = questions.filter(x =>
      x.question.toLowerCase().includes(q) ||
      (x.subject||'').toLowerCase().includes(q) ||
      (x.topic||'').toLowerCase().includes(q)
    ).slice(0, 6);

    const rResults = resources.filter(x =>
      (x.title||'').toLowerCase().includes(q) ||
      (x.subject||'').toLowerCase().includes(q) ||
      (x.category||'').toLowerCase().includes(q)
    ).slice(0, 6);

    const sResults = subjects.filter(x =>
      x.name.toLowerCase().includes(q) ||
      (x.topics||[]).some(t => t.toLowerCase().includes(q))
    ).slice(0, 4);

    const total = qResults.length + rResults.length + sResults.length;
    if (!total) {
      out.innerHTML = `<div style="text-align:center;padding:40px;color:var(--text-muted);">No results found for "<strong style="color:var(--text-primary);">${raw}</strong>"</div>`;
      return;
    }

    const typeEmoji = { video:'🎬', book:'📖', pyq:'📝', test:'📋', notes:'📓', default:'🔗' };
    const hl = (str, kw) => {
      if (!kw || !str) return str||'';
      return str.replace(new RegExp(`(${kw.replace(/[.*+?^${}()|[\]\]/g,'\$&')})`, 'gi'),
        '<mark style="background:rgba(0,212,255,0.25);color:var(--accent-cyan);padding:0 2px;border-radius:2px;">$1</mark>');
    };

    out.innerHTML = `
      ${sResults.length ? `
        <div style="font-size:11px;font-family:var(--font-display);color:var(--accent-cyan);letter-spacing:1px;margin-bottom:8px;">
          SUBJECTS (${sResults.length})
        </div>
        ${sResults.map(s => `
          <div class="card" style="margin-bottom:6px;cursor:pointer;display:flex;align-items:center;gap:12px;"
               onclick="openApp('pyq');setTimeout(()=>{const el=document.getElementById('pyqSubjectFilter');if(el){el.value='${s.name}';pyqSubjectChange('${s.name}');}},300)">
            <span style="font-size:22px;">${s.icon||'📚'}</span>
            <div>
              <div style="font-size:13px;font-weight:600;">${hl(s.name, raw)}</div>
              <div style="font-size:11px;color:var(--text-muted);">${(s.topics||[]).slice(0,4).join(' · ')}</div>
            </div>
            <span style="margin-left:auto;font-size:11px;color:var(--accent-cyan);">Open →</span>
          </div>`).join('')}
      ` : ''}

      ${qResults.length ? `
        <div style="font-size:11px;font-family:var(--font-display);color:var(--accent-cyan);letter-spacing:1px;margin-top:${sResults.length?'16px':'0'};margin-bottom:8px;">
          QUESTIONS (${qResults.length})
        </div>
        ${qResults.map(q => `
          <div class="card" style="margin-bottom:6px;cursor:pointer;" onclick="openApp('pyq')">
            <div style="display:flex;gap:8px;align-items:center;margin-bottom:4px;flex-wrap:wrap;">
              <span class="tag ${q.difficulty==='easy'?'tag-easy':q.difficulty==='hard'?'tag-hard':'tag-medium'}">${q.difficulty}</span>
              <span style="font-size:11px;color:var(--text-muted);">📚 ${q.subject}</span>
              <span style="font-size:11px;color:var(--text-muted);">🏷 ${q.topic||''}</span>
              ${q.year?`<span style="font-size:11px;color:var(--accent-cyan);font-family:var(--font-mono);">GATE ${q.year}</span>`:''}
            </div>
            <div style="font-size:13px;line-height:1.4;">${hl(q.question.substring(0,110),raw)}${q.question.length>110?'…':''}</div>
          </div>`).join('')}
      ` : ''}

      ${rResults.length ? `
        <div style="font-size:11px;font-family:var(--font-display);color:var(--accent-cyan);letter-spacing:1px;margin-top:${(sResults.length||qResults.length)?'16px':'0'};margin-bottom:8px;">
          RESOURCES (${rResults.length})
        </div>
        ${rResults.map(r => `
          <div class="card" style="margin-bottom:6px;cursor:pointer;display:flex;align-items:center;gap:10px;"
               onclick="${r.url&&r.url!=='#'?`window.open('${r.url.replace(/'/g,"\'")}','_blank')`:"openApp('resources')"}">
            <span style="font-size:20px;">${typeEmoji[r.type]||typeEmoji.default}</span>
            <div style="flex:1;min-width:0;">
              <div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${hl(r.title,raw)}</div>
              <div style="font-size:11px;color:var(--text-muted);">${r.subject} · ${r.category}</div>
            </div>
            ${r.url&&r.url!=='#'?`<span style="font-size:11px;color:var(--accent-cyan);flex-shrink:0;">Open ↗</span>`:''}
          </div>`).join('')}
      ` : ''}
    `;
  }

  container.innerHTML = `
    <div class="section-header">
      <div>
        <div class="section-title">🔍 Global Search</div>
        <div class="section-subtitle">Search questions, resources, subjects · Naraito GATE OS</div>
      </div>
    </div>

    <div class="search-bar" style="margin-bottom:20px;">
      <span style="font-size:20px;">🔍</span>
      <input type="text" placeholder="Search topics, questions, resources, subjects..."
        id="globalSearchInput"
        oninput="globalDoSearch(this.value)"
        autofocus
        style="font-size:15px;"/>
    </div>

    <div id="searchResults">
      <div style="text-align:center;padding:40px;color:var(--text-muted);">
        <div style="font-size:40px;margin-bottom:12px;">🔍</div>
        <div>Type to search questions, resources, and subjects...</div>
        <div style="font-size:12px;margin-top:8px;">
          Shortcut: <kbd style="background:rgba(0,212,255,0.1);padding:2px 6px;border-radius:4px;border:1px solid rgba(0,212,255,0.3);">Ctrl+K</kbd> from anywhere
        </div>
      </div>
    </div>
  `;

  window.globalDoSearch = v => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => doSearch(v), 180);
  };

  setTimeout(() => {
    const input = document.getElementById('globalSearchInput');
    if (input) input.focus();
  }, 100);
}

// ============================================================
// QUICK PRACTICE
// ============================================================
async function renderPractice(container) {
  const subjects  = await fetchJSON('data/subjects.json');
  const questions = await fetchJSON('data/questions.json');

  let practiceQ      = null;
  let answered       = false;
  let streak         = 0;
  let sessionSolved  = 0;
  let sessionCorrect = 0;
  let currentSubjectFilter = 'all';
  let currentDiffFilter    = 'all';
  let pool = [];

  function buildPool() {
    pool = questions.filter(q =>
      (currentSubjectFilter === 'all' || q.subject === currentSubjectFilter) &&
      (currentDiffFilter    === 'all' || q.difficulty === currentDiffFilter)
    );
  }

  function loadRandom() {
    buildPool();
    if (!pool.length) {
      document.getElementById('practiceArea').innerHTML =
        '<div style="text-align:center;padding:40px;color:var(--text-muted);">No questions match the selected filters.</div>';
      return;
    }
    practiceQ = pool[Math.floor(Math.random() * pool.length)];
    answered = false;
    renderQ();
  }

  function renderQ() {
    const q = practiceQ;
    if (!q) return;
    const letters = ['A','B','C','D','E'];

    document.getElementById('practiceArea').innerHTML = `
      <div class="question-card">
        <div class="question-meta" style="flex-wrap:wrap;gap:6px;">
          <span class="tag ${q.difficulty==='easy'?'tag-easy':q.difficulty==='hard'?'tag-hard':'tag-medium'}">${q.difficulty}</span>
          <span style="font-size:12px;color:var(--text-muted);">📚 ${q.subject}</span>
          <span style="font-size:12px;color:var(--text-muted);">🏷 ${q.topic||'General'}</span>
          ${q.year?`<span style="font-size:12px;color:var(--accent-cyan);font-family:var(--font-mono);">GATE ${q.year}</span>`:''}
        </div>
        <div class="question-text" style="white-space:pre-line;">${q.question}</div>
        <div class="options-grid">
          ${q.options.map((opt,i) => `
            <button class="option-btn" id="popt-${i}"
              onclick="practiceSelect(${i},'${opt.replace(/\/g,'\\').replace(/'/g,"\'")}','${q.answer.replace(/\/g,'\\').replace(/'/g,"\'")}','${q.subject}')">
              <span class="option-letter">${letters[i]}</span><span>${opt}</span>
            </button>`).join('')}
        </div>
        <div class="explanation-box" id="practiceExp">
          <strong>💡 Explanation:</strong><br>${q.explanation||'No explanation available.'}
        </div>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" onclick="practiceNext()">⚡ Next Question</button>
          <button class="btn btn-ghost btn-sm" onclick="practiceSkip()">Skip →</button>
        </div>
      </div>`;
  }

  function selectAnswer(optIdx, selected, correct, subject) {
    if (answered) return;
    answered = true;
    sessionSolved++;
    const isCorrect = selected === correct;
    if (isCorrect) { sessionCorrect++; streak++; } else { streak = 0; }

    document.querySelectorAll('.option-btn').forEach((btn, i) => {
      if (practiceQ.options[i] === correct) btn.classList.add('correct');
      else if (i === optIdx && !isCorrect) btn.classList.add('wrong');
      btn.disabled = true;
    });
    document.getElementById('practiceExp').classList.add('show');

    const stats = getUserStats(currentUser.username);
    stats.totalSolved++;
    if (isCorrect) stats.correct++; else stats.wrong++;
    if (!stats.subjectStats[subject]) stats.subjectStats[subject] = { solved:0, correct:0 };
    stats.subjectStats[subject].solved++;
    if (isCorrect) stats.subjectStats[subject].correct++;
    stats.lastActivity = new Date().toISOString().split('T')[0];
    saveUserStats(currentUser.username, stats);
    loadWidgetStats();

    document.getElementById('practiceSessionSolved').textContent  = sessionSolved;
    document.getElementById('practiceSessionCorrect').textContent = sessionSolved > 0 ? Math.round(sessionCorrect/sessionSolved*100)+'%' : '0%';
    document.getElementById('practiceStreak').textContent = streak;

    showToast(isCorrect ? '🎉 Correct! Keep going!' : `❌ Wrong. Correct: ${correct}`, isCorrect?'success':'error', 2000);
  }

  window.practiceSelect = selectAnswer;
  window.practiceNext   = loadRandom;
  window.practiceSkip   = loadRandom;
  window.practiceChangeSubject = v => { currentSubjectFilter = v; loadRandom(); };
  window.practiceChangeDiff    = v => { currentDiffFilter = v;    loadRandom(); };

  container.innerHTML = `
    <div class="section-header">
      <div>
        <div class="section-title">⚡ Quick Practice</div>
        <div class="section-subtitle">Rapid-fire question mode · Naraito GATE OS</div>
      </div>
    </div>

    <div style="display:flex;gap:10px;align-items:center;margin-bottom:16px;flex-wrap:wrap;">
      <select class="form-select" id="practiceSubFilter" onchange="practiceChangeSubject(this.value)" style="flex:1;min-width:160px;">
        <option value="all">All Subjects</option>
        ${subjects.map(s=>`<option value="${s.name}">${s.icon||''} ${s.name}</option>`).join('')}
      </select>
      <select class="form-select" id="practiceDiffFilter" onchange="practiceChangeDiff(this.value)" style="min-width:130px;">
        <option value="all">All Difficulties</option>
        <option value="easy">Easy</option>
        <option value="medium">Medium</option>
        <option value="hard">Hard</option>
      </select>
      <button class="btn btn-primary btn-sm" onclick="practiceNext()">⚡ New Question</button>
    </div>

    <div class="grid-3" style="margin-bottom:16px;">
      <div class="stat-card" style="padding:12px;">
        <div class="stat-value" id="practiceSessionSolved" style="font-size:24px;">0</div>
        <div class="stat-label">Solved</div>
      </div>
      <div class="stat-card" style="padding:12px;">
        <div class="stat-value" id="practiceSessionCorrect" style="font-size:24px;color:var(--accent-green);">0%</div>
        <div class="stat-label">Accuracy</div>
      </div>
      <div class="stat-card" style="padding:12px;">
        <div class="stat-value" id="practiceStreak" style="font-size:24px;color:var(--accent-orange);">0</div>
        <div class="stat-label">🔥 Streak</div>
      </div>
    </div>

    <div id="practiceArea"></div>
  `;

  loadRandom();
}

// ============================================================
// UTILITIES
// ============================================================
async function fetchJSON(path) {
  try {
    const res = await fetch(path);
    return await res.json();
  } catch {
    return [];
  }
}

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length-1; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [a[i],a[j]] = [a[j],a[i]];
  }
  return a;
}
