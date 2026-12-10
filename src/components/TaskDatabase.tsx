import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  Calendar,
  Check,
  Copy,
  Kanban,
  ListTodo,
  Plus,
  Search,
  Table as TableIcon,
  Trash2,
} from 'lucide-react';
import type {
  Page,
  SortDirection,
  Task,
  TaskPriority,
  TaskSortField,
  TaskStatus,
  TaskViewMode,
} from '../types/workspace';
import {
  filterTasksByQuery,
  formatHumanDate,
  isOverdue,
  PRIORITY_LABELS,
  sortTasks,
  STATUS_LABELS,
  STATUS_ORDER,
} from '../utils/workspace';

interface TaskDatabaseProps {
  headingTitle: string;
  headingSubtitle?: string;
  tasks: Task[];
  pages: Page[];
  defaultPageId: string;
  showPageColumn?: boolean;
  viewMode: TaskViewMode;
  onChangeViewMode: (mode: TaskViewMode) => void;
  onCreateTask: (input: Partial<Task> & { pageId: string; title: string }) => string | null;
  onUpdateTask: (taskId: string, patch: Partial<Task>) => void;
  onToggleTaskDone: (taskId: string) => void;
  onDuplicateTask: (taskId: string) => void;
  onTrashTask: (taskId: string) => void;
  onSelectTask: (task: Task) => void;
}

const PRIORITY_TEXT_CLASS: Record<TaskPriority, string> = {
  low: 'text-stone-500 dark:text-stone-400',
  medium: 'text-blue-700 dark:text-blue-400',
  high: 'text-amber-700 dark:text-amber-400',
  urgent: 'text-red-600 dark:text-red-400 font-semibold',
};

const STATUS_TEXT_CLASS: Record<TaskStatus, string> = {
  todo: 'text-stone-600 dark:text-stone-300',
  in_progress: 'text-blue-700 dark:text-blue-400',
  review: 'text-amber-700 dark:text-amber-400',
  done: 'text-emerald-700 dark:text-emerald-400',
};

export function TaskDatabase({
  headingTitle,
  headingSubtitle,
  tasks,
  pages,
  defaultPageId,
  showPageColumn = false,
  viewMode,
  onChangeViewMode,
  onCreateTask,
  onUpdateTask,
  onToggleTaskDone,
  onDuplicateTask,
  onTrashTask,
  onSelectTask,
}: TaskDatabaseProps) {
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState<TaskPriority>('medium');
  const [quickDueDate, setQuickDueDate] = useState('');
  const [quickPageId, setQuickPageId] = useState(defaultPageId);
  const [quickError, setQuickError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');

  const [sortField, setSortField] = useState<TaskSortField>('order');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');

  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);
  const [columnQuickAdd, setColumnQuickAdd] = useState<Record<TaskStatus, string>>({
    todo: '',
    in_progress: '',
    review: '',
    done: '',
  });

  const activePages = useMemo(() => pages.filter((p) => !p.isTrashed), [pages]);
  const pageMap = useMemo(() => new Map(pages.map((p) => [p.id, p])), [pages]);

  const effectiveQuickPageId =
    activePages.some((p) => p.id === quickPageId) ? quickPageId : defaultPageId;

  const filteredTasks = useMemo(() => {
    let list = filterTasksByQuery(tasks, searchQuery);
    if (statusFilter !== 'all') {
      list = list.filter((t) => t.status === statusFilter);
    }
    if (priorityFilter !== 'all') {
      list = list.filter((t) => t.priority === priorityFilter);
    }
    return sortTasks(list, sortField, sortDir);
  }, [tasks, searchQuery, statusFilter, priorityFilter, sortField, sortDir]);

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) {
      setQuickError('Enter a task title before adding.');
      return;
    }
    setQuickError('');
    onCreateTask({
      pageId: showPageColumn ? effectiveQuickPageId : defaultPageId,
      title: trimmed,
      priority: quickPriority,
      dueDate: quickDueDate || null,
      status: 'todo',
    });
    setQuickTitle('');
    setQuickDueDate('');
  };

  const handleColumnQuickAdd = (status: TaskStatus) => {
    const val = columnQuickAdd[status].trim();
    if (!val) return;
    onCreateTask({
      pageId: showPageColumn ? effectiveQuickPageId : defaultPageId,
      title: val,
      status,
      priority: 'medium',
    });
    setColumnQuickAdd((prev) => ({ ...prev, [status]: '' }));
  };

  const handleSortToggle = (field: TaskSortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const handleDropOnColumn = (targetStatus: TaskStatus) => {
    if (draggedTaskId) {
      onUpdateTask(draggedTaskId, { status: targetStatus });
    }
    setDraggedTaskId(null);
    setDragOverStatus(null);
  };

  const completedCount = useMemo(
    () => tasks.filter((t) => t.status === 'done').length,
    [tasks],
  );

  return (
    <section
      aria-label="Task database"
      className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8"
    >
      {/* Database Header & View Switcher */}
      <div className="flex flex-col gap-3 border-b border-stone-200 pb-4 dark:border-stone-800 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-baseline gap-2.5">
            <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-stone-100">
              {headingTitle}
            </h2>
            <span className="font-mono text-xs tabular-nums text-stone-500 dark:text-stone-400">
              {filteredTasks.length} of {tasks.length} · {completedCount} done
            </span>
          </div>
          {headingSubtitle && (
            <p className="mt-0.5 text-sm text-stone-500 dark:text-stone-400">
              {headingSubtitle}
            </p>
          )}
        </div>

        {/* View Switcher Segmented Control */}
        <div
          role="tablist"
          aria-label="Task view mode"
          className="inline-flex w-fit items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 p-1 dark:border-stone-800 dark:bg-[#181A1F]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'list'}
            onClick={() => onChangeViewMode('list')}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              viewMode === 'list'
                ? 'bg-white text-stone-950 shadow-sm dark:bg-stone-800 dark:text-stone-50'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
            }`}
          >
            <ListTodo className="h-3.5 w-3.5" />
            <span>List</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'board'}
            onClick={() => onChangeViewMode('board')}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              viewMode === 'board'
                ? 'bg-white text-stone-950 shadow-sm dark:bg-stone-800 dark:text-stone-50'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
            }`}
          >
            <Kanban className="h-3.5 w-3.5" />
            <span>Board</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'table'}
            onClick={() => onChangeViewMode('table')}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              viewMode === 'table'
                ? 'bg-white text-stone-950 shadow-sm dark:bg-stone-800 dark:text-stone-50'
                : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
            }`}
          >
            <TableIcon className="h-3.5 w-3.5" />
            <span>Table</span>
          </button>
        </div>
      </div>

      {/* Quick Add & Filter Toolbar */}
      <div className="mt-4 space-y-3">
        <form onSubmit={handleQuickAddSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => {
                setQuickTitle(e.target.value);
                if (quickError) setQuickError('');
              }}
              placeholder="Add a task and press Enter..."
              aria-label="New task title"
              className="h-10 w-full rounded-lg border border-stone-200 bg-white px-3.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-blue-600 focus:outline-none dark:border-stone-800 dark:bg-[#181A1F] dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:border-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {showPageColumn && activePages.length > 0 && (
              <select
                value={effectiveQuickPageId}
                onChange={(e) => setQuickPageId(e.target.value)}
                aria-label="New task page"
                className="h-10 rounded-lg border border-stone-200 bg-white px-2.5 text-xs font-medium text-stone-700 focus:border-blue-600 focus:outline-none dark:border-stone-800 dark:bg-[#181A1F] dark:text-stone-200"
              >
                {activePages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.icon} {p.title || 'Untitled'}
                  </option>
                ))}
              </select>
            )}

            <select
              value={quickPriority}
              onChange={(e) => setQuickPriority(e.target.value as TaskPriority)}
              aria-label="New task priority"
              className="h-10 rounded-lg border border-stone-200 bg-white px-2.5 text-xs font-medium text-stone-700 focus:border-blue-600 focus:outline-none dark:border-stone-800 dark:bg-[#181A1F] dark:text-stone-200"
            >
              <option value="low">Low priority</option>
              <option value="medium">Medium priority</option>
              <option value="high">High priority</option>
              <option value="urgent">Urgent</option>
            </select>

            <input
              type="date"
              value={quickDueDate}
              onChange={(e) => setQuickDueDate(e.target.value)}
              aria-label="New task due date"
              className="h-10 rounded-lg border border-stone-200 bg-white px-2.5 font-mono text-xs text-stone-700 focus:border-blue-600 focus:outline-none dark:border-stone-800 dark:bg-[#181A1F] dark:text-stone-200"
            />

            <button
              type="submit"
              className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-4 text-xs font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#121417]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add task</span>
            </button>
          </div>
        </form>

        {quickError && (
          <p role="alert" className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{quickError}</span>
          </p>
        )}

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter tasks by title, tag, or note..."
              aria-label="Filter tasks"
              className="h-9 w-full rounded-md border border-stone-200 bg-stone-50/70 pl-8 pr-3 text-xs text-stone-800 placeholder:text-stone-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-stone-800 dark:bg-[#181A1F] dark:text-stone-200 dark:placeholder:text-stone-500 dark:focus:bg-[#181A1F]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'all')}
              aria-label="Filter by status"
              className="h-9 rounded-md border border-stone-200 bg-white px-2.5 text-xs text-stone-700 focus:border-blue-600 focus:outline-none dark:border-stone-800 dark:bg-[#181A1F] dark:text-stone-200"
            >
              <option value="all">All statuses</option>
              {STATUS_ORDER.map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st]}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
              aria-label="Filter by priority"
              className="h-9 rounded-md border border-stone-200 bg-white px-2.5 text-xs text-stone-700 focus:border-blue-600 focus:outline-none dark:border-stone-800 dark:bg-[#181A1F] dark:text-stone-200"
            >
              <option value="all">All priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            {(searchQuery || statusFilter !== 'all' || priorityFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setPriorityFilter('all');
                }}
                className="h-9 whitespace-nowrap rounded-md px-2.5 text-xs font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredTasks.length === 0 && viewMode !== 'board' ? (
        <div className="mt-6 rounded-xl border border-dashed border-stone-200 px-6 py-12 text-center dark:border-stone-800">
          <p className="font-display text-sm font-semibold text-stone-800 dark:text-stone-200">
            No tasks match this view
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Add a new task above or clear active filters to inspect remaining items.
          </p>
        </div>
      ) : null}

      {/* VIEW 1: LIST / CHECKLIST */}
      {viewMode === 'list' && filteredTasks.length > 0 && (
        <div className="mt-4 divide-y divide-stone-200 border-t border-b border-stone-200 dark:divide-stone-800 dark:border-stone-800">
          {filteredTasks.map((task) => {
            const done = task.status === 'done';
            const overdue = isOverdue(task);
            const page = pageMap.get(task.pageId);

            return (
              <div
                key={task.id}
                className="group flex flex-col gap-2 py-2.5 transition-colors hover:bg-stone-50/80 dark:hover:bg-[#181A1F]/80 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-2"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={done}
                    aria-label={`Mark "${task.title}" as ${done ? 'to do' : 'done'}`}
                    onClick={() => onToggleTaskDone(task.id)}
                    className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors sm:mt-0 ${
                      done
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-stone-300 bg-white hover:border-stone-500 dark:border-stone-600 dark:bg-transparent dark:hover:border-stone-400'
                    }`}
                  >
                    {done && <Check className="h-3 w-3 stroke-[3]" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onSelectTask(task)}
                      className={`block w-full truncate text-left text-sm font-medium transition-colors hover:text-blue-600 dark:hover:text-blue-400 ${
                        done
                          ? 'text-stone-400 line-through dark:text-stone-500'
                          : 'text-stone-900 dark:text-stone-100'
                      }`}
                    >
                      {task.title}
                    </button>

                    {/* Zero-pill unboxed metadata line */}
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-500 dark:text-stone-400">
                      <span className={PRIORITY_TEXT_CLASS[task.priority]}>
                        {PRIORITY_LABELS[task.priority]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-mono tabular-nums ${
                          overdue ? 'font-medium text-red-600 dark:text-red-400' : ''
                        }`}
                      >
                        {formatHumanDate(task.dueDate)}
                      </span>
                      {task.category && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{task.category}</span>
                        </>
                      )}
                      {task.tags.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{task.tags.join(', ')}</span>
                        </>
                      )}
                      {showPageColumn && page && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {page.icon} {page.title}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Inline Quick Controls */}
                <div className="flex shrink-0 items-center gap-1.5 pl-7 sm:pl-0">
                  <select
                    value={task.status}
                    onChange={(e) =>
                      onUpdateTask(task.id, { status: e.target.value as TaskStatus })
                    }
                    aria-label={`Status for ${task.title}`}
                    className={`h-8 rounded border border-stone-200 bg-white px-2 text-xs font-medium focus:border-blue-600 focus:outline-none dark:border-stone-800 dark:bg-[#181A1F] ${STATUS_TEXT_CLASS[task.status]}`}
                  >
                    {STATUS_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => onDuplicateTask(task.id)}
                    aria-label={`Duplicate "${task.title}"`}
                    title="Duplicate task"
                    className="flex h-8 w-8 items-center justify-center rounded text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-800 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onTrashTask(task.id)}
                    aria-label={`Delete "${task.title}"`}
                    title="Move to trash"
                    className="flex h-8 w-8 items-center justify-center rounded text-stone-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: KANBAN BOARD */}
      {viewMode === 'board' && (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STATUS_ORDER.map((columnStatus) => {
            const columnTasks = filteredTasks.filter((t) => t.status === columnStatus);
            const isDropTarget = dragOverStatus === columnStatus;

            return (
              <div
                key={columnStatus}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverStatus !== columnStatus) {
                    setDragOverStatus(columnStatus);
                  }
                }}
                onDragLeave={() => {
                  if (dragOverStatus === columnStatus) {
                    setDragOverStatus(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnColumn(columnStatus);
                }}
                className={`flex min-h-[300px] flex-col rounded-xl border p-3 transition-colors ${
                  isDropTarget
                    ? 'border-blue-500 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/20'
                    : 'border-stone-200 bg-stone-50/70 dark:border-stone-800 dark:bg-[#16181D]'
                }`}
              >
                {/* Column Header */}
                <div className="mb-3 flex items-center justify-between px-1">
                  <span
                    className={`font-display text-xs font-semibold ${STATUS_TEXT_CLASS[columnStatus]}`}
                  >
                    {STATUS_LABELS[columnStatus]}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-stone-500 dark:text-stone-400">
                    {columnTasks.length}
                  </span>
                </div>

                {/* Cards */}
                <div className="flex-1 space-y-2.5">
                  {columnTasks.map((task) => {
                    const overdue = isOverdue(task);
                    const page = pageMap.get(task.pageId);

                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={() => setDraggedTaskId(task.id)}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverStatus(null);
                        }}
                        className="rounded-lg border border-stone-200 bg-white p-3 transition-shadow hover:border-stone-300 dark:border-stone-800 dark:bg-[#1D2026] dark:hover:border-stone-700"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectTask(task)}
                          className={`block w-full text-left text-sm font-medium leading-snug hover:text-blue-600 dark:hover:text-blue-400 ${
                            task.status === 'done'
                              ? 'text-stone-400 line-through dark:text-stone-500'
                              : 'text-stone-900 dark:text-stone-100'
                          }`}
                        >
                          {task.title}
                        </button>

                        {/* Unboxed Metadata */}
                        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
                          <span className={PRIORITY_TEXT_CLASS[task.priority]}>
                            {PRIORITY_LABELS[task.priority]}
                          </span>
                          {task.dueDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                                  overdue ? 'font-medium text-red-600 dark:text-red-400' : ''
                                }`}
                              >
                                <Calendar className="h-3 w-3" />
                                {formatHumanDate(task.dueDate)}
                              </span>
                            </>
                          )}
                          {task.category && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{task.category}</span>
                            </>
                          )}
                        </div>

                        {showPageColumn && page && (
                          <div className="mt-1.5 truncate text-[11px] text-stone-400 dark:text-stone-500">
                            {page.icon} {page.title}
                          </div>
                        )}

                        {/* Accessible Status Move & Actions */}
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone-100 pt-2 dark:border-stone-800">
                          <select
                            value={task.status}
                            onChange={(e) =>
                              onUpdateTask(task.id, { status: e.target.value as TaskStatus })
                            }
                            aria-label={`Move "${task.title}" status`}
                            className="h-7 rounded border border-stone-200 bg-stone-50 px-1.5 text-[11px] font-medium text-stone-700 focus:border-blue-600 focus:outline-none dark:border-stone-700 dark:bg-[#14161A] dark:text-stone-200"
                          >
                            {STATUS_ORDER.map((st) => (
                              <option key={st} value={st}>
                                {STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>

                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => onDuplicateTask(task.id)}
                              aria-label={`Duplicate "${task.title}"`}
                              className="flex h-7 w-7 items-center justify-center rounded text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onTrashTask(task.id)}
                              aria-label={`Delete "${task.title}"`}
                              className="flex h-7 w-7 items-center justify-center rounded text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Column Quick Add */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleColumnQuickAdd(columnStatus);
                  }}
                  className="mt-3 pt-1"
                >
                  <input
                    type="text"
                    value={columnQuickAdd[columnStatus]}
                    onChange={(e) =>
                      setColumnQuickAdd((prev) => ({
                        ...prev,
                        [columnStatus]: e.target.value,
                      }))
                    }
                    placeholder={`+ Add to ${STATUS_LABELS[columnStatus]}...`}
                    aria-label={`Add task to ${STATUS_LABELS[columnStatus]}`}
                    className="h-8 w-full rounded-md border border-transparent bg-transparent px-2 text-xs text-stone-700 placeholder:text-stone-400 hover:bg-stone-200/50 focus:border-stone-300 focus:bg-white focus:outline-none dark:text-stone-200 dark:placeholder:text-stone-500 dark:hover:bg-stone-800/60 dark:focus:border-stone-700 dark:focus:bg-[#1D2026]"
                  />
                </form>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 3: TABLE */}
      {viewMode === 'table' && filteredTasks.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-lg border border-stone-200 dark:border-stone-800">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50 text-xs font-medium text-stone-600 dark:border-stone-800 dark:bg-[#181A1F] dark:text-stone-400">
                <th className="min-w-[160px] px-2.5 py-2.5">
                  <button
                    type="button"
                    onClick={() => handleSortToggle('title')}
                    className="flex items-center gap-1 whitespace-nowrap hover:text-stone-900 dark:hover:text-stone-100"
                  >
                    <span>Task</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="w-[114px] whitespace-nowrap px-2 py-2.5">
                  <button
                    type="button"
                    onClick={() => handleSortToggle('status')}
                    className="flex items-center gap-1 whitespace-nowrap hover:text-stone-900 dark:hover:text-stone-100"
                  >
                    <span>Status</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="w-[96px] whitespace-nowrap px-2 py-2.5">
                  <button
                    type="button"
                    onClick={() => handleSortToggle('priority')}
                    className="flex items-center gap-1 whitespace-nowrap hover:text-stone-900 dark:hover:text-stone-100"
                  >
                    <span>Priority</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="w-[128px] whitespace-nowrap px-2 py-2.5">
                  <button
                    type="button"
                    onClick={() => handleSortToggle('dueDate')}
                    className="flex items-center gap-1 whitespace-nowrap hover:text-stone-900 dark:hover:text-stone-100"
                  >
                    <span>Due Date</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="w-[106px] whitespace-nowrap px-2 py-2.5">
                  <button
                    type="button"
                    onClick={() => handleSortToggle('category')}
                    className="flex items-center gap-1 whitespace-nowrap hover:text-stone-900 dark:hover:text-stone-100"
                  >
                    <span>Category</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="hidden px-2 py-2.5 xl:table-cell">Notes</th>
                <th className="w-[68px] whitespace-nowrap px-2 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
              {filteredTasks.map((task) => {
                const overdue = isOverdue(task);
                return (
                  <tr
                    key={task.id}
                    className="transition-colors hover:bg-stone-50/80 dark:hover:bg-[#181A1F]/80"
                  >
                    <td className="px-2.5 py-2">
                      <button
                        type="button"
                        onClick={() => onSelectTask(task)}
                        className={`block max-w-[185px] truncate text-left text-sm font-medium hover:text-blue-600 dark:hover:text-blue-400 ${
                          task.status === 'done'
                            ? 'text-stone-400 line-through dark:text-stone-500'
                            : 'text-stone-900 dark:text-stone-100'
                        }`}
                      >
                        {task.title}
                      </button>
                    </td>

                    <td className="px-2 py-2">
                      <select
                        value={task.status}
                        onChange={(e) =>
                          onUpdateTask(task.id, { status: e.target.value as TaskStatus })
                        }
                        aria-label={`Table status for ${task.title}`}
                        className={`h-7 w-[106px] rounded border border-stone-200 bg-transparent px-1.5 text-xs font-medium focus:border-blue-600 focus:outline-none dark:border-stone-700 ${STATUS_TEXT_CLASS[task.status]}`}
                      >
                        {STATUS_ORDER.map((st) => (
                          <option key={st} value={st} className="bg-white dark:bg-[#181A1F]">
                            {STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-2 py-2">
                      <select
                        value={task.priority}
                        onChange={(e) =>
                          onUpdateTask(task.id, { priority: e.target.value as TaskPriority })
                        }
                        aria-label={`Table priority for ${task.title}`}
                        className={`h-7 w-[88px] rounded border border-stone-200 bg-transparent px-1.5 text-xs font-medium focus:border-blue-600 focus:outline-none dark:border-stone-700 ${PRIORITY_TEXT_CLASS[task.priority]}`}
                      >
                        <option value="low" className="bg-white dark:bg-[#181A1F]">
                          Low
                        </option>
                        <option value="medium" className="bg-white dark:bg-[#181A1F]">
                          Medium
                        </option>
                        <option value="high" className="bg-white dark:bg-[#181A1F]">
                          High
                        </option>
                        <option value="urgent" className="bg-white dark:bg-[#181A1F]">
                          Urgent
                        </option>
                      </select>
                    </td>

                    <td className="px-2 py-2">
                      <input
                        type="date"
                        value={task.dueDate ?? ''}
                        onChange={(e) =>
                          onUpdateTask(task.id, { dueDate: e.target.value || null })
                        }
                        aria-label={`Table due date for ${task.title}`}
                        className={`h-7 w-[120px] rounded border border-stone-200 bg-transparent px-1 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none dark:border-stone-700 ${
                          overdue
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-stone-700 dark:text-stone-300'
                        }`}
                      />
                    </td>

                    <td className="px-2 py-2 text-xs text-stone-600 dark:text-stone-300">
                      <div className="max-w-[96px] truncate font-medium">
                        {task.category || 'General'}
                      </div>
                      {task.tags.length > 0 && (
                        <div className="max-w-[96px] truncate text-[11px] text-stone-400 dark:text-stone-500">
                          {task.tags.join(' · ')}
                        </div>
                      )}
                    </td>

                    <td className="hidden px-2 py-2 text-xs text-stone-500 dark:text-stone-400 xl:table-cell">
                      <button
                        type="button"
                        onClick={() => onSelectTask(task)}
                        className="block max-w-[120px] truncate text-left hover:text-stone-900 dark:hover:text-stone-200"
                      >
                        {task.notes || 'Add notes...'}
                      </button>
                    </td>

                    <td className="px-2 py-2 text-right">
                      <div className="inline-flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onDuplicateTask(task.id)}
                          aria-label={`Duplicate "${task.title}"`}
                          className="flex h-7 w-7 items-center justify-center rounded text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onTrashTask(task.id)}
                          aria-label={`Delete "${task.title}"`}
                          className="flex h-7 w-7 items-center justify-center rounded text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
