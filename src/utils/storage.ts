import type { WorkspaceState } from '../types/workspace';
import { addDaysISO, formatLocalDateISO } from './workspace';

export const STORAGE_KEY = 'akib_task_manager_workspace_v1';

export function createInitialWorkspaceState(todayISO: string = formatLocalDateISO()): WorkspaceState {
  const now = new Date().toISOString();
  const tomorrowISO = addDaysISO(todayISO, 1);
  const inThreeDaysISO = addDaysISO(todayISO, 3);
  const nextWeekISO = addDaysISO(todayISO, 7);
  const yesterdayISO = addDaysISO(todayISO, -1);

  return {
    version: 1,
    workspaceName: 'Akib Task Manager',
    theme: 'light',
    sidebarOpen: true,
    activeSurface: { type: 'page', pageId: 'page_roadmap' },
    filterViewMode: 'list',
    pages: [
      {
        id: 'page_roadmap',
        parentId: null,
        title: 'Product Launch & Q2 Roadmap',
        icon: '🧭',
        cover: 'cobalt',
        isFavorite: true,
        isExpanded: true,
        isTrashed: false,
        trashedAt: null,
        defaultTaskView: 'list',
        order: 0,
        createdAt: now,
        updatedAt: now,
        blocks: [
          {
            id: 'blk_1',
            type: 'callout',
            content:
              'Primary launch milestone is scheduled for this Friday. Keep high-priority deliverables unblocked and update statuses directly in the board or table below.',
          },
          {
            id: 'blk_2',
            type: 'heading',
            content: 'Key Objectives',
          },
          {
            id: 'blk_3',
            type: 'text',
            content:
              'Consolidate sprint deliverables, finalize QA checklists, and coordinate stakeholder sign-off across engineering and design.',
          },
          {
            id: 'blk_4',
            type: 'checklist',
            content: 'Confirm production domain & SSL certificates',
            checked: true,
          },
          {
            id: 'blk_5',
            type: 'checklist',
            content: 'Verify export/import backup compatibility across browsers',
            checked: false,
          },
          {
            id: 'blk_6',
            type: 'divider',
            content: '',
          },
        ],
      },
      {
        id: 'page_design_system',
        parentId: 'page_roadmap',
        title: 'Design System Audit',
        icon: '📐',
        cover: 'slate',
        isFavorite: false,
        isExpanded: true,
        isTrashed: false,
        trashedAt: null,
        defaultTaskView: 'board',
        order: 1,
        createdAt: now,
        updatedAt: now,
        blocks: [
          {
            id: 'blk_ds_1',
            type: 'heading',
            content: 'Typography & Contrast Review',
          },
          {
            id: 'blk_ds_2',
            type: 'text',
            content:
              'Ensure Light and Dark surfaces meet WCAG AA readability, with tabular numbers aligned across all table columns.',
          },
        ],
      },
      {
        id: 'page_sprint_notes',
        parentId: 'page_roadmap',
        title: 'Release Checklist & Runbook',
        icon: '📋',
        cover: 'none',
        isFavorite: false,
        isExpanded: true,
        isTrashed: false,
        trashedAt: null,
        defaultTaskView: 'table',
        order: 2,
        createdAt: now,
        updatedAt: now,
        blocks: [
          {
            id: 'blk_rl_1',
            type: 'callout',
            content: 'Run typecheck and production build before tagging the release branch.',
          },
          {
            id: 'blk_rl_2',
            type: 'checklist',
            content: 'Verify zero console errors in clean browser session',
            checked: true,
          },
        ],
      },
      {
        id: 'page_personal',
        parentId: null,
        title: 'Weekly Focus & Deep Work',
        icon: '⚡',
        cover: 'sage',
        isFavorite: true,
        isExpanded: true,
        isTrashed: false,
        trashedAt: null,
        defaultTaskView: 'list',
        order: 3,
        createdAt: now,
        updatedAt: now,
        blocks: [
          {
            id: 'blk_pw_1',
            type: 'heading',
            content: 'Morning Priorities',
          },
          {
            id: 'blk_pw_2',
            type: 'text',
            content:
              'Reserve 9:00–11:30 AM for uninterrupted architecture work before reviewing pull requests and team messages.',
          },
        ],
      },
      {
        id: 'page_reading',
        parentId: null,
        title: 'Engineering Architecture Notes',
        icon: '📚',
        cover: 'amber',
        isFavorite: false,
        isExpanded: true,
        isTrashed: false,
        trashedAt: null,
        defaultTaskView: 'table',
        order: 4,
        createdAt: now,
        updatedAt: now,
        blocks: [
          {
            id: 'blk_eng_1',
            type: 'heading',
            content: 'Local-First Storage Strategy',
          },
          {
            id: 'blk_eng_2',
            type: 'text',
            content:
              'State is normalized into Pages and Tasks so migrating from localStorage to a remote database later requires swapping only the persistence adapter.',
          },
        ],
      },
    ],
    tasks: [
      {
        id: 'tsk_1',
        pageId: 'page_roadmap',
        title: 'Finalize onboarding flow & keyboard shortcut hints',
        status: 'in_progress',
        priority: 'urgent',
        dueDate: todayISO,
        category: 'Product',
        tags: ['UX', 'Launch'],
        notes: 'Double check Cmd/Ctrl+K modal focus trap and Escape dismissal.',
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        order: 0,
      },
      {
        id: 'tsk_2',
        pageId: 'page_roadmap',
        title: 'Publish Vercel deployment guide in README',
        status: 'review',
        priority: 'high',
        dueDate: todayISO,
        category: 'Docs',
        tags: ['Deployment', 'Vercel'],
        notes: 'Include both GitHub integration and Vercel CLI walkthrough.',
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        order: 1,
      },
      {
        id: 'tsk_3',
        pageId: 'page_roadmap',
        title: 'Verify drag-and-drop column transitions on Kanban board',
        status: 'todo',
        priority: 'high',
        dueDate: tomorrowISO,
        category: 'Engineering',
        tags: ['QA', 'Board'],
        notes: 'Test both pointer drag-and-drop and accessible keyboard status selectors.',
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        order: 2,
      },
      {
        id: 'tsk_4',
        pageId: 'page_roadmap',
        title: 'Review mobile drawer spacing at 390px viewport',
        status: 'done',
        priority: 'medium',
        dueDate: yesterdayISO,
        category: 'Design',
        tags: ['Responsive'],
        notes: 'Confirmed zero horizontal overflow across list, board, and table views.',
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        order: 3,
      },
      {
        id: 'tsk_5',
        pageId: 'page_design_system',
        title: 'Audit dark mode border contrast on nested panels',
        status: 'in_progress',
        priority: 'high',
        dueDate: tomorrowISO,
        category: 'Design',
        tags: ['Dark Mode', 'A11y'],
        notes: 'Maintain <= 12% surface contrast delta while keeping hairlines crisp.',
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        order: 4,
      },
      {
        id: 'tsk_6',
        pageId: 'page_design_system',
        title: 'Standardize tabular numeral formatting in table cells',
        status: 'done',
        priority: 'low',
        dueDate: yesterdayISO,
        category: 'Design',
        tags: ['Typography'],
        notes: 'Applied JetBrains Mono + tabular-nums to dates and task counters.',
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        order: 5,
      },
      {
        id: 'tsk_7',
        pageId: 'page_sprint_notes',
        title: 'Run production build and verify zero TypeScript errors',
        status: 'todo',
        priority: 'urgent',
        dueDate: todayISO,
        category: 'Release',
        tags: ['CI', 'TypeScript'],
        notes: 'Verify npm run lint and npm run build exit cleanly.',
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        order: 6,
      },
      {
        id: 'tsk_8',
        pageId: 'page_personal',
        title: 'Plan weekly sprint backlog & archive completed items',
        status: 'todo',
        priority: 'medium',
        dueDate: inThreeDaysISO,
        category: 'Planning',
        tags: ['Routine'],
        notes: 'Review upcoming due dates and clear stale draft notes.',
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        order: 7,
      },
      {
        id: 'tsk_9',
        pageId: 'page_reading',
        title: 'Evaluate optional cloud sync adapter interface',
        status: 'todo',
        priority: 'low',
        dueDate: nextWeekISO,
        category: 'Architecture',
        tags: ['Storage'],
        notes: 'Keep localStorage adapter decoupled behind clean serialize/deserialize helpers.',
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        order: 8,
      },
    ],
  };
}

export function isValidWorkspaceState(data: unknown): data is WorkspaceState {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Record<string, unknown>;
  if (
    typeof candidate.workspaceName !== 'string' ||
    !Array.isArray(candidate.pages) ||
    !Array.isArray(candidate.tasks)
  ) {
    return false;
  }
  const pagesValid = candidate.pages.every(
    (p) =>
      p &&
      typeof p === 'object' &&
      typeof (p as Record<string, unknown>).id === 'string' &&
      typeof (p as Record<string, unknown>).title === 'string' &&
      Array.isArray((p as Record<string, unknown>).blocks),
  );
  const tasksValid = candidate.tasks.every(
    (t) =>
      t &&
      typeof t === 'object' &&
      typeof (t as Record<string, unknown>).id === 'string' &&
      typeof (t as Record<string, unknown>).pageId === 'string' &&
      typeof (t as Record<string, unknown>).title === 'string',
  );
  return pagesValid && tasksValid;
}

export function loadWorkspaceState(): WorkspaceState {
  if (typeof window === 'undefined') {
    return createInitialWorkspaceState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialWorkspaceState();
    const parsed: unknown = JSON.parse(raw);
    if (!isValidWorkspaceState(parsed)) {
      return createInitialWorkspaceState();
    }
    return parsed;
  } catch {
    return createInitialWorkspaceState();
  }
}

export function saveWorkspaceState(state: WorkspaceState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function serializeWorkspaceBackup(state: WorkspaceState): string {
  return JSON.stringify(state, null, 2);
}

export function parseWorkspaceBackup(jsonText: string): { ok: true; state: WorkspaceState } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    if (!isValidWorkspaceState(parsed)) {
      return { ok: false, error: 'Backup file does not match the Akib Task Manager schema.' };
    }
    return { ok: true, state: parsed };
  } catch {
    return { ok: false, error: 'Invalid JSON file. Please select a valid backup JSON.' };
  }
}
