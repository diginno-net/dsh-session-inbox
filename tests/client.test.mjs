import { test } from 'node:test'
import assert from 'node:assert/strict'
import { en } from '../src/inbox/i18n.js'

/**
 * The bundle is an ESM file that immediately registers itself on the app's
 * module loader, so the loader stub has to exist before it is imported. The
 * registration captures the factory; calling it with stubbed `react` modules
 * yields the plugin exports the client runtime would receive.
 */
const registrations = []
globalThis.window = {
  __ModuleLoader__: {
    load: entry => { registrations.push(entry) },
  },
}

/** Fresh hook state per render, plus the bootstrap values the component needs. */
function createRuntime() {
  let cursor = 0
  const store = []
  return {
    reset() { cursor = 0 },
    react: {
      useState(init) {
        const index = cursor++
        if (!(index in store)) store[index] = typeof init === 'function' ? init() : init
        return [store[index], () => {}]
      },
      useMemo(compute) { cursor += 1; return compute() },
      useCallback(fn) { cursor += 1; return fn },
      useEffect() { cursor += 1 },
      useLayoutEffect() { cursor += 1 },
      useRef(value) { cursor += 1; return { current: value } },
      useSyncExternalStore(_subscribe, getSnapshot) { cursor += 1; return getSnapshot() },
    },
  }
}

const runtime = createRuntime()

const jsxRuntime = {
  jsx: (type, props) => ({ type, props: props ?? {} }),
  jsxs: (type, props) => ({ type, props: props ?? {} }),
  Fragment: 'Fragment',
}

/** @param {string} id - module id the bundle asks for. */
function requireStub(id) {
  if (id === 'react') return runtime.react
  // The quick switch renders through a portal; the shallow renderer keeps the
  // dialog's children in place instead of moving them into a document body.
  if (id === 'react-dom') return { createPortal: node => node }
  if (id === 'react/jsx-runtime' || id === 'react/jsx-dev-runtime') return jsxRuntime
  if (id === '@deepseek-ai/dsh-client-ui-primitives') return { MarkdownText: props => ({ type: 'markdown', props: { ...props, children: props.text } }) }
  throw new Error(`bundle required an unexpected module: ${id}`)
}

await import('../lib/client.js')
assert.equal(registrations.length, 1, 'the bundle registers exactly one loader entry')
assert.equal(registrations[0].id, 'dsh-session-inbox')
const plugin = registrations[0].factory(requireStub)

/**
 * Expand function components so a shallow tree reads like the rendered one.
 * Component functions here use no hooks; the page itself is rendered by the test.
 * @param {unknown} node - element or child list.
 * @returns {unknown} the same tree with component elements replaced by their output.
 */
function resolve(node) {
  if (Array.isArray(node)) return node.map(resolve)
  if (node === null || typeof node !== 'object') return node
  if (typeof node.type === 'function') return resolve(node.type(node.props))
  if (node.props?.children === undefined) return node
  return { ...node, props: { ...node.props, children: resolve(node.props.children) } }
}

/** Collect text from a shallow element tree. */
function textOf(node) {
  if (node === null || node === undefined || node === true || node === false) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join(' ')
  return textOf(node.props?.children)
}

/** Collect elements whose props satisfy a predicate. */
function findAll(node, predicate, found = []) {
  if (node === null || node === undefined || node === true || node === false) return found
  if (typeof node === 'string' || typeof node === 'number') return found
  if (Array.isArray(node)) {
    for (const child of node) findAll(child, predicate, found)
    return found
  }
  if (predicate(node)) found.push(node)
  findAll(node.props?.children, predicate, found)
  return found
}

/** Translate through the shipped English dictionary. */
function translate(key, params = {}) {
  const template = en[key] ?? key
  return template.replace(/\{(\w+)\}/g, (_match, name) => String(params[name] ?? ''))
}

/** Row timestamps are real epoch values, as the Client list reports them. */
const BASE = Date.now()

const summary = (id, overrides = {}) => ({
  id,
  title: `Title ${id}`,
  displayTitle: `Display ${id}`,
  running: false,
  blank: false,
  updatedAt: BASE - 60_000,
  retainedBy: {},
  ...overrides,
})

/** Session list, status, and Workspace fixtures that exercise every section. */
function fixtures() {
  const sessions = [
    summary('s1', { title: 'Deploy fix', cwd: '/repo/app' }),
    summary('s2', { title: 'Refactor inbox', running: true, cwd: '/repo/app' }),
    summary('s3', { title: 'Nightly audit', cwd: '/repo/worker' }),
    summary('s4', { title: 'Old chat', updatedAt: BASE - 3_600_000 }),
    summary('s5', { title: 'Archived chat', updatedAt: BASE - 7_200_000 }),
    summary('s6', { title: 'Subagent work', parentId: 's1' }),
    summary('s7', { blank: true }),
  ]
  const statuses = new Map([
    ['s1', { pendingInteraction: { kind: 'approval' }, running: false, completionUnread: false }],
    ['s2', { running: true, completionUnread: false }],
    ['s3', { running: false, completionUnread: true }],
    ['s4', { running: false, completionUnread: false }],
    ['s5', { running: false, completionUnread: false }],
    ['s6', { running: true }],
  ])
  const workspaces = {
    items: [{ workspaceId: 'w1', title: 'deepseek-harness', path: '/repo', sessionIds: sessions.map(row => row.id) }],
    archivedSessionIds: ['s5'],
    pinnedSessionIds: [],
  }
  return { sessions, statuses, workspaces }
}

/** Compose the page props the slot seat would pass in. */
function pageProps(fixturesValue, overrides = {}) {
  return {
    useSessions: selector => selector({ ids: fixturesValue.sessions.map(row => row.id), byId: Object.fromEntries(fixturesValue.sessions.map(row => [row.id, row])), phase: 'ready' }),
    useSessionStatus: selector => selector(fixturesValue.statuses),
    useWorkspaces: selector => selector(fixturesValue.workspaces),
    openSession: () => {},
    archiveSession: async () => {},
    unarchiveSession: async () => {},
    // The existing page tests describe the list view; the board has its own tests.
    defaultView: 'list',
    t: translate,
    ...overrides,
  }
}

test('apply registers the Inbox page and its sidebar entry', async () => {
  const slots = []
  const opened = []
  const prompts = []
  const ctx = {
    effect: (fn) => { fn(); return () => {} },
    inject: (names, callback) => callback({
      effect: () => () => {},
      remote: {
        session: { prompt: async (request) => { prompts.push(request); return { ok: true, value: { accepted: true } } } },
        agentPresets: { list: async () => ({ ok: true, value: { presets: [{ id: 'builder' }] } }) },
      },
    }),
    locale: {
      register: () => () => {},
      bind: () => translate,
      getSnapshot: () => ({ active: 'en' }),
    },
    slots: {
      inject: (_name, callback) => callback(),
      register: (options) => { slots.push(options); return () => {} },
    },
    uiWorkspace: {
      openSession: (id) => { opened.push(id) },
      archiveSession: async () => {},
      unarchiveSession: async () => {},
    },
  }

  plugin.apply(ctx)

  const main = slots.find(options => options.name === 'main')
  assert.equal(main.key, 'inbox')
  assert.equal(main.locale, 'session-inbox')

  const entry = slots.find(options => options.name === 'sidebar.panellist')
  assert.equal(entry.id, 'inbox')
  assert.equal(entry.order, 5)
  assert.equal(entry.label(), 'Inbox')

  // The page reaches navigation only through the injected face.
  main.inject().openSession('s1')
  assert.deepEqual(opened, ['s1'])
  assert.equal(typeof plugin.InboxIcon, 'function')

  // A follow-up reaches the Session through the injected remote.session namespace.
  await main.inject().sendPrompt('s1', 'Run the tests')
  assert.equal(prompts.length, 1)
  assert.equal(prompts[0].sessionId, 's1')
  assert.equal(prompts[0].mode, 'queue')
  assert.deepEqual(prompts[0].content, [{ type: 'text', text: 'Run the tests' }])
  assert.equal(typeof prompts[0].requestId, 'string')
  assert.deepEqual(await main.inject().listAgents(), [{ id: 'builder', label: 'builder' }])
})

test('the list view groups conversations by what they need, project first in every row', () => {
  const value = fixtures()
  const tree = resolve(plugin.InboxPage(pageProps(value)))
  const text = textOf(tree).replace(/\s+/g, ' ')

  // Groups in action order: waiting, running, finished-unread, seen.
  const groups = findAll(tree, node => node.type === 'section' && node.props?.className === 'siGroup')
  assert.deepEqual(groups.map(node => node.props['data-bucket']), ['needs', 'working', 'unread', 'read'])
  const items = findAll(tree, node => node.props?.className === 'siRich')
  assert.deepEqual(items.map(node => node.props['data-si-item']), ['s1', 's2', 's3', 's4'])
  assert.match(text, /Deploy fix/)
  assert.match(text, /Needs approval/)
  assert.match(text, /Refactor inbox/)
  assert.match(text, /Nightly audit/)
  assert.match(text, /Old chat/)
  // Every row names its project.
  assert.match(text, /deepseek-harness/)

  // Archived conversations fold into their own collapsed section below the list.
  assert.match(text, /Archived/)
  assert.doesNotMatch(text, /Archived chat/)
  // Subagent children and never-prompted rows stay out of the inbox.
  assert.doesNotMatch(text, /Subagent work/)
  assert.doesNotMatch(text, /Title s7/)
})

test('the summary tiles count each status and the views are switchable by key', () => {
  const tree = resolve(plugin.InboxPage(pageProps(fixtures())))
  const tiles = findAll(tree, node => node.props?.className === 'siTile')
  assert.deepEqual(tiles.map(node => [node.props['data-bucket'], textOf(node).replace(/\s+/g, ' ')]), [
    ['needs', '✋ 1 Needs you'],
    ['working', '▶ 1 Running'],
    ['unread', '✓ 1 Finished, unread'],
    ['read', '• 1 Seen'],
  ])
  const text = textOf(tree).replace(/\s+/g, ' ')
  assert.match(text, /List ?1/)
  assert.match(text, /Projects ?2/)
  assert.match(text, /Table ?3/)
  assert.match(text, /Board ?4/)
})

test('the projects and table views list the same conversations', () => {
  const projects = resolve(plugin.InboxPage(pageProps(fixtures(), { defaultView: 'projects' })))
  const cards = findAll(projects, node => node.type === 'section' && node.props?.className === 'siPCard')
  assert.equal(cards.length, 1)
  assert.match(textOf(cards[0]), /deepseek-harness/)
  assert.deepEqual(findAll(projects, node => node.props?.className === 'siPRow').map(node => node.props['data-si-item']), ['s1', 's2', 's3', 's4'])

  const table = resolve(plugin.InboxPage(pageProps(fixtures(), { defaultView: 'table' })))
  const rows = findAll(table, node => node.type === 'tr' && node.props?.['data-si-item'] !== undefined)
  assert.deepEqual(rows.map(node => node.props['data-si-item']), ['s1', 's2', 's3', 's4'])
})

test('the subtitle counts what waits on the user', () => {
  const value = fixtures()
  const busy = textOf(resolve(plugin.InboxPage(pageProps(value))))
  assert.match(busy, /5 conversations\s*·\s*1 waiting on you/)

  const quiet = { ...value, statuses: new Map() }
  assert.match(textOf(resolve(plugin.InboxPage(pageProps(quiet)))), /5 conversations · nothing waiting on you/)
})

test('an empty list explains itself instead of showing bare sections', () => {
  const empty = { sessions: [], statuses: new Map(), workspaces: { items: [], archivedSessionIds: [], pinnedSessionIds: [] } }
  const tree = resolve(plugin.InboxPage(pageProps(empty)))
  assert.match(textOf(tree), /Nothing here yet/)
  assert.equal(findAll(tree, node => node.type === 'section').length, 0)
})

test('a pending run is announced, and the page exposes its dictionaries', async () => {
  const value = fixtures()
  const text = textOf(resolve(plugin.InboxPage(pageProps(value))))
  assert.match(text, /Running/)

  const { vi, zh } = await import('../src/inbox/i18n.js')
  assert.equal(vi['section.needs'], 'Cần bạn xử lý')
  assert.equal(zh['section.working'], '运行中')
  // Every locale covers the keys the page asks for.
  for (const key of Object.keys(en)) {
    assert.equal(vi[key] === undefined, false, `vi is missing ${key}`)
    assert.equal(zh[key] === undefined, false, `zh is missing ${key}`)
  }
})

test('a long Seen group folds behind Show more instead of painting every row', () => {
  const sessions = Array.from({ length: 45 }, (_unused, index) =>
    summary(`bulk-${index}`, { title: `Bulk ${index}`, updatedAt: BASE - index * 60_000 }))
  const value = {
    sessions,
    statuses: new Map(),
    workspaces: { items: [], archivedSessionIds: [], pinnedSessionIds: [] },
  }

  const tree = resolve(plugin.InboxPage(pageProps(value)))
  assert.equal(findAll(tree, node => node.props?.className === 'siRich').length, 30)

  const more = findAll(tree, node => node.props?.className === 'siMore')
  assert.equal(more.length, 1)
  assert.match(textOf(more[0]), /Show 15 more/)
})

test('the default view is the list, and the board has one column per status tile', () => {
  const list = resolve(plugin.InboxPage(pageProps(fixtures(), { defaultView: undefined })))
  assert.equal(findAll(list, node => node.props?.className === 'siRich').length, 4)

  const tree = resolve(plugin.InboxPage(pageProps(fixtures(), { defaultView: 'board' })))
  const columns = findAll(tree, node => node.type === 'section' && node.props?.className === 'siColumn')
  assert.deepEqual(columns.map(node => node.props['data-column']), ['needs', 'working', 'unread', 'read'])
  const cards = findAll(tree, node => node.props?.['data-si-card'] !== undefined)
  // Needs you (s1), Running (s2), Finished unread (s3), Seen (s4); the archived row stays off the board.
  assert.deepEqual(cards.map(node => node.props.title.split(' — ')[0]), ['Deploy fix', 'Refactor inbox', 'Nightly audit', 'Old chat'])
  assert.doesNotMatch(textOf(tree), /Archived chat/)
})

test('the board offers a New task button and both views', () => {
  const tree = resolve(plugin.InboxPage(pageProps(fixtures(), { defaultView: undefined })))
  const text = textOf(tree).replace(/\s+/g, ' ')
  assert.match(text, /Board/)
  assert.match(text, /List/)
  assert.match(text, /\+ New task/)
})

const detailRow = (pending, overrides = {}) => ({
  id: 's1',
  title: 'Migrate users table',
  state: 'needs',
  pendingKind: 'approval',
  pending,
  agent: 'builder',
  archived: false,
  failed: false,
  ageMs: 0,
  ...overrides,
})

test('an answerable approval gets Approve and Reject that answer the request itself', () => {
  const answers = []
  const row = detailRow({ kind: 'approval', toolName: 'bash', reason: 'run the migration', answerable: true, answer: async () => {} })
  const tree = resolve(plugin.DetailPanel({
    row, detail: undefined, note: undefined, now: BASE, t: translate, onClose: () => {}, onOpen: () => {}, onAnswer: (...args) => { answers.push(args) },
  }))
  const text = textOf(tree).replace(/\s+/g, ' ')
  assert.match(text, /Wants to run bash — run the migration/)

  const primary = findAll(tree, node => node.type === 'button' && node.props.className === 'siPrimary')
  const ghosts = findAll(tree, node => node.type === 'button' && node.props.className === 'siGhost')
  assert.equal(textOf(primary[0]), 'Approve')
  primary[0].props.onClick()
  ghosts.find(node => textOf(node) === 'Reject').props.onClick()
  assert.deepEqual(answers.map(([, decision]) => decision), ['allowed-once', 'rejected'])
  assert.equal(answers[0][0], row)
})

test('a question or an already-settled approval offers Open only', () => {
  const settled = detailRow({ kind: 'approval', answerable: false, answer: async () => {} })
  const question = detailRow({ kind: 'question' }, { pendingKind: 'question' })
  for (const row of [settled, question]) {
    const tree = resolve(plugin.DetailPanel({
      row, detail: undefined, note: undefined, now: BASE, t: translate, onClose: () => {}, onOpen: () => {}, onAnswer: () => {},
    }))
    assert.equal(findAll(tree, node => node.props?.className === 'siPrimary').length, 0)
    assert.equal(findAll(tree, node => node.type === 'button' && textOf(node) === 'Open').length, 1)
  }
  const tree = resolve(plugin.DetailPanel({
    row: question, detail: undefined, note: undefined, now: BASE, t: translate, onClose: () => {}, onOpen: () => {}, onAnswer: () => {},
  }))
  assert.match(textOf(tree), /needs a written answer/)
})

test('the panel shows the Host facts and the last steps, then the local decision note', () => {
  const detail = {
    summary: 'Split users into accounts and profiles.',
    sources: 9,
    tools: 14,
    steps: [{ time: BASE - 120_000, kind: 'tool', label: 'read /db/schema.sql' }, { time: BASE - 60_000, kind: 'reply', label: 'Dry run passed' }],
  }
  const row = detailRow(undefined, { state: 'working', pendingKind: undefined })
  const tree = resolve(plugin.DetailPanel({
    row, detail, note: 'You approved – continuing', now: BASE, t: translate, onClose: () => {}, onOpen: () => {}, onAnswer: () => {},
  }))
  const text = textOf(tree).replace(/\s+/g, ' ')
  assert.match(text, /Split users into accounts and profiles\./)
  assert.match(text, /9 read/)
  assert.match(text, /14 calls/)
  assert.match(text, /read \/db\/schema\.sql/)
  assert.match(text, /Dry run passed/)
  assert.match(text, /You approved – continuing/)
})

test('the panel names the project folder and prefers the longer text over the card summary', () => {
  const row = detailRow(undefined, { state: 'working', pendingKind: undefined, project: 'acme-shop', cwd: '/Users/x/project/acme-shop' })
  const tree = resolve(plugin.DetailPanel({
    row, detail: { summary: 'Short.', text: 'Short. And the rest of the reply.', sources: 0, tools: 0, steps: [] },
    note: undefined, now: BASE, t: translate, onClose: () => {}, onOpen: () => {}, onAnswer: () => {},
  }))
  const text = textOf(tree).replace(/\s+/g, ' ')
  assert.match(text, /acme-shop/)
  assert.match(text, /Folder/)
  assert.match(text, /…\/x\/project\/acme-shop/)
  assert.equal(plugin.shortPath('/Users/me/Documents/work/project/acme-shop'), '…/work/project/acme-shop')
  assert.equal(plugin.shortPath('/srv/app'), '/srv/app')
  assert.match(text, /And the rest of the reply\./)
})

test('follow-up choices put the reply suggestions first and answer a question with a yes', () => {
  const options = plugin.followUpOptions([
    { kind: 'question', text: 'Commit it now?' },
    { kind: 'next', text: 'Write the tests' },
  ], translate)
  assert.deepEqual(options.slice(0, 2).map(option => [option.label, option.prompt, option.ai]), [
    ['Commit it now?', 'Yes, go ahead.', true],
    ['Write the tests', 'Write the tests', true],
  ])
  assert.deepEqual(options.slice(2).map(option => option.label), ['Continue', 'Verify', 'Commit & push', 'Summarize'])
})

test('a finished card shows its request, its full result, and a continue box with Approve & send', () => {
  const row = detailRow(undefined, { state: 'done', pendingKind: undefined })
  const detail = {
    summary: 'Done.', request: 'Fix the login bug', reply: 'Fixed the token refresh.\nAll tests pass.',
    suggestions: [{ kind: 'next', text: 'Deploy to staging' }], sources: 0, tools: 0, steps: [],
  }
  const tree = resolve(plugin.DetailPanel({
    row, detail, note: undefined, now: BASE, t: translate, onClose: () => {}, onOpen: () => {}, onAnswer: () => {}, onSend: async () => true,
  }))
  const text = textOf(tree).replace(/\s+/g, ' ')
  assert.match(text, /Last request Fix the login bug/)
  assert.match(text, /Result Fixed the token refresh\. All tests pass\./)
  assert.match(text, /Deploy to staging/)
  const send = findAll(tree, node => node.type === 'button' && node.props.className === 'siPrimary')
  assert.equal(textOf(send[0]), 'Approve & send')

  const waiting = resolve(plugin.DetailPanel({
    row: detailRow({ kind: 'question' }, { pendingKind: 'question' }), detail, note: undefined, now: BASE, t: translate,
    onClose: () => {}, onOpen: () => {}, onAnswer: () => {}, onSend: async () => true,
  }))
  assert.doesNotMatch(textOf(waiting), /Approve & send/)
})

test('a model id reads as its last segment', () => {
  assert.equal(plugin.modelLabel({ model: 'opencode-go/deepseek-v4.1-flash' }), 'deepseek-v4.1-flash')
  assert.equal(plugin.modelLabel({ model: 'opus' }), 'opus')
  assert.equal(plugin.modelLabel(undefined), '')
})
