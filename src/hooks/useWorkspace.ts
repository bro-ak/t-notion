import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ActiveSurface,
  BlockType,
  DocumentBlock,
  Page,
  QuickFilter,
  Task,
  TaskViewMode,
  ThemeMode,
  WorkspaceState,
} from '../types/workspace';
import {
  createGettingStartedWorkspaceState,
  THEME_STORAGE_KEY,
} from '../utils/storage';
import {
  collectDescendantPageIds,
  computeTaskCounts,
  createBlock,
  createId,
  createTaskRecord,
  duplicateTaskRecord,
  restorePageInState,
  trashPageInState,
} from '../utils/workspace';

const DEBOUNCE_WRITE_MS = 750;

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function saveThemePreference(theme: ThemeMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota errors
  }
}

function timestampToISO(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate?: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return new Date().toISOString();
}

function sanitizeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned.length > 0 ? cleaned : createId(prefix);
}

function sanitizeBlocksForFirestore(blocks: DocumentBlock[]): DocumentBlock[] {
  return blocks.slice(0, 100).map((b) => {
    const base: DocumentBlock = {
      id: sanitizeId(b.id, 'blk'),
      type: b.type,
      content: String(b.content ?? '').slice(0, 4000),
    };
    if (b.type === 'checklist') {
      base.checked = Boolean(b.checked);
    }
    return base;
  });
}

function toFirestorePagePayload(page: Page, uid: string, isCreate: boolean) {
  return {
    id: page.id,
    ownerId: uid,
    parentId: page.parentId ?? null,
    title: page.title.slice(0, 160),
    icon: (page.icon || '📄').slice(0, 16),
    cover: page.cover,
    isFavorite: Boolean(page.isFavorite),
    isExpanded: Boolean(page.isExpanded),
    isTrashed: Boolean(page.isTrashed),
    trashedAt: page.trashedAt ? String(page.trashedAt).slice(0, 64) : null,
    defaultTaskView: page.defaultTaskView,
    blocks: sanitizeBlocksForFirestore(page.blocks),
    order: page.order,
    ...(isCreate ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  };
}

function toFirestoreTaskPayload(task: Task, uid: string, isCreate: boolean) {
  return {
    id: task.id,
    ownerId: uid,
    pageId: task.pageId,
    title: (task.title.trim() || 'Untitled task').slice(0, 240),
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate ? String(task.dueDate).slice(0, 32) : null,
    category: String(task.category ?? 'General').slice(0, 60),
    tags: (task.tags ?? []).slice(0, 10).map((tag) => String(tag).slice(0, 40)),
    notes: String(task.notes ?? '').slice(0, 4000),
    isTrashed: Boolean(task.isTrashed),
    trashedAt: task.trashedAt ? String(task.trashedAt).slice(0, 64) : null,
    order: task.order,
    ...(isCreate ? { createdAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
  };
}

function activeSurfaceToFirestore(surface: ActiveSurface): {
  activeSurfaceType: ActiveSurface['type'];
  activeSurfaceValue: string;
} {
  if (surface.type === 'page') {
    return { activeSurfaceType: 'page', activeSurfaceValue: surface.pageId || 'page_getting_started' };
  }
  if (surface.type === 'filter') {
    return { activeSurfaceType: 'filter', activeSurfaceValue: surface.filter };
  }
  return { activeSurfaceType: 'trash', activeSurfaceValue: 'trash' };
}

function firestoreToActiveSurface(type: unknown, value: unknown): ActiveSurface {
  if (type === 'filter' && typeof value === 'string') {
    const validFilters: QuickFilter[] = ['all', 'today', 'upcoming', 'high_priority', 'completed'];
    if (validFilters.includes(value as QuickFilter)) {
      return { type: 'filter', filter: value as QuickFilter };
    }
  }
  if (type === 'trash') {
    return { type: 'trash' };
  }
  if (typeof value === 'string' && value.length > 0) {
    return { type: 'page', pageId: value };
  }
  return { type: 'page', pageId: 'page_getting_started' };
}

function buildEmptyCloudState(theme: ThemeMode): WorkspaceState {
  return {
    version: 1,
    workspaceName: 'Growth Media',
    theme,
    sidebarOpen: true,
    activeSurface: { type: 'page', pageId: 'page_getting_started' },
    filterViewMode: 'list',
    pages: [],
    tasks: [],
  };
}

export function useWorkspace() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [authRevision, setAuthRevision] = useState(0);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [state, setState] = useState<WorkspaceState>(() => buildEmptyCloudState(readInitialTheme()));

  const stateRef = useRef(state);
  stateRef.current = state;

  const userRef = useRef<User | null>(user);
  userRef.current = user;

  const pendingPageTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const pendingTaskTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const clearPendingTimers = useCallback(() => {
    pendingPageTimers.current.forEach((timer) => clearTimeout(timer));
    pendingPageTimers.current.clear();
    pendingTaskTimers.current.forEach((timer) => clearTimeout(timer));
    pendingTaskTimers.current.clear();
  }, []);

  // Sync theme class on <html> and persist locally for signed-out + signed-in parity
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(state.theme);
  }, [state.theme]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setEmailVerified(Boolean(firebaseUser?.emailVerified));
      setAuthRevision((r) => r + 1);
      setAuthReady(true);
      if (!firebaseUser) {
        clearPendingTimers();
        setWorkspaceReady(false);
        setState((prev) => buildEmptyCloudState(prev.theme));
      }
    });
    return () => unsubscribe();
  }, [clearPendingTimers]);

  // Bootstrap and subscribe to Firestore workspace for verified user
  useEffect(() => {
    if (!authReady || !user || !emailVerified) {
      setWorkspaceReady(false);
      return;
    }

    const uid = user.uid;
    let cancelled = false;
    let unsubUser: (() => void) | null = null;
    let unsubPages: (() => void) | null = null;
    let unsubTasks: (() => void) | null = null;

    const bootstrapAndSubscribe = async () => {
      try {
        const userDocRef = doc(db, 'users', uid);
        let userSnap;
        try {
          userSnap = await getDoc(userDocRef);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${uid}`);
        }

        if (cancelled) return;

        // First verified login: seed Getting Started template atomically
        if (!userSnap.exists() || !userSnap.data()?.workspaceInitialized) {
          const starter = createGettingStartedWorkspaceState();
          const currentTheme = stateRef.current.theme;
          const displayName = (user.displayName || user.email?.split('@')[0] || 'Growth Media User')
            .trim()
            .slice(0, 80);

          const batch = writeBatch(db);
          batch.set(userDocRef, {
            uid,
            displayName: displayName || 'Growth Media User',
            theme: currentTheme,
            sidebarOpen: true,
            filterViewMode: 'list',
            activeSurfaceType: 'page',
            activeSurfaceValue: 'page_getting_started',
            workspaceInitialized: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          for (const page of starter.pages) {
            const pageRef = doc(db, 'users', uid, 'pages', page.id);
            batch.set(pageRef, toFirestorePagePayload(page, uid, true));
          }

          for (const task of starter.tasks) {
            const taskRef = doc(db, 'users', uid, 'tasks', task.id);
            batch.set(taskRef, toFirestoreTaskPayload(task, uid, true));
          }

          try {
            await batch.commit();
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
          }

          if (cancelled) return;
          setState({
            ...starter,
            theme: currentTheme,
          });
        }

        if (cancelled) return;

        let gotUser = false;
        let gotPages = false;
        let gotTasks = false;
        const markReadyIfAllLoaded = () => {
          if (gotUser && gotPages && gotTasks && !cancelled) {
            setWorkspaceReady(true);
          }
        };

        unsubUser = onSnapshot(
          userDocRef,
          (snap) => {
            gotUser = true;
            if (snap.exists()) {
              const data = snap.data();
              setState((prev) => ({
                ...prev,
                workspaceName: 'Growth Media',
                theme: data.theme === 'dark' ? 'dark' : 'light',
                sidebarOpen: typeof data.sidebarOpen === 'boolean' ? data.sidebarOpen : true,
                filterViewMode:
                  data.filterViewMode === 'board' || data.filterViewMode === 'table'
                    ? data.filterViewMode
                    : 'list',
                activeSurface: firestoreToActiveSurface(
                  data.activeSurfaceType,
                  data.activeSurfaceValue,
                ),
              }));
            }
            markReadyIfAllLoaded();
          },
          (err) => {
            handleFirestoreError(err, OperationType.GET, `users/${uid}`);
          },
        );

        const pagesQuery = query(
          collection(db, 'users', uid, 'pages'),
          orderBy('order', 'asc'),
          limit(100),
        );
        unsubPages = onSnapshot(
          pagesQuery,
          (snapshot) => {
            gotPages = true;
            const remotePages: Page[] = snapshot.docs.map((d) => {
              const data = d.data();
              return {
                id: String(data.id ?? d.id),
                parentId: typeof data.parentId === 'string' ? data.parentId : null,
                title: String(data.title ?? ''),
                icon: String(data.icon ?? '📄'),
                cover: data.cover ?? 'none',
                isFavorite: Boolean(data.isFavorite),
                isExpanded: data.isExpanded !== false,
                isTrashed: Boolean(data.isTrashed),
                trashedAt: typeof data.trashedAt === 'string' ? data.trashedAt : null,
                defaultTaskView:
                  data.defaultTaskView === 'board' || data.defaultTaskView === 'table'
                    ? data.defaultTaskView
                    : 'list',
                blocks: Array.isArray(data.blocks) ? data.blocks : [],
                order: typeof data.order === 'number' ? data.order : 0,
                createdAt: timestampToISO(data.createdAt),
                updatedAt: timestampToISO(data.updatedAt),
              };
            });

            setState((prev) => {
              const mergedPages = remotePages.map((rp) => {
                if (pendingPageTimers.current.has(rp.id)) {
                  const local = prev.pages.find((lp) => lp.id === rp.id);
                  return local ?? rp;
                }
                return rp;
              });
              return { ...prev, pages: mergedPages };
            });
            markReadyIfAllLoaded();
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, `users/${uid}/pages`);
          },
        );

        const tasksQuery = query(
          collection(db, 'users', uid, 'tasks'),
          orderBy('order', 'asc'),
          limit(250),
        );
        unsubTasks = onSnapshot(
          tasksQuery,
          (snapshot) => {
            gotTasks = true;
            const remoteTasks: Task[] = snapshot.docs.map((d) => {
              const data = d.data();
              return {
                id: String(data.id ?? d.id),
                pageId: String(data.pageId ?? ''),
                title: String(data.title ?? ''),
                status: data.status ?? 'todo',
                priority: data.priority ?? 'medium',
                dueDate: typeof data.dueDate === 'string' ? data.dueDate : null,
                category: String(data.category ?? 'General'),
                tags: Array.isArray(data.tags) ? data.tags : [],
                notes: String(data.notes ?? ''),
                isTrashed: Boolean(data.isTrashed),
                trashedAt: typeof data.trashedAt === 'string' ? data.trashedAt : null,
                order: typeof data.order === 'number' ? data.order : 0,
                createdAt: timestampToISO(data.createdAt),
                updatedAt: timestampToISO(data.updatedAt),
              };
            });

            setState((prev) => {
              const mergedTasks = remoteTasks.map((rt) => {
                if (pendingTaskTimers.current.has(rt.id)) {
                  const local = prev.tasks.find((lt) => lt.id === rt.id);
                  return local ?? rt;
                }
                return rt;
              });
              return { ...prev, tasks: mergedTasks };
            });
            markReadyIfAllLoaded();
          },
          (err) => {
            handleFirestoreError(err, OperationType.LIST, `users/${uid}/tasks`);
          },
        );
      } catch (err) {
        if (!cancelled) {
          throw err;
        }
      }
    };

    void bootstrapAndSubscribe();

    return () => {
      cancelled = true;
      clearPendingTimers();
      if (unsubUser) unsubUser();
      if (unsubPages) unsubPages();
      if (unsubTasks) unsubTasks();
    };
  }, [authReady, user, user?.uid, emailVerified, authRevision, clearPendingTimers]);

  const refreshAuthUser = useCallback((updatedUser: User | null) => {
    setUser(updatedUser);
    setEmailVerified(Boolean(updatedUser?.emailVerified));
    setAuthRevision((r) => r + 1);
  }, []);

  const persistUserPrefs = useCallback((patch: Record<string, unknown>) => {
    const activeUser = userRef.current;
    if (!activeUser || !activeUser.emailVerified) return;
    const ref = doc(db, 'users', activeUser.uid);
    void updateDoc(ref, {
      ...patch,
      updatedAt: serverTimestamp(),
    }).catch((err) => {
      handleFirestoreError(err, OperationType.UPDATE, `users/${activeUser.uid}`);
    });
  }, []);

  const schedulePageUpdate = useCallback((pageId: string) => {
    const existingTimer = pendingPageTimers.current.get(pageId);
    if (existingTimer) clearTimeout(existingTimer);

    const timer = setTimeout(() => {
      pendingPageTimers.current.delete(pageId);
      const activeUser = userRef.current;
      if (!activeUser || !activeUser.emailVerified) return;
      const latestPage = stateRef.current.pages.find((p) => p.id === pageId);
      if (!latestPage) return;

      const pageRef = doc(db, 'users', activeUser.uid, 'pages', pageId);
      void updateDoc(pageRef, {
        parentId: latestPage.parentId ?? null,
        title: latestPage.title.slice(0, 160),
        icon: (latestPage.icon || '📄').slice(0, 16),
        cover: latestPage.cover,
        isFavorite: Boolean(latestPage.isFavorite),
        isExpanded: Boolean(latestPage.isExpanded),
        isTrashed: Boolean(latestPage.isTrashed),
        trashedAt: latestPage.trashedAt ? String(latestPage.trashedAt).slice(0, 64) : null,
        defaultTaskView: latestPage.defaultTaskView,
        blocks: sanitizeBlocksForFirestore(latestPage.blocks),
        order: latestPage.order,
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, `users/${activeUser.uid}/pages/${pageId}`);
      });
    }, DEBOUNCE_WRITE_MS);

    pendingPageTimers.current.set(pageId, timer);
  }, []);

  const scheduleTaskUpdate = useCallback((taskId: string) => {
    const existingTimer = pendingTaskTimers.current.get(taskId);
    if (existingTimer) clearTimeout(existingTimer);

    const timer = setTimeout(() => {
      pendingTaskTimers.current.delete(taskId);
      const activeUser = userRef.current;
      if (!activeUser || !activeUser.emailVerified) return;
      const latestTask = stateRef.current.tasks.find((t) => t.id === taskId);
      if (!latestTask) return;

      const taskRef = doc(db, 'users', activeUser.uid, 'tasks', taskId);
      void updateDoc(taskRef, {
        pageId: latestTask.pageId,
        title: (latestTask.title.trim() || 'Untitled task').slice(0, 240),
        status: latestTask.status,
        priority: latestTask.priority,
        dueDate: latestTask.dueDate ? String(latestTask.dueDate).slice(0, 32) : null,
        category: String(latestTask.category ?? 'General').slice(0, 60),
        tags: (latestTask.tags ?? []).slice(0, 10).map((tag) => String(tag).slice(0, 40)),
        notes: String(latestTask.notes ?? '').slice(0, 4000),
        isTrashed: Boolean(latestTask.isTrashed),
        trashedAt: latestTask.trashedAt ? String(latestTask.trashedAt).slice(0, 64) : null,
        order: latestTask.order,
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, `users/${activeUser.uid}/tasks/${taskId}`);
      });
    }, DEBOUNCE_WRITE_MS);

    pendingTaskTimers.current.set(taskId, timer);
  }, []);

  const counts = useMemo(
    () => computeTaskCounts(state.pages, state.tasks),
    [state.pages, state.tasks],
  );

  const toggleTheme = useCallback(() => {
    const nextTheme: ThemeMode = stateRef.current.theme === 'light' ? 'dark' : 'light';
    setState((prev) => ({ ...prev, theme: nextTheme }));
    persistUserPrefs({ theme: nextTheme });
  }, [persistUserPrefs]);

  const setSidebarOpen = useCallback(
    (open: boolean) => {
      setState((prev) => ({ ...prev, sidebarOpen: open }));
      persistUserPrefs({ sidebarOpen: open });
    },
    [persistUserPrefs],
  );

  const toggleSidebar = useCallback(() => {
    const nextOpen = !stateRef.current.sidebarOpen;
    setState((prev) => ({ ...prev, sidebarOpen: nextOpen }));
    persistUserPrefs({ sidebarOpen: nextOpen });
  }, [persistUserPrefs]);

  const setActiveSurface = useCallback(
    (activeSurface: ActiveSurface) => {
      setState((prev) => ({ ...prev, activeSurface }));
      persistUserPrefs(activeSurfaceToFirestore(activeSurface));
    },
    [persistUserPrefs],
  );

  const setFilterViewMode = useCallback(
    (filterViewMode: TaskViewMode) => {
      setState((prev) => ({ ...prev, filterViewMode }));
      persistUserPrefs({ filterViewMode });
    },
    [persistUserPrefs],
  );

  const createPage = useCallback((parentId: string | null = null) => {
    const activeUser = userRef.current;
    const now = new Date().toISOString();
    const newPageId = createId('page');
    const prev = stateRef.current;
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
      blocks: [createBlock('text', '')],
      createdAt: now,
      updatedAt: now,
      order: nextOrder,
    };

    const nextActiveSurface: ActiveSurface = { type: 'page', pageId: newPageId };

    setState((curr) => ({
      ...curr,
      pages: [
        ...(parentId
          ? curr.pages.map((p) => (p.id === parentId ? { ...p, isExpanded: true } : p))
          : curr.pages),
        newPage,
      ],
      activeSurface: nextActiveSurface,
    }));

    if (activeUser && activeUser.emailVerified) {
      const uid = activeUser.uid;
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'pages', newPageId), toFirestorePagePayload(newPage, uid, true));
      if (parentId) {
        batch.update(doc(db, 'users', uid, 'pages', parentId), {
          isExpanded: true,
          updatedAt: serverTimestamp(),
        });
      }
      batch.update(doc(db, 'users', uid), {
        ...activeSurfaceToFirestore(nextActiveSurface),
        updatedAt: serverTimestamp(),
      });
      void batch.commit().catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/pages/${newPageId}`);
      });
    }

    return newPageId;
  }, []);

  const updatePage = useCallback(
    (pageId: string, patch: Partial<Page>) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        pages: prev.pages.map((p) => (p.id === pageId ? { ...p, ...patch, updatedAt: now } : p)),
      }));
      schedulePageUpdate(pageId);
    },
    [schedulePageUpdate],
  );

  const duplicatePage = useCallback((pageId: string) => {
    const activeUser = userRef.current;
    const prev = stateRef.current;
    const source = prev.pages.find((p) => p.id === pageId);
    if (!source) return;

    const now = new Date().toISOString();
    const newPageId = createId('page');
    const nextOrder = prev.pages.reduce((max, p) => Math.max(max, p.order), -1) + 1;
    const copy: Page = {
      ...source,
      id: newPageId,
      title: `${source.title} (Copy)`.slice(0, 160),
      isFavorite: false,
      blocks: source.blocks.map((b) => ({ ...b, id: createId('blk') })),
      createdAt: now,
      updatedAt: now,
      order: nextOrder,
    };

    let taskOrder = prev.tasks.reduce((max, t) => Math.max(max, t.order), -1) + 1;
    const copiedTasks: Task[] = prev.tasks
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

    const nextActiveSurface: ActiveSurface = { type: 'page', pageId: newPageId };

    setState((curr) => ({
      ...curr,
      pages: [...curr.pages, copy],
      tasks: [...curr.tasks, ...copiedTasks],
      activeSurface: nextActiveSurface,
    }));

    if (activeUser && activeUser.emailVerified) {
      const uid = activeUser.uid;
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'pages', newPageId), toFirestorePagePayload(copy, uid, true));
      for (const task of copiedTasks) {
        batch.set(doc(db, 'users', uid, 'tasks', task.id), toFirestoreTaskPayload(task, uid, true));
      }
      batch.update(doc(db, 'users', uid), {
        ...activeSurfaceToFirestore(nextActiveSurface),
        updatedAt: serverTimestamp(),
      });
      void batch.commit().catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/pages/${newPageId}`);
      });
    }
  }, []);

  const trashPage = useCallback((pageId: string) => {
    const activeUser = userRef.current;
    const prev = stateRef.current;
    const now = new Date().toISOString();
    const targetIds = collectDescendantPageIds(prev.pages, pageId);
    const targetSet = new Set(targetIds);
    const next = trashPageInState(prev, pageId, now);

    setState(next);

    if (activeUser && activeUser.emailVerified) {
      const uid = activeUser.uid;
      const batch = writeBatch(db);
      for (const id of targetIds) {
        const timer = pendingPageTimers.current.get(id);
        if (timer) {
          clearTimeout(timer);
          pendingPageTimers.current.delete(id);
        }
        batch.update(doc(db, 'users', uid, 'pages', id), {
          isTrashed: true,
          trashedAt: now,
          isFavorite: false,
          updatedAt: serverTimestamp(),
        });
      }
      for (const t of prev.tasks) {
        if (targetSet.has(t.pageId)) {
          const timer = pendingTaskTimers.current.get(t.id);
          if (timer) {
            clearTimeout(timer);
            pendingTaskTimers.current.delete(t.id);
          }
          batch.update(doc(db, 'users', uid, 'tasks', t.id), {
            isTrashed: true,
            trashedAt: now,
            updatedAt: serverTimestamp(),
          });
        }
      }
      batch.update(doc(db, 'users', uid), {
        ...activeSurfaceToFirestore(next.activeSurface),
        updatedAt: serverTimestamp(),
      });
      void batch.commit().catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/pages/${pageId}`);
      });
    }
  }, []);

  const restorePage = useCallback((pageId: string) => {
    const activeUser = userRef.current;
    const prev = stateRef.current;
    const next = restorePageInState(prev, pageId);
    const restoredPage = next.pages.find((p) => p.id === pageId);
    if (!restoredPage) return;

    setState(next);

    if (activeUser && activeUser.emailVerified) {
      const uid = activeUser.uid;
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid, 'pages', pageId), {
        parentId: restoredPage.parentId ?? null,
        isTrashed: false,
        trashedAt: null,
        updatedAt: serverTimestamp(),
      });
      for (const t of prev.tasks) {
        if (t.pageId === pageId && t.isTrashed) {
          batch.update(doc(db, 'users', uid, 'tasks', t.id), {
            isTrashed: false,
            trashedAt: null,
            updatedAt: serverTimestamp(),
          });
        }
      }
      void batch.commit().catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/pages/${pageId}`);
      });
    }
  }, []);

  const permanentlyDeletePage = useCallback((pageId: string) => {
    const activeUser = userRef.current;
    const prev = stateRef.current;
    const relatedTasks = prev.tasks.filter((t) => t.pageId === pageId);

    const pTimer = pendingPageTimers.current.get(pageId);
    if (pTimer) {
      clearTimeout(pTimer);
      pendingPageTimers.current.delete(pageId);
    }

    setState((curr) => ({
      ...curr,
      pages: curr.pages.filter((p) => p.id !== pageId),
      tasks: curr.tasks.filter((t) => t.pageId !== pageId),
    }));

    if (activeUser && activeUser.emailVerified) {
      const uid = activeUser.uid;
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'pages', pageId));
      for (const t of relatedTasks) {
        const tTimer = pendingTaskTimers.current.get(t.id);
        if (tTimer) {
          clearTimeout(tTimer);
          pendingTaskTimers.current.delete(t.id);
        }
        batch.delete(doc(db, 'users', uid, 'tasks', t.id));
      }
      void batch.commit().catch((err) => {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/pages/${pageId}`);
      });
    }
  }, []);

  const togglePageFavorite = useCallback((pageId: string) => {
    const activeUser = userRef.current;
    const target = stateRef.current.pages.find((p) => p.id === pageId);
    if (!target) return;
    const nextFav = !target.isFavorite;

    setState((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === pageId ? { ...p, isFavorite: nextFav } : p)),
    }));

    if (activeUser && activeUser.emailVerified) {
      void updateDoc(doc(db, 'users', activeUser.uid, 'pages', pageId), {
        isFavorite: nextFav,
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, `users/${activeUser.uid}/pages/${pageId}`);
      });
    }
  }, []);

  const togglePageExpanded = useCallback((pageId: string) => {
    const activeUser = userRef.current;
    const target = stateRef.current.pages.find((p) => p.id === pageId);
    if (!target) return;
    const nextExpanded = !target.isExpanded;

    setState((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === pageId ? { ...p, isExpanded: nextExpanded } : p)),
    }));

    if (activeUser && activeUser.emailVerified) {
      void updateDoc(doc(db, 'users', activeUser.uid, 'pages', pageId), {
        isExpanded: nextExpanded,
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, `users/${activeUser.uid}/pages/${pageId}`);
      });
    }
  }, []);

  const addBlock = useCallback(
    (pageId: string, type: BlockType, afterBlockId?: string) => {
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
      schedulePageUpdate(pageId);
      return block.id;
    },
    [schedulePageUpdate],
  );

  const updateBlock = useCallback(
    (pageId: string, blockId: string, patch: Partial<DocumentBlock>) => {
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
      schedulePageUpdate(pageId);
    },
    [schedulePageUpdate],
  );

  const deleteBlock = useCallback(
    (pageId: string, blockId: string) => {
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
      schedulePageUpdate(pageId);
    },
    [schedulePageUpdate],
  );

  const moveBlock = useCallback(
    (pageId: string, blockId: string, direction: 'up' | 'down') => {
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
      schedulePageUpdate(pageId);
    },
    [schedulePageUpdate],
  );

  const createTask = useCallback((input: Partial<Task> & { pageId: string; title: string }) => {
    if (!input.title.trim()) return null;
    const activeUser = userRef.current;
    const prev = stateRef.current;
    const nextOrder = prev.tasks.reduce((max, t) => Math.max(max, t.order), -1) + 1;
    const newTask = createTaskRecord(input, nextOrder);

    setState((curr) => ({
      ...curr,
      tasks: [newTask, ...curr.tasks],
    }));

    if (activeUser && activeUser.emailVerified) {
      const uid = activeUser.uid;
      void setDoc(
        doc(db, 'users', uid, 'tasks', newTask.id),
        toFirestoreTaskPayload(newTask, uid, true),
      ).catch((err) => {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/tasks/${newTask.id}`);
      });
    }

    return newTask.id;
  }, []);

  const updateTask = useCallback(
    (taskId: string, patch: Partial<Task>) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ...patch, updatedAt: now } : t)),
      }));
      scheduleTaskUpdate(taskId);
    },
    [scheduleTaskUpdate],
  );

  const toggleTaskDone = useCallback((taskId: string) => {
    const activeUser = userRef.current;
    const target = stateRef.current.tasks.find((t) => t.id === taskId);
    if (!target) return;

    const now = new Date().toISOString();
    const nextStatus = target.status === 'done' ? 'todo' : 'done';

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, status: nextStatus, updatedAt: now } : t,
      ),
    }));

    if (activeUser && activeUser.emailVerified) {
      void updateDoc(doc(db, 'users', activeUser.uid, 'tasks', taskId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, `users/${activeUser.uid}/tasks/${taskId}`);
      });
    }
  }, []);

  const duplicateTask = useCallback((taskId: string) => {
    const activeUser = userRef.current;
    const prev = stateRef.current;
    const source = prev.tasks.find((t) => t.id === taskId);
    if (!source) return;

    const nextOrder = prev.tasks.reduce((max, t) => Math.max(max, t.order), -1) + 1;
    const copy = duplicateTaskRecord(source, nextOrder);

    setState((curr) => ({
      ...curr,
      tasks: [copy, ...curr.tasks],
    }));

    if (activeUser && activeUser.emailVerified) {
      const uid = activeUser.uid;
      void setDoc(
        doc(db, 'users', uid, 'tasks', copy.id),
        toFirestoreTaskPayload(copy, uid, true),
      ).catch((err) => {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/tasks/${copy.id}`);
      });
    }
  }, []);

  const trashTask = useCallback((taskId: string) => {
    const activeUser = userRef.current;
    const now = new Date().toISOString();
    const timer = pendingTaskTimers.current.get(taskId);
    if (timer) {
      clearTimeout(timer);
      pendingTaskTimers.current.delete(taskId);
    }

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, isTrashed: true, trashedAt: now } : t,
      ),
    }));

    if (activeUser && activeUser.emailVerified) {
      void updateDoc(doc(db, 'users', activeUser.uid, 'tasks', taskId), {
        isTrashed: true,
        trashedAt: now,
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, `users/${activeUser.uid}/tasks/${taskId}`);
      });
    }
  }, []);

  const restoreTask = useCallback((taskId: string) => {
    const activeUser = userRef.current;
    const prev = stateRef.current;
    const task = prev.tasks.find((t) => t.id === taskId);
    if (!task) return;

    const parentPage = prev.pages.find((p) => p.id === task.pageId);
    const fallbackPageId = prev.pages.find((p) => !p.isTrashed)?.id ?? task.pageId;
    const targetPageId = parentPage && !parentPage.isTrashed ? task.pageId : fallbackPageId;

    setState((curr) => ({
      ...curr,
      tasks: curr.tasks.map((t) =>
        t.id === taskId ? { ...t, pageId: targetPageId, isTrashed: false, trashedAt: null } : t,
      ),
    }));

    if (activeUser && activeUser.emailVerified) {
      void updateDoc(doc(db, 'users', activeUser.uid, 'tasks', taskId), {
        pageId: targetPageId,
        isTrashed: false,
        trashedAt: null,
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        handleFirestoreError(err, OperationType.UPDATE, `users/${activeUser.uid}/tasks/${taskId}`);
      });
    }
  }, []);

  const permanentlyDeleteTask = useCallback((taskId: string) => {
    const activeUser = userRef.current;
    const timer = pendingTaskTimers.current.get(taskId);
    if (timer) {
      clearTimeout(timer);
      pendingTaskTimers.current.delete(taskId);
    }

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));

    if (activeUser && activeUser.emailVerified) {
      void deleteDoc(doc(db, 'users', activeUser.uid, 'tasks', taskId)).catch((err) => {
        handleFirestoreError(err, OperationType.DELETE, `users/${activeUser.uid}/tasks/${taskId}`);
      });
    }
  }, []);

  const emptyTrash = useCallback(() => {
    const activeUser = userRef.current;
    const prev = stateRef.current;
    const trashedPageIds = new Set(prev.pages.filter((p) => p.isTrashed).map((p) => p.id));
    const deletePageIds = prev.pages.filter((p) => p.isTrashed).map((p) => p.id);
    const deleteTaskIds = prev.tasks
      .filter((t) => t.isTrashed || trashedPageIds.has(t.pageId))
      .map((t) => t.id);

    setState((curr) => ({
      ...curr,
      pages: curr.pages.filter((p) => !p.isTrashed),
      tasks: curr.tasks.filter((t) => !t.isTrashed && !trashedPageIds.has(t.pageId)),
    }));

    if (activeUser && activeUser.emailVerified) {
      const uid = activeUser.uid;
      const batch = writeBatch(db);
      for (const id of deletePageIds) {
        batch.delete(doc(db, 'users', uid, 'pages', id));
      }
      for (const id of deleteTaskIds) {
        batch.delete(doc(db, 'users', uid, 'tasks', id));
      }
      void batch.commit().catch((err) => {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
      });
    }
  }, []);

  const replaceCloudWorkspace = useCallback(
    async (targetState: WorkspaceState) => {
      clearPendingTimers();
      const activeUser = userRef.current;
      const normalizedPages: Page[] = targetState.pages.map((p, idx) => ({
        ...p,
        id: sanitizeId(p.id, 'page'),
        parentId: p.parentId ? sanitizeId(p.parentId, 'page') : null,
        order: typeof p.order === 'number' ? p.order : idx,
      }));
      const pageIdSet = new Set(normalizedPages.map((p) => p.id));
      const sanitizedPages = normalizedPages.map((p) => ({
        ...p,
        parentId: p.parentId && pageIdSet.has(p.parentId) ? p.parentId : null,
      }));
      const fallbackPageId = sanitizedPages[0]?.id ?? '';
      const sanitizedTasks: Task[] = targetState.tasks
        .filter((t) => pageIdSet.has(sanitizeId(t.pageId, 'page')) || fallbackPageId.length > 0)
        .map((t, idx) => {
          const mappedPageId = sanitizeId(t.pageId, 'page');
          return {
            ...t,
            id: sanitizeId(t.id, 'tsk'),
            pageId: pageIdSet.has(mappedPageId) ? mappedPageId : fallbackPageId,
            order: typeof t.order === 'number' ? t.order : idx,
          };
        });

      const nextState: WorkspaceState = {
        ...targetState,
        workspaceName: 'Growth Media',
        pages: sanitizedPages,
        tasks: sanitizedTasks,
      };
      setState(nextState);

      if (!activeUser || !activeUser.emailVerified) return;
      const uid = activeUser.uid;

      try {
        const [existingPagesSnap, existingTasksSnap] = await Promise.all([
          getDocs(collection(db, 'users', uid, 'pages')),
          getDocs(collection(db, 'users', uid, 'tasks')),
        ]);

        const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

        existingTasksSnap.docs.forEach((d) => {
          ops.push((b) => b.delete(d.ref));
        });
        existingPagesSnap.docs.forEach((d) => {
          ops.push((b) => b.delete(d.ref));
        });

        sanitizedPages.forEach((page) => {
          ops.push((b) =>
            b.set(doc(db, 'users', uid, 'pages', page.id), toFirestorePagePayload(page, uid, true)),
          );
        });
        sanitizedTasks.forEach((task) => {
          ops.push((b) =>
            b.set(doc(db, 'users', uid, 'tasks', task.id), toFirestoreTaskPayload(task, uid, true)),
          );
        });

        ops.push((b) =>
          b.update(doc(db, 'users', uid), {
            theme: nextState.theme,
            sidebarOpen: nextState.sidebarOpen,
            filterViewMode: nextState.filterViewMode,
            ...activeSurfaceToFirestore(nextState.activeSurface),
            workspaceInitialized: true,
            updatedAt: serverTimestamp(),
          }),
        );

        // Commit in chunks under Firestore's 500-op batch ceiling
        for (let i = 0; i < ops.length; i += 400) {
          const chunk = ops.slice(i, i + 400);
          const batch = writeBatch(db);
          chunk.forEach((applyOp) => applyOp(batch));
          await batch.commit();
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    },
    [clearPendingTimers],
  );

  const importBackupState = useCallback(
    (nextState: WorkspaceState) => {
      void replaceCloudWorkspace({
        ...nextState,
        theme: stateRef.current.theme,
      });
    },
    [replaceCloudWorkspace],
  );

  const resetDemoWorkspace = useCallback(() => {
    const starter = createGettingStartedWorkspaceState();
    void replaceCloudWorkspace({
      ...starter,
      theme: stateRef.current.theme,
    });
  }, [replaceCloudWorkspace]);

  return {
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
  };
}
