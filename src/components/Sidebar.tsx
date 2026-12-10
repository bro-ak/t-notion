import { useMemo, useState } from 'react';
import {
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  DatabaseBackup,
  Flame,
  Layers,
  LogOut,
  Moon,
  MoreHorizontal,
  PanelLeftClose,
  Plus,
  Search,
  Star,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type { ActiveSurface, Page, QuickFilter, TaskCounts, ThemeMode } from '../types/workspace';
import { buildPageTree, type PageTreeNode } from '../utils/workspace';

interface SidebarProps {
  workspaceName: string;
  userDisplayName: string;
  userEmail: string;
  pages: Page[];
  counts: TaskCounts;
  activeSurface: ActiveSurface;
  theme: ThemeMode;
  desktopOpen: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
  onOpenSearch: () => void;
  onOpenBackup: () => void;
  onToggleTheme: () => void;
  onSignOut: () => void;
  onSelectSurface: (surface: ActiveSurface) => void;
  onCreatePage: (parentId?: string | null) => void;
  onToggleExpanded: (pageId: string) => void;
  onToggleFavorite: (pageId: string) => void;
  onDuplicatePage: (pageId: string) => void;
  onTrashPage: (pageId: string) => void;
}

const FILTER_ITEMS: Array<{
  key: QuickFilter;
  label: string;
  icon: typeof Layers;
}> = [
  { key: 'all', label: 'All Tasks', icon: Layers },
  { key: 'today', label: 'Today', icon: CalendarDays },
  { key: 'upcoming', label: 'Upcoming', icon: CalendarClock },
  { key: 'high_priority', label: 'High Priority', icon: Flame },
  { key: 'completed', label: 'Completed', icon: CheckCircle2 },
];

export function Sidebar({
  workspaceName,
  userDisplayName,
  userEmail,
  pages,
  counts,
  activeSurface,
  theme,
  desktopOpen,
  mobileOpen,
  onCloseMobile,
  onToggleCollapse,
  onOpenSearch,
  onOpenBackup,
  onToggleTheme,
  onSignOut,
  onSelectSurface,
  onCreatePage,
  onToggleExpanded,
  onToggleFavorite,
  onDuplicatePage,
  onTrashPage,
}: SidebarProps) {
  const [menuPageId, setMenuPageId] = useState<string | null>(null);

  const pageTree = useMemo(() => buildPageTree(pages), [pages]);
  const favoritePages = useMemo(
    () => pages.filter((p) => !p.isTrashed && p.isFavorite).sort((a, b) => a.order - b.order),
    [pages],
  );

  const renderTreeNodes = (nodes: PageTreeNode[], depth = 0) => {
    return nodes.map(({ page, children }) => {
      const isActive = activeSurface.type === 'page' && activeSurface.pageId === page.id;
      const hasChildren = children.length > 0;
      const isMenuOpen = menuPageId === page.id;

      return (
        <div key={page.id} className="relative">
          <div
            className={`group flex items-center gap-1 rounded-md py-1 pr-1.5 text-sm transition-colors ${
              isActive
                ? 'bg-stone-200/80 font-medium text-stone-950 dark:bg-stone-800 dark:text-stone-50'
                : 'text-stone-700 hover:bg-stone-200/50 dark:text-stone-300 dark:hover:bg-stone-800/60'
            }`}
            style={{ paddingLeft: `${8 + depth * 14}px` }}
          >
            {hasChildren ? (
              <button
                type="button"
                onClick={() => onToggleExpanded(page.id)}
                aria-label={page.isExpanded ? `Collapse ${page.title}` : `Expand ${page.title}`}
                aria-expanded={page.isExpanded}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-stone-400 hover:bg-stone-300/60 hover:text-stone-700 dark:hover:bg-stone-700 dark:hover:text-stone-200"
              >
                {page.isExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>
            ) : (
              <span className="h-5 w-5 shrink-0" aria-hidden="true" />
            )}

            <button
              type="button"
              onClick={() => {
                onSelectSurface({ type: 'page', pageId: page.id });
                setMenuPageId(null);
              }}
              className="flex min-w-0 flex-1 items-center gap-2 py-0.5 pr-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
            >
              <span className="shrink-0 text-sm leading-none" aria-hidden="true">
                {page.icon}
              </span>
              <span className="truncate">{page.title || 'Untitled'}</span>
            </button>

            <div className="pointer-events-none absolute right-1 top-1/2 flex -translate-y-1/2 items-center gap-0.5 rounded bg-[#F7F7F5]/95 pl-1 opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 dark:bg-[#181A1F]/95">
              <button
                type="button"
                onClick={() => {
                  onCreatePage(page.id);
                  setMenuPageId(null);
                }}
                aria-label={`Add sub-page to ${page.title}`}
                title="Add sub-page"
                className="flex h-6 w-6 items-center justify-center rounded text-stone-500 hover:bg-stone-300/60 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-700 dark:hover:text-stone-100"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setMenuPageId(isMenuOpen ? null : page.id)}
                aria-label={`More options for ${page.title}`}
                aria-expanded={isMenuOpen}
                className="flex h-6 w-6 items-center justify-center rounded text-stone-500 hover:bg-stone-300/60 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-700 dark:hover:text-stone-100"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {isMenuOpen && (
            <div
              role="menu"
              aria-label={`Actions for ${page.title}`}
              className="absolute right-2 top-8 z-30 w-44 rounded-lg border border-stone-200 bg-white p-1 shadow-lg dark:border-stone-700 dark:bg-[#1E2025]"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onToggleFavorite(page.id);
                  setMenuPageId(null);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                <Star className="h-3.5 w-3.5" />
                <span>{page.isFavorite ? 'Remove favorite' : 'Add to favorites'}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onDuplicatePage(page.id);
                  setMenuPageId(null);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Duplicate page</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onTrashPage(page.id);
                  setMenuPageId(null);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Move to Trash</span>
              </button>
            </div>
          )}

          {hasChildren && page.isExpanded && (
            <div className="mt-0.5">{renderTreeNodes(children, depth + 1)}</div>
          )}
        </div>
      );
    });
  };

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/30 backdrop-blur-[1px] lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Workspace sidebar"
        className={`fixed inset-y-0 left-0 z-40 w-[264px] shrink-0 flex-col border-r border-stone-200 bg-[#F7F7F5] text-stone-800 dark:border-stone-800 dark:bg-[#181A1F] dark:text-stone-200 ${
          mobileOpen ? 'flex' : 'hidden'
        } ${desktopOpen ? 'lg:static lg:flex' : 'lg:hidden'}`}
      >
        {/* Workspace Header */}
        <div className="flex h-13 items-center justify-between gap-2 border-b border-stone-200/80 px-3 dark:border-stone-800/80">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-stone-900 text-xs font-bold text-white dark:bg-stone-100 dark:text-stone-900">
              G
            </div>
            <span className="truncate font-display text-sm font-semibold tracking-tight text-stone-900 dark:text-stone-100">
              {workspaceName}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-200/70 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100 lg:flex"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-stone-500 hover:bg-stone-200/70 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Search Trigger */}
        <div className="px-2.5 pt-2.5">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex w-full items-center justify-between rounded-md border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-500 transition-colors hover:border-stone-300 hover:text-stone-800 dark:border-stone-800 dark:bg-[#121417] dark:text-stone-400 dark:hover:border-stone-700 dark:hover:text-stone-200"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5" />
              <span>Quick search</span>
            </span>
            <kbd className="font-mono text-[11px] text-stone-400 dark:text-stone-500">⌘K</kbd>
          </button>
        </div>

        {/* Scrollable Navigation */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-2 py-3">
          {/* Quick Filters */}
          <div>
            <div className="mb-1 px-2 text-xs font-medium text-stone-500 dark:text-stone-400">
              Views
            </div>
            <div className="space-y-0.5">
              {FILTER_ITEMS.map(({ key, label, icon: Icon }) => {
                const isActive =
                  activeSurface.type === 'filter' && activeSurface.filter === key;
                const count = counts[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelectSurface({ type: 'filter', filter: key })}
                    className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm transition-colors ${
                      isActive
                        ? 'bg-stone-200/80 font-medium text-stone-950 dark:bg-stone-800 dark:text-stone-50'
                        : 'text-stone-700 hover:bg-stone-200/50 dark:text-stone-300 dark:hover:bg-stone-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-2 whitespace-nowrap">
                      <Icon className="h-3.5 w-3.5 shrink-0 text-stone-500 dark:text-stone-400" />
                      <span>{label}</span>
                    </span>
                    <span className="font-mono text-xs tabular-nums text-stone-500 dark:text-stone-400">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Favorites */}
          {favoritePages.length > 0 && (
            <div>
              <div className="mb-1 px-2 text-xs font-medium text-stone-500 dark:text-stone-400">
                Favorites
              </div>
              <div className="space-y-0.5">
                {favoritePages.map((page) => {
                  const isActive =
                    activeSurface.type === 'page' && activeSurface.pageId === page.id;
                  return (
                    <button
                      key={`fav_${page.id}`}
                      type="button"
                      onClick={() => onSelectSurface({ type: 'page', pageId: page.id })}
                      className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
                        isActive
                          ? 'bg-stone-200/80 font-medium text-stone-950 dark:bg-stone-800 dark:text-stone-50'
                          : 'text-stone-700 hover:bg-stone-200/50 dark:text-stone-300 dark:hover:bg-stone-800/60'
                      }`}
                    >
                      <span className="shrink-0 text-sm leading-none" aria-hidden="true">
                        {page.icon}
                      </span>
                      <span className="truncate">{page.title || 'Untitled'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Hierarchical Pages */}
          <div>
            <div className="mb-1 flex items-center justify-between px-2">
              <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
                Workspace Pages
              </span>
              <button
                type="button"
                onClick={() => onCreatePage(null)}
                aria-label="Create new page"
                title="Create new page"
                className="flex h-5 w-5 items-center justify-center rounded text-stone-500 hover:bg-stone-200/80 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-0.5">
              {pageTree.length > 0 ? (
                renderTreeNodes(pageTree)
              ) : (
                <button
                  type="button"
                  onClick={() => onCreatePage(null)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-stone-500 hover:bg-stone-200/50 dark:text-stone-400 dark:hover:bg-stone-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add your first page</span>
                </button>
              )}
            </div>
          </div>
        </nav>

        {/* Footer Utility Controls */}
        <div className="border-t border-stone-200/80 p-2 dark:border-stone-800/80">
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => onSelectSurface({ type: 'trash' })}
              className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm transition-colors ${
                activeSurface.type === 'trash'
                  ? 'bg-stone-200/80 font-medium text-stone-950 dark:bg-stone-800 dark:text-stone-50'
                  : 'text-stone-600 hover:bg-stone-200/50 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800/60 dark:hover:text-stone-200'
              }`}
            >
              <span className="flex items-center gap-2">
                <Trash2 className="h-3.5 w-3.5" />
                <span>Trash</span>
              </span>
              {counts.trash > 0 && (
                <span className="font-mono text-xs tabular-nums text-stone-500 dark:text-stone-400">
                  {counts.trash}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenBackup}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-stone-600 transition-colors hover:bg-stone-200/50 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800/60 dark:hover:text-stone-200"
            >
              <DatabaseBackup className="h-3.5 w-3.5" />
              <span>Backup & Reset</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm text-stone-600 transition-colors hover:bg-stone-200/50 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800/60 dark:hover:text-stone-200"
            >
              <span className="flex items-center gap-2">
                {theme === 'light' ? (
                  <Moon className="h-3.5 w-3.5" />
                ) : (
                  <Sun className="h-3.5 w-3.5" />
                )}
                <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
              </span>
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 border-t border-stone-200/80 px-2 pt-2.5 dark:border-stone-800/80">
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-stone-900 dark:text-stone-100">
                {userDisplayName}
              </div>
              {userEmail && (
                <div className="truncate text-[11px] text-stone-500 dark:text-stone-400">
                  {userEmail}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-200/70 hover:text-stone-950 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
