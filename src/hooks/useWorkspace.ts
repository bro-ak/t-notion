import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ActiveSurface,
  BlockType,
  DocumentBlock,
  Page,
  Task,
  TaskViewMode,
  WorkspaceState,
} from '../types/workspace';
import {
  createInitialWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
} from '../utils/storage';
import {
  computeTaskCounts,
  createBlock,
  createId,
  createTaskRecord,
  duplicateTaskRecord,
  restorePageInState,
  trashPageInState,
} from '../utils/workspace';

export function useWorkspace() {
  const [state, setState] = useState<WorkspaceState>(() => loadWorkspaceState());

  useEffect(() => {
    saveWorkspaceState(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const counts = useMemo(
    () => computeTaskCounts(state.pages, state.tasks),
    [state.pages, state.tasks],
  );

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  }, []);

  const setSidebarOpen = useCallback((open: boolean) => {
    setState((prev) => ({ ...prev, sidebarOpen: open }));
  }, []);

  const toggleSidebar = useCallback(() => {
    setState((prev) => ({ ...prev, sidebarOpen: !prev.sidebarOpen }));
  }, []);

  const setActiveSurface = useCallback((activeSurface: ActiveSurface) => {
    setState((prev) => ({ ...prev, activeSurface }));
  }, []);

  const setFilterViewMode = useCallback((filterViewMode: TaskViewMode) => {
    setState((prev) => ({ ...prev, filterViewMode }));
  }, []);

  const createPage = useCallback((parentId: string | null = null) => {
    const now = new Date().toISOString();
    const newPageId = createId('page');
    setState((prev) => {
      const nextOrder = prev.pages.reduce((max, p) => Math.max(max, p.order), -1) + 1;
      const newPage: Page = {
        id: newPageId,
        parentId,
        title: parentId ? 'Untitled Sub-page' : 'Untitled Page',
        icon: '📄',
        cover: 'none',
        isFavorite: false,
        isExpanded: true,
        isTrashed: false,
        trashedAt: null,
        defaultTaskView: 'list',
        blocks: [
          createBlock('text', ''),
        ],
        createdAt: now,
        updatedAt: now,
        order: nextOrder,
      };
      const pages = parentId
        ? prev.pages.map((p) => (p.id === parentId ? { ...p, isExpanded: true } : p))
        : prev.pages;
      return {
        ...prev,
        pages: [...pages, newPage],
        activeSurface: { type: 'page', pageId: newPageId },
      };
    });
    return newPageId;
  }, []);

  const updatePage = useCallback((pageId: string, patch: Partial<Page>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === pageId ? { ...p, ...patch, updatedAt: now } : p)),
    }));
  }, []);

  const duplicatePage = useCallback((pageId: string) => {
    const now = new Date().toISOString();
    const newPageId = createId('page');
    setState((prev) => {
      const source = prev.pages.find((p) => p.id === pageId);
      if (!source) return prev;
      const nextOrder = prev.pages.reduce((max, p) => Math.max(max, p.order), -1) + 1;
      const copy: Page = {
        ...source,
        id: newPageId,
        title: `${source.title} (Copy)`,
        isFavorite: false,
        blocks: source.blocks.map((b) => ({ ...b, id: createId('blk') })),
        createdAt: now,
        updatedAt: now,
        order: nextOrder,
      };
      let taskOrder = prev.tasks.reduce((max, t) => Math.max(max, t.order), -1) + 1;
      const copiedTasks = prev.tasks
        .filter((t) => t.pageId === pageId && !t.isTrashed)
        .map((t) => ({
          ...t,
          id: createId('tsk'),
          pageId: newPageId,
          tags: [...t.tags],
          createdAt: now,
          updatedAt: now,
          order: taskOrder++,
        }));
      return {
        ...prev,
        pages: [...prev.pages, copy],
        tasks: [...prev.tasks, ...copiedTasks],
        activeSurface: { type: 'page', pageId: newPageId },
      };
    });
  }, []);

  const trashPage = useCallback((pageId: string) => {
    setState((prev) => trashPageInState(prev, pageId));
  }, []);

  const restorePage = useCallback((pageId: string) => {
    setState((prev) => restorePageInState(prev, pageId));
  }, []);

  const permanentlyDeletePage = useCallback((pageId: string) => {
    setState((prev) => ({
      ...prev,
      pages: prev.pages.filter((p) => p.id !== pageId),
      tasks: prev.tasks.filter((t) => t.pageId !== pageId),
    }));
  }, []);

  const togglePageFavorite = useCallback((pageId: string) => {
    setState((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === pageId ? { ...p, isFavorite: !p.isFavorite } : p)),
    }));
  }, []);

  const togglePageExpanded = useCallback((pageId: string) => {
    setState((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === pageId ? { ...p, isExpanded: !p.isExpanded } : p)),
    }));
  }, []);

  const addBlock = useCallback((pageId: string, type: BlockType, afterBlockId?: string) => {
    const block = createBlock(type, '');
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => {
        if (p.id !== pageId) return p;
        if (!afterBlockId) {
          return { ...p, blocks: [...p.blocks, block], updatedAt: now };
        }
        const idx = p.blocks.findIndex((b) => b.id === afterBlockId);
        const nextBlocks = [...p.blocks];
        nextBlocks.splice(idx === -1 ? nextBlocks.length : idx + 1, 0, block);
        return { ...p, blocks: nextBlocks, updatedAt: now };
      }),
    }));
    return block.id;
  }, []);

  const updateBlock = useCallback((pageId: string, blockId: string, patch: Partial<DocumentBlock>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => {
        if (p.id !== pageId) return p;
        return {
          ...p,
          updatedAt: now,
          blocks: p.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
        };
      }),
    }));
  }, []);

  const deleteBlock = useCallback((pageId: string, blockId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => {
        if (p.id !== pageId) return p;
        return {
          ...p,
          updatedAt: now,
          blocks: p.blocks.filter((b) => b.id !== blockId),
        };
      }),
    }));
  }, []);

  const moveBlock = useCallback((pageId: string, blockId: string, direction: 'up' | 'down') => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => {
        if (p.id !== pageId) return p;
        const idx = p.blocks.findIndex((b) => b.id === blockId);
        if (idx === -1) return p;
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= p.blocks.length) return p;
        const nextBlocks = [...p.blocks];
        const [item] = nextBlocks.splice(idx, 1);
        nextBlocks.splice(targetIdx, 0, item);
        return { ...p, blocks: nextBlocks, updatedAt: now };
      }),
    }));
  }, []);

  const createTask = useCallback((input: Partial<Task> & { pageId: string; title: string }) => {
    if (!input.title.trim()) return null;
    let createdId = '';
    setState((prev) => {
      const nextOrder = prev.tasks.reduce((max, t) => Math.max(max, t.order), -1) + 1;
      const newTask = createTaskRecord(input, nextOrder);
      createdId = newTask.id;
      return {
        ...prev,
        tasks: [newTask, ...prev.tasks],
      };
    });
    return createdId;
  }, []);

  const updateTask = useCallback((taskId: string, patch: Partial<Task>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ...patch, updatedAt: now } : t)),
    }));
  }, []);

  const toggleTaskDone = useCallback((taskId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, status: t.status === 'done' ? 'todo' : 'done', updatedAt: now }
          : t,
      ),
    }));
  }, []);

  const duplicateTask = useCallback((taskId: string) => {
    setState((prev) => {
      const source = prev.tasks.find((t) => t.id === taskId);
      if (!source) return prev;
      const nextOrder = prev.tasks.reduce((max, t) => Math.max(max, t.order), -1) + 1;
      const copy = duplicateTaskRecord(source, nextOrder);
      return {
        ...prev,
        tasks: [copy, ...prev.tasks],
      };
    });
  }, []);

  const trashTask = useCallback((taskId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, isTrashed: true, trashedAt: now } : t,
      ),
    }));
  }, []);

  const restoreTask = useCallback((taskId: string) => {
    setState((prev) => {
      const task = prev.tasks.find((t) => t.id === taskId);
      if (!task) return prev;
      const parentPage = prev.pages.find((p) => p.id === task.pageId);
      const fallbackPageId = prev.pages.find((p) => !p.isTrashed)?.id ?? task.pageId;
      const targetPageId = parentPage && !parentPage.isTrashed ? task.pageId : fallbackPageId;
      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId ? { ...t, pageId: targetPageId, isTrashed: false, trashedAt: null } : t,
        ),
      };
    });
  }, []);

  const permanentlyDeleteTask = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
  }, []);

  const emptyTrash = useCallback(() => {
    setState((prev) => {
      const trashedPageIds = new Set(prev.pages.filter((p) => p.isTrashed).map((p) => p.id));
      return {
        ...prev,
        pages: prev.pages.filter((p) => !p.isTrashed),
        tasks: prev.tasks.filter((t) => !t.isTrashed && !trashedPageIds.has(t.pageId)),
      };
    });
  }, []);

  const importBackupState = useCallback((nextState: WorkspaceState) => {
    setState(nextState);
  }, []);

  const resetDemoWorkspace = useCallback(() => {
    setState((prev) => ({
      ...createInitialWorkspaceState(),
      theme: prev.theme,
    }));
  }, []);

  return {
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
  };
}
