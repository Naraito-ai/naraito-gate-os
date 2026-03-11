const API_BASE = "https://naraito-gate-os.onrender.com";
// ============================================================
// NARAITO GATE OS — Authentication Module
// Built by Naraito
// ============================================================

// Built-in admin and demo accounts
const BUILTIN_ACCOUNTS = [
  {
    username: 'naraito',
    password: 'naraito_admin',
    name: 'Naraito Admin',
    email: 'admin@naraito.com',
    role: 'admin',
    gateYear: 2026,
    joinDate: '2024-01-01',
    avatar: 'NA'
  },
  {
    username: 'demo',
    password: 'demo123',
    name: 'Demo User',
    email: 'demo@naraito.com',
    role: 'student',
    gateYear: 2026,
    joinDate: new Date().toISOString().split('T')[0],
    avatar: 'DU'
  }
];

// ── Helpers ──
function getUsers() {
  const stored = localStorage.getItem('gate_os_users');
  const users = stored ? JSON.parse(stored) : [];
  // Merge with builtins (builtins always win for same username)
  const usernames = users.map(u => u.username);
  BUILTIN_ACCOUNTS.forEach(b => {
    if (!usernames.includes(b.username)) users.unshift(b);
  });
  return users;
}

function saveUsers(users) {
  // Don't save builtin accounts
  const toSave = users.filter(u => !BUILTIN_ACCOUNTS.find(b => b.username === u.username));
  localStorage.setItem('gate_os_users', JSON.stringify(toSave));
}

function getCurrentUser() {
  const stored = localStorage.getItem('gate_user');
  return stored ? JSON.parse(stored) : null;
}

function setCurrentUser(user) {
  localStorage.setItem('gate_user', JSON.stringify(user));
}

function logout() {
  localStorage.removeItem('gate_user');
  window.location.href = 'login.html';
}

function requireAuth() {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'login.html';
    return null;
  }
  return user;
}

// ── Init stats for new user ──
function initUserStats(username) {
  const key = `gate_stats_${username}`;
  if (!localStorage.getItem(key)) {
    localStorage.setItem(key, JSON.stringify({
      totalSolved: 0,
      correct: 0,
      wrong: 0,
      streak: 0,
      lastActivity: null,
      subjectStats: {},
      testHistory: [],
      achievements: []
    }));
  }
}

function getUserStats(username) {
  const key = `gate_stats_${username}`;
  const stats = localStorage.getItem(key);
  if (!stats) { initUserStats(username); return getUserStats(username); }
  return JSON.parse(stats);
}

function saveUserStats(username, stats) {
  localStorage.setItem(`gate_stats_${username}`, JSON.stringify(stats));
}

// ── Login ──
function handleLogin() {
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errorEl = document.getElementById('loginError');
  const btn = document.getElementById('loginBtn');

  if (!username || !password) {
    showError(errorEl, 'Please enter both username and password.');
    return;
  }

  btn.textContent = 'LOGGING IN...';
  btn.disabled = true;

  setTimeout(() => {
    const users = getUsers();
    const user = users.find(u => u.username === username && u.password === password);

    if (user) {
      // Update last login
      user.lastLogin = new Date().toISOString();
      initUserStats(user.username);
      setCurrentUser(user);
      showToastLogin();
      setTimeout(() => { window.location.href = 'desktop.html'; }, 800);
    } else {
      showError(errorEl, 'Invalid username or password. Please try again.');
      btn.innerHTML = '<span>⚡</span> LOGIN TO GATE OS';
      btn.disabled = false;
    }
  }, 600);
}

// ── Register ──
function handleRegister() {
  const name     = document.getElementById('regName').value.trim();
  const username = document.getElementById('regUsername').value.trim();
  const email    = document.getElementById('regEmail').value.trim();
  const gateYear = parseInt(document.getElementById('regYear').value);
  const password = document.getElementById('regPassword').value;
  const confirm  = document.getElementById('regConfirm').value;
  const errorEl  = document.getElementById('registerError');

  // Validations
  if (!name || !username || !email || !password) {
    showError(errorEl, 'All fields are required.'); return;
  }
  if (username.length < 3) {
    showError(errorEl, 'Username must be at least 3 characters.'); return;
  }
  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    showError(errorEl, 'Username can only contain letters, numbers, and underscores.'); return;
  }
  if (password.length < 6) {
    showError(errorEl, 'Password must be at least 6 characters.'); return;
  }
  if (password !== confirm) {
    showError(errorEl, 'Passwords do not match.'); return;
  }

  const users = getUsers();
  if (users.find(u => u.username === username)) {
    showError(errorEl, 'Username already taken. Choose another.'); return;
  }
  if (users.find(u => u.email === email)) {
    showError(errorEl, 'An account with this email already exists.'); return;
  }

  const newUser = {
    username,
    password,
    name,
    email,
    role: 'student',
    gateYear,
    joinDate: new Date().toISOString().split('T')[0],
    avatar: name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2),
    lastLogin: null
  };

  // Append and save
  const storedUsers = JSON.parse(localStorage.getItem('gate_os_users') || '[]');
  storedUsers.push(newUser);
  localStorage.setItem('gate_os_users', JSON.stringify(storedUsers));

  initUserStats(username);
  setCurrentUser(newUser);

  showSuccess(errorEl, 'Account created! Launching GATE OS...');
  setTimeout(() => { window.location.href = 'desktop.html'; }, 1000);
}

// ── UI Helpers ──
function showError(el, msg) {
  el.textContent = msg;
  el.classList.add('show');
  el.style.background = 'rgba(255,51,102,0.1)';
  el.style.borderColor = 'rgba(255,51,102,0.3)';
  el.style.color = '#ff6680';
}

function showSuccess(el, msg) {
  el.textContent = msg;
  el.classList.add('show');
  el.style.background = 'rgba(0,255,136,0.1)';
  el.style.borderColor = 'rgba(0,255,136,0.3)';
  el.style.color = 'var(--accent-green)';
}

function showToastLogin() {
  const toast = document.createElement('div');
  toast.className = 'toast success';
  toast.innerHTML = '✅ Login successful! Loading GATE OS...';
  toast.style.cssText = 'position:fixed;bottom:20px;right:20px;padding:12px 20px;background:rgba(8,16,32,0.95);border:1px solid rgba(0,255,136,0.4);border-radius:12px;font-size:13px;color:#00ff88;z-index:9999;animation:toastIn 0.3s ease;';
  document.body.appendChild(toast);
}
