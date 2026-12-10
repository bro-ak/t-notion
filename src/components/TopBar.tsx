import { Fragment } from 'react';
import {
  ChevronRight,
  Copy,
  Menu,
  Moon,
  PanelLeftOpen,
  Search,
  Star,
  Sun,
  Trash2,
} from 'lucide-react';
import type { ActiveSurface, Page, QuickFilter, ThemeMode } from '../types/workspace';

interface TopBarProps {
  sidebarOpen: boolean;
  activeSurface: ActiveSurface;
  breadcrumbs: Page[];
  currentPage: Page | null;
  theme: ThemeMode;
  onOpenSidebar: () => void;
  onOpenMobileSidebar: () => void;
  onSelectPage: (pageId: string) => void;
  onToggleFavorite: (pageId: string) => void;
  onDuplicatePage: (pageId: string) => void;
  onTrashPage: (pageId: string) => void;
  onOpenSearch: () => void;
  onToggleTheme: () => void;
}

const FILTER_TITLES: Record<QuickFilter, string> = {
  all: 'All Active Tasks',
  today: 'Today & Overdue',
  upcoming: 'Upcoming Tasks',
  high_priority: 'High Priority Tasks',
  completed: 'Completed Tasks',
};

export function TopBar({
  sidebarOpen,
  activeSurface,
  breadcrumbs,
  currentPage,
  theme,
  onOpenSidebar,
  onOpenMobileSidebar,
  onSelectPage,
  onToggleFavorite,
  onDuplicatePage,
  onTrashPage,
  onOpenSearch,
  onToggleTheme,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-13 shrink-0 items-center justify-between gap-4 border-b border-stone-200 bg-white/95 px-4 backdrop-blur-sm dark:border-stone-800 dark:bg-[#121417]/95 sm:px-6">
      {/* Left: Sidebar trigger + Breadcrumbs / Surface title */}
      <div className="flex min-w-0 items-center gap-2">
        {!sidebarOpen && (
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open sidebar"
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100 lg:flex"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Toggle navigation menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800 lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        {activeSurface.type === 'page' && breadcrumbs.length > 0 ? (
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm">
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <Fragment key={crumb.id}>
                  {idx > 0 && (
                    <ChevronRight
                      className="h-3.5 w-3.5 shrink-0 text-stone-400 dark:text-stone-600"
                      aria-hidden="true"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectPage(crumb.id)}
                    className={`flex max-w-[160px] items-center gap-1.5 rounded px-1.5 py-1 text-left transition-colors sm:max-w-[240px] ${
                      isLast
                        ? 'font-medium text-stone-900 dark:text-stone-100'
                        : 'text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-200'
                    }`}
                  >
                    <span className="shrink-0 text-sm leading-none" aria-hidden="true">
                      {crumb.icon}
                    </span>
                    <span className="truncate">{crumb.title || 'Untitled'}</span>
                  </button>
                </Fragment>
              );
            })}
          </nav>
        ) : activeSurface.type === 'filter' ? (
          <span className="truncate font-display text-sm font-semibold text-stone-900 dark:text-stone-100">
            {FILTER_TITLES[activeSurface.filter]}
          </span>
        ) : (
          <span className="truncate font-display text-sm font-semibold text-stone-900 dark:text-stone-100">
            Trash & Archive
          </span>
        )}
      </div>

      {/* Right: Contextual Single-Line Actions */}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Open quick search"
          className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100 sm:hidden"
        >
          <Search className="h-3.5 w-3.5" />
        </button>

        {currentPage && activeSurface.type === 'page' && (
          <>
            <button
              type="button"
              onClick={() => onToggleFavorite(currentPage.id)}
              aria-label={
                currentPage.isFavorite
                  ? `Remove ${currentPage.title} from favorites`
                  : `Favorite ${currentPage.title}`
              }
              className={`flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors ${
                currentPage.isFavorite
                  ? 'text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/30'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100'
              }`}
            >
              <Star
                className={`h-3.5 w-3.5 ${currentPage.isFavorite ? 'fill-current' : ''}`}
              />
              <span className="hidden sm:inline">
                {currentPage.isFavorite ? 'Favorited' : 'Favorite'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onDuplicatePage(currentPage.id)}
              aria-label={`Duplicate ${currentPage.title}`}
              title="Duplicate page"
              className="hidden h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100 md:flex"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Duplicate</span>
            </button>

            <button
              type="button"
              onClick={() => onTrashPage(currentPage.id)}
              aria-label={`Move ${currentPage.title} to trash`}
              title="Move page to trash"
              className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium text-stone-600 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-stone-400 dark:hover:bg-red-950/30 dark:hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Trash</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
