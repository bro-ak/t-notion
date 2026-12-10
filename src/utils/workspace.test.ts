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
  createInitialWorkspaceState,
  parseWorkspaceBackup,
  serializeWorkspaceBackup,
} from './storage';

const TODAY = '2026-12-10';

test('matchesQuickFilter accurately classifies Today, Upcoming, High Priority, and Completed', () => {
  const state = createInitialWorkspaceState(TODAY);
  const [urgentToday, , highTomorrow, doneYesterday] = state.tasks;

  assert.equal(matchesQuickFilter(urgentToday, 'today', TODAY), true);
  assert.equal(matchesQuickFilter(urgentToday, 'high_priority', TODAY), true);
  assert.equal(matchesQuickFilter(urgentToday, 'upcoming', TODAY), false);

  assert.equal(matchesQuickFilter(highTomorrow, 'upcoming', TODAY), true);
  assert.equal(matchesQuickFilter(highTomorrow, 'today', TODAY), false);

  assert.equal(matchesQuickFilter(doneYesterday, 'completed', TODAY), true);
  assert.equal(matchesQuickFilter(doneYesterday, 'all', TODAY), false);
});

test('computeTaskCounts returns accurate live counts across filters and trash', () => {
  const state = createInitialWorkspaceState(TODAY);
  const counts = computeTaskCounts(state.pages, state.tasks, TODAY);

  assert.equal(counts.completed, 2);
  assert.equal(counts.all, 7);
  assert.equal(counts.today, 3);
  assert.equal(counts.upcoming, 4);
  assert.equal(counts.high_priority, 5);
  assert.equal(counts.trash, 0);
});

test('buildPageTree and getPageBreadcrumbs maintain nested page hierarchy', () => {
  const state = createInitialWorkspaceState(TODAY);
  const tree = buildPageTree(state.pages);

  assert.equal(tree.length, 3);
  assert.equal(tree[0].page.id, 'page_roadmap');
  assert.equal(tree[0].children.length, 2);

  const crumbs = getPageBreadcrumbs(state.pages, 'page_design_system');
  assert.deepEqual(
    crumbs.map((c) => c.id),
    ['page_roadmap', 'page_design_system'],
  );
});

test('trashPageInState trashes nested sub-pages and tasks, and restorePageInState recovers them', () => {
  const state = createInitialWorkspaceState(TODAY);
  const trashed = trashPageInState(state, 'page_roadmap', '2026-12-10T10:00:00Z');

  assert.equal(trashed.pages.find((p) => p.id === 'page_roadmap')?.isTrashed, true);
  assert.equal(trashed.pages.find((p) => p.id === 'page_design_system')?.isTrashed, true);
  assert.equal(trashed.tasks.find((t) => t.id === 'tsk_1')?.isTrashed, true);
  assert.notEqual(
    trashed.activeSurface.type === 'page' ? trashed.activeSurface.pageId : null,
    'page_roadmap',
  );

  const restored = restorePageInState(trashed, 'page_design_system');
  const restoredChild = restored.pages.find((p) => p.id === 'page_design_system');
  assert.equal(restoredChild?.isTrashed, false);
  // Parent is still trashed, so restored child detaches cleanly to root
  assert.equal(restoredChild?.parentId, null);
  assert.equal(restored.tasks.find((t) => t.pageId === 'page_design_system')?.isTrashed, false);
});

test('sortTasks and filterTasksByQuery order and match accurately', () => {
  const state = createInitialWorkspaceState(TODAY);
  const byPriorityDesc = sortTasks(state.tasks, 'priority', 'desc');
  assert.equal(byPriorityDesc[0].priority, 'urgent');

  const vercelMatches = filterTasksByQuery(state.tasks, 'vercel');
  assert.equal(vercelMatches.length, 1);
  assert.equal(vercelMatches[0].id, 'tsk_2');
});

test('duplicateTaskRecord creates an independent copy with incremented order', () => {
  const state = createInitialWorkspaceState(TODAY);
  const copy = duplicateTaskRecord(state.tasks[0], 99);
  assert.notEqual(copy.id, state.tasks[0].id);
  assert.equal(copy.title, `${state.tasks[0].title} (Copy)`);
  assert.equal(copy.order, 99);
});

test('JSON backup serialization and parsing round-trips cleanly and rejects invalid payloads', () => {
  const state = createInitialWorkspaceState(TODAY);
  const json = serializeWorkspaceBackup(state);
  const parsed = parseWorkspaceBackup(json);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.state.pages.length, state.pages.length);
    assert.equal(parsed.state.tasks.length, state.tasks.length);
  }

  const badJson = parseWorkspaceBackup('{not valid json');
  assert.equal(badJson.ok, false);

  const wrongSchema = parseWorkspaceBackup('{"foo": "bar"}');
  assert.equal(wrongSchema.ok, false);
});

test('searchWorkspace matches pages, document blocks, and tasks while excluding trashed items', () => {
  const state = createInitialWorkspaceState(TODAY);
  const trashed = trashPageInState(state, 'page_reading');
  const results = searchWorkspace(trashed, 'cloud sync');
  assert.equal(results.tasks.length, 0);

  const activeResults = searchWorkspace(trashed, 'typography');
  assert.equal(activeResults.pages.some((p) => p.id === 'page_design_system'), true);
  assert.equal(activeResults.tasks.some((t) => t.id === 'tsk_6'), true);
});

test('addDaysISO handles month boundaries cleanly', () => {
  assert.equal(addDaysISO('2026-12-30', 3), '2027-01-02');
});
