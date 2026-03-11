/**
 * NARAITO GATE OS — Advanced PYQ Explorer (practice.js)
 * Built by Naraito
 *
 * Features:
 *  - Subject / Year / Difficulty / Topic-search filters
 *  - Question card with MCQ options, submit, reveal answer & explanation
 *  - Session statistics (attempted / correct)
 *  - Pagination (20 per page)
 */

'use strict';

window.NaraitoPractice = (function () {

  // ── State ─────────────────────────────────────────────────────────────────
  const state = {
    all:        [],   // all loaded questions
    filtered:   [],   // after filters applied
    page:       0,
    perPage:    20,
    attempted:  0,
    correct:    0,
    answered:   {},   // id → { chosen, correct }
  };

  // ── Data Loading ───────────────────────────────────────────────────────────
  async function loadQuestions() {
    try {
      const res = await fetch('data/questions.json');
      state.all = await res.json();
    } catch (e) {
      state.all = window.GATE_QUESTIONS || [];
    }
    applyFilters();
  }

  // ── Filter Engine ──────────────────────────────────────────────────────────
  function applyFilters() {
    const subject    = document.getElementById('prac-subject')?.value    || 'all';
    const year       = document.getElementById('prac-year')?.value       || 'all';
    const difficulty = document.getElementById('prac-difficulty')?.value || 'all';
    const search     = (document.getElementById('prac-search')?.value    || '').toLowerCase().trim();

    state.filtered = state.all.filter(q => {
      if (subject    !== 'all' && q.subject    !== subject)    return false;
      if (year       !== 'all' && String(q.year) !== year)     return false;
      if (difficulty !== 'all' && q.difficulty  !== difficulty) return false;
      if (search) {
        const haystack = `${q.question} ${q.topic} ${q.subject} ${(q.options||[]).join(' ')}`.toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    });

    state.page = 0;
    renderStats();
    renderQuestions();
    renderPagination();
  }

  // ── UI Builders ────────────────────────────────────────────────────────────
  function buildFilterBar(container) {
    // Unique years
    const years = [...new Set(state.all.map(q => q.year))].sort((a,b) => b-a);
    // Unique subjects
    const subjects = [...new Set(state.all.map(q => q.subject))].sort();

    container.innerHTML = `
      <div class="prac-filter-bar">
        <div class="prac-filter-group">
          <label>Subject</label>
          <select id="prac-subject">
            <option value="all">All Subjects</option>
            ${subjects.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}
          </select>
        </div>
        <div class="prac-filter-group">
          <label>Year</label>
          <select id="prac-year">
            <option value="all">All Years</option>
            ${years.map(y => `<option value="${y}">${y}</option>`).join('')}
          </select>
        </div>
        <div class="prac-filter-group">
          <label>Difficulty</label>
          <select id="prac-difficulty">
            <option value="all">All Levels</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
        <div class="prac-filter-group prac-search-group">
          <label>Topic / Keyword</label>
          <input id="prac-search" type="text" placeholder="Search questions, topics…" autocomplete="off" />
        </div>
        <button id="prac-reset-btn" class="btn-secondary">Reset</button>
      </div>
      <div id="prac-stats" class="prac-stats"></div>
      <div id="prac-list"></div>
      <div id="prac-pagination" class="prac-pagination"></div>
    `;

    document.getElementById('prac-subject')?.addEventListener('change',    applyFilters);
    document.getElementById('prac-year')?.addEventListener('change',       applyFilters);
    document.getElementById('prac-difficulty')?.addEventListener('change', applyFilters);
    document.getElementById('prac-search')?.addEventListener('input',      debounce(applyFilters, 250));
    document.getElementById('prac-reset-btn')?.addEventListener('click',   resetFilters);
  }

  function resetFilters() {
    ['prac-subject','prac-year','prac-difficulty'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = 'all';
    });
    const s = document.getElementById('prac-search');
    if (s) s.value = '';
    applyFilters();
  }

  function renderStats() {
    const el = document.getElementById('prac-stats');
    if (!el) return;
    const total = state.filtered.length;
    const acc   = state.attempted ? Math.round(100 * state.correct / state.attempted) : 0;
    el.innerHTML = `
      <span class="stat-chip">📋 ${total} question${total!==1?'s':''} found</span>
      <span class="stat-chip">✅ ${state.correct}/${state.attempted} answered correctly</span>
      ${state.attempted ? `<span class="stat-chip accent">🎯 ${acc}% accuracy</span>` : ''}
    `;
  }

  function renderQuestions() {
    const el = document.getElementById('prac-list');
    if (!el) return;

    const start = state.page * state.perPage;
    const slice = state.filtered.slice(start, start + state.perPage);

    if (!slice.length) {
      el.innerHTML = `<div class="prac-empty">
        <div class="prac-empty-icon">🔍</div>
        <p>No questions match your filters.</p>
        <button onclick="NaraitoPractice.resetFilters()" class="btn-primary">Clear Filters</button>
      </div>`;
      return;
    }

    el.innerHTML = slice.map((q, i) => buildQuestionCard(q, start + i)).join('');
  }

  function buildQuestionCard(q, idx) {
    const prev      = state.answered[q.id];
    const diffLabel = { easy: '🟢 Easy', medium: '🟡 Medium', hard: '🔴 Hard' }[q.difficulty] || q.difficulty;
    const optionsHTML = (q.options || []).map((opt, oi) => {
      let cls = 'prac-option';
      if (prev) {
        if (opt === q.answer)    cls += ' prac-correct';
        if (opt === prev.chosen && opt !== q.answer) cls += ' prac-wrong';
      }
      return `<button class="${cls}" data-qid="${q.id}" data-opt="${esc(opt)}" ${prev?'disabled':''}>${esc(opt)}</button>`;
    }).join('');

    const explanationHTML = prev ? `
      <div class="prac-explanation ${prev.correct ? 'correct' : 'wrong'}">
        <strong>${prev.correct ? '✅ Correct!' : '❌ Incorrect'}</strong>
        <p><strong>Answer:</strong> ${esc(q.answer)}</p>
        <p>${esc(q.explanation || '')}</p>
      </div>` : '';

    return `
      <div class="prac-card ${prev ? (prev.correct?'card-correct':'card-wrong') : ''}" id="prac-card-${q.id}">
        <div class="prac-card-header">
          <span class="prac-num">Q${idx+1}</span>
          <span class="prac-subject-tag">${esc(q.subject)}</span>
          <span class="prac-topic-tag">${esc(q.topic)}</span>
          <span class="prac-year-tag">${q.year}</span>
          <span class="prac-diff-tag">${diffLabel}</span>
        </div>
        <div class="prac-question">${esc(q.question)}</div>
        <div class="prac-options">${optionsHTML}</div>
        ${!prev ? `<button class="prac-skip-btn btn-ghost" data-qid="${q.id}">Skip</button>` : ''}
        ${explanationHTML}
      </div>
    `;
  }

  function renderPagination() {
    const el = document.getElementById('prac-pagination');
    if (!el) return;
    const pages = Math.ceil(state.filtered.length / state.perPage);
    if (pages <= 1) { el.innerHTML = ''; return; }

    let html = `<div class="prac-pager">`;
    html += `<button ${state.page===0?'disabled':''} onclick="NaraitoPractice.goPage(${state.page-1})">‹ Prev</button>`;
    for (let p = 0; p < pages; p++) {
      if (pages > 10 && Math.abs(p - state.page) > 2 && p !== 0 && p !== pages-1) {
        if (p === state.page - 3 || p === state.page + 3) html += `<span>…</span>`;
        continue;
      }
      html += `<button class="${p===state.page?'active':''}" onclick="NaraitoPractice.goPage(${p})">${p+1}</button>`;
    }
    html += `<button ${state.page===pages-1?'disabled':''} onclick="NaraitoPractice.goPage(${state.page+1})">Next ›</button>`;
    html += `</div>`;
    el.innerHTML = html;
  }

  // ── Event Delegation ───────────────────────────────────────────────────────
  function handleOptionClick(e) {
    const btn = e.target.closest('.prac-option');
    if (!btn || btn.disabled) return;
    const qid    = btn.dataset.qid;
    const chosen = btn.dataset.opt;
    const q      = state.all.find(x => String(x.id) === String(qid));
    if (!q || state.answered[qid]) return;

    const correct = chosen === q.answer;
    state.answered[qid] = { chosen, correct };
    state.attempted++;
    if (correct) state.correct++;
    renderStats();

    // Re-render just this card
    const card = document.getElementById(`prac-card-${qid}`);
    if (card) {
      const idx = state.filtered.indexOf(q);
      card.outerHTML = buildQuestionCard(q, idx);
    }
  }

  // ── Public API ─────────────────────────────────────────────────────────────
  function init(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `
      <div class="prac-root">
        <div class="prac-header">
          <h2>📖 PYQ Explorer</h2>
          <p class="prac-tagline">Built by Naraito — Naraito GATE OS</p>
        </div>
        <div id="prac-filter-root"></div>
      </div>`;

    container.addEventListener('click', handleOptionClick);
    container.addEventListener('click', e => {
      const skip = e.target.closest('.prac-skip-btn');
      if (skip) {
        const qid = skip.dataset.qid;
        state.answered[qid] = { chosen: null, correct: false };
        state.attempted++;
        renderStats();
        const q = state.all.find(x => String(x.id) === String(qid));
        if (q) {
          const card = document.getElementById(`prac-card-${qid}`);
          if (card) card.outerHTML = buildQuestionCard(q, state.filtered.indexOf(q));
        }
      }
    });

    loadQuestions().then(() => {
      buildFilterBar(document.getElementById('prac-filter-root'));
    });
  }

  function goPage(p) {
    const pages = Math.ceil(state.filtered.length / state.perPage);
    state.page = Math.max(0, Math.min(p, pages - 1));
    renderQuestions();
    renderPagination();
    document.querySelector('.prac-root')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  function esc(str) {
    if (str == null) return '';
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function debounce(fn, ms) {
    let t; return (...args) => { clearTimeout(t); t = setTimeout(()=>fn(...args), ms); };
  }

  return { init, goPage, resetFilters, applyFilters };
})();
