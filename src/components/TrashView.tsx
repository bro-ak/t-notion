import { useState } from 'react';
import { CheckSquare, RotateCcw, Trash2 } from 'lucide-react';
import type { Page, Task } from '../types/workspace';

interface TrashViewProps {
  trashedPages: Page[];
  trashedTasks: Task[];
  onRestorePage: (pageId: string) => void;
  onDeletePagePermanently: (pageId: string) => void;
  onRestoreTask: (taskId: string) => void;
  onDeleteTaskPermanently: (taskId: string) => void;
  onEmptyTrash: () => void;
}

export function TrashView({
  trashedPages,
  trashedTasks,
  onRestorePage,
  onDeletePagePermanently,
  onRestoreTask,
  onDeleteTaskPermanently,
  onEmptyTrash,
}: TrashViewProps) {
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const totalTrashed = trashedPages.length + trashedTasks.length;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8">
      <div className="flex flex-col gap-3 border-b border-stone-200 pb-4 dark:border-stone-800 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-stone-950 dark:text-stone-50">
            Trash & Archive
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Restore deleted pages and tasks back into your workspace, or permanently remove them.
          </p>
        </div>

        {totalTrashed > 0 && (
          <div className="flex items-center gap-2">
            {confirmEmpty ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onEmptyTrash();
                    setConfirmEmpty(false);
                  }}
                  className="h-9 whitespace-nowrap rounded-lg bg-red-600 px-3 text-xs font-medium text-white hover:bg-red-700"
                >
                  Confirm empty trash
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEmpty(false)}
                  className="h-9 whitespace-nowrap rounded-lg border border-stone-200 px-3 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmEmpty(true)}
                className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-red-200 px-3 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Empty trash</span>
              </button>
            )}
          </div>
        )}
      </div>

      {totalTrashed === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-stone-200 px-6 py-14 text-center dark:border-stone-800">
          <Trash2 className="mx-auto h-8 w-8 text-stone-300 dark:text-stone-600" />
          <p className="mt-3 font-display text-sm font-semibold text-stone-800 dark:text-stone-200">
            Trash is empty
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Deleted pages and tasks will appear here until you restore or remove them permanently.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {trashedPages.length > 0 && (
            <section aria-label="Deleted pages">
              <h2 className="mb-3 font-display text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Deleted Pages ({trashedPages.length})
              </h2>
              <div className="divide-y divide-stone-200 rounded-lg border border-stone-200 dark:divide-stone-800 dark:border-stone-800">
                {trashedPages.map((page) => (
                  <div
                    key={page.id}
                    className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="text-base leading-none" aria-hidden="true">
                        {page.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-stone-900 dark:text-stone-100">
                          {page.title || 'Untitled'}
                        </div>
                        {page.trashedAt && (
                          <div className="font-mono text-xs text-stone-400 dark:text-stone-500">
                            Deleted {new Date(page.trashedAt).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRestorePage(page.id)}
                        aria-label={`Restore page ${page.title}`}
                        className="flex h-8 items-center gap-1.5 rounded-md border border-stone-200 px-2.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Restore</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePagePermanently(page.id)}
                        aria-label={`Permanently delete page ${page.title}`}
                        className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete forever</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {trashedTasks.length > 0 && (
            <section aria-label="Deleted tasks">
              <h2 className="mb-3 font-display text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Deleted Tasks ({trashedTasks.length})
              </h2>
              <div className="divide-y divide-stone-200 rounded-lg border border-stone-200 dark:divide-stone-800 dark:border-stone-800">
                {trashedTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CheckSquare className="h-4 w-4 shrink-0 text-stone-400" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-stone-900 dark:text-stone-100">
                          {task.title}
                        </div>
                        {task.trashedAt && (
                          <div className="font-mono text-xs text-stone-400 dark:text-stone-500">
                            Deleted {new Date(task.trashedAt).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRestoreTask(task.id)}
                        aria-label={`Restore task ${task.title}`}
                        className="flex h-8 items-center gap-1.5 rounded-md border border-stone-200 px-2.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-200 dark:hover:bg-stone-800"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Restore</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTaskPermanently(task.id)}
                        aria-label={`Permanently delete task ${task.title}`}
                        className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete forever</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
