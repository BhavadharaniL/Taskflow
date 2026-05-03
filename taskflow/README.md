# TaskFlow 🗂️

A production-grade task management web application with user authentication, full CRUD, Kanban board, and an AI assistant powered by Claude.

## ✨ Features

- **User Authentication** — Sign up, sign in, and a one-click demo account. Credentials are stored securely in localStorage with per-user task isolation.
- **Full CRUD** — Create, update, and delete tasks with title, description, priority, category, due date, and status.
- **List View** — Filter by status/priority, sort by date/due/priority, live search.
- **Kanban Board** — Drag-friendly columns for To Do / In Progress / Done.
- **Stats Dashboard** — Live summary cards (total, completed, in-progress, high priority).
- **AI Assistant** — Powered by Claude (Anthropic). Ask it to summarize your tasks, suggest priorities, or help plan your work.
- **Responsive Design** — Works on desktop and mobile. Sidebar collapses to a drawer on small screens.

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/your-username/taskflow.git
cd taskflow
```

### 2. Open in browser

This is a pure HTML/CSS/JS app — no build step required.

```bash
# Option A: just open the file
open index.html

# Option B: serve locally (recommended to avoid CORS issues with AI)
npx serve .
# or
python3 -m http.server 8080
```

Then visit `http://localhost:8080` (or `http://localhost:3000` with `serve`).

### 3. Enable AI Assistant (optional)

1. Get an API key from [console.anthropic.com](https://console.anthropic.com)
2. Open `src/app.js`
3. Set your key in the config block at the top:

```js
const CONFIG = {
  ANTHROPIC_API_KEY: 'sk-ant-your-key-here',
  AI_MODEL: 'claude-sonnet-4-20250514',
};
```

> **Note:** For production, never expose your API key in client-side code. Use a backend proxy instead.

## 📁 Project Structure

```
taskflow/
├── index.html       # App shell, auth screen, modal, and layout
├── src/
│   ├── style.css    # All styles (dark theme, responsive, components)
│   └── app.js       # All logic (auth, CRUD, rendering, AI)
└── README.md
```

## 🛠️ Tech Stack

| Layer     | Technology                        |
|-----------|-----------------------------------|
| Frontend  | Vanilla HTML, CSS, JavaScript     |
| Storage   | localStorage (client-side)        |
| Fonts     | Google Fonts (Syne, DM Serif, DM Mono) |
| AI        | Anthropic Claude API              |

## 🔐 Authentication Notes

- Passwords are stored in plain text in localStorage (demo only).
- For a production app, replace localStorage auth with a proper backend (e.g., Firebase Auth, Supabase, or a custom Node.js API).

## 📦 Deploying to GitHub Pages

```bash
git init
git add .
git commit -m "Initial commit – TaskFlow app"
git branch -M main
git remote add origin https://github.com/your-username/taskflow.git
git push -u origin main
```

Then go to **Settings → Pages → Source: Deploy from branch (main / root)** and your app will be live at `https://your-username.github.io/taskflow`.

## 🗺️ Roadmap

- [ ] Backend with Node.js + Express + PostgreSQL
- [ ] Real-time updates via WebSockets
- [ ] Drag-and-drop Kanban columns
- [ ] Task comments and attachments
- [ ] Team collaboration and assignments
- [ ] Email/push notifications for due dates

## 📄 License

MIT — free to use and modify.
