import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { BackupModal } from './components/BackupModal';
import { DocumentEditor } from './components/DocumentEditor';
import { LandingHome } from './components/LandingHome';
import { QuickSearchModal } from './components/QuickSearchModal';
import { Sidebar } from './components/Sidebar';
import { TaskDatabase } from './components/TaskDatabase';
import { TaskDetailModal } from './components/TaskDetailModal';
import { TopBar } from './components/TopBar';
import { TrashView } from './components/TrashView';
import { VerifyEmailScreen } from './components/VerifyEmailScreen';
import { signOutUser } from './firebase';
import { useWorkspace } from './hooks/useWorkspace';
import type { QuickFilter, Task } from './types/workspace';
import { getPageBreadcrumbs, matchesQuickFilter } from './utils/workspace';

const FILTER_DESCRIPTIONS: Record<QuickFilter, { title: string; subtitle: string }> = {
  all: {
    title: 'All Active Tasks',
    subtitle: 'Open tasks across every active page in your workspace.',
  },
  today: {
    title: 'Today & Overdue',
    subtitle: 'Tasks due today or earlier that still need your attention.',
  },
  upcoming: {
    title: 'Upcoming Tasks',
    subtitle: 'Scheduled work coming up after today.',
  },
  high_priority: {
    title: 'High Priority & Urgent',
    subtitle: 'Critical deliverables prioritized across your workspace.',
  },
  completed: {
    title: 'Completed Tasks',
    subtitle: 'Finished tasks archived for reference.',
  },
};

export default function App() {
  const {
    authReady,
    user,
    emailVerified,
    workspaceReady,
    refreshAuthUser,
    state,
    counts,
    toggleTheme,
    setSidebarOpen,
    toggleSidebar,
    setActiveSurface,
    setFilterViewMode,
    createPage,
    updatePage,
    duplicatePage,
    trashPage,
    restorePage,
    permanentlyDeletePage,
    togglePageFavorite,
    togglePageExpanded,
    addBlock,
    updateBlock,
    deleteBlock,
    moveBlock,
    createTask,
    updateTask,
    toggleTaskDone,
    duplicateTask,
    trashTask,
    restoreTask,
    permanentlyDeleteTask,
    emptyTrash,
    importBackupState,
    resetDemoWorkspace,
  } = useWorkspace();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');
  const [searchOpen, setSearchOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!user || !emailVerified) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [user, emailVerified]);

  const activePages = useMemo(
    () => state.pages.filter((p) => !p.isTrashed),
    [state.pages],
  );

  const currentPage = useMemo(() => {
    if (state.activeSurface.type !== 'page') return null;
    const targetPageId = state.activeSurface.pageId;
    return (
      activePages.find((p) => p.id === targetPageId) ??
      activePages[0] ??
      null
    );
  }, [state.activeSurface, activePages]);

  const breadcrumbs = useMemo(() => {
    if (!currentPage) return [];
    return getPageBreadcrumbs(activePages, currentPage.id);
  }, [activePages, currentPage]);

  const trashedPageIds = useMemo(
    () => new Set(state.pages.filter((p) => p.isTrashed).map((p) => p.id)),
    [state.pages],
  );

  const visibleTasks = useMemo(() => {
    if (state.activeSurface.type === 'page' && currentPage) {
      return state.tasks.filter(
        (t) => !t.isTrashed && t.pageId === currentPage.id,
      );
    }
    if (state.activeSurface.type === 'filter') {
      const filterKey = state.activeSurface.filter;
      return state.tasks.filter(
        (t) =>
          !t.isTrashed &&
          !trashedPageIds.has(t.pageId) &&
          matchesQuickFilter(t, filterKey),
      );
    }
    return [];
  }, [state.activeSurface, state.tasks, currentPage, trashedPageIds]);

  const trashedPages = useMemo(
    () => state.pages.filter((p) => p.isTrashed),
    [state.pages],
  );

  const trashedTasks = useMemo(
    () => state.tasks.filter((t) => t.isTrashed),
    [state.tasks],
  );

  const editingTask = useMemo(
    () => state.tasks.find((t) => t.id === editingTaskId) ?? null,
    [state.tasks, editingTaskId],
  );

  const defaultTaskPageId = currentPage?.id ?? activePages[0]?.id ?? '';

  const handleSelectSearchTask = (task: Task) => {
    setActiveSurface({ type: 'page', pageId: task.pageId });
    setEditingTaskId(task.id);
  };

  const handleOpenAuth = (mode: 'login' | 'signup') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-stone-700 dark:bg-[#121417] dark:text-stone-300">
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
          <span>Loading Growth Media...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LandingHome
          theme={state.theme}
          onToggleTheme={toggleTheme}
          onOpenAuth={handleOpenAuth}
        />
        <AuthModal
          open={authModalOpen}
          initialMode={authModalMode}
          onClose={() => setAuthModalOpen(false)}
        />
      </>
    );
  }

  if (!emailVerified) {
    return <VerifyEmailScreen user={user} onUserReloaded={refreshAuthUser} />;
  }

  if (!workspaceReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-stone-700 dark:bg-[#121417] dark:text-stone-300">
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
          <span>Preparing your Getting Started notes template...</span>
        </div>
      </div>
    );
  }

  const userDisplayName =
    user.displayName || user.email?.split('@')[0] || 'Growth Media Member';

  return (
    <div className="flex min-h-screen bg-white text-stone-900 dark:bg-[#121417] dark:text-stone-100">
      <Sidebar
        workspaceName={state.workspaceName}
        userDisplayName={userDisplayName}
        userEmail={user.email ?? ''}
        pages={state.pages}
        counts={counts}
        activeSurface={state.activeSurface}
        theme={state.theme}
        desktopOpen={state.sidebarOpen}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onToggleCollapse={toggleSidebar}
        onOpenSearch={() => {
          setMobileMenuOpen(false);
          setSearchOpen(true);
        }}
        onOpenBackup={() => {
          setMobileMenuOpen(false);
          setBackupOpen(true);
        }}
        onToggleTheme={toggleTheme}
        onSignOut={() => {
          setMobileMenuOpen(false);
          void signOutUser();
        }}
        onSelectSurface={(surface) => {
          setActiveSurface(surface);
          setMobileMenuOpen(false);
        }}
        onCreatePage={(parentId) => {
          createPage(parentId);
          setMobileMenuOpen(false);
        }}
        onToggleExpanded={togglePageExpanded}
        onToggleFavorite={togglePageFavorite}
        onDuplicatePage={duplicatePage}
        onTrashPage={trashPage}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          sidebarOpen={state.sidebarOpen}
          activeSurface={state.activeSurface}
          breadcrumbs={breadcrumbs}
          currentPage={currentPage}
          theme={state.theme}
          onOpenSidebar={() => setSidebarOpen(true)}
          onOpenMobileSidebar={() => setMobileMenuOpen(true)}
          onSelectPage={(pageId) => setActiveSurface({ type: 'page', pageId })}
          onToggleFavorite={togglePageFavorite}
          onDuplicatePage={duplicatePage}
          onTrashPage={trashPage}
          onOpenSearch={() => setSearchOpen(true)}
          onToggleTheme={toggleTheme}
        />

        <main className="flex-1 pb-16">
          {state.activeSurface.type === 'trash' ? (
            <TrashView
              trashedPages={trashedPages}
              trashedTasks={trashedTasks}
              onRestorePage={restorePage}
              onDeletePagePermanently={permanentlyDeletePage}
              onRestoreTask={restoreTask}
              onDeleteTaskPermanently={permanentlyDeleteTask}
              onEmptyTrash={emptyTrash}
            />
          ) : state.activeSurface.type === 'filter' ? (
            <div className="pt-4">
              <TaskDatabase
                headingTitle={FILTER_DESCRIPTIONS[state.activeSurface.filter].title}
                headingSubtitle={FILTER_DESCRIPTIONS[state.activeSurface.filter].subtitle}
                tasks={visibleTasks}
                pages={state.pages}
                defaultPageId={defaultTaskPageId}
                showPageColumn
                viewMode={state.filterViewMode}
                onChangeViewMode={setFilterViewMode}
                onCreateTask={createTask}
                onUpdateTask={updateTask}
                onToggleTaskDone={toggleTaskDone}
                onDuplicateTask={duplicateTask}
                onTrashTask={trashTask}
                onSelectTask={(task) => setEditingTaskId(task.id)}
              />
            </div>
          ) : currentPage ? (
            <>
              <DocumentEditor
                page={currentPage}
                taskCount={visibleTasks.length}
                subPageCount={
                  activePages.filter((p) => p.parentId === currentPage.id).length
                }
                onUpdatePage={updatePage}
                onAddBlock={addBlock}
                onUpdateBlock={updateBlock}
                onDeleteBlock={deleteBlock}
                onMoveBlock={moveBlock}
              />

              <TaskDatabase
                headingTitle="Tasks"
                tasks={visibleTasks}
                pages={state.pages}
                defaultPageId={currentPage.id}
                viewMode={currentPage.defaultTaskView}
                onChangeViewMode={(mode) =>
                  updatePage(currentPage.id, { defaultTaskView: mode })
                }
                onCreateTask={createTask}
                onUpdateTask={updateTask}
                onToggleTaskDone={toggleTaskDone}
                onDuplicateTask={duplicateTask}
                onTrashTask={trashTask}
                onSelectTask={(task) => setEditingTaskId(task.id)}
              />
            </>
          ) : (
            <div className="mx-auto max-w-xl px-6 py-20 text-center">
              <h1 className="font-display text-xl font-bold text-stone-900 dark:text-stone-100">
                No active pages
              </h1>
              <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                Create a workspace page to start writing notes and managing tasks.
              </p>
              <button
                type="button"
                onClick={() => createPage(null)}
                className="mt-5 inline-flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
              >
                Create first page
              </button>
            </div>
          )}
        </main>
      </div>

      <QuickSearchModal
        open={searchOpen}
        state={state}
        onClose={() => setSearchOpen(false)}
        onSelectPage={(pageId) => setActiveSurface({ type: 'page', pageId })}
        onSelectTask={handleSelectSearchTask}
      />

      <TaskDetailModal
        task={editingTask}
        pages={state.pages}
        onClose={() => setEditingTaskId(null)}
        onUpdateTask={updateTask}
        onDuplicateTask={duplicateTask}
        onTrashTask={trashTask}
      />

      <BackupModal
        open={backupOpen}
        state={state}
        onClose={() => setBackupOpen(false)}
        onImportState={importBackupState}
        onResetDemoData={resetDemoWorkspace}
      />
    </div>
  );
}
