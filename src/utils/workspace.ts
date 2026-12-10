import type {
  BlockType,
  DocumentBlock,
  Page,
  QuickFilter,
  SortDirection,
  Task,
  TaskCounts,
  TaskPriority,
  TaskSortField,
  TaskStatus,
  WorkspaceState,
} from '../types/workspace';

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  review: 'Review',
  done: 'Done',
};

export const STATUS_ORDER: TaskStatus[] = ['todo', 'in_progress', 'review', 'done'];

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  low: 1,
  medium: 2,
  high: 3,
  urgent: 4,
};

const STATUS_WEIGHT: Record<TaskStatus, number> = {
  todo: 1,
  in_progress: 2,
  review: 3,
  done: 4,
};

export function formatLocalDateISO(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return formatLocalDateISO(dt);
}

export function formatHumanDate(iso: string | null, todayISO: string = formatLocalDateISO()): string {
  if (!iso) return 'No date';
  if (iso === todayISO) return 'Today';
  if (iso === addDaysISO(todayISO, 1)) return 'Tomorrow';
  if (iso === addDaysISO(todayISO, -1)) return 'Yesterday';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function isOverdue(task: Task, todayISO: string = formatLocalDateISO()): boolean {
  if (!task.dueDate || task.status === 'done') return false;
  return task.dueDate < todayISO;
}

export function matchesQuickFilter(
  task: Task,
  filter: QuickFilter,
  todayISO: string = formatLocalDateISO(),
): boolean {
  if (task.isTrashed) return false;
  switch (filter) {
    case 'all':
      return task.status !== 'done';
    case 'today':
      return task.status !== 'done' && task.dueDate !== null && task.dueDate <= todayISO;
    case 'upcoming':
      return task.status !== 'done' && task.dueDate !== null && task.dueDate > todayISO;
    case 'high_priority':
      return task.status !== 'done' && (task.priority === 'high' || task.priority === 'urgent');
    case 'completed':
      return task.status === 'done';
  }
}

export function computeTaskCounts(
  pages: Page[],
  tasks: Task[],
  todayISO: string = formatLocalDateISO(),
): TaskCounts {
  const trashedPageIds = new Set(pages.filter((p) => p.isTrashed).map((p) => p.id));
  const activeTasks = tasks.filter((t) => !t.isTrashed && !trashedPageIds.has(t.pageId));
  const trashedTasksCount = tasks.filter((t) => t.isTrashed).length;
  const trashedPagesCount = pages.filter((p) => p.isTrashed).length;

  return {
    all: activeTasks.filter((t) => matchesQuickFilter(t, 'all', todayISO)).length,
    today: activeTasks.filter((t) => matchesQuickFilter(t, 'today', todayISO)).length,
    upcoming: activeTasks.filter((t) => matchesQuickFilter(t, 'upcoming', todayISO)).length,
    high_priority: activeTasks.filter((t) => matchesQuickFilter(t, 'high_priority', todayISO)).length,
    completed: activeTasks.filter((t) => matchesQuickFilter(t, 'completed', todayISO)).length,
    trash: trashedPagesCount + trashedTasksCount,
  };
}

export function filterTasksByQuery(tasks: Task[], query: string): Task[] {
  const q = query.trim().toLowerCase();
  if (!q) return tasks;
  return tasks.filter(
    (t) =>
      t.title.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      t.notes.toLowerCase().includes(q) ||
      t.tags.some((tag) => tag.toLowerCase().includes(q)),
  );
}

export function sortTasks(
  tasks: Task[],
  field: TaskSortField,
  direction: SortDirection = 'asc',
): Task[] {
  const factor = direction === 'asc' ? 1 : -1;
  return [...tasks].sort((a, b) => {
    let cmp = 0;
    switch (field) {
      case 'order':
        cmp = a.order - b.order;
        break;
      case 'title':
        cmp = a.title.localeCompare(b.title);
        break;
      case 'status':
        cmp = STATUS_WEIGHT[a.status] - STATUS_WEIGHT[b.status];
        break;
      case 'priority':
        cmp = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
        break;
      case 'dueDate': {
        const da = a.dueDate ?? '9999-12-31';
        const db = b.dueDate ?? '9999-12-31';
        cmp = da.localeCompare(db);
        break;
      }
      case 'category':
        cmp = a.category.localeCompare(b.category);
        break;
    }
    if (cmp === 0) {
      return a.order - b.order;
    }
    return cmp * factor;
  });
}

export function getPageBreadcrumbs(pages: Page[], pageId: string): Page[] {
  const map = new Map(pages.map((p) => [p.id, p]));
  const trail: Page[] = [];
  const visited = new Set<string>();
  let current = map.get(pageId);
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    trail.unshift(current);
    current = current.parentId ? map.get(current.parentId) : undefined;
  }
  return trail;
}

export interface PageTreeNode {
  page: Page;
  children: PageTreeNode[];
}

export function buildPageTree(pages: Page[], includeTrashed = false): PageTreeNode[] {
  const visible = pages
    .filter((p) => (includeTrashed ? true : !p.isTrashed))
    .sort((a, b) => a.order - b.order);
  const visibleIds = new Set(visible.map((p) => p.id));
  const childrenMap = new Map<string | null, Page[]>();

  for (const page of visible) {
    const parentKey = page.parentId && visibleIds.has(page.parentId) ? page.parentId : null;
    const list = childrenMap.get(parentKey) ?? [];
    list.push(page);
    childrenMap.set(parentKey, list);
  }

  const toNode = (page: Page): PageTreeNode => ({
    page,
    children: (childrenMap.get(page.id) ?? []).map(toNode),
  });

  return (childrenMap.get(null) ?? []).map(toNode);
}

export function collectDescendantPageIds(pages: Page[], rootId: string): string[] {
  const result: string[] = [rootId];
  const queue = [rootId];
  const seen = new Set(queue);
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const page of pages) {
      if (page.parentId === current && !seen.has(page.id)) {
        seen.add(page.id);
        result.push(page.id);
        queue.push(page.id);
      }
    }
  }
  return result;
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createBlock(type: BlockType, content = ''): DocumentBlock {
  return {
    id: createId('blk'),
    type,
    content,
    ...(type === 'checklist' ? { checked: false } : {}),
  };
}

export function createTaskRecord(
  partial: Partial<Task> & { pageId: string; title: string },
  order: number,
  nowISO: string = new Date().toISOString(),
): Task {
  return {
    id: createId('tsk'),
    pageId: partial.pageId,
    title: partial.title.trim(),
    status: partial.status ?? 'todo',
    priority: partial.priority ?? 'medium',
    dueDate: partial.dueDate ?? null,
    category: partial.category ?? 'General',
    tags: partial.tags ?? [],
    notes: partial.notes ?? '',
    isTrashed: false,
    trashedAt: null,
    createdAt: nowISO,
    updatedAt: nowISO,
    order,
  };
}

export function duplicateTaskRecord(task: Task, nextOrder: number, nowISO: string = new Date().toISOString()): Task {
  return {
    ...task,
    id: createId('tsk'),
    title: `${task.title} (Copy)`,
    tags: [...task.tags],
    createdAt: nowISO,
    updatedAt: nowISO,
    order: nextOrder,
  };
}

export function trashPageInState(state: WorkspaceState, pageId: string, nowISO: string = new Date().toISOString()): WorkspaceState {
  const targetIds = new Set(collectDescendantPageIds(state.pages, pageId));
  const pages = state.pages.map((p) =>
    targetIds.has(p.id) ? { ...p, isTrashed: true, trashedAt: nowISO, isFavorite: false } : p,
  );
  const tasks = state.tasks.map((t) =>
    targetIds.has(t.pageId) ? { ...t, isTrashed: true, trashedAt: nowISO } : t,
  );

  let activeSurface = state.activeSurface;
  if (activeSurface.type === 'page' && targetIds.has(activeSurface.pageId)) {
    const firstActive = pages.find((p) => !p.isTrashed);
    activeSurface = firstActive ? { type: 'page', pageId: firstActive.id } : { type: 'filter', filter: 'all' };
  }

  return { ...state, pages, tasks, activeSurface };
}

export function restorePageInState(state: WorkspaceState, pageId: string): WorkspaceState {
  const pageMap = new Map(state.pages.map((p) => [p.id, p]));
  const target = pageMap.get(pageId);
  if (!target) return state;

  // If parent is also trashed, detach to root so restored page is always visible in tree
  const parentTrashed = target.parentId ? Boolean(pageMap.get(target.parentId)?.isTrashed) : false;

  const pages = state.pages.map((p) => {
    if (p.id === pageId) {
      return {
        ...p,
        parentId: parentTrashed ? null : p.parentId,
        isTrashed: false,
        trashedAt: null,
      };
    }
    return p;
  });

  const tasks = state.tasks.map((t) =>
    t.pageId === pageId && t.isTrashed ? { ...t, isTrashed: false, trashedAt: null } : t,
  );

  return { ...state, pages, tasks };
}

export function searchWorkspace(
  state: WorkspaceState,
  query: string,
): { pages: Page[]; tasks: Task[] } {
  const q = query.trim().toLowerCase();
  const activePages = state.pages.filter((p) => !p.isTrashed);
  const trashedPageIds = new Set(state.pages.filter((p) => p.isTrashed).map((p) => p.id));
  const activeTasks = state.tasks.filter((t) => !t.isTrashed && !trashedPageIds.has(t.pageId));

  if (!q) {
    return {
      pages: activePages.slice(0, 6),
      tasks: activeTasks.slice(0, 8),
    };
  }

  return {
    pages: activePages.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.blocks.some((b) => b.content.toLowerCase().includes(q)),
    ),
    tasks: filterTasksByQuery(activeTasks, q),
  };
}
