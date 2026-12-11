/**
 * Pure projection behind the Inbox page: turn Session list rows, unified status
 * facts, and Workspace membership into four ordered sections. Nothing here
 * touches React or the Host, so the grouping rules stay testable in Node.
 */

/** Section ids, in display order. */
export const SECTION_IDS = ['needs', 'working', 'recent', 'archived']

/**
 * Classify one Session from its unified UI status.
 * A pending interaction outranks running, because the Session is stopped until
 * the user answers; an unread completion separates a finished run from a row
 * that carries no news.
 * @param {{running?: boolean, pendingInteraction?: {kind?: string}, completionUnread?: boolean}} status - status facts.
 * @param {boolean} fallbackRunning - list-summary running flag, used until a status baseline arrives.
 * @returns {'needs' | 'working' | 'done' | 'ready'} classification.
 */
export function classifySession(status, fallbackRunning) {
  if (status?.pendingInteraction !== undefined) return 'needs'

  const running = status?.running ?? fallbackRunning
  if (running === true) return 'working'
  if (status?.completionUnread === true) return 'done'

  return 'ready'
}

/**
 * Read one status fact out of a Map or a plain record.
 * @param {Map<string, unknown> | Record<string, unknown> | undefined} source - status container.
 * @param {string} id - Session identity.
 * @returns {unknown} the status value, when present.
 */
function read(source, id) {
  if (source === undefined || source === null) return undefined
  if (source instanceof Map) return source.get(id)
  return source[id]
}

/**
 * Whether a value set contains an identity.
 * @param {Set<string> | readonly string[] | undefined} source - identity collection.
 * @param {string} id - Session identity.
 * @returns {boolean} membership.
 */
function has(source, id) {
  if (source === undefined || source === null) return false
  if (source instanceof Set) return source.has(id)
  return source.includes(id)
}

/**
 * Display title for a row: the durable stored title, else the list's own
 * display fallback (project basename, then Session id).
 * @param {{title?: string, displayTitle?: string}} summary - Session list summary.
 * @returns {string | undefined} trimmed title.
 */
export function sessionTitle(summary) {
  const title = typeof summary?.title === 'string' ? summary.title.trim() : ''
  if (title !== '') return title
  const fallback = typeof summary?.displayTitle === 'string' ? summary.displayTitle.trim() : ''
  return fallback === '' ? undefined : fallback
}

/** The pending-interaction label key for one kind; unknown kinds fall back to the generic one. */
export function pendingKey(kind) {
  if (kind === 'approval') return 'status.approval'
  if (kind === 'question') return 'status.question'
  if (kind === 'plan-review') return 'status.planReview'
  return 'status.needsYou'
}

/** Last path segment, for a row's folder line. */
export function folderName(path) {
  if (typeof path !== 'string') return undefined
  const trimmed = path.replace(/\/+$/, '')
  if (trimmed === '') return undefined
  const index = trimmed.lastIndexOf('/')
  return index === -1 ? trimmed : trimmed.slice(index + 1)
}

/**
 * Build the four Inbox sections.
 *
 * Sorting follows what each section is for: the oldest waiting request first
 * (so the longest-blocked Session leads), the earliest-started run first, and
 * the most recently active finished Session first.
 * @param {object} input - projection inputs.
 * @param {{ids: readonly string[], byId: Record<string, object>, phase?: string}} input.list - Session list snapshot.
 * @param {Map<string, object> | Record<string, object>} [input.statuses] - unified Session status snapshot.
 * @param {Set<string> | readonly string[]} [input.archived] - registry-global archive set.
 * @param {Map<string, number> | Record<string, number>} [input.startedAt] - locally observed run starts.
 * @param {number} input.now - clock sample for relative times.
 * @param {(summary: object, id: string) => ({title?: string, folder?: string})} [input.workspaceOf] - Workspace label resolver.
 * @returns {{sections: Record<string, object[]>, counts: Record<string, number>, ids: string[], empty: boolean}} projection.
 */
export function buildInbox({ list, statuses, archived, startedAt, now, workspaceOf }) {
  const rows = []

  for (const id of list?.ids ?? []) {
    const summary = list.byId?.[id]
    if (summary === undefined || summary === null) continue
    // Subagent Sessions belong to their parent's transcript, not the user's inbox.
    const parent = summary.parentId ?? summary.parentSessionId
    if (parent !== undefined || summary.origin === 'subagent') continue

    const status = read(statuses, id)
    const state = classifySession(status, summary.running)
    // A Session that was never prompted is only news while it is doing something.
    if (summary.blank === true && state === 'ready') continue

    const workspace = workspaceOf?.(summary, id) ?? {}
    const updatedAt = typeof summary.updatedAt === 'number' ? summary.updatedAt : now

    rows.push({
      id,
      state,
      archived: has(archived, id),
      pendingKind: status?.pendingInteraction?.kind,
      // The live request object: an approval answers itself, so the board can
      // approve or reject without opening the conversation.
      pending: status?.pendingInteraction,
      title: sessionTitle(summary),
      blank: summary.blank === true,
      folder: workspace.folder ?? folderName(summary.cwd),
      workspaceTitle: workspace.title,
      cwd: summary.cwd,
      updatedAt,
      // Only a run this surface watched begin has a start: the list's
      // `updatedAt` moves with activity, so dating a run from it would report
      // the time since the last event as if it were the run's length.
      startedAt: read(startedAt, id),
      ageMs: Math.max(0, now - updatedAt),
    })
  }

  const needs = rows
    .filter(row => row.state === 'needs')
    .sort((left, right) => left.updatedAt - right.updatedAt)
  const working = rows
    .filter(row => row.state === 'working' && !row.archived)
    .sort((left, right) => (left.startedAt ?? left.updatedAt) - (right.startedAt ?? right.updatedAt)
      || (left.id < right.id ? -1 : left.id > right.id ? 1 : 0))
  const recent = rows
    .filter(row => (row.state === 'done' || row.state === 'ready') && !row.archived)
    .sort((left, right) => right.updatedAt - left.updatedAt)
  const archivedRows = rows
    .filter(row => row.archived && row.state !== 'needs' && row.state !== 'working')
    .sort((left, right) => right.updatedAt - left.updatedAt)

  const sections = { needs, working, recent, archived: archivedRows }
  const counts = Object.fromEntries(SECTION_IDS.map(id => [id, sections[id].length]))

  return {
    sections,
    counts,
    ids: SECTION_IDS.flatMap(id => sections[id].map(row => row.id)),
    empty: needs.length === 0 && working.length === 0 && recent.length === 0 && archivedRows.length === 0,
  }
}

/** Board column ids, left to right. */
export const BOARD_COLUMNS = ['needs', 'working', 'done']

/** Label used for a Session whose header names no agent preset. */
export const DEFAULT_AGENT = 'default'

/**
 * The agent a row runs under: its preset, else the Host default.
 * @param {{preset?: string} | undefined} detail - Host details of the row.
 * @returns {string} preset id.
 */
export function agentOf(detail) {
  return typeof detail?.preset === 'string' && detail.preset !== '' ? detail.preset : DEFAULT_AGENT
}

/**
 * The project a row belongs to: its Workspace title, else its folder name.
 * @param {{workspaceTitle?: string, folder?: string}} row - Inbox row.
 * @returns {string | undefined} project label, when the row names a place.
 */
export function projectOf(row) {
  const title = typeof row.workspaceTitle === 'string' ? row.workspaceTitle.trim() : ''
  if (title !== '') return title
  return typeof row.folder === 'string' && row.folder !== '' ? row.folder : undefined
}

/**
 * Which board column a row belongs to, or `undefined` for rows the board omits.
 * A failed finished run waits for the user as much as an approval does, so it
 * lands in the first column instead of hiding among completed work.
 * @param {{state: string, archived: boolean, blank?: boolean}} row - Inbox row.
 * @param {{failed?: boolean} | undefined} detail - Host details of the row.
 * @returns {'needs' | 'working' | 'done' | undefined} column id.
 */
export function columnOf(row, detail) {
  if (row.archived) return undefined
  if (row.state === 'needs') return 'needs'
  if (row.state === 'working') return 'working'
  if (detail?.failed === true) return 'needs'
  return 'done'
}

/**
 * Fold the Inbox rows into board columns, with the counts the filter tabs show.
 * Counts follow the agent and project filters but not the tab, so every tab
 * shows how many rows it would list. Agent and project lists count every
 * board row, so a filter never hides its own alternatives.
 * @param {{sections: Record<string, object[]>}} inbox - result of {@link buildInbox}.
 * @param {Record<string, object> | undefined} details - Host details by Session id.
 * @param {{tab?: string, agent?: string, project?: string}} [filter] - active tab (`all` or a column id), agent, and project.
 * @returns {{
 *   columns: Record<string, object[]>, counts: Record<string, number>,
 *   agents: {id: string, count: number}[], projects: {id: string, count: number}[],
 * }} board.
 */
export function buildBoard(inbox, details, filter = {}) {
  const all = []
  for (const id of ['needs', 'working', 'recent']) all.push(...inbox.sections[id])
  const agentCounts = new Map()
  const projectCounts = new Map()
  const grouped = { needs: [], working: [], done: [] }

  for (const row of all) {
    const detail = details?.[row.id]
    const column = columnOf(row, detail)
    if (column === undefined) continue
    const agent = agentOf(detail)
    const project = projectOf(row)
    agentCounts.set(agent, (agentCounts.get(agent) ?? 0) + 1)
    if (project !== undefined) projectCounts.set(project, (projectCounts.get(project) ?? 0) + 1)
    if (filter.agent !== undefined && filter.agent !== agent) continue
    if (filter.project !== undefined && filter.project !== project) continue
    grouped[column].push({ ...row, failed: column === 'needs' && row.state !== 'needs', agent, project })
  }

  // Waiting requests lead, failures follow; inside each, the longest-waiting first.
  grouped.needs.sort((left, right) => Number(left.failed) - Number(right.failed) || left.updatedAt - right.updatedAt)

  const counts = {
    needs: grouped.needs.length,
    working: grouped.working.length,
    done: grouped.done.length,
  }
  counts.all = counts.needs + counts.working + counts.done

  const columns = filter.tab === undefined || filter.tab === 'all'
    ? grouped
    : { needs: [], working: [], done: [], [filter.tab]: grouped[filter.tab] ?? [] }

  const ranked = counter => [...counter.entries()]
    .map(([id, count]) => ({ id, count }))
    .sort((left, right) => right.count - left.count || (left.id < right.id ? -1 : left.id > right.id ? 1 : 0))

  return { columns, counts, agents: ranked(agentCounts), projects: ranked(projectCounts) }
}

/**
 * Exactly one Session reads as unread in a section list: the finished rows
 * whose run ended without the user seeing it.
 * @param {{state: string, archived: boolean}} row - Inbox row.
 * @returns {'done' | 'ready' | 'needs' | 'working'} the emphasis state.
 */
export function emphasis(row) {
  if (row.archived) return 'ready'
  if (row.state === 'needs' || row.state === 'working') return row.state
  return row.state === 'done' ? 'done' : 'ready'
}

/**
 * Locally observed run starts, so a row can say how long its run has lasted.
 *
 * The first sample is only a baseline: Sessions already running then keep the
 * list timestamp as their start, because a run that began before this page
 * opened did not begin when the page opened. Later transitions from idle to
 * running record the moment the page saw them.
 * @typedef {{starts: Map<string, number>, previous: Set<string>, primed: boolean}} RunClock
 */

/**
 * Create an empty run clock.
 * @returns {RunClock} clock state to keep between renders.
 */
export function createRunClock() {
  return { starts: new Map(), previous: new Set(), primed: false }
}

/**
 * Advance the run clock by one observation.
 * @param {RunClock} clock - state kept between renders, mutated in place.
 * @param {readonly {id: string, state: string}[]} rows - rows of the current projection.
 * @param {number} now - clock sample.
 * @returns {RunClock} the same clock.
 */
export function trackRunStarts(clock, rows, now) {
  const running = new Set(rows.filter(row => row.state === 'working').map(row => row.id))
  if (!clock.primed) {
    // The first sample is the baseline, but only once there is something to
    // baseline: a surface can mount before the Session list arrives, and
    // priming on that empty snapshot would date every live run from the
    // moment the data landed.
    if (running.size === 0) return clock
    clock.primed = true
    clock.previous = running
    return clock
  }
  for (const id of running) {
    if (!clock.previous.has(id)) clock.starts.set(id, now)
  }
  for (const id of [...clock.starts.keys()]) {
    if (!running.has(id)) clock.starts.delete(id)
  }
  clock.previous = running
  return clock
}

/**
 * Lower-case a text and drop Vietnamese and other diacritics, so "dien may" finds "Điện máy".
 * @param {string} text - raw text.
 * @returns {string} folded text.
 */
export function foldText(text) {
  return text.normalize('NFD').replace(/\p{M}+/gu, '').replace(/đ/giu, 'd').toLowerCase()
}

/**
 * Initials of a project name: the first letter or digit of each word, words split on
 * separators and lower-to-upper case changes ("orbit-hr-webapp" → "ohw", "HrWebapp" → "hw").
 * @param {string} name - project label.
 * @returns {string} folded initials.
 */
export function initialsOf(name) {
  const spaced = name.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')
  return foldText(spaced).split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(word => [...word][0]).join('')
}

/**
 * How well a project name answers a search: by initials, by prefix, inside the name,
 * or as letters in order. Zero means no match; a higher score ranks first.
 * @param {string} name - project label.
 * @param {string} query - what the user typed.
 * @returns {number} 0 (no match) to 5 (exact name).
 */
export function projectMatchScore(name, query) {
  const needle = foldText(query).replace(/\s+/g, ' ').trim()
  if (needle === '') return 1
  const folded = foldText(name)
  if (folded === needle) return 5
  const compact = needle.replace(/[^\p{L}\p{N}]+/gu, '')
  const initials = initialsOf(name)
  if (compact !== '' && initials.startsWith(compact)) return 4
  if (folded.startsWith(needle) || folded.split(/[^\p{L}\p{N}]+/u).some(word => word.startsWith(needle))) return 3
  // One letter only matches a word start; inside a name it would match almost everything.
  if (compact.length < 2) return 0
  if (folded.includes(needle)) return 2
  // Letters in order ("dshar" → "deepseek-harness"); two letters in order match too much to count.
  if (compact.length >= 3) {
    let at = 0
    for (const char of folded) if (char === compact[at]) at += 1
    if (at === compact.length) return 1
  }
  return 0
}

/**
 * Rank projects for a search, best match first; ties keep the input order.
 * @template {{id: string}} T
 * @param {readonly T[]} projects - projects in their usual order.
 * @param {string} query - what the user typed.
 * @returns {T[]} matching projects.
 */
export function searchProjects(projects, query) {
  if (query.trim() === '') return [...projects]
  return projects
    .map((item, index) => ({ item, index, score: projectMatchScore(item.id, query) }))
    .filter(entry => entry.score > 0)
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .map(entry => entry.item)
}
