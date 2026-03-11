// ============================================================
// NARAITO GATE OS — Resource Hub (resources.js)
// Built by Naraito
// ============================================================

'use strict';

const CATEGORIES = ['All','YouTube Lectures','NPTEL Lectures','Textbooks','Topicwise PYQs','Practice Tests','Mock Tests','Revision Videos','Notes'];
const TYPE_ICON  = { video:'🎬', book:'📖', pyq:'📝', test:'📋', notes:'📓', default:'🔗' };

let allResources = [];
let allSubjects  = [];
let currentCat   = 'All';
let currentSub   = 'all';
let searchTerm   = '';

async function fetchJSON(path) {
  try { const r = await fetch(path); return await r.json(); } catch { return []; }
}

function getFiltered() {
  const q = searchTerm.toLowerCase().trim();
  return allResources.filter(r =>
    (currentCat === 'All' || r.category === currentCat) &&
    (currentSub === 'all' || r.subject === currentSub) &&
    (!q || (r.title||'').toLowerCase().includes(q) ||
           (r.subject||'').toLowerCase().includes(q) ||
           (r.category||'').toLowerCase().includes(q))
  );
}

function renderCatTabs() {
  const tabs = document.getElementById('catTabs');
  if (!tabs) return;
  tabs.innerHTML = CATEGORIES.map(cat => `
    <button class="cat-tab ${cat===currentCat?'active':''}" onclick="setCat('${cat}')">${cat}</button>
  `).join('');
}

function renderGrid() {
  const grid  = document.getElementById('resGrid');
  const badge = document.getElementById('resCountBadge');
  const items = getFiltered();

  if (badge) badge.textContent = `${items.length} resources`;

  if (!items.length) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--text-muted);">
      <div style="font-size:40px;margin-bottom:12px;">🔍</div>
      <div>No resources match your filters.</div>
    </div>`;
    return;
  }

  grid.innerHTML = items.map(r => {
    const sub   = allSubjects.find(s => s.name === r.subject);
    const color = sub?.color || '#00d4ff';
    const icon  = TYPE_ICON[r.type] || TYPE_ICON.default;
    const url   = r.url && r.url !== '#' ? r.url : null;
    return `
      <a class="resource-card" ${url?`href="${url}" target="_blank" rel="noopener"`:'href="#"'}
         onclick="${!url?'event.preventDefault()':''}">
        <div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:12px;">
          <div style="width:44px;height:44px;border-radius:10px;background:${color}18;border:1px solid ${color}40;
                      display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">
            ${icon}
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:13px;font-weight:600;color:var(--text-primary);line-height:1.4;margin-bottom:4px;">
              ${r.title}
            </div>
            <div style="font-size:11px;color:var(--text-secondary);">📚 ${r.subject}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;
                    padding-top:10px;border-top:1px solid var(--border-glow);">
          <span style="font-size:10px;padding:2px 8px;border-radius:4px;
                        background:${color}12;color:${color};border:1px solid ${color}30;">
            ${r.category}
          </span>
          <div style="display:flex;align-items:center;gap:8px;">
            ${r.rating    ? `<span style="font-size:11px;color:#ffd700;">★ ${r.rating}</span>` : ''}
            ${r.duration  ? `<span style="font-size:11px;color:var(--text-muted);">⏱ ${r.duration}</span>` : ''}
            ${url ? `<span style="font-size:11px;color:var(--accent-cyan);">Open ↗</span>` : ''}
          </div>
        </div>
      </a>`;
  }).join('');
}

window.setCat = function(cat) {
  currentCat = cat;
  renderCatTabs();
  renderGrid();
};

window.applyFilters = function() {
  currentSub = document.getElementById('subjectFilter')?.value || 'all';
  searchTerm = document.getElementById('resSearch')?.value || '';
  renderGrid();
};

async function init() {
  allResources = await fetchJSON('data/resources.json');
  allSubjects  = await fetchJSON('data/subjects.json');

  // Populate subject dropdown
  const sel = document.getElementById('subjectFilter');
  if (sel) {
    allSubjects.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.name; opt.textContent = `${s.icon||''} ${s.name}`;
      sel.appendChild(opt);
    });
  }

  renderCatTabs();
  renderGrid();
}

document.addEventListener('DOMContentLoaded', init);
