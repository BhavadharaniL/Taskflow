/**
 * TaskFlow – app.js
 * Full client-side task management with localStorage persistence,
 * user auth, CRUD, and Claude AI assistant integration.
 *
 * To enable the AI assistant, set your Anthropic API key in config below.
 */

// ── Configuration ──────────────────────────────────────────────────────────
const CONFIG = {
  // Replace with your Anthropic API key to enable AI features
  // Get one at: https://console.anthropic.com
  ANTHROPIC_API_KEY: '',
  AI_MODEL: 'claude-sonnet-4-20250514',
};

// ── Storage Keys ───────────────────────────────────────────────────────────
const KEYS = {
  USERS:   'tf_users',
  TASKS:   'tf_tasks',
  SESSION: 'tf_session',
};

// ── State ──────────────────────────────────────────────────────────────────
let currentUser  = null;
let tasks        = [];
let activeFilter = 'all';
let editingId    = null;
let currentView  = 'list';
let aiOpen       = false;

// ── Storage Helpers ────────────────────────────────────────────────────────
const getUsers   = () => safeJSON(localStorage.getItem(KEYS.USERS), []);
const saveUsers  = u  => localStorage.setItem(KEYS.USERS, JSON.stringify(u));
const getTasks   = () => safeJSON(localStorage.getItem(KEYS.TASKS), []);
const saveTasks  = t  => { localStorage.setItem(KEYS.TASKS, JSON.stringify(t)); tasks = t; };
const getSession = () => safeJSON(localStorage.getItem(KEYS.SESSION), null);
const saveSession= s  => localStorage.setItem(KEYS.SESSION, JSON.stringify(s));
const safeJSON   = (s, fallback) => { try { return JSON.parse(s || 'null') ?? fallback; } catch { return fallback; } };

// ── Toast ──────────────────────────────────────────────────────────────────
function toast(msg, type = 'success') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast ${type} show`;
  setTimeout(() => el.classList.remove('show'), 3000);
}

// ── Auth Tab Toggle ────────────────────────────────────────────────────────
function switchAuthTab(tab) {
  const isLogin = tab === 'login';
  document.querySelectorAll('.auth-tab').forEach((t, i) =>
    t.classList.toggle('active', isLogin ? i === 0 : i === 1));
  document.getElementById('login-form').classList.toggle('active', isLogin);
  document.getElementById('register-form').classList.toggle('active', !isLogin);
}

// ── Login ──────────────────────────────────────────────────────────────────
function doLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass  = document.getElementById('login-pass').value;
  const user  = getUsers().find(u => u.email === email && u.password === pass);
  if (!user) { toast('Invalid credentials', 'error'); return; }
  loginSuccess(user);
}

// ── Demo Login ─────────────────────────────────────────────────────────────
function demoLogin() {
  let users = getUsers();
  let demo  = users.find(u => u.email === 'demo@taskflow.io');
  if (!demo) {
    demo = {
      id: 'demo', name: 'Demo User',
      email: 'demo@taskflow.io', password: 'demo1234',
      createdAt: Date.now(),
    };
    users.push(demo);
    saveUsers(users);
    seedDemoTasks();
  }
  loginSuccess(demo);
}

// ── Register ───────────────────────────────────────────────────────────────
function doRegister() {
  const name  = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const pass  = document.getElementById('reg-pass').value;
  if (!name || !email || pass.length < 6) {
    toast('Please fill all fields (password min 6 chars)', 'error');
    return;
  }
  let users = getUsers();
  if (users.find(u => u.email === email)) { toast('Email already registered', 'error'); return; }
  const user = { id: 'u_' + Date.now(), name, email, password: pass, createdAt: Date.now() };
  users.push(user);
  saveUsers(users);
  loginSuccess(user);
}

// ── Login Success ──────────────────────────────────────────────────────────
function loginSuccess(user) {
  currentUser = user;
  saveSession(user);
  document.getElementById('auth-screen').style.display = 'none';
  document.getElementById('app').style.display = 'flex';
  document.getElementById('user-name-display').textContent = user.name.split(' ')[0];
  document.getElementById('user-avatar').textContent =
    user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  tasks = getTasks().filter(t => t.userId === user.id || t.userId === 'demo');
  renderAll();
  toast(`Welcome back, ${user.name.split(' ')[0]}! 👋`);
}

// ── Logout ─────────────────────────────────────────────────────────────────
function doLogout() {
  currentUser = null;
  saveSession(null);
  document.getElementById('auth-screen').style.display = 'flex';
  document.getElementById('app').style.display = 'none';
}

// ── Seed Demo Tasks ────────────────────────────────────────────────────────
function seedDemoTasks() {
  const now  = Date.now();
  const days = d => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
  const demo = [
    { id: 'd1', userId: 'demo', title: 'Design new landing page',     desc: 'Revamp hero section with updated brand colors and copy.',                  priority: 'high',   category: 'design',    status: 'inprogress', due: days(3),   createdAt: now - 5 * 86400000 },
    { id: 'd2', userId: 'demo', title: 'Fix auth token expiry bug',   desc: 'Users getting logged out prematurely. Check JWT refresh logic.',           priority: 'high',   category: 'dev',       status: 'todo',       due: days(1),   createdAt: now - 3 * 86400000 },
    { id: 'd3', userId: 'demo', title: 'Write Q3 marketing report',   desc: 'Include campaign metrics, conversion rates, and next quarter goals.',      priority: 'medium', category: 'marketing', status: 'todo',       due: days(7),   createdAt: now - 2 * 86400000 },
    { id: 'd4', userId: 'demo', title: 'Set up CI/CD pipeline',       desc: 'Configure GitHub Actions for automated testing and deployment.',           priority: 'medium', category: 'dev',       status: 'done',       due: days(-2),  createdAt: now - 10 * 86400000 },
    { id: 'd5', userId: 'demo', title: 'User research interviews',    desc: 'Schedule 5 user interviews for the onboarding flow redesign.',             priority: 'low',    category: 'research',  status: 'todo',       due: days(14),  createdAt: now - 1 * 86400000 },
    { id: 'd6', userId: 'demo', title: 'Update API documentation',    desc: 'Document the new v2 endpoints and deprecation notices.',                   priority: 'low',    category: 'dev',       status: 'inprogress', due: days(5),   createdAt: now - 4 * 86400000 },
  ];
  const all = getTasks();
  demo.forEach(d => { if (!all.find(t => t.id === d.id)) all.push(d); });
  saveTasks(all);
}

// ── View Switching ─────────────────────────────────────────────────────────
function switchView(v) {
  currentView = v;
  document.getElementById('view-list').classList.toggle('active', v === 'list');
  document.getElementById('view-kanban').classList.toggle('active', v === 'kanban');
  document.getElementById('view-title').textContent = v === 'list' ? 'All Tasks' : 'Kanban Board';
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('.nav-item')[v === 'list' ? 0 : 1].classList.add('active');
  renderAll();
}

function filterSidebar(f) {
  activeFilter = f;
  document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
  switchView('list');
}

function setFilter(f, el) {
  activeFilter = f;
  document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  renderAll();
}

// ── Filtered & Sorted Task List ────────────────────────────────────────────
function getFilteredTasks() {
  const q        = document.getElementById('search-input').value.toLowerCase();
  const sort     = document.getElementById('sort-select').value;
  const priOrder = { high: 0, medium: 1, low: 2 };
  return tasks
    .filter(t => {
      const matchQ = !q || t.title.toLowerCase().includes(q) || (t.desc || '').toLowerCase().includes(q);
      const matchF = activeFilter === 'all' || t.status === activeFilter || t.priority === activeFilter;
      return matchQ && matchF;
    })
    .sort((a, b) => {
      if (sort === 'due')      return (a.due || '9999') < (b.due || '9999') ? -1 : 1;
      if (sort === 'priority') return priOrder[a.priority] - priOrder[b.priority];
      return b.createdAt - a.createdAt;
    });
}

// ── Render All ─────────────────────────────────────────────────────────────
function renderAll() {
  renderStats();
  renderBadges();
  if (currentView === 'list') renderList();
  else renderKanban();
}

// ── Stats Cards ────────────────────────────────────────────────────────────
function renderStats() {
  const el     = document.getElementById('stats-row');
  const total  = tasks.length;
  const done   = tasks.filter(t => t.status === 'done').length;
  const inprog = tasks.filter(t => t.status === 'inprogress').length;
  const high   = tasks.filter(t => t.priority === 'high' && t.status !== 'done').length;
  const pct    = total ? Math.round(done / total * 100) : 0;
  el.innerHTML = `
    <div class="stat-card"><div class="stat-label">Total Tasks</div><div class="stat-value">${total}</div><div class="stat-delta" style="color:var(--muted)">All tracked</div></div>
    <div class="stat-card"><div class="stat-label">Completed</div><div class="stat-value" style="color:var(--success)">${done}</div><div class="stat-delta delta-up">${pct}% done</div></div>
    <div class="stat-card"><div class="stat-label">In Progress</div><div class="stat-value" style="color:var(--info)">${inprog}</div><div class="stat-delta" style="color:var(--muted)">Active</div></div>
    <div class="stat-card"><div class="stat-label">High Priority</div><div class="stat-value" style="color:var(--danger)">${high}</div><div class="stat-delta ${high > 0 ? 'delta-down' : ''}">${high > 0 ? 'Needs attention' : 'All clear'}</div></div>
  `;
}

function renderBadges() {
  document.getElementById('nb-all').textContent = tasks.filter(t => t.status !== 'done').length;
}

// ── List View ──────────────────────────────────────────────────────────────
function renderList() {
  const el   = document.getElementById('tasks-list');
  const list = getFilteredTasks();
  if (!list.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">📋</div><div class="empty-title">No tasks yet</div><div class="empty-sub">Click "+ Add Task" to get started</div></div>`;
    return;
  }
  el.innerHTML = list.map(t => `
    <div class="task-card pri-${t.priority} ${t.status === 'done' ? 'done' : ''}" onclick="openModal('${t.id}')">
      <div class="task-check ${t.status === 'done' ? 'checked' : ''}" onclick="event.stopPropagation();toggleDone('${t.id}')"></div>
      <div class="task-body">
        <div class="task-title" style="${t.status === 'done' ? 'text-decoration:line-through;' : ''}">${escHtml(t.title)}</div>
        ${t.desc ? `<div class="task-desc">${escHtml(t.desc)}</div>` : ''}
        <div class="task-meta">
          <span class="tag tag-cat">${t.category}</span>
          <span class="tag tag-pri-${t.priority}">${t.priority}</span>
          ${t.due ? `<span class="due-date ${isOverdue(t.due) && t.status !== 'done' ? 'overdue' : ''}">📅 ${t.due}</span>` : ''}
        </div>
      </div>
      <div class="task-actions">
        <button class="action-btn edit" onclick="event.stopPropagation();openModal('${t.id}')" title="Edit">✎</button>
        <button class="action-btn del"  onclick="event.stopPropagation();deleteTask('${t.id}')" title="Delete">✕</button>
      </div>
    </div>
  `).join('');
}

// ── Kanban View ────────────────────────────────────────────────────────────
function renderKanban() {
  const cols = {
    todo:       { label: 'To Do',       color: 'var(--info)'    },
    inprogress: { label: 'In Progress', color: 'var(--warn)'    },
    done:       { label: 'Done',        color: 'var(--success)' },
  };
  document.getElementById('kanban-board').innerHTML =
    Object.entries(cols).map(([status, col]) => {
      const colTasks = tasks.filter(t => t.status === status);
      return `
        <div class="kanban-col">
          <div class="col-header">
            <div class="col-dot" style="background:${col.color}"></div>
            <div class="col-title">${col.label}</div>
            <div class="col-count">${colTasks.length}</div>
          </div>
          ${colTasks.map(t => `
            <div class="kanban-card" onclick="openModal('${t.id}')">
              <div class="task-title">${escHtml(t.title)}</div>
              <div class="task-meta">
                <span class="tag tag-pri-${t.priority}">${t.priority}</span>
                ${t.due ? `<span class="due-date ${isOverdue(t.due) && status !== 'done' ? 'overdue' : ''}">📅 ${t.due}</span>` : ''}
              </div>
            </div>
          `).join('')}
          ${!colTasks.length ? `<div style="font-size:12px;color:var(--muted);text-align:center;padding:20px 0;opacity:.6;">No tasks here</div>` : ''}
        </div>
      `;
    }).join('');
}

// ── Modal ──────────────────────────────────────────────────────────────────
function openModal(id) {
  editingId = id || null;
  document.getElementById('modal-title').textContent = id ? 'Edit Task' : 'New Task';
  if (id) {
    const t = tasks.find(t => t.id === id);
    if (!t) return;
    document.getElementById('task-title-input').value  = t.title;
    document.getElementById('task-desc-input').value   = t.desc || '';
    document.getElementById('task-pri-input').value    = t.priority;
    document.getElementById('task-cat-input').value    = t.category;
    document.getElementById('task-due-input').value    = t.due || '';
    document.getElementById('task-status-input').value = t.status;
  } else {
    document.getElementById('task-title-input').value  = '';
    document.getElementById('task-desc-input').value   = '';
    document.getElementById('task-pri-input').value    = 'medium';
    document.getElementById('task-cat-input').value    = 'dev';
    document.getElementById('task-due-input').value    = '';
    document.getElementById('task-status-input').value = 'todo';
  }
  document.getElementById('task-modal').classList.add('open');
  setTimeout(() => document.getElementById('task-title-input').focus(), 200);
}

function closeModal() {
  document.getElementById('task-modal').classList.remove('open');
  editingId = null;
}

// ── Save Task ──────────────────────────────────────────────────────────────
function saveTask() {
  const title = document.getElementById('task-title-input').value.trim();
  if (!title) { toast('Title is required', 'error'); return; }

  const taskData = {
    title,
    desc:     document.getElementById('task-desc-input').value.trim(),
    priority: document.getElementById('task-pri-input').value,
    category: document.getElementById('task-cat-input').value,
    due:      document.getElementById('task-due-input').value,
    status:   document.getElementById('task-status-input').value,
    userId:   currentUser.id,
  };

  const all = getTasks();
  if (editingId) {
    const idx = all.findIndex(t => t.id === editingId);
    if (idx > -1) all[idx] = { ...all[idx], ...taskData };
    toast('Task updated ✓');
  } else {
    all.push({ id: 't_' + Date.now(), ...taskData, createdAt: Date.now() });
    toast('Task created ✓');
  }

  saveTasks(all);
  tasks = all.filter(t => t.userId === currentUser.id || t.userId === 'demo');
  closeModal();
  renderAll();
}

// ── Delete Task ────────────────────────────────────────────────────────────
function deleteTask(id) {
  if (!confirm('Delete this task?')) return;
  const all = getTasks().filter(t => t.id !== id);
  saveTasks(all);
  tasks = all.filter(t => t.userId === currentUser.id || t.userId === 'demo');
  renderAll();
  toast('Task deleted');
}

// ── Toggle Done ────────────────────────────────────────────────────────────
function toggleDone(id) {
  const all = getTasks();
  const t   = all.find(t => t.id === id);
  if (t) {
    t.status = t.status === 'done' ? 'todo' : 'done';
    saveTasks(all);
    tasks = all.filter(t => t.userId === currentUser.id || t.userId === 'demo');
    renderAll();
  }
}

// ── AI Panel ──────────────────────────────────────────────────────────────
function toggleAI() {
  aiOpen = !aiOpen;
  document.getElementById('ai-panel').classList.toggle('open', aiOpen);
  document.getElementById('ai-toggle').classList.toggle('active', aiOpen);
}

async function sendAI() {
  const input = document.getElementById('ai-input');
  const msg   = input.value.trim();
  if (!msg) return;
  input.value = '';

  const msgs = document.getElementById('ai-messages');
  msgs.innerHTML += `<div class="ai-msg user">${escHtml(msg)}</div>`;

  const loader = document.createElement('div');
  loader.className = 'ai-loading';
  loader.innerHTML = '<span></span><span></span><span></span>';
  msgs.appendChild(loader);
  msgs.scrollTop = msgs.scrollHeight;

  if (!CONFIG.ANTHROPIC_API_KEY) {
    loader.remove();
    msgs.innerHTML += `<div class="ai-msg assistant">⚠️ No API key set. Add your Anthropic key in <code>src/app.js</code> under <code>CONFIG.ANTHROPIC_API_KEY</code> to enable the AI assistant.</div>`;
    msgs.scrollTop = msgs.scrollHeight;
    return;
  }

  const taskSummary = tasks.slice(0, 20)
    .map(t => `[${t.status}/${t.priority}] "${t.title}" (due:${t.due || 'none'})`)
    .join('\n');

  const systemPrompt = `You are TaskFlow's AI assistant. Be concise and helpful. The user has ${tasks.length} tasks:\n${taskSummary}\nAnswer questions about their tasks, suggest priorities, or help organize work. Keep responses under 120 words.`;

  try {
    const res  = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': CONFIG.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: CONFIG.AI_MODEL,
        max_tokens: 300,
        system: systemPrompt,
        messages: [{ role: 'user', content: msg }],
      }),
    });
    const data  = await res.json();
    const reply = data.content?.find(b => b.type === 'text')?.text || 'Sorry, I could not process that.';
    loader.remove();
    msgs.innerHTML += `<div class="ai-msg assistant">${escHtml(reply)}</div>`;
  } catch (e) {
    loader.remove();
    msgs.innerHTML += `<div class="ai-msg assistant" style="color:var(--danger)">Connection error. Please try again.</div>`;
  }

  msgs.scrollTop = msgs.scrollHeight;
}

// ── Sidebar (Mobile) ───────────────────────────────────────────────────────
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('mobile-open');
}

// ── Utilities ──────────────────────────────────────────────────────────────
function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isOverdue(due) {
  return due && due < new Date().toISOString().slice(0, 10);
}

// ── Event Listeners ────────────────────────────────────────────────────────
document.getElementById('task-modal').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeModal();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
});

// ── Bootstrap ─────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  const session = getSession();
  if (session) {
    loginSuccess(session);
  } else {
    document.getElementById('login-email').focus();
  }
});
