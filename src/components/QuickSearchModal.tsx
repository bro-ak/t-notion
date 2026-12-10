import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckSquare, FileText, Search, X } from 'lucide-react';
import type { Page, Task, WorkspaceState } from '../types/workspace';
import { formatHumanDate, searchWorkspace, STATUS_LABELS } from '../utils/workspace';

interface QuickSearchModalProps {
  open: boolean;
  state: WorkspaceState;
  onClose: () => void;
  onSelectPage: (pageId: string) => void;
  onSelectTask: (task: Task) => void;
}

type SearchResultItem =
  | { kind: 'page'; page: Page }
  | { kind: 'task'; task: Task; pageTitle: string };

export function QuickSearchModal({
  open,
  state,
  onClose,
  onSelectPage,
  onSelectTask,
}: QuickSearchModalProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const pageMap = useMemo(
    () => new Map(state.pages.map((p) => [p.id, p])),
    [state.pages],
  );

  const results = useMemo(() => searchWorkspace(state, query), [state, query]);

  const flatItems = useMemo<SearchResultItem[]>(() => {
    const list: SearchResultItem[] = [];
    for (const page of results.pages) {
      list.push({ kind: 'page', page });
    }
    for (const task of results.tasks) {
      list.push({
        kind: 'task',
        task,
        pageTitle: pageMap.get(task.pageId)?.title || 'Workspace',
      });
    }
    return list;
  }, [results, pageMap]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!open) return null;

  const handleSelectItem = (item: SearchResultItem) => {
    if (item.kind === 'page') {
      onSelectPage(item.page.id);
    } else {
      onSelectTask(item.task);
    }
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (flatItems.length === 0 ? 0 : (prev + 1) % flatItems.length));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        flatItems.length === 0 ? 0 : (prev - 1 + flatItems.length) % flatItems.length,
      );
      return;
    }
    if (e.key === 'Enter' && flatItems[selectedIndex]) {
      e.preventDefault();
      handleSelectItem(flatItems[selectedIndex]);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-16 backdrop-blur-[1px] sm:pt-24"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-xl overflow-hidden rounded-xl border border-stone-200 bg-white shadow-2xl dark:border-stone-700 dark:bg-[#181A1F]"
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-stone-200 px-4 py-3 dark:border-stone-800">
          <Search className="h-4 w-4 shrink-0 text-stone-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, notes, or tasks..."
            aria-label="Search pages, notes, or tasks"
            className="w-full bg-transparent text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none dark:text-stone-100 dark:placeholder:text-stone-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick search"
            className="rounded border border-stone-200 px-1.5 py-0.5 font-mono text-[11px] text-stone-500 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-400 dark:hover:bg-stone-800"
          >
            Esc
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[380px] overflow-y-auto p-2">
          {flatItems.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
                No matching pages or tasks
              </p>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                Try searching by title, tag, category, or note text.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {results.pages.length > 0 && (
                <div className="px-2.5 pb-1 pt-1.5 text-xs font-medium text-stone-500 dark:text-stone-400">
                  Pages
                </div>
              )}
              {flatItems.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                const isFirstTask =
                  item.kind === 'task' &&
                  (idx === 0 || flatItems[idx - 1].kind === 'page');

                return (
                  <div key={item.kind === 'page' ? item.page.id : item.task.id}>
                    {isFirstTask && (
                      <div className="px-2.5 pb-1 pt-2.5 text-xs font-medium text-stone-500 dark:text-stone-400">
                        Tasks
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => handleSelectItem(item)}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                        isSelected
                          ? 'bg-stone-100 text-stone-950 dark:bg-stone-800 dark:text-stone-50'
                          : 'text-stone-700 hover:bg-stone-100/70 dark:text-stone-300 dark:hover:bg-stone-800/60'
                      }`}
                    >
                      {item.kind === 'page' ? (
                        <>
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span className="shrink-0 text-base leading-none" aria-hidden="true">
                              {item.page.icon}
                            </span>
                            <span className="truncate font-medium">
                              {item.page.title || 'Untitled'}
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1 text-xs text-stone-400">
                            <FileText className="h-3.5 w-3.5" />
                            <span>Page</span>
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="flex min-w-0 items-center gap-2.5">
                            <CheckSquare className="h-4 w-4 shrink-0 text-stone-400" />
                            <span className="truncate font-medium">{item.task.title}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                            <span className="hidden truncate sm:inline">{item.pageTitle}</span>
                            <span className="hidden sm:inline" aria-hidden="true">
                              ·
                            </span>
                            <span>{STATUS_LABELS[item.task.status]}</span>
                            {item.task.dueDate && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {formatHumanDate(item.task.dueDate)}
                                </span>
                              </>
                            )}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Shortcut Footer */}
        <div className="flex items-center justify-between border-t border-stone-200 px-4 py-2 text-xs text-stone-500 dark:border-stone-800 dark:text-stone-400">
          <span>Use ↑↓ arrows to navigate, Enter to open</span>
          <span className="font-mono tabular-nums">{flatItems.length} results</span>
        </div>
      </div>
    </div>
  );
}
