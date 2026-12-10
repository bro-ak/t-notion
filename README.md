# Growth Media

A Notion-inspired notes and task management web application built with React, TypeScript, Vite, Tailwind CSS, Lucide icons, Firebase Authentication, and Cloud Firestore.

## Features

- **Public Home Page**: Visitors see the Growth Media landing page with Sign In and Create Account CTAs before logging in.
- **Email & Google Authentication**: Full email signup (with email verification), email login, password reset, and Google sign-in powered by Firebase Authentication.
- **Default Getting Started Notes Template**: New accounts automatically open directly to the **Getting Started** Notion-style notes template with callouts, scratchpad notes, checklists, and starter tasks.
- **Collapsible Notion-Style Sidebar**: Quick Search (`Ctrl/Cmd + K`), live-counted task views (`All Tasks`, `Today`, `Upcoming`, `High Priority`, `Completed`), pinned Favorites, a nested hierarchical page tree, Trash / Archive, and Sign Out.
- **Document & Task Canvas**: Editable page icon/emoji, toggleable cover banner themes, editable title, breadcrumb trail, and block editor (`Heading`, `Note`, `Checklist`, `Callout`, `Divider`).
- **Multi-View Task Database**:
  - **List / Checklist**: Quick add (`Enter`), completion toggles, inline status & priority controls, duplication, and deletion.
  - **Kanban Board**: Four columns (`To Do`, `In Progress`, `Review`, `Done`) with drag-and-drop and accessible status selectors.
  - **Table View**: Sortable columns (`Task`, `Status`, `Priority`, `Due Date`, `Category & Tags`, `Notes`) with inline editing and live filtering.
- **Light & Dark Mode**: Persisted across sessions with high-contrast, minimal Notion-inspired surfaces.

---

## 1. Local Setup & Running

### Prerequisites
- Node.js 18+ (20+ recommended)
- npm 9+
- A Firebase project configured in `firebase-applet-config.json`

### Enable Email/Password Sign-In in Firebase Console
1. Open the [Firebase Console](https://console.firebase.google.com/) for your project.
2. Go to **Authentication → Sign-in method**.
3. Enable **Email/Password** (and optionally **Google**) and click **Save**.

### Install & Run
```bash
# 1. Install dependencies
npm install

# 2. Start the development server (runs on http://localhost:3000)
npm run dev
```

### Typecheck, Unit Tests & Production Build
```bash
# Run TypeScript typechecking
npm run lint

# Run unit tests
npx tsx --test src/utils/workspace.test.ts

# Build production bundle into dist/
npm run build

# Preview production build locally
npm run preview
```

---

## 2. Deploying to Vercel

### Option A: Deploy via GitHub (Recommended)
1. Push this repository to GitHub (or GitLab / Bitbucket).
2. Sign in to [vercel.com](https://vercel.com) and click **Add New... → Project**.
3. Import your repository.
4. Vercel automatically detects Vite with these settings:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Click **Deploy**, then add your `*.vercel.app` domain under **Authentication → Settings → Authorized domains** in the Firebase Console so login works on your deployed URL.

### Option B: Deploy via Vercel CLI
```bash
npm i -g vercel
vercel login
vercel --prod
```

---

## 3. Data Persistence (Cloud Firestore + JSON Backup)

- **Cloud Sync**: Authenticated users' workspace preferences, pages, document blocks, and tasks are stored privately per user in Cloud Firestore (`/users/{userId}/pages` and `/users/{userId}/tasks`) with strict owner-only security rules (`firestore.rules`).
- **JSON Export / Import**: Click **Backup & Reset** in the bottom-left sidebar to export a `.json` snapshot, import a backup file, or reset to the default **Getting Started** template.
