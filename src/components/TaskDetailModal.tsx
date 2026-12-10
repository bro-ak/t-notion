import { useEffect, useState } from 'react';
import { Copy, Trash2, X } from 'lucide-react';
import type { Page, Task, TaskPriority, TaskStatus } from '../types/workspace';
import { STATUS_LABELS, STATUS_ORDER } from '../utils/workspace';

interface TaskDetailModalProps {
  task: Task | null;
  pages: Page[];
  onClose: () => void;
  onUpdateTask: (taskId: string, patch: Partial<Task>) => void;
  onDuplicateTask: (taskId: string) => void;
  onTrashTask: (taskId: string) => void;
}

export function TaskDetailModal({
  task,
  pages,
  onClose,
  onUpdateTask,
  onDuplicateTask,
  onTrashTask,
}: TaskDetailModalProps) {
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [category, setCategory] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [notes, setNotes] = useState('');
  const [pageId, setPageId] = useState('');
  const [titleError, setTitleError] = useState('');

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setStatus(task.status);
      setPriority(task.priority);
      setDueDate(task.dueDate ?? '');
      setCategory(task.category);
      setTagsText(task.tags.join(', '));
      setNotes(task.notes);
      setPageId(task.pageId);
      setTitleError('');
    }
  }, [task]);

  useEffect(() => {
    if (!task) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [task, onClose]);

  if (!task) return null;

  const activePages = pages.filter((p) => !p.isTrashed);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setTitleError('Task title cannot be empty.');
      return;
    }
    const tags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onUpdateTask(task.id, {
      title: trimmed,
      status,
      priority,
      dueDate: dueDate || null,
      category: category.trim() || 'General',
      tags,
      notes,
      pageId,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Edit task details"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-xl border border-stone-200 bg-white shadow-2xl dark:border-stone-700 dark:bg-[#181A1F]"
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5 dark:border-stone-800">
          <h3 className="font-display text-sm font-semibold text-stone-900 dark:text-stone-100">
            Task Details
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task details"
            className="flex h-7 w-7 items-center justify-center rounded-md text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-5">
          <div>
            <label
              htmlFor="task-detail-title"
              className="mb-1 block text-xs font-medium text-stone-600 dark:text-stone-400"
            >
              Title
            </label>
            <input
              id="task-detail-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError) setTitleError('');
              }}
              className="h-10 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm font-medium text-stone-900 focus:border-blue-600 focus:outline-none dark:border-stone-700 dark:bg-[#121417] dark:text-stone-100"
            />
            {titleError && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{titleError}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="task-detail-status"
                className="mb-1 block text-xs font-medium text-stone-600 dark:text-stone-400"
              >
                Status
              </label>
              <select
                id="task-detail-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="h-9 w-full rounded-lg border border-stone-200 bg-white px-2.5 text-sm text-stone-800 focus:border-blue-600 focus:outline-none dark:border-stone-700 dark:bg-[#121417] dark:text-stone-100"
              >
                {STATUS_ORDER.map((st) => (
                  <option key={st} value={st}>
                    {STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-detail-priority"
                className="mb-1 block text-xs font-medium text-stone-600 dark:text-stone-400"
              >
                Priority
              </label>
              <select
                id="task-detail-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="h-9 w-full rounded-lg border border-stone-200 bg-white px-2.5 text-sm text-stone-800 focus:border-blue-600 focus:outline-none dark:border-stone-700 dark:bg-[#121417] dark:text-stone-100"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="task-detail-due"
                className="mb-1 block text-xs font-medium text-stone-600 dark:text-stone-400"
              >
                Due Date
              </label>
              <input
                id="task-detail-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-stone-200 bg-white px-2.5 font-mono text-xs text-stone-800 focus:border-blue-600 focus:outline-none dark:border-stone-700 dark:bg-[#121417] dark:text-stone-100"
              />
            </div>

            <div>
              <label
                htmlFor="task-detail-page"
                className="mb-1 block text-xs font-medium text-stone-600 dark:text-stone-400"
              >
                Workspace Page
              </label>
              <select
                id="task-detail-page"
                value={pageId}
                onChange={(e) => setPageId(e.target.value)}
                className="h-9 w-full rounded-lg border border-stone-200 bg-white px-2.5 text-sm text-stone-800 focus:border-blue-600 focus:outline-none dark:border-stone-700 dark:bg-[#121417] dark:text-stone-100"
              >
                {activePages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.icon} {p.title || 'Untitled'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-detail-category"
                className="mb-1 block text-xs font-medium text-stone-600 dark:text-stone-400"
              >
                Category
              </label>
              <input
                id="task-detail-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Engineering, Design"
                className="h-9 w-full rounded-lg border border-stone-200 bg-white px-2.5 text-sm text-stone-800 focus:border-blue-600 focus:outline-none dark:border-stone-700 dark:bg-[#121417] dark:text-stone-100"
              />
            </div>

            <div>
              <label
                htmlFor="task-detail-tags"
                className="mb-1 block text-xs font-medium text-stone-600 dark:text-stone-400"
              >
                Tags (comma separated)
              </label>
              <input
                id="task-detail-tags"
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="UX, Launch, QA"
                className="h-9 w-full rounded-lg border border-stone-200 bg-white px-2.5 text-sm text-stone-800 focus:border-blue-600 focus:outline-none dark:border-stone-700 dark:bg-[#121417] dark:text-stone-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="task-detail-notes"
              className="mb-1 block text-xs font-medium text-stone-600 dark:text-stone-400"
            >
              Description & Notes
            </label>
            <textarea
              id="task-detail-notes"
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add implementation notes, acceptance criteria, or links..."
              className="w-full rounded-lg border border-stone-200 bg-white p-3 text-sm leading-relaxed text-stone-800 focus:border-blue-600 focus:outline-none dark:border-stone-700 dark:bg-[#121417] dark:text-stone-100"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-4 dark:border-stone-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onDuplicateTask(task.id);
                  onClose();
                }}
                className="flex h-9 items-center gap-1.5 rounded-lg border border-stone-200 px-3 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Duplicate</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onTrashTask(task.id);
                  onClose();
                }}
                className="flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg px-3 text-xs font-medium text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700"
              >
                Save changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
