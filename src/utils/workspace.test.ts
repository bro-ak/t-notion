import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysISO,
  buildPageTree,
  computeTaskCounts,
  duplicateTaskRecord,
  filterTasksByQuery,
  getPageBreadcrumbs,
  matchesQuickFilter,
  restorePageInState,
  searchWorkspace,
  sortTasks,
  trashPageInState,
} from './workspace';
import {
  createGettingStartedWorkspaceState,
  parseWorkspaceBackup,
  serializeWorkspaceBackup,
} from './storage';

const TODAY = '2026-12-10';

test('createGettingStartedWorkspaceState opens on Getting Started template under Growth Media brand', () => {
  const state = createGettingStartedWorkspaceState(TODAY);
  assert.equal(state.workspaceName, 'Growth Media');
  assert.deepEqual(state.activeSurface, { type: 'page', pageId: 'page_getting_started' });
  assert.equal(state.pages.length, 2);
  assert.equal(state.pages[0].title, 'Getting Started');
  assert.equal(state.tasks.length, 5);
});

test('matchesQuickFilter accurately classifies Today, Upcoming, High Priority, and Completed', () => {
  const state = createGettingStartedWorkspaceState(TODAY);
  const [inProgressToday, todoTomorrow, urgentToday, doneYesterday] = state.tasks;

  assert.equal(matchesQuickFilter(inProgressToday, 'today', TODAY), true);
  assert.equal(matchesQuickFilter(inProgressToday, 'high_priority', TODAY), true);
  assert.equal(matchesQuickFilter(inProgressToday, 'upcoming', TODAY), false);

  assert.equal(matchesQuickFilter(todoTomorrow, 'upcoming', TODAY), true);
  assert.equal(matchesQuickFilter(todoTomorrow, 'today', TODAY), false);

  assert.equal(matchesQuickFilter(urgentToday, 'high_priority', TODAY), true);

  assert.equal(matchesQuickFilter(doneYesterday, 'completed', TODAY), true);
  assert.equal(matchesQuickFilter(doneYesterday, 'all', TODAY), false);
});

test('computeTaskCounts returns accurate live counts across filters and trash', () => {
  const state = createGettingStartedWorkspaceState(TODAY);
  const counts = computeTaskCounts(state.pages, state.tasks, TODAY);

  assert.equal(counts.completed, 1);
  assert.equal(counts.all, 4);
  assert.equal(counts.today, 2);
  assert.equal(counts.upcoming, 2);
  assert.equal(counts.high_priority, 2);
  assert.equal(counts.trash, 0);
});

test('buildPageTree and getPageBreadcrumbs maintain nested page hierarchy', () => {
  const state = createGettingStartedWorkspaceState(TODAY);
  const childPage = {
    ...state.pages[1],
    id: 'page_nested_notes',
    parentId: 'page_getting_started',
    title: 'Nested Notes',
    order: 2,
  };
  const withChild = { ...state, pages: [...state.pages, childPage] };
  const tree = buildPageTree(withChild.pages);

  assert.equal(tree.length, 2);
  assert.equal(tree[0].page.id, 'page_getting_started');
  assert.equal(tree[0].children.length, 1);

  const crumbs = getPageBreadcrumbs(withChild.pages, 'page_nested_notes');
  assert.deepEqual(
    crumbs.map((c) => c.id),
    ['page_getting_started', 'page_nested_notes'],
  );
});

test('trashPageInState trashes nested sub-pages and tasks, and restorePageInState recovers them', () => {
  const base = createGettingStartedWorkspaceState(TODAY);
  const childPage = {
    ...base.pages[1],
    id: 'page_sub_guide',
    parentId: 'page_getting_started',
    title: 'Sub Guide',
    order: 2,
  };
  const state = {
    ...base,
    pages: [...base.pages, childPage],
    tasks: [
      ...base.tasks,
      { ...base.tasks[0], id: 'tsk_sub_1', pageId: 'page_sub_guide', order: 5 },
    ],
  };

  const trashed = trashPageInState(state, 'page_getting_started', '2026-12-10T10:00:00Z');

  assert.equal(trashed.pages.find((p) => p.id === 'page_getting_started')?.isTrashed, true);
  assert.equal(trashed.pages.find((p) => p.id === 'page_sub_guide')?.isTrashed, true);
  assert.equal(trashed.tasks.find((t) => t.id === 'tsk_gs_1')?.isTrashed, true);
  assert.notEqual(
    trashed.activeSurface.type === 'page' ? trashed.activeSurface.pageId : null,
    'page_getting_started',
  );

  const restored = restorePageInState(trashed, 'page_sub_guide');
  const restoredChild = restored.pages.find((p) => p.id === 'page_sub_guide');
  assert.equal(restoredChild?.isTrashed, false);
  // Parent is still trashed, so restored child detaches cleanly to root
  assert.equal(restoredChild?.parentId, null);
  assert.equal(restored.tasks.find((t) => t.pageId === 'page_sub_guide')?.isTrashed, false);
});

test('sortTasks and filterTasksByQuery order and match accurately', () => {
  const state = createGettingStartedWorkspaceState(TODAY);
  const byPriorityDesc = sortTasks(state.tasks, 'priority', 'desc');
  assert.equal(byPriorityDesc[0].priority, 'urgent');

  const kanbanMatches = filterTasksByQuery(state.tasks, 'kanban');
  assert.equal(kanbanMatches.length, 1);
  assert.equal(kanbanMatches[0].id, 'tsk_gs_2');
});

test('duplicateTaskRecord creates an independent copy with incremented order', () => {
  const state = createGettingStartedWorkspaceState(TODAY);
  const copy = duplicateTaskRecord(state.tasks[0], 99);
  assert.notEqual(copy.id, state.tasks[0].id);
  assert.equal(copy.title, `${state.tasks[0].title} (Copy)`);
  assert.equal(copy.order, 99);
});

test('JSON backup serialization and parsing round-trips cleanly and rejects invalid payloads', () => {
  const state = createGettingStartedWorkspaceState(TODAY);
  const json = serializeWorkspaceBackup(state);
  const parsed = parseWorkspaceBackup(json);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.state.workspaceName, 'Growth Media');
    assert.equal(parsed.state.pages.length, state.pages.length);
    assert.equal(parsed.state.tasks.length, state.tasks.length);
  }

  const badJson = parseWorkspaceBackup('{not valid json');
  assert.equal(badJson.ok, false);

  const wrongSchema = parseWorkspaceBackup('{"foo": "bar"}');
  assert.equal(wrongSchema.ok, false);
});

test('searchWorkspace matches pages, document blocks, and tasks while excluding trashed items', () => {
  const state = createGettingStartedWorkspaceState(TODAY);
  const trashed = trashPageInState(state, 'page_quick_notes');
  const results = searchWorkspace(trashed, 'Outline next week');
  assert.equal(results.tasks.length, 0);

  const activeResults = searchWorkspace(trashed, 'Scratchpad');
  assert.equal(activeResults.pages.some((p) => p.id === 'page_getting_started'), true);
});

test('addDaysISO handles month boundaries cleanly', () => {
  assert.equal(addDaysISO('2026-12-30', 3), '2027-01-02');
});
