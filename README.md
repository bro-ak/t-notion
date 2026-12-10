# Akib Task Manager

A Notion-inspired task and workspace management application built with React, TypeScript, Vite, Tailwind CSS, and Lucide icons. Designed to run locally out of the box with zero external API keys or database setup required.

## Features

- **Collapsible Notion-Style Sidebar**: Quick Search (`Ctrl/Cmd + K`), live-counted task views (`All Tasks`, `Today`, `Upcoming`, `High Priority`, `Completed`), pinned Favorites, a nested hierarchical page tree, and a Trash / Archive view.
- **Document & Task Canvas**: Editable page icon/emoji, toggleable cover banner themes, editable title, breadcrumb trail, and block editor (`Heading`, `Note`, `Checklist`, `Callout`, `Divider`).
- **Multi-View Task Database**:
  - **List / Checklist**: Quick add (`Enter`), completion toggles, inline status & priority controls, duplication, and deletion.
  - **Kanban Board**: Four columns (`To Do`, `In Progress`, `Review`, `Done`) with drag-and-drop and accessible status selectors.
  - **Table View**: Sortable columns (`Task`, `Status`, `Priority`, `Due Date`, `Category & Tags`, `Notes`) with inline editing and live filtering.
- **Light & Dark Mode**: High-contrast, minimal Notion-inspired surfaces persisted alongside workspace state.

---

## 1. Local Setup & Running

### Prerequisites
- Node.js 18+ (20+ recommended)
- npm 9+

### Install & Run
```bash
# 1. Install dependencies
npm install

# 2. Start the development server (runs on http://localhost:3000)
npm run dev
```

### Typecheck & Production Build
```bash
# Run TypeScript typechecking
npm run lint

# Build production bundle into dist/
npm run build

# Preview production build locally
npm run preview
```

---

## 2. Deploying to Vercel

This project is a standard Vite + React static SPA and deploys cleanly to Vercel with zero environment variables required.

### Option A: Deploy via GitHub (Recommended)
1. Push this repository to GitHub (or GitLab / Bitbucket).
2. Sign in to [vercel.com](https://vercel.com) and click **Add New... → Project**.
3. Import your repository.
4. Vercel automatically detects Vite with these settings:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Click **Deploy**. Your app will be live on a `*.vercel.app` URL in ~30 seconds.

### Option B: Deploy via Vercel CLI
```bash
# 1. Install the Vercel CLI globally (if not installed)
npm i -g vercel

# 2. Authenticate with Vercel
vercel login

# 3. Deploy to preview, or deploy directly to production
vercel --prod
```
When prompted for build settings, accept the Vite defaults (`npm run build` and `dist`).

---

## 3. Data Persistence (`localStorage` + JSON Backup)

- **Automatic Browser Persistence**: All pages, document blocks, tasks, theme selection, and sidebar preferences are stored automatically in `window.localStorage` under the key `akib_task_manager_workspace_v1`.
- **JSON Export / Import**: Click **Backup & Reset** in the bottom-left sidebar to:
  - **Export JSON**: Download a complete `.json` snapshot of your workspace.
  - **Import JSON**: Restore or migrate a previously exported backup file (validated against the workspace schema).
  - **Reset Demo Data**: Restore the workspace to its initial sample pages and tasks.
- **Database Extensibility**: Persistence logic is isolated in `src/utils/storage.ts` and `src/hooks/useWorkspace.ts`, making it straightforward to swap `localStorage` for a backend database later.
