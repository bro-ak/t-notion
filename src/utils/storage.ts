import type { WorkspaceState } from '../types/workspace';
import { addDaysISO, formatLocalDateISO } from './workspace';

export const STORAGE_KEY = 'growth_media_workspace_v1';
export const THEME_STORAGE_KEY = 'growth_media_theme_v1';

export function createGettingStartedWorkspaceState(
  todayISO: string = formatLocalDateISO(),
): WorkspaceState {
  const now = new Date().toISOString();
  const tomorrowISO = addDaysISO(todayISO, 1);
  const inThreeDaysISO = addDaysISO(todayISO, 3);
  const yesterdayISO = addDaysISO(todayISO, -1);

  return {
    version: 1,
    workspaceName: 'Growth Media',
    theme: 'light',
    sidebarOpen: true,
    activeSurface: { type: 'page', pageId: 'page_getting_started' },
    filterViewMode: 'list',
    pages: [
      {
        id: 'page_getting_started',
        parentId: null,
        title: 'Getting Started',
        icon: '👋',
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
            id: 'blk_gs_callout',
            type: 'callout',
            content:
              'Welcome to Growth Media. This default notes template helps you capture quick notes, organize checklists, and track tasks across List, Kanban Board, and Table views.',
          },
          {
            id: 'blk_gs_heading',
            type: 'heading',
            content: 'Quick Notes & Scratchpad',
          },
          {
            id: 'blk_gs_text',
            type: 'text',
            content:
              'Click any line to write notes, summarize meetings, or outline weekly goals. Use the toolbar below to insert headings, checklists, callouts, or dividers anytime.',
          },
          {
            id: 'blk_gs_check_1',
            type: 'checklist',
            content: 'Click the page icon or cover banner to personalize this template',
            checked: true,
          },
          {
            id: 'blk_gs_check_2',
            type: 'checklist',
            content: 'Create a nested sub-page from the left sidebar',
            checked: false,
          },
          {
            id: 'blk_gs_check_3',
            type: 'checklist',
            content: 'Try switching your tasks between List, Board, and Table views below',
            checked: false,
          },
          {
            id: 'blk_gs_divider',
            type: 'divider',
            content: '',
          },
        ],
      },
      {
        id: 'page_quick_notes',
        parentId: null,
        title: 'Quick Notes',
        icon: '📝',
        cover: 'slate',
        isFavorite: false,
        isExpanded: true,
        isTrashed: false,
        trashedAt: null,
        defaultTaskView: 'list',
        order: 1,
        createdAt: now,
        updatedAt: now,
        blocks: [
          {
            id: 'blk_qn_heading',
            type: 'heading',
            content: 'Daily Notes',
          },
          {
            id: 'blk_qn_text',
            type: 'text',
            content:
              'Jot down fast thoughts, links, and action items here. Everything syncs automatically to your Growth Media account.',
          },
        ],
      },
    ],
    tasks: [
      {
        id: 'tsk_gs_1',
        pageId: 'page_getting_started',
        title: 'Write your first note or project brief in Getting Started',
        status: 'in_progress',
        priority: 'high',
        dueDate: todayISO,
        category: 'Onboarding',
        tags: ['Notes', 'Start'],
        notes: 'Click any document block above to edit text, reorder sections, or add checklists.',
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        order: 0,
      },
      {
        id: 'tsk_gs_2',
        pageId: 'page_getting_started',
        title: 'Organize priorities in the Kanban Board view',
        status: 'todo',
        priority: 'medium',
        dueDate: tomorrowISO,
        category: 'Workflow',
        tags: ['Board'],
        notes: 'Switch to Board view and drag cards between To Do, In Progress, Review, and Done.',
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        order: 1,
      },
      {
        id: 'tsk_gs_3',
        pageId: 'page_getting_started',
        title: 'Press Cmd/Ctrl + K to test instant workspace search',
        status: 'review',
        priority: 'urgent',
        dueDate: todayISO,
        category: 'Shortcuts',
        tags: ['Search'],
        notes: 'Jump directly to any page or task from anywhere in Growth Media.',
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        order: 2,
      },
      {
        id: 'tsk_gs_4',
        pageId: 'page_getting_started',
        title: 'Create your Growth Media account',
        status: 'done',
        priority: 'low',
        dueDate: yesterdayISO,
        category: 'Account',
        tags: ['Setup'],
        notes: 'Your pages and tasks now persist securely with cloud sync.',
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        order: 3,
      },
      {
        id: 'tsk_qn_1',
        pageId: 'page_quick_notes',
        title: 'Outline next week focus areas',
        status: 'todo',
        priority: 'medium',
        dueDate: inThreeDaysISO,
        category: 'Planning',
        tags: ['Weekly'],
        notes: 'Keep top three priorities visible in Today & Upcoming views.',
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        order: 4,
      },
    ],
  };
}

export const createInitialWorkspaceState = createGettingStartedWorkspaceState;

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
    return createGettingStartedWorkspaceState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createGettingStartedWorkspaceState();
    const parsed: unknown = JSON.parse(raw);
    if (!isValidWorkspaceState(parsed)) {
      return createGettingStartedWorkspaceState();
    }
    return { ...parsed, workspaceName: 'Growth Media' };
  } catch {
    return createGettingStartedWorkspaceState();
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

export function parseWorkspaceBackup(
  jsonText: string,
): { ok: true; state: WorkspaceState } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    if (!isValidWorkspaceState(parsed)) {
      return { ok: false, error: 'Backup file does not match the Growth Media schema.' };
    }
    return { ok: true, state: { ...parsed, workspaceName: 'Growth Media' } };
  } catch {
    return { ok: false, error: 'Invalid JSON file. Please select a valid backup JSON.' };
  }
}
