/**
 * NARAITO GATE OS — Global Search (search.js)
 * Built by Naraito
 *
 * Searches across:
 *  - Questions (subject, topic, question text, options, year)
 *  - Resources (title, subject, category, url)
 *  - Subjects (name, description)
 *
 * Shortcut: Ctrl+K / Cmd+K opens search from anywhere in the OS
 */

'use strict';

window.NaraitoSearch = (function () {

  const SUBJECTS_META = [
    { name: 'Programming in C',        desc: 'Pointers, recursion, arrays, dynamic memory, file I/O', weight: 4 },
    { name: 'Data Structures',          desc: 'Linked lists, trees, BST, heaps, graphs, hashing, tries', weight: 4 },
    { name: 'Algorithms',               desc: 'Sorting, DP, greedy, graph algorithms, complexity', weight: 5 },
    { name: 'Operating Systems',        desc: 'Scheduling, deadlocks, memory, virtual memory, synchronization', weight: 5 },
    { name: 'Computer Networks',        desc: 'OSI model, TCP/IP, routing, data link layer, application layer', weight: 5 },
    { name: 'DBMS',                     desc: 'Normalization, SQL, transactions, concurrency, indexing', weight: 4 },
    { name: 'Theory of Computation',    desc: 'Automata, grammars, Turing machines, decidability, complexity', weight: 5 },
    { name: 'Compiler Design',          desc: 'Lexical analysis, parsing, semantic analysis, code generation', weight: 3 },
    { name: 'Digital Logic',            desc: 'Boolean algebra, K-Map, combinational, sequential circuits, flip-flops', weight: 3 },
    { name: 'Discrete Mathematics',     desc: 'Graph theory, combinatorics, logic, relations, recurrences', weight: 4 },
    { name: 'Linear Algebra',           desc: 'Matrices, eigenvalues, vector spaces, rank, systems of equations', weight: 3 },
    { name: 'Probability',              desc: 'Distributions, expectation, Bayes theorem, random variables', weight: 3 },
    { name: 'Calculus',                 desc: 'Limits, derivatives, integration, partial derivatives, maxima-minima', weight: 2 },
    { name: 'General Aptitude',         desc: 'Numerical ability, verbal ability, logical reasoning, data interpretation', weight: 3 },
    { name: 'Computer Organization',    desc: 'Instruction set, pipelining, cache, memory hierarchy, I/O', weight: 4 },
  ];

  // ── Data Cache ────────────────────────────────────────────────────────────
  const cache = { questions: null, resources: null, loaded: false };

  async function loadData() {
    if (cache.loaded) return;
    try {
      const [qRes, rRes] = await Promise.all([
        fetch('data/questions.json').then(r => r.json()),
        fetch('data/resources.json').then(r => r.json()),
      ]);
      cache.questions = qRes;
      cache.resources = rRes;
    } catch {
      cache.questions = window.GATE_QUESTIONS || [];
      cache.resources = window.GATE_RESOURCES || [];
    }
    cache.loaded = true;
  }

  // ── Search Engine ─────────────────────────────────────────────────────────
  function search(query) {
    const q = query.toLowerCase().trim();
    if (!q || q.length < 2) return { questions: [], resources: [], subjects: [] };

    const questions = searchQuestions(q);
    const resources = searchResources(q);
    const subjects  = searchSubjects(q);

    return { questions, resources, subjects };
  }

  function searchQuestions(q) {
    if (!cache.questions) return [];
    return cache.questions.filter(item => {
      return (
        item.question?.toLowerCase().includes(q)   ||
        item.subject?.toLowerCase().includes(q)    ||
        item.topic?.toLowerCase().includes(q)      ||
        String(item.year).includes(q)              ||
        (item.options || []).some(o => o.toLowerCase().includes(q)) ||
        item.answer?.toLowerCase().includes(q)
      );
    }).slice(0, 10);
  }

  function searchResources(q) {
    if (!cache.resources) return [];
    return cache.resources.filter(item => {
      return (
        item.title?.toLowerCase().includes(q)    ||
        item.subject?.toLowerCase().includes(q)  ||
        item.category?.toLowerCase().includes(q) ||
        item.url?.toLowerCase().includes(q)
      );
    }).slice(0, 10);
  }

  function searchSubjects(q) {
    return SUBJECTS_META.filter(s =>
      s.name.toLowerCase().includes(q) || s.desc.toLowerCase().includes(q)
    ).slice(0, 5);
  }

  // ── Render Results ────────────────────────────────────────────────────────
  function renderResults(results, container, query) {
    const { questions, resources, subjects } = results;
    const total = questions.length + resources.length + subjects.length;

    if (total === 0) {
      container.innerHTML = `
        <div class="srch-empty">
          <div class="srch-empty-icon">🔍</div>
          <p>No results found for <strong>"${esc(query)}"</strong></p>
          <p class="srch-hint">Try: subject names, topics, keywords, or years (e.g. "2022")</p>
        </div>`;
      return;
    }

    let html = `<div class="srch-count">${total} result${total!==1?'s':''} for "<em>${esc(query)}</em>"</div>`;

    if (subjects.length) {
      html += `<div class="srch-section">
        <h4 class="srch-section-title">📚 Subjects (${subjects.length})</h4>
        ${subjects.map(s => `
          <div class="srch-item srch-subject-item">
            <div class="srch-item-title">${highlight(s.name, query)}</div>
            <div class="srch-item-meta">${highlight(s.desc, query)}</div>
            <div class="srch-item-tags"><span>GATE Weight: ${s.weight}/5</span></div>
          </div>`).join('')}
      </div>`;
    }

    if (questions.length) {
      html += `<div class="srch-section">
        <h4 class="srch-section-title">❓ Questions (${questions.length})</h4>
        ${questions.map(q => `
          <div class="srch-item srch-q-item">
            <div class="srch-item-title">${highlight(q.question?.slice(0,120) + (q.question?.length>120?'…':''), query)}</div>
            <div class="srch-item-meta">${highlight(q.subject, query)} → ${highlight(q.topic, query)}</div>
            <div class="srch-item-tags">
              <span class="tag-year">${q.year}</span>
              <span class="tag-diff diff-${q.difficulty}">${q.difficulty}</span>
              <span class="tag-ans">✓ ${esc(q.answer?.slice(0,30))}</span>
            </div>
          </div>`).join('')}
      </div>`;
    }

    if (resources.length) {
      html += `<div class="srch-section">
        <h4 class="srch-section-title">📎 Resources (${resources.length})</h4>
        ${resources.map(r => `
          <div class="srch-item srch-r-item" onclick="window.open('${esc(r.url)}','_blank')" style="cursor:pointer">
            <div class="srch-item-title">${highlight(r.title, query)}</div>
            <div class="srch-item-meta">${highlight(r.subject, query)} — ${highlight(r.category, query)}</div>
            <div class="srch-item-tags">
              <span class="tag-cat">${esc(r.category)}</span>
              ${r.url !== '#' ? `<span class="tag-link">🔗 Open</span>` : '<span class="tag-book">📖 Textbook</span>'}
            </div>
          </div>`).join('')}
      </div>`;
    }

    container.innerHTML = html;
  }

  // ── Full Search Widget ────────────────────────────────────────────────────
  function init(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `
      <div class="srch-root">
        <div class="srch-header">
          <h2>🔍 Global Search</h2>
          <p class="srch-tagline">Search questions, resources, and subjects — Naraito GATE OS</p>
        </div>
        <div class="srch-bar-wrap">
          <input id="srch-input" type="text" class="srch-input"
            placeholder="Search questions, topics, resources, subjects… (min 2 chars)"
            autocomplete="off" autofocus />
          <button id="srch-clear-btn" class="srch-clear-btn" title="Clear">✕</button>
        </div>
        <div class="srch-filters">
          <label><input type="checkbox" id="srch-chk-q" checked /> Questions</label>
          <label><input type="checkbox" id="srch-chk-r" checked /> Resources</label>
          <label><input type="checkbox" id="srch-chk-s" checked /> Subjects</label>
        </div>
        <div id="srch-results" class="srch-results">
          <div class="srch-placeholder">
            <p>💡 Type to search across all GATE CSE content.</p>
            <p>Try: <em>"deadlock"</em>, <em>"OS 2022"</em>, <em>"Dijkstra"</em>, <em>"normalization"</em>, <em>"YouTube"</em></p>
          </div>
        </div>
      </div>`;

    const input   = document.getElementById('srch-input');
    const results = document.getElementById('srch-results');
    const clearBtn = document.getElementById('srch-clear-btn');

    loadData(); // preload in background

    let debounceTimer;
    input.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      const q = input.value.trim();
      clearBtn.style.display = q ? 'block' : 'none';
      if (!q || q.length < 2) {
        results.innerHTML = `<div class="srch-placeholder"><p>💡 Keep typing…</p></div>`;
        return;
      }
      debounceTimer = setTimeout(async () => {
        results.innerHTML = `<div class="srch-loading">Searching…</div>`;
        await loadData();
        let res = search(q);
        // Apply type filters
        if (!document.getElementById('srch-chk-q')?.checked) res.questions = [];
        if (!document.getElementById('srch-chk-r')?.checked) res.resources = [];
        if (!document.getElementById('srch-chk-s')?.checked) res.subjects  = [];
        renderResults(res, results, q);
      }, 200);
    });

    clearBtn.addEventListener('click', () => {
      input.value = '';
      clearBtn.style.display = 'none';
      results.innerHTML = `<div class="srch-placeholder"><p>💡 Type to search across all GATE CSE content.</p></div>`;
      input.focus();
    });
  }

  // ── Overlay Search (Ctrl+K) ───────────────────────────────────────────────
  function initOverlay() {
    const overlay = document.createElement('div');
    overlay.id    = 'srch-overlay';
    overlay.className = 'srch-overlay hidden';
    overlay.innerHTML = `
      <div class="srch-overlay-box">
        <div class="srch-overlay-top">
          <input id="srch-overlay-input" type="text" placeholder="Search GATE CSE content… (Ctrl+K)" autocomplete="off" />
          <button id="srch-overlay-close">✕</button>
        </div>
        <div id="srch-overlay-results" class="srch-overlay-results">
          <p class="srch-placeholder">Type to search questions, resources, subjects…</p>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    const oInput   = document.getElementById('srch-overlay-input');
    const oResults = document.getElementById('srch-overlay-results');

    let debounceTimer;
    oInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      const q = oInput.value.trim();
      if (!q || q.length < 2) { oResults.innerHTML = `<p class="srch-placeholder">Keep typing…</p>`; return; }
      debounceTimer = setTimeout(async () => {
        oResults.innerHTML = `<div class="srch-loading">Searching…</div>`;
        await loadData();
        renderResults(search(q), oResults, q);
      }, 200);
    });

    document.getElementById('srch-overlay-close').addEventListener('click', closeOverlay);
    overlay.addEventListener('click', e => { if (e.target === overlay) closeOverlay(); });

    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); openOverlay(); }
      if (e.key === 'Escape') closeOverlay();
    });
  }

  function openOverlay() {
    const o = document.getElementById('srch-overlay');
    if (o) { o.classList.remove('hidden'); document.getElementById('srch-overlay-input')?.focus(); }
  }
  function closeOverlay() {
    const o = document.getElementById('srch-overlay');
    if (o) o.classList.add('hidden');
  }

  // ── Utilities ─────────────────────────────────────────────────────────────
  function highlight(text, query) {
    if (!text || !query) return esc(text);
    const safe = esc(text);
    const safeQ = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return safe.replace(new RegExp(`(${safeQ})`, 'gi'), '<mark>$1</mark>');
  }
  function esc(str) {
    if (str == null) return '';
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  return { init, initOverlay, openOverlay, closeOverlay, search };
})();
