import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildInbox, classifySession, createRunClock, emphasis, folderName, pendingKey, sessionTitle, trackRunStarts,
} from '../src/inbox/model.js'

const summary = (id, overrides = {}) => ({
  id,
  title: `Title ${id}`,
  displayTitle: `Display ${id}`,
  running: false,
  blank: false,
  updatedAt: 1_000,
  retainedBy: {},
  ...overrides,
})

const list = (rows) => ({ ids: rows.map(row => row.id), byId: Object.fromEntries(rows.map(row => [row.id, row])) })

test('a pending interaction outranks running, and an unread completion outranks idle', () => {
  assert.equal(classifySession({ pendingInteraction: { kind: 'approval' }, running: true }, false), 'needs')
  assert.equal(classifySession({ running: true }, false), 'working')
  assert.equal(classifySession({ running: false, completionUnread: true }, false), 'done')
  assert.equal(classifySession({ running: false, completionUnread: false }, false), 'ready')
  // Before a status baseline arrives the list summary decides.
  assert.equal(classifySession(undefined, true), 'working')
  assert.equal(classifySession({ running: undefined }, true), 'working')
})

test('sections split by state and archive membership, and drop subagent and blank rows', () => {
  const rows = [
    summary('needs', { updatedAt: 5_000 }),
    summary('running', { running: true, updatedAt: 4_000 }),
    summary('done', { updatedAt: 3_000 }),
    summary('ready', { updatedAt: 2_000 }),
    summary('archived', { updatedAt: 1_500 }),
    summary('child', { parentId: 'needs' }),
    summary('subagent', { origin: 'subagent' }),
    summary('blank', { blank: true }),
  ]
  const statuses = new Map([
    ['needs', { pendingInteraction: { kind: 'approval' }, running: false, completionUnread: false }],
    ['done', { running: false, completionUnread: true }],
    ['child', { running: true }],
    ['blank', { running: false, completionUnread: false }],
  ])

  const inbox = buildInbox({
    list: list(rows),
    statuses,
    archived: ['archived'],
    now: 10_000,
    workspaceOf: () => ({ title: 'Workspace', folder: 'repo' }),
  })

  assert.deepEqual(inbox.sections.needs.map(row => row.id), ['needs'])
  assert.deepEqual(inbox.sections.working.map(row => row.id), ['running'])
  assert.deepEqual(inbox.sections.recent.map(row => row.id), ['done', 'ready'])
  assert.deepEqual(inbox.sections.archived.map(row => row.id), ['archived'])
  assert.equal(inbox.empty, false)
  assert.deepEqual(inbox.counts, { needs: 1, working: 1, recent: 2, archived: 1 })
  // Row order is the section order, which is also the keyboard order.
  assert.deepEqual(inbox.ids, ['needs', 'running', 'done', 'ready', 'archived'])
  assert.equal(inbox.sections.needs[0].pendingKind, 'approval')
  assert.equal(inbox.sections.needs[0].folder, 'repo')
  assert.equal(inbox.sections.recent[0].ageMs, 7_000)
})

test('a blank row appears only while it is doing something', () => {
  const blank = summary('blank', { blank: true })
  const idle = buildInbox({ list: list([blank]), statuses: new Map(), now: 5_000 })
  assert.equal(idle.empty, true)

  const busy = buildInbox({
    list: list([blank]),
    statuses: new Map([['blank', { running: true }]]),
    now: 5_000,
  })
  assert.deepEqual(busy.sections.working.map(row => row.id), ['blank'])
})

test('each section sorts for its own purpose', () => {
  const rows = [
    summary('newer-wait', { updatedAt: 9_000 }),
    summary('older-wait', { updatedAt: 2_000 }),
    summary('run-late', { running: true, updatedAt: 8_000 }),
    summary('run-early', { running: true, updatedAt: 1_000 }),
    summary('recent-old', { updatedAt: 1_000 }),
    summary('recent-new', { updatedAt: 7_000 }),
  ]
  const statuses = new Map([
    ['newer-wait', { pendingInteraction: { kind: 'question' } }],
    ['older-wait', { pendingInteraction: { kind: 'approval' } }],
  ])
  const startedAt = new Map([['run-late', 500], ['run-early', 100]])

  const inbox = buildInbox({ list: list(rows), statuses, startedAt, now: 10_000 })

  // Longest-blocked first, earliest run first, most recently active finished first.
  assert.deepEqual(inbox.sections.needs.map(row => row.id), ['older-wait', 'newer-wait'])
  assert.deepEqual(inbox.sections.working.map(row => row.id), ['run-early', 'run-late'])
  assert.deepEqual(inbox.sections.recent.map(row => row.id), ['recent-new', 'recent-old'])
})

test('archived rows never sit in the live sections', () => {
  const rows = [summary('archived-done', { updatedAt: 3_000 }), summary('archived-ready')]
  const inbox = buildInbox({
    list: list(rows),
    statuses: new Map([['archived-done', { completionUnread: true }]]),
    archived: ['archived-done', 'archived-ready'],
    now: 4_000,
  })

  assert.equal(inbox.sections.recent.length, 0)
  assert.deepEqual(inbox.sections.archived.map(row => row.id), ['archived-done', 'archived-ready'])
})

test('titles fall back to the list display title, and folder names come from the path', () => {
  assert.equal(sessionTitle({ title: '  Stored  ' }), 'Stored')
  assert.equal(sessionTitle({ title: '', displayTitle: 'repo-name' }), 'repo-name')
  assert.equal(sessionTitle({ title: '   ', displayTitle: '  ' }), undefined)
  assert.equal(folderName('/Users/me/work/repo/'), 'repo')
  assert.equal(folderName('repo'), 'repo')
  assert.equal(folderName(undefined), undefined)
})

test('pending kinds map to their own labels and unknown kinds stay generic', () => {
  assert.equal(pendingKey('approval'), 'status.approval')
  assert.equal(pendingKey('question'), 'status.question')
  assert.equal(pendingKey('plan-review'), 'status.planReview')
  assert.equal(pendingKey('something-new'), 'status.needsYou')
})

test('run starts are recorded only for runs the page watched begin', () => {
  const clock = createRunClock()

  // A surface can mount before the list arrives; an empty sample is not a
  // baseline, or every run would be dated from the moment data landed.
  trackRunStarts(clock, [], 500)
  assert.equal(clock.primed, false)

  // The first non-empty sample is the baseline: a run already in progress did
  // not begin when the page opened.
  trackRunStarts(clock, [{ id: 'a', state: 'working' }, { id: 'b', state: 'needs' }], 1_000)
  assert.equal(clock.starts.size, 0)

  // A Session that starts working after that baseline is recorded.
  trackRunStarts(clock, [{ id: 'a', state: 'working' }, { id: 'b', state: 'working' }], 2_000)
  assert.equal(clock.starts.get('b'), 2_000)
  assert.equal(clock.starts.has('a'), false)

  // The run keeps its original start, and leaves the clock when it stops.
  trackRunStarts(clock, [{ id: 'b', state: 'working' }], 3_000)
  assert.equal(clock.starts.get('b'), 2_000)
  trackRunStarts(clock, [{ id: 'b', state: 'ready' }], 4_000)
  assert.equal(clock.starts.size, 0)

  // A later run starts a new clock.
  trackRunStarts(clock, [{ id: 'b', state: 'working' }], 5_000)
  assert.equal(clock.starts.get('b'), 5_000)
})

test('a run this surface did not watch begin carries no start, so no fake duration', () => {
  const inbox = buildInbox({
    list: list([summary('run', { running: true, updatedAt: 6_000 })]),
    statuses: new Map([['run', { running: true }]]),
    now: 9_000,
  })

  // `updatedAt` tracks the last activity, not the run's start.
  assert.equal(inbox.sections.working[0].startedAt, undefined)
  assert.equal(inbox.sections.working[0].ageMs, 3_000)
})

test('emphasis keeps archived rows quiet', () => {
  assert.equal(emphasis({ state: 'done', archived: false }), 'done')
  assert.equal(emphasis({ state: 'needs', archived: false }), 'needs')
  assert.equal(emphasis({ state: 'done', archived: true }), 'ready')
  assert.equal(emphasis({ state: 'ready', archived: false }), 'ready')
})

import { agentOf, buildBoard, columnOf, projectOf } from '../src/inbox/model.js'

const boardRow = (id, state, extra = {}) => ({ id, state, archived: false, updatedAt: 1000, ...extra })
const boardInbox = rows => ({
  sections: {
    needs: rows.filter(row => row.state === 'needs'),
    working: rows.filter(row => row.state === 'working'),
    recent: rows.filter(row => row.state === 'done' || row.state === 'ready'),
    archived: [],
  },
})

test('a failed finished run lands in the first column, an archived row nowhere', () => {
  assert.equal(columnOf(boardRow('a', 'done'), { failed: true }), 'needs')
  assert.equal(columnOf(boardRow('a', 'ready'), undefined), 'done')
  assert.equal(columnOf(boardRow('a', 'working'), { failed: true }), 'working')
  assert.equal(columnOf(boardRow('a', 'done', { archived: true }), undefined), undefined)
})

test('the board counts per tab, orders waiting before failed, and marks failures', () => {
  const inbox = boardInbox([
    boardRow('wait', 'needs', { updatedAt: 500 }),
    boardRow('run', 'working'),
    boardRow('bad', 'done', { updatedAt: 100 }),
    boardRow('ok', 'ready'),
  ])
  const board = buildBoard(inbox, { bad: { failed: true } })

  assert.deepEqual(board.counts, { needs: 2, working: 1, done: 1, all: 4 })
  assert.deepEqual(board.columns.needs.map(row => row.id), ['wait', 'bad'])
  assert.equal(board.columns.needs[1].failed, true)
  assert.equal(board.columns.needs[0].failed, false)
})

test('the tab hides other columns but keeps every count', () => {
  const inbox = boardInbox([boardRow('r', 'working'), boardRow('d', 'ready')])
  const board = buildBoard(inbox, {}, { tab: 'working' })
  assert.deepEqual(board.columns.working.map(row => row.id), ['r'])
  assert.deepEqual(board.columns.done, [])
  assert.equal(board.counts.done, 1)
})

test('the agent filter narrows rows, and the agent list counts unfiltered rows', () => {
  const inbox = boardInbox([boardRow('a', 'working'), boardRow('b', 'ready'), boardRow('c', 'ready')])
  const details = { a: { preset: 'builder' }, b: { preset: 'writer' } }
  const board = buildBoard(inbox, details, { agent: 'writer' })

  assert.deepEqual(board.columns.done.map(row => row.id), ['b'])
  assert.deepEqual(board.columns.working, [])
  assert.deepEqual(board.agents.map(item => item.id).sort(), ['builder', 'default', 'writer'])
  assert.equal(agentOf(undefined), 'default')
  assert.equal(agentOf({ preset: '' }), 'default')
})

test('each card names its project, and the project filter narrows rows without hiding the other projects', () => {
  const inbox = boardInbox([
    boardRow('a', 'working', { folder: 'acme-shop' }),
    boardRow('b', 'ready', { folder: 'northwind', workspaceTitle: 'Northwind' }),
    boardRow('c', 'ready', { folder: 'acme-shop' }),
    boardRow('d', 'ready'),
  ])
  const all = buildBoard(inbox, {})
  assert.equal(all.columns.working[0].project, 'acme-shop')
  assert.equal(all.columns.done.find(row => row.id === 'b').project, 'Northwind')
  assert.deepEqual(all.projects, [{ id: 'acme-shop', count: 2 }, { id: 'Northwind', count: 1 }])

  const narrowed = buildBoard(inbox, {}, { project: 'acme-shop' })
  assert.deepEqual([...narrowed.columns.working, ...narrowed.columns.done].map(row => row.id).sort(), ['a', 'c'])
  assert.equal(narrowed.counts.all, 2)
  assert.equal(narrowed.projects.length, 2)

  assert.equal(projectOf({ workspaceTitle: '  ', folder: 'x' }), 'x')
  assert.equal(projectOf({}), undefined)
})

test('a project search matches initials, word prefixes, and folded Vietnamese, best first', async () => {
  const { projectMatchScore, initialsOf, searchProjects } = await import('../src/inbox/model.js')
  assert.equal(initialsOf('orbit-hr-webapp'), 'ohw')
  assert.equal(initialsOf('📦 Sản phẩm'), 'sp')
  assert.equal(projectMatchScore('deepseek-harness', 'dh') > 0, true)
  assert.equal(projectMatchScore('Điện máy Gia Khang', 'dien may') > 0, true)
  assert.equal(projectMatchScore('orbit-cli', 'dh'), 0)
  const projects = [{ id: 'data-pipeline' }, { id: 'deepseek-harness' }, { id: 'hr-webapp' }]
  assert.deepEqual(searchProjects(projects, 'dh').map(item => item.id), ['deepseek-harness'])
  assert.deepEqual(searchProjects(projects, 'h').map(item => item.id), ['hr-webapp', 'deepseek-harness'])
  assert.equal(searchProjects(projects, '  ').length, 3)
})
