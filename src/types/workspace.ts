export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type TaskViewMode = 'list' | 'board' | 'table';

export type QuickFilter = 'all' | 'today' | 'upcoming' | 'high_priority' | 'completed';

export type BlockType = 'heading' | 'text' | 'checklist' | 'callout' | 'divider';

export type CoverTheme = 'none' | 'slate' | 'cobalt' | 'sage' | 'amber' | 'dusk' | 'ink';

export type ThemeMode = 'light' | 'dark';

export interface DocumentBlock {
  id: string;
  type: BlockType;
  content: string;
  checked?: boolean;
}

export interface Page {
  id: string;
  parentId: string | null;
  title: string;
  icon: string;
  cover: CoverTheme;
  isFavorite: boolean;
  isExpanded: boolean;
  isTrashed: boolean;
  trashedAt: string | null;
  defaultTaskView: TaskViewMode;
  blocks: DocumentBlock[];
  createdAt: string;
  updatedAt: string;
  order: number;
}

export interface Task {
  id: string;
  pageId: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null; // YYYY-MM-DD
  category: string;
  tags: string[];
  notes: string;
  isTrashed: boolean;
  trashedAt: string | null;
  createdAt: string;
  updatedAt: string;
  order: number;
}

export type ActiveSurface =
  | { type: 'page'; pageId: string }
  | { type: 'filter'; filter: QuickFilter }
  | { type: 'trash' };

export interface WorkspaceState {
  version: number;
  workspaceName: string;
  theme: ThemeMode;
  sidebarOpen: boolean;
  activeSurface: ActiveSurface;
  filterViewMode: TaskViewMode;
  pages: Page[];
  tasks: Task[];
}

export type TaskSortField = 'order' | 'title' | 'status' | 'priority' | 'dueDate' | 'category';
export type SortDirection = 'asc' | 'desc';

export interface TaskCounts {
  all: number;
  today: number;
  upcoming: number;
  high_priority: number;
  completed: number;
  trash: number;
}
