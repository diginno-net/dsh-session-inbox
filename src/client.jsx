/**
 * Browser face of dsh-session-inbox.
 *
 * One surface over the projection: a full-page Inbox panel (`main` key
 * `inbox`), plus a `sidebar.panellist` shortcut that switches to it. The
 * sidebar column itself is owned by `dsh-workspace-inbox`, which adds the same
 * grouping to the shipped browser's own View options menu.
 *
 * Everything is read through standard root hooks (`useSessions`,
 * `useSessionStatus`, `useWorkspaces`) and acted on through `uiWorkspace`, so
 * the plugin adds no Host route and no polling.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MarkdownText } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  DEFAULT_AGENT, buildBoard, buildInbox, createRunClock, folderName, pendingKey, projectMatchScore, searchProjects, trackRunStarts,
} from './inbox/model.js'
import { INBOX_CSS, STYLE_ID } from './inbox/styles.js'
import { en, vi, zh } from './inbox/i18n.js'

/** Cordis client entry id. */
export const name = 'session-inbox:client'

/** Required browser services: the slot registry, its dictionary owner, the read models, and navigation. */
export const inject = ['slots', 'locale', 'sessions', 'workspaces', 'uiWorkspace']

/** Sidebar entry id, and the main-panel key that entry selects. */
const PANEL_ID = 'inbox'

/** Dictionary namespace owned by this plugin. */
const NS = 'session-inbox'

/** Locale dictionaries by locale id, also exported for the offline demo. */
export const dictionaries = { en, vi, zh }

/**
 * Rows a list section shows before folding: a year of conversations would
 * otherwise paint hundreds of rows. Each Show more adds another page for that
 * section only.
 */
const PAGE = { recent: 30, archived: 20 }
const PAGE_STEP = 30

/**
 * Run starts observed while this plugin is loaded. The Session list carries the
 * last change, not the current run's start, so the surfaces keep their own
 * clock for runs that begin while they are mounted. Module level on purpose —
 * each surface unmounts on every panel switch.
 */
const RUN_CLOCK = createRunClock()

/**
 * Quick switch: one dialog listing every project and Session, opened from the
 * sidebar foot and from the page header. The request channel is module level
 * because the dialog is mounted once while several triggers open it.
 */
let quickVersion = 0
const quickListeners = new Set()

/** Ask the mounted dialog to open. */
function requestQuickSwitch() {
  quickVersion += 1
  for (const notify of quickListeners) notify()
}

/**
 * Run `handler` whenever something asks for the quick switch.
 * @param {() => void} handler - opens the dialog.
 */
function useQuickSwitchRequest(handler) {
  const saved = useRef(handler)
  saved.current = handler
  useEffect(() => {
    const notify = () => { saved.current() }
    quickListeners.add(notify)
    return () => { quickListeners.delete(notify) }
  }, [])
}

/**
 * Entries for the quick switch: every project with how many Sessions it holds,
 * and one row per conversational Session, most recently used first.
 * @param {object} sources - the standard session and workspace hooks.
 * @param {(key: string, params?: object) => string} t - bound translate function.
 */
function quickEntries({ useSessions, useWorkspaces, t }) {
  const sessions = useSessions(state => state)
  const workspaces = useWorkspaces(state => state)
  return useMemo(() => {
    const workspaceOf = new Map()
    for (const item of workspaces?.items ?? []) {
      for (const id of item.sessionIds) workspaceOf.set(id, item)
    }
    const rows = []
    const projects = new Map()
    for (const id of sessions?.ids ?? []) {
      const summary = sessions.byId[id]
      if (summary === undefined || summary.blank === true) continue
      if (summary.parentId !== undefined || summary.origin === 'subagent') continue
      const workspace = workspaceOf.get(id)
      const folder = folderName(summary.cwd) ?? folderName(workspace?.path)
      const project = workspace?.title ?? folder ?? t('label.untitled')
      projects.set(project, (projects.get(project) ?? 0) + 1)
      rows.push({
        id,
        title: summary.title || summary.displayTitle || t('label.untitled'),
        project,
        updatedAt: summary.updatedAt ?? 0,
      })
    }
    rows.sort((left, right) => right.updatedAt - left.updatedAt)
    return {
      rows,
      projects: [...projects.entries()].sort((left, right) => right[1] - left[1]),
    }
  }, [sessions, workspaces, t])
}

/** The full-screen switch dialog: search across projects and Sessions, tap to open. */
function QuickSwitcher({ open, onClose, useSessions, useWorkspaces, openSession, t }) {
  const { rows, projects } = quickEntries({ useSessions, useWorkspaces, t })
  const [query, setQuery] = useState('')
  const [project, setProject] = useState(undefined)
  const [active, setActive] = useState(0)
  const inputRef = useRef(null)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return rows.filter((row) => {
      if (project !== undefined && row.project !== project) return false
      if (needle === '') return true
      return row.title.toLowerCase().includes(needle) || projectMatchScore(row.project, needle) > 0
    }).slice(0, 80)
  }, [rows, query, project])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setProject(undefined)
    setActive(0)
    // A keyboard lands in the field; a phone keeps the list in view instead of
    // raising the soft keyboard over half of it, so switching stays one tap.
    const fine = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(pointer: fine)').matches
    if (fine) inputRef.current?.focus()
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (event) => {
      if (event.key === 'Escape') { onClose(); return }
      if (event.key === 'ArrowDown') { event.preventDefault(); setActive(index => Math.min(filtered.length - 1, index + 1)) }
      if (event.key === 'ArrowUp') { event.preventDefault(); setActive(index => Math.max(0, index - 1)) }
      if (event.key === 'Enter') {
        const row = filtered[Math.max(0, Math.min(filtered.length - 1, active))]
        if (row !== undefined) { onClose(); openSession(row.id) }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey) }
  }, [open, filtered, active, onClose, openSession])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div className="siQuick" role="dialog" aria-modal="true" aria-label={t('quick.title')} onClick={onClose}>
      <div className="siQuickSheet" onClick={(event) => { event.stopPropagation() }}>
        <div className="siQuickHead">
          <input
            ref={inputRef}
            className="siQuickInput"
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            placeholder={t('quick.placeholder')}
            aria-label={t('quick.placeholder')}
            onChange={(event) => { setQuery(event.target.value); setActive(0) }}
          />
          <button type="button" className="siQuickClose" onClick={onClose} aria-label={t('action.close')}>✕</button>
        </div>
        <div className="siQuickProjects">
          <button
            type="button"
            className="siQuickChip"
            data-on={project === undefined ? 'true' : 'false'}
            onClick={() => { setProject(undefined); setActive(0) }}
          >
            {t('quick.all')}
          </button>
          {searchProjects(projects.map(([id, count]) => ({ id, count })), query).map(({ id: name, count }) => (
            <button
              type="button"
              key={name}
              className="siQuickChip"
              data-on={project === name ? 'true' : 'false'}
              onClick={() => {
                setProject(current => current === name ? undefined : name)
                setActive(0)
              }}
            >
              {name}<span className="siQuickCount">{count}</span>
            </button>
          ))}
        </div>
        <div className="siQuickList" role="listbox" aria-label={t('quick.title')}>
          {filtered.length === 0 && <div className="siQuickEmpty">{t('quick.empty')}</div>}
          {filtered.map((row, index) => (
            <button
              type="button"
              key={row.id}
              className="siQuickItem"
              role="option"
              aria-selected={index === active}
              data-active={index === active ? 'true' : 'false'}
              onMouseEnter={() => { setActive(index) }}
              onClick={() => { onClose(); openSession(row.id) }}
            >
              <span className="siQuickItemTitle">{row.title}</span>
              <span className="siQuickItemMeta">{row.project}</span>
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** Sidebar-foot trigger: the switch is one tap away from wherever the drawer is open. */
function QuickSwitchFooter(props) {
  const [open, setOpen] = useState(false)
  const show = useCallback(() => { setOpen(true) }, [])
  useQuickSwitchRequest(show)
  useEffect(() => {
    // The same chord every launcher uses, so a keyboard can reach the dialog
    // without the pointer and without opening the Inbox page first.
    const onKey = (event) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return
      event.preventDefault()
      show()
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey) }
  }, [show])
  const { t } = props
  // A footer occupant is a sidebar row, not a page: it only receives the column
  // state, so the dialog renders only where the data seats exist.
  const owns = typeof props.useSessions === 'function' && typeof props.useWorkspaces === 'function'
  return (
    <>
      <button
        type="button"
        className="siQuickTrigger"
        aria-label={t('quick.title')}
        title={t('quick.title')}
        onClick={() => { setOpen(true) }}
      >
        <SwitchIcon />
        {props.wide === true && <span className="siQuickTriggerLabel">{t('quick.title')}</span>}
      </button>
      {owns && (
        <QuickSwitcher
          open={open}
          onClose={() => { setOpen(false) }}
          useSessions={props.useSessions}
          useWorkspaces={props.useWorkspaces}
          openSession={props.openSession}
          t={t}
        />
      )}
    </>
  )
}

/** Two opposing arrows: the glyph for "switch to another conversation". */
function SwitchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 8h13l-3-3M20 16H7l3 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Inbox glyph: a tray, at the edge the shell asks for. */
export function InboxIcon({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M22 12h-6l-2 3h-4l-2-3H2" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    </svg>
  )
}

/**
 * A clock that re-renders on an interval.
 * @param {number} intervalMs - sampling period; the caller shortens it while a run is live.
 * @returns {number} current epoch milliseconds.
 */
function useNow(intervalMs) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    setNow(Date.now())
    const timer = setInterval(() => { setNow(Date.now()) }, intervalMs)
    return () => { clearInterval(timer) }
  }, [intervalMs])
  return now
}

/**
 * Grouped projection shared by the page and the sidebar occupant: the Session
 * list, the unified status map, and Workspace membership folded into four
 * sections, re-projected on every clock tick that matters.
 * @param {{useSessions?: Function, useSessionStatus?: Function, useWorkspaces?: Function}} hooks - standard root hooks.
 * @returns {{inbox: object, now: number}} the projection and its clock sample.
 */
function useInboxProjection({ useSessions, useSessionStatus, useWorkspaces }) {
  // Each standard hook is optional in a composition that omits its owner: the
  // projection then reads an empty snapshot instead of breaking the surface.
  const list = useSessions?.(state => state)
  const statuses = useSessionStatus?.(state => state)
  const workspaces = useWorkspaces?.(state => state)

  // A live run or a pending request is both the reason to tick every second and
  // the reason a header cannot claim the queue is empty.
  const activeCount = useMemo(() => {
    let count = 0
    for (const id of list?.ids ?? []) {
      const status = statuses?.get?.(id) ?? statuses?.[id]
      if (status?.running === true || status?.pendingInteraction !== undefined) count += 1
    }
    return count
  }, [list, statuses])

  const now = useNow(activeCount > 0 ? 1_000 : 30_000)

  const workspaceIndex = useMemo(() => {
    const index = new Map()
    for (const item of workspaces?.items ?? []) {
      for (const id of item.sessionIds ?? []) index.set(id, item)
    }
    return index
  }, [workspaces])

  const workspaceOf = useCallback((summary, id) => {
    const workspace = workspaceIndex.get(id)
    return {
      title: workspace?.title,
      folder: folderName(summary.cwd) ?? folderName(workspace?.path),
    }
  }, [workspaceIndex])

  const archived = useMemo(() => new Set(workspaces?.archivedSessionIds ?? []), [workspaces])

  const inbox = useMemo(
    () => buildInbox({ list, statuses, archived, startedAt: RUN_CLOCK.starts, now, workspaceOf }),
    [list, statuses, archived, now, workspaceOf],
  )

  const workingKey = inbox.sections.working.map(row => row.id).join(',')

  useEffect(() => {
    // Sampled after paint: the projection above reads the same clock, so a run
    // that starts while the surface is open gains a duration on the next tick.
    trackRunStarts(RUN_CLOCK, inbox.sections.working, Date.now())
  }, [workingKey])

  return { inbox, now }
}

/**
 * Compact duration for a live run: seconds under a minute, then minutes, hours, days.
 * @param {number} ms - elapsed milliseconds.
 * @param {(key: string, params?: object) => string} t - bound translate function.
 * @returns {string} localized duration.
 */
function elapsedLabel(ms, t) {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  if (seconds < 60) return t('time.seconds', { value: seconds })
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return t('time.minutes', { value: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('time.hours', { value: hours })
  return t('time.days', { value: Math.floor(hours / 24) })
}

/**
 * Age of a finished row, stated as "now" while it is still fresh.
 * @param {number} ms - age in milliseconds.
 * @param {(key: string, params?: object) => string} t - bound translate function.
 * @returns {string} localized age.
 */
function ageLabel(ms, t) {
  return ms < 60_000 ? t('time.now') : elapsedLabel(ms, t)
}

/**
 * Human message for a rejected Workspace operation.
 * @param {unknown} cause - rejection value.
 * @returns {string} the message.
 */
function messageOf(cause) {
  if (cause instanceof Error && cause.message !== '') return cause.message
  return String(cause)
}

/**
 * The words in a row's status cell: what the state means, or how long ago it settled.
 * @param {object} row - Inbox row.
 * @param {number} now - clock sample.
 * @param {(key: string, params?: object) => string} t - bound translate function.
 * @returns {string} localized status text, shared by the cell and the row label.
 */
function statusText(row, now, t) {
  if (row.state === 'needs') return t(pendingKey(row.pendingKind))
  if (row.state === 'working') {
    return row.startedAt === undefined
      ? t('status.working')
      : t('status.workingFor', { duration: elapsedLabel(Math.max(0, now - row.startedAt), t) })
  }
  if (row.state === 'done' && !row.archived) return t('status.done')
  return ageLabel(row.ageMs, t)
}

/** The status cell of one page row: a state dot plus its text, coloured by state. */
function StatusCell({ row, now, t }) {
  const text = statusText(row, now, t)
  if (row.state === 'needs' || row.state === 'done' || row.state === 'working') {
    return (
      <span className="siStatus" data-state={row.state} role={row.state === 'working' ? 'status' : undefined}>
        <span className="siDot" data-pulse={row.state === 'working' ? 'true' : 'false'} aria-hidden="true" />
        {text}
      </span>
    )
  }
  return <span className="siStatus">{text}</span>
}

/** One conversation row on the page: open target, workspace label, title, status, and its archive action. */
function InboxRow({ row, now, t, busy, onOpen, onArchive, onUnarchive }) {
  const title = row.title ?? t('label.untitled')
  const context = [row.workspaceTitle, row.folder]
    .filter((part, index, list) => part !== undefined && list.indexOf(part) === index)
    .join(' · ')
  const unread = !row.archived && (row.state === 'done' || row.state === 'needs')
  const label = `${title} — ${statusText(row, now, t)}`

  return (
    <div className="siRow" data-state={row.state} data-archived={row.archived ? 'true' : 'false'}>
      <button
        type="button"
        className="siOpen"
        data-si-row-open=""
        aria-label={`${t('action.open')}: ${title}`}
        title={label}
        disabled={row.archived}
        onClick={() => { onOpen(row.id) }}
      >
        <span className="siTopLine">
          {context !== '' && <span className="siWorkspace">{context}</span>}
        </span>
        <span className="siTitleLine" data-unread={unread ? 'true' : 'false'} data-muted={unread ? 'false' : 'true'}>
          {title}
        </span>
      </button>
      <div className="siSide">
        <StatusCell row={row} now={now} t={t} />
        {row.archived && (
          <button type="button" className="siAction" disabled={busy} onClick={() => { onUnarchive(row.id) }}>
            {t('action.unarchive')}
          </button>
        )}
        {/* Archive stays off a running row: the Host refuses it, and the row
            already says the work is in progress. */}
        {!row.archived && row.state !== 'working' && (
          <button type="button" className="siAction" disabled={busy} onClick={() => { onArchive(row.id) }}>
            {busy ? t('action.archiving') : t('action.archive')}
          </button>
        )}
      </div>
    </div>
  )
}

/** A section heading on the page, with a collapse control when the caller makes it collapsible. */
function SectionHead({ label, count, collapsible, collapsed, onToggle, t }) {
  if (!collapsible) {
    return (
      <div className="siSectionHead">
        <span className="siSectionLabel">{label}</span>
        {count > 0 && <span className="siSectionCount">{count}</span>}
      </div>
    )
  }
  return (
    <button
      type="button"
      className="siSectionToggle"
      aria-expanded={!collapsed}
      aria-label={collapsed
        ? t('section.expand', { section: label })
        : t('section.collapse', { section: label })}
      onClick={onToggle}
    >
      <span className="siSectionLabel">{label}</span>
      {count > 0 && <span className="siSectionCount">{count}</span>}
      <svg
        className="siChevron"
        data-collapsed={collapsed ? 'true' : 'false'}
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
  )
}

/** Document-relative form of the Host face's details route. */
const DETAILS_ROUTE = 'api/session-inbox.details'

/** Rows the board asks the Host about at once: every waiting and running row, then the newest finished ones. */
const DETAIL_RECENT = 30

/** Finished cards shown before the Done column folds behind Show more. */
const DONE_PAGE = 12

/**
 * Host details by Session id, kept for the plugin's lifetime: the page unmounts
 * on every panel switch, and the Host already caches by version, so a return
 * visit paints cards with their text at once.
 */
const DETAILS = new Map()

/** Preference keys in browser storage. */
const PREF_VIEW = 'dsh-session-inbox:view'

/**
 * Read a per-viewer preference; storage may be absent or blocked.
 * @param {string} key - storage key.
 * @returns {string | undefined} the stored value.
 */
function readPref(key) {
  try {
    return globalThis.localStorage?.getItem(key) ?? undefined
  } catch {
    return undefined
  }
}

/**
 * Store a per-viewer preference, ignoring a blocked storage.
 * @param {string} key - storage key.
 * @param {string} value - value to keep.
 */
function writePref(key, value) {
  try {
    globalThis.localStorage?.setItem(key, value)
  } catch {
    // A private window keeps the preference for this page only.
  }
}

/** Storage key of folded groups, project cards, and board columns. */
const PREF_FOLDS = 'dsh-session-inbox:folds'

/**
 * Folded groups per view, kept per browser: `{ list: { read: true }, projects: { <name>: true }, board: { read: true } }`.
 * @returns {[Record<string, Record<string, boolean>>, (scope: string, id: string) => void, (scope: string, ids: string[], folded: boolean) => void]}
 *   the folds, a toggle for one id, and a setter for many ids at once.
 */
function useFolds() {
  const [folds, setFolds] = useState(() => {
    try {
      const parsed = JSON.parse(readPref(PREF_FOLDS) ?? '{}')
      return parsed !== null && typeof parsed === 'object' ? parsed : {}
    } catch {
      // A damaged value starts with every group open.
      return {}
    }
  })
  const save = useCallback((next) => { writePref(PREF_FOLDS, JSON.stringify(next)); return next }, [])
  const toggle = useCallback((scope, id) => {
    setFolds(current => save({ ...current, [scope]: { ...current[scope], [id]: !current[scope]?.[id] } }))
  }, [save])
  const setMany = useCallback((scope, ids, folded) => {
    setFolds(current => save({ ...current, [scope]: Object.fromEntries(ids.map(id => [id, folded])) }))
  }, [save])
  return [folds, toggle, setMany]
}

/** Chevron that points down when open and right when folded. */
function Chevron({ folded }) {
  return (
    <svg className="siFoldChevron" data-folded={folded ? 'true' : 'false'} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

/** Details requests in flight, so a re-render never asks twice for the same Session version. */
const INFLIGHT = new Set()

/** When the last details request left; refreshes of known rows wait a few seconds after it. */
let lastFetchAt = 0

/** Gap before a refresh of rows that already have details, and before a first load. */
const REFRESH_MS = 2_500
const FIRST_MS = 250

/**
 * Fetch the Host details for the rows the board shows.
 *
 * The request time is rate-limited, not debounced: a running Session's
 * `updatedAt` moves with every event, and a timer restarted by each change would
 * never fire. Rows with no details yet load almost at once; rows whose version
 * moved refresh at most every few seconds. A request in flight is never
 * aborted because the list changed. An absent or failing route leaves the cards
 * in their basic form.
 * @param {readonly {id: string, updatedAt: number}[]} rows - rows to describe.
 * @returns {Record<string, object>} details by Session id, for the rows that have them.
 */
function useDetails(rows) {
  const [version, bump] = useState(0)
  const alive = useRef(true)
  const controller = useRef(undefined)
  const retry = useRef(undefined)
  const key = rows.map(row => `${row.id}:${row.updatedAt}`).join(',')

  useEffect(() => {
    alive.current = true
    controller.current = new AbortController()
    return () => {
      alive.current = false
      clearTimeout(retry.current)
      controller.current.abort()
    }
  }, [])

  useEffect(() => {
    if (rows.length === 0 || typeof fetch !== 'function') return undefined
    const wanted = rows.filter(row => DETAILS.get(row.id)?.version !== String(row.updatedAt)
      && !INFLIGHT.has(`${row.id}:${row.updatedAt}`))
    if (wanted.length === 0) return undefined

    const load = async () => {
      const tags = wanted.map(row => `${row.id}:${row.updatedAt}`)
      for (const tag of tags) INFLIGHT.add(tag)
      lastFetchAt = Date.now()
      try {
        const params = new URLSearchParams()
        for (const row of wanted) {
          params.append('id', row.id)
          params.append('v', String(row.updatedAt))
        }
        const response = await fetch(`${DETAILS_ROUTE}?${params}`, { signal: controller.current?.signal })
        if (!response.ok) return
        const body = await response.json()
        if (body.ready === false) {
          retry.current = setTimeout(() => { if (alive.current) bump(count => count + 1) }, 4_000)
          return
        }
        for (const row of wanted) {
          const details = body.items?.[row.id]
          if (details !== undefined) DETAILS.set(row.id, { version: String(row.updatedAt), details })
        }
        if (alive.current) bump(count => count + 1)
      } catch {
        // Aborted on unmount, or the route is absent: cards keep their basic form.
      } finally {
        for (const tag of tags) INFLIGHT.delete(tag)
      }
    }

    const fresh = wanted.some(row => !DETAILS.has(row.id))
    const due = lastFetchAt + (fresh ? FIRST_MS : REFRESH_MS)
    const timer = setTimeout(load, Math.max(0, due - Date.now()))
    return () => { clearTimeout(timer) }
  }, [key, version])

  return useMemo(() => {
    const found = {}
    for (const row of rows) {
      const entry = DETAILS.get(row.id)
      if (entry !== undefined) found[row.id] = entry.details
    }
    return found
  }, [key, version])
}

/** Stable colour for an agent, so one agent keeps one mark across cards and filters. */
function agentColor(id) {
  let hue = 0
  for (const char of id) hue = (hue * 31 + char.charCodeAt(0)) % 360
  return `hsl(${hue} 55% 48%)`
}

/** Display name of an agent id. */
function agentLabel(id, t) {
  return id === DEFAULT_AGENT ? t('agent.default') : id
}

/**
 * Short model name for a row: the last path segment of the provider model id.
 * @param {{model?: string} | undefined} detail - Host details of the row.
 * @returns {string} display name, or an empty string before details arrive.
 */
export function modelLabel(detail) {
  const model = typeof detail?.model === 'string' ? detail.model : ''
  const index = model.lastIndexOf('/')
  return index === -1 ? model : model.slice(index + 1)
}

/**
 * A folder path that fits one panel row: the last three segments, led by an
 * ellipsis when segments were dropped.
 * @param {string} path - absolute folder path.
 * @returns {string} display path.
 */
export function shortPath(path) {
  const parts = path.split('/').filter(part => part !== '')
  return parts.length <= 3 ? path : `…/${parts.slice(-3).join('/')}`
}

/** Folder glyph for the project a conversation runs in. */
function FolderIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </svg>
  )
}

/** Magnifier glyph for "sources read". */
function SourcesIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}

/** Status cell of a board card: the failed state reads in red, the rest as in the list. */
function CardStatus({ row, now, t }) {
  if (row.failed) {
    return (
      <span className="siStatus" data-state="failed">
        <span className="siDot" aria-hidden="true" />
        {t('status.failed')}
      </span>
    )
  }
  return <StatusCell row={row} now={now} t={t} />
}

/**
 * One board card: project, title, what the agent is doing, status, and counts.
 * The agent mark appears only when the board mixes agents; one shared colour
 * on every card says nothing.
 */
function BoardCard({ row, detail, now, t, selected, onSelect, showAgent }) {
  const title = row.title ?? t('label.untitled')
  return (
    <button
      type="button"
      className="siCard"
      data-si-card=""
      data-si-item={row.id}
      style={{ '--si-pc': projectColor(row.project) }}
      data-state={row.failed ? 'failed' : row.state}
      data-bucket={row.failed ? 'failed' : bucketOf(row)}
      aria-pressed={selected}
      title={`${title} — ${statusText(row, now, t)}`}
      onClick={() => { onSelect(row.id) }}
    >
      <span className="siStripe" aria-hidden="true" />
      <span className="siCardTop">
        <ProjectAvatar name={row.project} small />
        <span className="siCardProjectName" title={row.cwd ?? row.project}>{row.project ?? t('project.none')}</span>
        <span className="siCardAge">{ageLabel(row.ageMs, t)}</span>
      </span>
      <span className="siCardTitle">{title}</span>
      {detail?.summary !== undefined && detail.summary !== '' && <span className="siCardText">{detail.summary}</span>}
      <span className="siCardFoot">
        <StatusPill row={row} now={now} t={t} />
        <span className="siCardModel" title={showAgent ? agentLabel(row.agent, t) : undefined}>{modelLabel(detail)}</span>
      </span>
    </button>
  )
}

/** One board column: heading with count, its cards, and a fold for the long Done column. */
function BoardColumn({ id, rows, details, now, t, selectedId, onSelect, limit, onMore, showAgent, folded, onFold }) {
  const shown = limit === undefined ? rows : rows.slice(0, limit)
  const hidden = rows.length - shown.length
  return (
    <section className="siColumn" data-column={id} data-empty={rows.length === 0 ? 'true' : 'false'} data-folded={folded ? 'true' : 'false'} aria-label={t(`tab.${id}`)}>
      <button type="button" className="siColumnHead" aria-expanded={!folded} title={t(folded ? 'fold.expand' : 'fold.collapse')} onClick={onFold}>
        <span>{t(`tab.${id}`)}</span>
        <span className="siColumnCount">{rows.length}</span>
        <Chevron folded={folded} />
      </button>
      {!folded && <div className="siCards">
        {rows.length === 0 && <div className="siColumnEmpty">{t('board.empty')}</div>}
        {shown.map(row => (
          <BoardCard
            key={row.id}
            row={row}
            detail={details[row.id]}
            now={now}
            t={t}
            selected={selectedId === row.id}
            onSelect={onSelect}
            showAgent={showAgent}
          />
        ))}
        {hidden > 0 && (
          <button type="button" className="siMore" onClick={onMore}>
            {t('board.more', { count: hidden })}
          </button>
        )}
      </div>}
    </section>
  )
}

/**
 * Chrome copy for the shared Markdown renderer.
 * @param {(key: string) => string} t - bound translator.
 * @returns {object} labels for code blocks and footnotes.
 */
function markdownLabels(t) {
  return {
    code: {
      copyLabel: t('md.copy'),
      copiedLabel: t('md.copied'),
      toolbarLabels: { codeLabel: t('md.code'), wrapLabel: t('md.wrap'), unwrapLabel: t('md.unwrap') },
    },
    footnotes: t('md.footnotes'),
  }
}

/** Fixed follow-ups offered under the ones read from the reply. */
const STOCK_FOLLOW_UPS = ['continue', 'verify', 'commit', 'summary']

/**
 * Follow-up choices for one finished or running Session: the suggestions read
 * from its last reply first, then the stock ones.
 * @param {readonly {kind: string, text: string}[]} suggestions - Host suggestions for the Session.
 * @param {(key: string, values?: object) => string} t - bound translator.
 * @returns {{id: string, label: string, prompt: string, ai: boolean}[]} chip choices in display order.
 */
export function followUpOptions(suggestions, t) {
  const fromReply = suggestions.map((item, index) => (item.kind === 'question'
    ? { id: `ai:${index}`, label: item.text, prompt: t('suggest.agree'), ai: true }
    : { id: `ai:${index}`, label: item.text, prompt: item.text, ai: true }))
  const stock = STOCK_FOLLOW_UPS.map(key => ({
    id: `stock:${key}`, label: t(`suggest.${key}Label`), prompt: t(`suggest.${key}`), ai: false,
  }))
  return [...fromReply, ...stock]
}

/**
 * Continue box: suggestion chips that fill an editable prompt, and one button
 * that sends it into the Session as a queued turn. The first suggestion read
 * from the reply is filled in on open, so a single approval sends it.
 */
function ContinueBox({ row, detail, t, onSend }) {
  const [draft, setDraft] = useState('')
  const [picked, setPicked] = useState(undefined)
  const [sending, setSending] = useState(false)
  const areaRef = useRef(null)
  const filledFor = useRef(undefined)
  const options = useMemo(() => followUpOptions(detail?.suggestions ?? [], t), [detail, t])

  useEffect(() => {
    setDraft('')
    setPicked(undefined)
    setSending(false)
    filledFor.current = undefined
  }, [row.id])

  useEffect(() => {
    if (detail === undefined || filledFor.current === row.id) return
    filledFor.current = row.id
    const first = options[0]
    if (first?.ai === true) {
      setDraft(current => (current === '' ? first.prompt : current))
      setPicked(current => current ?? first.id)
    }
  }, [detail, row.id, options])

  const choose = (option) => {
    setDraft(option.prompt)
    setPicked(option.id)
    areaRef.current?.focus()
  }

  const send = async () => {
    const text = draft.trim()
    if (text === '' || sending) return
    setSending(true)
    const sent = await onSend(row, text)
    setSending(false)
    if (sent) {
      setDraft('')
      setPicked(undefined)
    }
  }

  return (
    <div className="siContinue">
      <div className="siTimelineHead">{t('continue.title')}</div>
      <span className="siDetailNote">{t(row.state === 'working' ? 'continue.hintRunning' : 'continue.hint')}</span>
      <div className="siChips">
        {options.map(option => (
          <button
            type="button"
            key={option.id}
            className="siChip siFollowUp"
            data-ai={option.ai ? 'true' : 'false'}
            aria-pressed={picked === option.id}
            title={option.ai ? `${t('continue.ai')}: ${option.label}` : option.prompt}
            onClick={() => { choose(option) }}
          >
            {option.label}
          </button>
        ))}
      </div>
      <textarea
        ref={areaRef}
        className="siTaskInput siContinueInput"
        value={draft}
        placeholder={t('continue.placeholder')}
        onChange={(event) => { setDraft(event.target.value); setPicked(undefined) }}
        onKeyDown={(event) => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); void send() } }}
      />
      <div className="siDetailActions">
        <button type="button" className="siPrimary" disabled={draft.trim() === '' || sending} onClick={() => { void send() }}>
          {sending ? t('continue.sending') : t('continue.send')}
        </button>
      </div>
    </div>
  )
}

/**
 * The detail panel of the selected card: summary, the decision buttons when the
 * Session waits on an approval, facts, and the last steps.
 */
export function DetailPanel({ row, detail, note, now, t, onClose, onOpen, onAnswer, onSend }) {
  const title = row.title ?? t('label.untitled')
  const approval = row.state === 'needs'
    && row.pendingKind === 'approval'
    && typeof row.pending?.answer === 'function'
    && row.pending.answerable !== false
  const needsText = row.state === 'needs' && !approval
  const steps = detail?.steps ?? []
  const reason = typeof row.pending?.reason === 'string' ? row.pending.reason : ''

  return (
    <aside className="siDetail" aria-label={title}>
      <div className="siDetailHead">
        <h2 className="siDetailTitle">{title}</h2>
        <button type="button" className="siDetailClose" onClick={onClose} aria-label={t('detail.close')}>✕</button>
      </div>
      {row.project !== undefined && (
        <span className="siCardProject" title={row.cwd ?? row.project}>
          <FolderIcon />
          <span>{row.project}</span>
        </span>
      )}
      {detail?.request !== undefined && detail.request !== '' && (
        <div className="siBlock">
          <div className="siTimelineHead">{t('detail.asked')}</div>
          <p className="siAsked">{detail.request}</p>
        </div>
      )}
      {detail !== undefined && (
        <div className="siBlock">
          <div className="siTimelineHead">{t('detail.result')}</div>
          {detail.reply !== undefined && detail.reply !== ''
            ? <div className="siReply"><MarkdownText text={detail.reply} labels={markdownLabels(t)} variant="compact" /></div>
            : <p className="siDetailText">{detail.text || detail.summary || t('detail.noReply')}</p>}
        </div>
      )}
      {approval && (
        <p className="siDetailText">
          {t('detail.request', { tool: row.pending.toolName ?? '' })}
          {reason !== '' && ` — ${reason}`}
        </p>
      )}
      <div className="siDetailActions">
        {approval && (
          <>
            <button type="button" className="siPrimary" onClick={() => { onAnswer(row, 'allowed-once') }}>{t('detail.approve')}</button>
            <button type="button" className="siGhost" onClick={() => { onAnswer(row, 'rejected') }}>{t('detail.reject')}</button>
          </>
        )}
        <button type="button" className="siGhost" onClick={() => { onOpen(row.id) }}>{t('detail.open')}</button>
      </div>
      {needsText && <span className="siDetailNote">{t('detail.openToAnswer')}</span>}
      {row.state !== 'needs' && onSend !== undefined && <ContinueBox row={row} detail={detail} t={t} onSend={onSend} />}
      <dl className="siFacts">
        <dt>{t('detail.status')}</dt>
        <dd><CardStatus row={row} now={now} t={t} /></dd>
        {row.cwd !== undefined && (
          <>
            <dt>{t('detail.project')}</dt>
            <dd title={row.cwd}>{shortPath(row.cwd)}</dd>
          </>
        )}
        <dt>{t('detail.agent')}</dt>
        <dd>
          <span className="siAgentMark" style={{ background: agentColor(row.agent) }} aria-hidden="true" />
          {agentLabel(row.agent, t)}
        </dd>
        {detail !== undefined && (
          <>
            <dt>{t('detail.sources')}</dt>
            <dd>{t('detail.sourcesValue', { count: detail.sources })}</dd>
            <dt>{t('detail.tools')}</dt>
            <dd>{t('detail.toolsValue', { count: detail.tools })}</dd>
          </>
        )}
      </dl>
      <details className="siSteps">
        <summary className="siTimelineHead">{t('detail.whatItDid')}</summary>
        <ul className="siTimeline">
          {detail === undefined && <li><span className="siStepLabel">{t('detail.loading')}</span></li>}
          {detail !== undefined && steps.length === 0 && note === undefined && <li><span className="siStepLabel">{t('detail.noSteps')}</span></li>}
          {steps.map((step, index) => (
            <li key={`${step.time}:${index}`} data-kind={step.kind} data-last={note === undefined && index === steps.length - 1 ? 'true' : 'false'}>
              <span className="siStepLabel">{step.label}</span>
              {step.time > 0 && <span className="siStepTime">{ageLabel(Math.max(0, now - step.time), t)}</span>}
            </li>
          ))}
          {note !== undefined && (
            <li data-kind="note" data-last="true">
              <span className="siStepLabel">{note}</span>
              <span className="siStepTime">{t('time.now')}</span>
            </li>
          )}
        </ul>
      </details>
    </aside>
  )
}

/**
 * New task dialog: a prompt, a project, and an agent. Starting it opens a new
 * conversation in that project with the prompt already in the composer, so the
 * run begins when the user sends it.
 */
function NewTaskDialog({ open, onClose, projects, listAgents, onStart, t }) {
  const [prompt, setPrompt] = useState('')
  const [projectId, setProjectId] = useState(undefined)
  const [agent, setAgent] = useState(DEFAULT_AGENT)
  const [agents, setAgents] = useState([])
  const areaRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    setPrompt('')
    setAgent(DEFAULT_AGENT)
    setProjectId(undefined)
    let live = true
    Promise.resolve(listAgents?.())
      .then((list) => { if (live) setAgents(Array.isArray(list) ? list : []) })
      .catch(() => { if (live) setAgents([]) })
    areaRef.current?.focus()
    return () => { live = false }
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey) }
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null

  const chosen = projectId ?? projects[0]?.workspaceId
  const ready = prompt.trim() !== '' && chosen !== undefined
  const submit = () => {
    if (!ready) return
    onStart(chosen, prompt.trim(), agent === DEFAULT_AGENT ? undefined : agent)
    onClose()
  }

  return createPortal(
    <div className="siTaskBackdrop" onClick={onClose}>
      <div className="siTaskSheet" role="dialog" aria-modal="true" aria-label={t('task.title')} onClick={(event) => { event.stopPropagation() }}>
        <h2>{t('task.title')}</h2>
        <p className="siTaskHint">{t('task.hint')}</p>
        <label className="siTaskLabel">
          {t('task.label')}
          <textarea
            ref={areaRef}
            className="siTaskInput"
            value={prompt}
            placeholder={t('task.placeholder')}
            onChange={(event) => { setPrompt(event.target.value) }}
            onKeyDown={(event) => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit() }}
          />
        </label>
        <label className="siTaskLabel">
          {t('task.project')}
          {projects.length === 0
            ? <span>{t('task.noProject')}</span>
            : (
              <select className="siSelect" value={chosen} onChange={(event) => { setProjectId(event.target.value) }}>
                {projects.map(project => <option key={project.workspaceId} value={project.workspaceId}>{project.title}</option>)}
              </select>
            )}
        </label>
        <div className="siTaskLabel">
          {t('task.agent')}
          <div className="siChips">
            {[{ id: DEFAULT_AGENT, label: t('agent.default') }, ...agents.filter(item => item.id !== DEFAULT_AGENT)].map(item => (
              <button
                type="button"
                key={item.id}
                className="siChip"
                aria-pressed={agent === item.id}
                onClick={() => { setAgent(item.id) }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="siTaskFoot">
          <button type="button" className="siGhost" onClick={onClose}>{t('task.cancel')}</button>
          <button type="button" className="siPrimary" disabled={!ready} onClick={submit}>{t('task.start')}</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** The Inbox page: counts, the four sections, and the empty state. */
/** Views of the Inbox page, in the order of the view switch and its 1–4 keys. */
const VIEWS = ['list', 'projects', 'table', 'board']

/** Status buckets of the page's summary tiles, in display order. */
const BUCKETS = ['needs', 'working', 'unread', 'read']

/** Rows of the Seen group a list or project card shows before "Show more". */
const READ_PAGE = 30
const PROJECT_CARD_ROWS = 5
const PROJECT_CHIP_LIMIT = 10
const PROJECT_CARDS = 18

/**
 * The status bucket of one board row: waiting and failed rows need the user,
 * then running, then finished rows split into unread and seen.
 * @param {{column?: string, state: string}} row - row of {@link buildBoard}.
 * @returns {'needs' | 'working' | 'unread' | 'read'} bucket id.
 */
export function bucketOf(row) {
  if (row.failed || row.state === 'needs') return 'needs'
  if (row.state === 'working') return 'working'
  return row.state === 'done' ? 'unread' : 'read'
}

/**
 * A stable colour for a project name, so the same project reads the same on every view.
 * @param {string | undefined} name - project label.
 * @returns {string} CSS colour.
 */
export function projectColor(name) {
  if (name === undefined) return 'var(--dsw-alias-label-caption)'
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)) >>> 0
  return PROJECT_PALETTE[hash % PROJECT_PALETTE.length]
}

/** Twelve well-separated hues for project marks; a free hue wheel puts many projects on near-identical colours. */
const PROJECT_PALETTE = [
  '#2f6bff', '#16a34a', '#d97706', '#dc2626', '#7c3aed', '#0d9488',
  '#db2777', '#4f46e5', '#ea580c', '#0891b2', '#65a30d', '#9333ea',
]

/**
 * Up to two initials of a project name for its avatar.
 * @param {string | undefined} name - project label.
 * @returns {string} initials, or a dot without a project.
 */
export function projectInitials(name) {
  if (name === undefined) return '·'
  // Letters only: emoji and symbols in a Workspace title would split into broken surrogates.
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  if (words.length === 0) return '·'
  const letters = words.length > 1 ? [...words[0]][0] + [...words[1]][0] : [...words[0]].slice(0, 2).join('')
  return letters.toUpperCase()
}

/** Square project avatar: initials on a tint of the project colour. */
function ProjectAvatar({ name, small = false }) {
  const color = projectColor(name)
  return (
    <span className="siAvatar" data-small={small ? 'true' : 'false'} style={{ '--si-pc': color }} title={name} aria-hidden="true">
      {projectInitials(name)}
    </span>
  )
}

/** Coloured project label used inside rows. */
function ProjectTag({ name, t }) {
  return (
    <span className="siPTag" style={{ '--si-pc': projectColor(name) }}>
      <span className="siPTagDot" aria-hidden="true" />
      {name ?? t('project.none')}
    </span>
  )
}

/** Status pill: what the row is doing, coloured by bucket, with the run length while running. */
function StatusPill({ row, now, t }) {
  const bucket = bucketOf(row)
  let text
  if (row.failed) text = t('status.failedShort')
  else if (bucket === 'read') text = t('status.seen')
  else text = statusText(row, now, t)
  let mark = null
  if (row.failed) mark = <span className="siPillIcon" aria-hidden="true">⚠</span>
  else if (bucket === 'needs') mark = <span className="siPillIcon" aria-hidden="true">✋</span>
  else if (bucket === 'working') mark = <span className="siSpin" aria-hidden="true" />
  else if (bucket === 'unread') mark = <span className="siPillDot" aria-hidden="true" />
  return (
    <span className="siPill" data-bucket={row.failed ? 'failed' : bucket} role={bucket === 'working' ? 'status' : undefined}>
      {mark}
      <span className="siPillText">{text}</span>
    </span>
  )
}

/**
 * One rich list row: project avatar, title, project tag and the agent's latest
 * summary, then status, age, and hover actions. Selecting shows the detail
 * panel; the Open action goes to the conversation.
 */
function RichRow({ row, detail, now, t, selected, busy, onSelect, onOpen, onArchive }) {
  const title = row.title ?? t('label.untitled')
  const bucket = bucketOf(row)
  return (
    <div className="siRich" data-bucket={row.failed ? 'failed' : bucket} aria-selected={selected} data-si-item={row.id}>
      <button type="button" className="siRichMain" onClick={() => { onSelect(row.id) }} title={`${title} — ${statusText(row, now, t)}`}>
        <span className="siStripe" aria-hidden="true" />
        <ProjectAvatar name={row.project} />
        <span className="siRichText">
          <span className="siRichTitle" data-seen={bucket === 'read' ? 'true' : 'false'}>{title}</span>
          <span className="siRichMeta">
            <ProjectTag name={row.project} t={t} />
            {detail?.summary ? <span className="siRichSummary">{detail.summary}</span> : null}
          </span>
        </span>
      </button>
      <span className="siRichSide">
        <StatusPill row={row} now={now} t={t} />
        <span className="siRichAge">{ageLabel(row.ageMs, t)}</span>
        <span className="siRichActions">
          <button type="button" className="siMini" onClick={() => { onOpen(row.id) }}>{t('action.open')}</button>
          {row.state !== 'working' && (
            <button type="button" className="siMini" disabled={busy} onClick={() => { onArchive(row.id) }}>
              {busy ? t('action.archiving') : t('action.archive')}
            </button>
          )}
        </span>
      </span>
    </div>
  )
}

/** Grouped rich list: needs, running, unread, then a paged Seen group. */
function ListView({ groups, details, now, t, selectedId, busyId, onSelect, onOpen, onArchive, readLimit, onMoreRead, folds, onFold }) {
  return (
    <div className="siViewList">
      {BUCKETS.map((bucket) => {
        const rows = groups[bucket]
        if (rows.length === 0) return null
        const shown = bucket === 'read' ? rows.slice(0, readLimit) : rows
        const folded = folds?.[bucket] === true
        return (
          <section className="siGroup" key={bucket} data-bucket={bucket} data-folded={folded ? 'true' : 'false'} aria-label={t(`tile.${bucket}`)}>
            <button type="button" className="siGroupHead" aria-expanded={!folded} title={t(folded ? 'fold.expand' : 'fold.collapse')} onClick={() => { onFold(bucket) }}>
              <span className="siGroupBar" aria-hidden="true" />
              {t(bucket === 'unread' ? 'section.unread' : bucket === 'read' ? 'section.read' : `tile.${bucket}`)}
              <span className="siGroupCount">{rows.length}</span>
              <span className="siGroupLine" aria-hidden="true" />
              <Chevron folded={folded} />
            </button>
            {!folded && <div className="siRichList">
              {shown.map(row => (
                <RichRow
                  key={row.id}
                  row={row}
                  detail={details[row.id]}
                  now={now}
                  t={t}
                  selected={selectedId === row.id}
                  busy={busyId === row.id}
                  onSelect={onSelect}
                  onOpen={onOpen}
                  onArchive={onArchive}
                />
              ))}
            </div>}
            {!folded && rows.length > shown.length && (
              <button type="button" className="siMore" onClick={onMoreRead}>{t('action.showMore', { count: rows.length - shown.length })}</button>
            )}
          </section>
        )
      })}
    </div>
  )
}

/** Project cards: each project's counts and its most urgent conversations; busiest projects first. */
function ProjectsView({ rows, now, t, selectedId, onSelect, onOpen, folds, onFold, onCards }) {
  const [cardLimit, setCardLimit] = useState(PROJECT_CARDS)
  const cards = useMemo(() => {
    const byProject = new Map()
    for (const row of rows) {
      const key = row.project ?? ''
      if (!byProject.has(key)) byProject.set(key, [])
      byProject.get(key).push(row)
    }
    const weight = { needs: 1000, working: 100, unread: 10, read: 0 }
    return [...byProject.entries()].map(([key, list]) => {
      const counts = { needs: 0, working: 0, unread: 0, read: 0 }
      for (const row of list) counts[bucketOf(row)] += 1
      const ordered = [...list].sort((a, b) => BUCKETS.indexOf(bucketOf(a)) - BUCKETS.indexOf(bucketOf(b)) || b.updatedAt - a.updatedAt)
      const score = BUCKETS.reduce((sum, id) => sum + counts[id] * weight[id], 0) + (ordered[0]?.updatedAt ?? 0) / 1e13
      return { name: key === '' ? undefined : key, cwd: list.find(row => row.cwd)?.cwd, counts, rows: ordered, score }
    }).sort((a, b) => b.score - a.score)
  }, [rows])
  // The page's "Collapse all" needs the card names this view shows.
  useEffect(() => { onCards?.(cards.slice(0, cardLimit).map(card => card.name ?? '')) }, [cards, cardLimit, onCards])
  return (
    <>
    <div className="siProjects">
      {cards.slice(0, cardLimit).map(card => (
        <section className="siPCard" key={card.name ?? ''} data-folded={folds?.[card.name ?? ''] === true ? 'true' : 'false'} style={{ '--si-pc': projectColor(card.name) }}>
          <div className="siPCardHead" role="button" tabIndex={0} aria-expanded={folds?.[card.name ?? ''] !== true}
            title={t(folds?.[card.name ?? ''] === true ? 'fold.expand' : 'fold.collapse')}
            onClick={() => { onFold(card.name ?? '') }}
            onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onFold(card.name ?? '') } }}>
            <ProjectAvatar name={card.name} />
            <span className="siPCardName">
              <b>{card.name ?? t('project.none')}</b>
              {card.cwd !== undefined && <span className="siPCardPath">{shortPath(card.cwd)}</span>}
            </span>
            <span className="siPCardCounts">
              {card.counts.needs > 0 && <span className="siCount" data-bucket="needs" title={t('tile.needs')}>{t('count.needs', { count: card.counts.needs })}</span>}
              {card.counts.working > 0 && <span className="siCount" data-bucket="working" title={t('tile.working')}>{t('count.working', { count: card.counts.working })}</span>}
              {card.counts.unread > 0 && <span className="siCount" data-bucket="unread" title={t('tile.unread')}>{t('count.unread', { count: card.counts.unread })}</span>}
            </span>
            <span className="siPCardFold"><Chevron folded={folds?.[card.name ?? ''] === true} /></span>
          </div>
          {folds?.[card.name ?? ''] !== true && card.rows.slice(0, PROJECT_CARD_ROWS).map((row) => {
            const bucket = bucketOf(row)
            return (
              <button
                type="button"
                key={row.id}
                className="siPRow"
                data-bucket={row.failed ? 'failed' : bucket}
                aria-pressed={selectedId === row.id}
                data-si-item={row.id}
                onClick={() => { onSelect(row.id) }}
               
              >
                <span className="siPillDot" aria-hidden="true" />
                <span className="siPRowTitle" data-seen={bucket === 'read' ? 'true' : 'false'}>{row.title ?? t('label.untitled')}</span>
                {bucket === 'read' ? <span className="siRichAge">{ageLabel(row.ageMs, t)}</span> : <StatusPill row={row} now={now} t={t} />}
              </button>
            )
          })}
          {folds?.[card.name ?? ''] !== true && card.rows.length > PROJECT_CARD_ROWS && <div className="siPCardMore">{t('project.more', { count: card.rows.length - PROJECT_CARD_ROWS })}</div>}
        </section>
      ))}
    </div>
    {cards.length > cardLimit && (
      <button type="button" className="siMore" onClick={() => { setCardLimit(cardLimit + PROJECT_CARDS) }}>
        {t('project.moreCards', { count: cards.length - cardLimit })}
      </button>
    )}
    </>
  )
}

/** Dense table: one row per conversation, ordered by urgency then recency. */
function TableView({ rows, details, now, t, selectedId, onSelect, onOpen, showAgent }) {
  return (
    <div className="siTableWrap">
      <table className="siTable">
        <thead>
          <tr>
            <th style={{ width: 150 }}>{t('col.status')}</th>
            <th style={{ width: 170 }}>{t('col.project')}</th>
            <th>{t('col.title')}</th>
            <th style={{ width: 150 }}>{t('col.model')}</th>
            <th style={{ width: 80, textAlign: 'right' }}>{t('col.updated')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const detail = details[row.id]
            return (
              <tr
                key={row.id}
                aria-selected={selectedId === row.id}
                data-bucket={bucketOf(row)}
                data-si-item={row.id}
                onClick={() => { onSelect(row.id) }}
               
              >
                <td><StatusPill row={row} now={now} t={t} /></td>
                <td><ProjectTag name={row.project} t={t} /></td>
                <td className="siTdTitle">
                  <span data-seen={bucketOf(row) === 'read' ? 'true' : 'false'}>{row.title ?? t('label.untitled')}</span>
                  {detail?.summary ? <span className="siTdSummary"> — {detail.summary}</span> : null}
                </td>
                <td className="siTdMuted" title={showAgent ? agentLabel(row.agent, t) : undefined}>{modelLabel(detail)}</td>
                <td className="siTdMuted" style={{ textAlign: 'right' }}>{ageLabel(row.ageMs, t)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Glyph of each summary tile. */
const TILE_ICONS = { needs: '✋', working: '▶', unread: '✓', read: '•' }

/** Summary tiles: one per status bucket; clicking filters every view to it. */
function StatusTiles({ counts, active, onPick, t }) {
  return (
    <div className="siTiles" role="group" aria-label={t('title')}>
      {BUCKETS.map(id => (
        <button type="button" key={id} className="siTile" data-bucket={id} aria-pressed={active === id} onClick={() => { onPick(active === id ? 'all' : id) }}>
          <span className="siTileIcon" aria-hidden="true">{TILE_ICONS[id]}</span>
          <span className="siTileText">
            <span className="siTileNum">{counts[id]}</span>
            <span className="siTileLabel">{t(`tile.${id}`)}</span>
          </span>
        </button>
      ))}
    </div>
  )
}

/** Project chips: every project with work, busiest first, plus "All projects". */
function ProjectChips({ projects, active, onPick, query, onQuery, inputRef, t }) {
  if (projects.length < 2) return null
  const searching = query.trim() !== ''
  const matches = searchProjects(projects, query)
  // While searching every match shows; otherwise the busiest projects, plus the picked one when it ranks lower.
  let shown = searching ? matches : projects.slice(0, PROJECT_CHIP_LIMIT)
  if (!searching && active !== undefined && !shown.some(item => item.id === active)) {
    const picked = projects.find(item => item.id === active)
    if (picked !== undefined) shown = [picked, ...shown]
  }
  const pick = (id) => { onPick(id); onQuery('') }
  return (
    <div className="siChips" role="group" aria-label={t('project.filter')}>
      <label className="siPSearch" data-active={searching ? 'true' : 'false'}>
        <input
          ref={inputRef}
          type="search"
          value={query}
          placeholder={t('project.search')}
          aria-label={t('project.search')}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => { onQuery(event.target.value) }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && matches[0] !== undefined) { event.preventDefault(); pick(matches[0].id); event.currentTarget.blur() }
            if (event.key === 'Escape') { onQuery(''); event.currentTarget.blur() }
          }}
        />
        {!searching && <span className="siKbd" aria-hidden="true">P</span>}
      </label>
      <button type="button" className="siPChip" aria-pressed={active === undefined} onClick={() => { pick(undefined) }}>{t('project.all')}</button>
      {searching && matches.length === 0 && <span className="siPChipEmpty">{t('project.noMatch')}</span>}
      {shown.map((item, index) => (
        <button type="button" key={item.id} className="siPChip" aria-pressed={active === item.id} data-top={searching && index === 0 ? 'true' : 'false'} style={{ '--si-pc': projectColor(item.id) }} onClick={() => { pick(active === item.id ? undefined : item.id) }}>
          <span className="siPTagDot" aria-hidden="true" />
          {item.id}
          <span className="siPChipCount">{item.count}</span>
        </button>
      ))}
    </div>
  )
}

/** Whether a key event comes from a text field, where letters and digits are typing, not commands. */
function isTyping(event) {
  const target = event.target
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT'
}

export function InboxPage(props) {
  const {
    useSessions, useSessionStatus, useWorkspaces, openSession, archiveSession, unarchiveSession, t,
    listAgents, startTask, sendPrompt,
  } = props

  const { inbox, now } = useInboxProjection({ useSessions, useSessionStatus, useWorkspaces })

  const [view, setView] = useState(() => {
    const stored = props.defaultView ?? readPref(PREF_VIEW)
    return VIEWS.includes(stored) ? stored : 'list'
  })
  const [tab, setTab] = useState('all')
  const [agent, setAgent] = useState(undefined)
  const [project, setProject] = useState(undefined)
  const [selectedId, setSelectedId] = useState(undefined)
  const [notes, setNotes] = useState({})
  const [toast, setToast] = useState(undefined)
  const [taskOpen, setTaskOpen] = useState(false)
  const [doneLimit, setDoneLimit] = useState(DONE_PAGE)
  const [readLimit, setReadLimit] = useState(READ_PAGE)
  const [query, setQuery] = useState('')
  const searchRef = useRef(null)
  const [projectQuery, setProjectQuery] = useState('')
  const [folds, toggleFold, setFolds] = useFolds()
  const [projectCards, setProjectCards] = useState([])
  const projectRef = useRef(null)

  // Rows the board describes: every waiting and running row, then the newest finished ones.
  const described = useMemo(
    () => [...inbox.sections.needs, ...inbox.sections.working, ...inbox.sections.recent.slice(0, DETAIL_RECENT)],
    [inbox],
  )
  // Every view shows the agent's latest summary and failed runs, so details load on all of them.
  const details = useDetails(described)
  const board = useMemo(() => buildBoard(inbox, details, { agent, project }), [inbox, details, agent, project])
  const allRows = useMemo(() => [...board.columns.needs, ...board.columns.working, ...board.columns.done], [board])
  // The search box narrows every view by title, project, and the agent's latest summary.
  const searched = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (needle === '') return allRows
    return allRows.filter(row => [row.title, row.project, details[row.id]?.summary]
      .some(text => typeof text === 'string' && text.toLowerCase().includes(needle)))
  }, [allRows, details, query])
  const bucketCounts = useMemo(() => {
    const counts = { needs: 0, working: 0, unread: 0, read: 0 }
    for (const row of searched) counts[bucketOf(row)] += 1
    return counts
  }, [searched])
  const groups = useMemo(() => {
    const out = { needs: [], working: [], unread: [], read: [] }
    for (const row of searched) {
      const bucket = bucketOf(row)
      if (tab === 'all' || tab === bucket) out[bucket].push(row)
    }
    return out
  }, [searched, tab])
  const ordered = useMemo(() => BUCKETS.flatMap(id => groups[id]), [groups])
  const projectChips = useMemo(() => {
    const open = new Map()
    for (const row of allRows) if (bucketOf(row) !== 'read' && row.project !== undefined) open.set(row.project, (open.get(row.project) ?? 0) + 1)
    return board.projects
      .map(item => ({ ...item, open: open.get(item.id) ?? 0 }))
      .sort((a, b) => b.open - a.open || b.count - a.count)
  }, [allRows, board])
  // The board shows the same four buckets as the tiles, one column each.
  const boardColumns = groups
  const shownColumns = tab === 'all' ? BUCKETS : [tab]
  // An empty column keeps its heading but gives its width to the columns with cards.
  const columnTemplate = shownColumns
    .map(id => (shownColumns.length > 1 && (boardColumns[id].length === 0 || folds.board?.[id] === true) ? 'minmax(150px, 0.42fr)' : 'minmax(0, 1fr)'))
    .join(' ')
  const selected = useMemo(
    () => (selectedId === undefined ? undefined : allRows.find(row => row.id === selectedId)),
    [allRows, selectedId],
  )

  const workspaceState = useWorkspaces?.(state => state)
  const projects = useMemo(
    () => (workspaceState?.items ?? []).map(item => ({
      workspaceId: item.workspaceId,
      title: item.title ?? folderName(item.path) ?? item.workspaceId,
    })),
    [workspaceState],
  )

  useEffect(() => {
    if (toast === undefined) return undefined
    const timer = setTimeout(() => { setToast(undefined) }, 3_000)
    return () => { clearTimeout(timer) }
  }, [toast])

  const changeView = useCallback((next) => {
    setView(next)
    writePref(PREF_VIEW, next)
  }, [])

  const answer = useCallback(async (row, decision) => {
    const title = row.title ?? t('label.untitled')
    try {
      await row.pending.answer(decision)
      const approved = decision === 'allowed-once'
      setNotes(current => ({ ...current, [row.id]: approved ? t('detail.approved') : t('detail.rejected') }))
      setToast(t(approved ? 'toast.approved' : 'toast.rejected', { title }))
    } catch (cause) {
      setToast(t('toast.failed', { message: messageOf(cause) }))
    }
  }, [t])

  const sendFollowUp = useCallback(async (row, text) => {
    const title = row.title ?? t('label.untitled')
    try {
      await sendPrompt(row.id, text)
      setNotes(current => ({ ...current, [row.id]: t('detail.sent', { text: text.length > 60 ? `${text.slice(0, 59)}…` : text }) }))
      setToast(t('toast.sent', { title }))
      return true
    } catch (cause) {
      setToast(t('toast.sendFailed', { message: messageOf(cause) }))
      return false
    }
  }, [sendPrompt, t])

  const [busyId, setBusyId] = useState(undefined)
  const [notice, setNotice] = useState(undefined)
  const [collapsed, setCollapsed] = useState(() => ({ working: false, archived: true }))
  const [limits, setLimits] = useState(() => ({ recent: PAGE.recent, archived: PAGE.archived }))

  const open = useCallback((id) => { openSession(id) }, [openSession])

  const archive = useCallback((id) => {
    setBusyId(id)
    setNotice(undefined)
    Promise.resolve(archiveSession(id))
      .catch((cause) => { setNotice(t('notice.archiveFailed', { message: messageOf(cause) })) })
      .finally(() => { setBusyId(undefined) })
  }, [archiveSession, t])

  const unarchive = useCallback((id) => {
    setBusyId(id)
    setNotice(undefined)
    Promise.resolve(unarchiveSession(id))
      .catch((cause) => { setNotice(t('notice.unarchiveFailed', { message: messageOf(cause) })) })
      .finally(() => { setBusyId(undefined) })
  }, [unarchiveSession, t])

  // A click opens the conversation. Page keys while the Inbox is shown: 1–4 views,
  // J/K (or arrows) move the selection and show its detail panel, Enter opens,
  // E archives, Escape closes the detail panel.
  const keyState = useRef({})
  const foldRef = useRef(() => {})
  keyState.current = { ordered, selectedId, selected, view }
  useEffect(() => {
    const onKey = (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || isTyping(event)) return
      if (document.querySelector('[role="dialog"]') !== null) return
      const { ordered: rows, selectedId: current, selected: row } = keyState.current
      const key = event.key.toLowerCase()
      if (event.key === '/') {
        searchRef.current?.focus()
      } else if (key === 'p') {
        projectRef.current?.focus()
      } else if (key === 'c') {
        foldRef.current()
      } else if (key >= '1' && key <= '4') {
        changeView(VIEWS[Number(key) - 1])
      } else if (key === 'j' || key === 'k' || event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (rows.length === 0) return
        const index = rows.findIndex(item => item.id === current)
        const step = key === 'j' || event.key === 'ArrowDown' ? 1 : -1
        const next = rows[index === -1 ? 0 : Math.max(0, Math.min(rows.length - 1, index + step))]
        setSelectedId(next.id)
        requestAnimationFrame(() => {
          document.querySelector(`[data-si-item="${CSS.escape(next.id)}"]`)?.scrollIntoView({ block: 'nearest' })
        })
      } else if (event.key === 'Enter' && row !== undefined) {
        openSession(row.id)
      } else if (key === 'e' && row !== undefined && row.state !== 'working') {
        archive(row.id)
      } else if (event.key === 'Escape' && current !== undefined) {
        setSelectedId(undefined)
      } else {
        return
      }
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey) }
  }, [changeView, openSession, archive])

  const onKeyDown = useCallback((event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    const buttons = [...event.currentTarget.querySelectorAll('[data-si-row-open]')]
      .filter(button => button.disabled !== true)
    const index = buttons.indexOf(document.activeElement)
    if (index === -1) return
    event.preventDefault()
    const next = buttons[Math.max(0, Math.min(buttons.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))]
    next?.focus()
  }, [])

  // "Collapse all" works on the groups the current view shows; the table has none.
  const foldScope = view === 'list' ? 'list' : view === 'board' ? 'board' : view === 'projects' ? 'projects' : undefined
  const foldIds = foldScope === 'list' ? BUCKETS.filter(id => groups[id].length > 0)
    : foldScope === 'board' ? shownColumns
      : foldScope === 'projects' ? projectCards : undefined
  const allFolded = foldIds !== undefined && foldIds.length > 0 && foldIds.every(id => folds[foldScope]?.[id] === true)
  const foldAll = useCallback(() => {
    if (foldScope === undefined || foldIds === undefined) return
    setFolds(foldScope, foldIds, !allFolded)
  }, [foldScope, foldIds, allFolded, setFolds])
  foldRef.current = foldAll

  const total = inbox.sections.needs.length + inbox.sections.working.length
    + inbox.sections.recent.length + inbox.sections.archived.length
  // With nothing at all, the empty block below already says so; a second line in
  // the header would repeat it.
  const subtitle = total === 0
    ? undefined
    : inbox.sections.needs.length === 0
      ? <span className="siSubtitle">{t('subtitleCalm', { total })}</span>
      : (
        <span className="siSubtitle">
          {t('subtitleTotal', { total })}
          {' · '}
          <b className="siAttention">{t('subtitleAttention', { attention: inbox.sections.needs.length })}</b>
        </span>
      )

  const section = (id, label, rows, collapsible = false) => {
    const limit = limits[id]
    const shown = limit === undefined ? rows : rows.slice(0, limit)
    const hidden = rows.length - shown.length
    return (
      <section className="siSection" key={id} aria-label={label}>
        <SectionHead
          label={label}
          count={rows.length}
          collapsible={collapsible}
          collapsed={collapsed[id] === true}
          onToggle={() => { setCollapsed(current => ({ ...current, [id]: !current[id] })) }}
          t={t}
        />
        {(!collapsible || collapsed[id] !== true) && (
          <div className="siRows">
            {shown.map(row => (
              <InboxRow
                key={row.id}
                row={row}
                now={now}
                t={t}
                busy={busyId === row.id}
                onOpen={open}
                onArchive={archive}
                onUnarchive={unarchive}
              />
            ))}
            {hidden > 0 && (
              <button
                type="button"
                className="siMore"
                onClick={() => { setLimits(current => ({ ...current, [id]: (current[id] ?? 0) + PAGE_STEP })) }}
              >
                {t('action.showMore', { count: hidden })}
              </button>
            )}
          </div>
        )}
      </section>
    )
  }

  return (
    <div className="siPage">
      <div className="siScroll" onKeyDown={onKeyDown}>
        <div className="siContent" data-view={view}>
          <header className="siHeader">
            <h1 className="siTitle">{t('title')}</h1>
            {subtitle}
            <span className="siHeaderSpacer" />
            <button type="button" className="siQuickOpen" onClick={() => { requestQuickSwitch() }}>
              <SwitchIcon />
              {t('quick.title')}
            </button>
            <button type="button" className="siPrimary" onClick={() => { setTaskOpen(true) }}>+ {t('task.new')}</button>
          </header>
          {notice !== undefined && <div className="siNotice" role="status">{notice}</div>}
          <StatusTiles counts={bucketCounts} active={tab} onPick={(next) => { setTab(next); setSelectedId(undefined) }} t={t} />
          <div className="siBar">
            <ProjectChips projects={projectChips} active={project} onPick={(next) => { setProject(next); setSelectedId(undefined) }} query={projectQuery} onQuery={setProjectQuery} inputRef={projectRef} t={t} />
            {board.agents.length > 1 && (
              <select
                className="siSelect"
                aria-label={t('agent.filter')}
                value={agent ?? ''}
                onChange={(event) => { setAgent(event.target.value === '' ? undefined : event.target.value) }}
              >
                <option value="">{t('agent.all')}</option>
                {board.agents.map(item => <option key={item.id} value={item.id}>{`${agentLabel(item.id, t)} (${item.count})`}</option>)}
              </select>
            )}
            <span className="siBarSpacer" />
            <label className="siSearch">
              <SourcesIcon />
              <input
                ref={searchRef}
                type="search"
                value={query}
                placeholder={t('search.placeholder')}
                aria-label={t('search.placeholder')}
                onChange={(event) => { setQuery(event.target.value) }}
                onKeyDown={(event) => { if (event.key === 'Escape') { setQuery(''); event.currentTarget.blur() } }}
              />
              <span className="siKbd" aria-hidden="true">/</span>
            </label>
            {foldIds !== undefined && (
              <button type="button" className="siFoldAll" onClick={foldAll} title={`${t(allFolded ? 'fold.expandAll' : 'fold.collapseAll')} (C)`}>
                <Chevron folded={allFolded} />
                <span>{t(allFolded ? 'fold.expandAll' : 'fold.collapseAll')}</span>
              </button>
            )}
            <div className="siSegment" role="group" aria-label={t('view.keys')}>
              {VIEWS.map((id, index) => (
                <button type="button" key={id} aria-pressed={view === id} title={`${t(`view.${id}`)} (${index + 1})`} onClick={() => { changeView(id) }}>
                  {t(`view.${id}`)}
                  <span className="siKey">{index + 1}</span>
                </button>
              ))}
            </div>
          </div>
          {inbox.empty
            ? (
              <div className="siEmptyPage">
                <span className="siEmptyGlyph" aria-hidden="true"><InboxIcon size={36} /></span>
                <span>{t('empty.all')}</span>
              </div>
            )
            : (
              <div className="siWorkbench">
                <div className="siViewBody" data-view={view}>
                  {view === 'board' && (
                    <div className="siBoard" data-single={tab === 'all' ? 'false' : 'true'} style={{ '--si-columns': columnTemplate }}>
                      {shownColumns.map(id => (
                        <BoardColumn
                          key={id}
                          id={id}
                          rows={boardColumns[id]}
                          details={details}
                          now={now}
                          t={t}
                          selectedId={selectedId}
                          onSelect={open}
                          limit={id === 'read' ? doneLimit : undefined}
                          onMore={() => { setDoneLimit(current => current + PAGE_STEP) }}
                          showAgent={board.agents.length > 1}
                          folded={folds.board?.[id] === true}
                          onFold={() => { toggleFold('board', id) }}
                        />
                      ))}
                    </div>
                  )}
                  {view === 'list' && (
                    <ListView
                      groups={groups}
                      details={details}
                      now={now}
                      t={t}
                      selectedId={selectedId}
                      busyId={busyId}
                      onSelect={open}
                      onOpen={open}
                      onArchive={archive}
                      readLimit={readLimit}
                      onMoreRead={() => { setReadLimit(current => current + PAGE_STEP) }}
                      folds={folds.list}
                      onFold={(id) => { toggleFold('list', id) }}
                    />
                  )}
                  {view === 'projects' && (
                    <ProjectsView
                      rows={ordered}
                      now={now}
                      t={t}
                      selectedId={selectedId}
                      onSelect={open}
                      onOpen={open}
                      folds={folds.projects}
                      onFold={(id) => { toggleFold('projects', id) }}
                      onCards={setProjectCards}
                    />
                  )}
                  {view === 'table' && (
                    <TableView
                      rows={ordered.slice(0, groups.needs.length + groups.working.length + groups.unread.length + readLimit)}
                      details={details}
                      now={now}
                      t={t}
                      selectedId={selectedId}
                      onSelect={open}
                      onOpen={open}
                      showAgent={board.agents.length > 1}
                    />
                  )}
                  {view === 'table' && groups.read.length > readLimit && (
                    <button type="button" className="siMore" onClick={() => { setReadLimit(current => current + PAGE_STEP) }}>
                      {t('action.showMore', { count: groups.read.length - readLimit })}
                    </button>
                  )}
                  {view === 'list' && tab === 'all' && project === undefined && inbox.sections.archived.length > 0
                    && section('archived', t('section.archived'), inbox.sections.archived, true)}
                  <div className="siKeysHint">{t('view.keys')}</div>
                </div>
                {selected !== undefined && (
                  <DetailPanel
                    row={selected}
                    detail={details[selected.id]}
                    note={notes[selected.id]}
                    now={now}
                    t={t}
                    onClose={() => { setSelectedId(undefined) }}
                    onOpen={open}
                    onAnswer={answer}
                    onSend={typeof sendPrompt === 'function' ? sendFollowUp : undefined}
                  />
                )}
              </div>
            )}
        </div>
      </div>
      {toast !== undefined && <div className="siToast" role="status">{toast}</div>}
      {taskOpen && (
        <NewTaskDialog
          open={taskOpen}
          onClose={() => { setTaskOpen(false) }}
          projects={projects}
          listAgents={listAgents}
          onStart={startTask}
          t={t}
        />
      )}
    </div>
  )
}

/**
 * Publish the stylesheet once per page load.
 * @param {Document} document - target document, injected for tests.
 * @returns {() => void} disposer removing the element this call owns.
 */
function installStyles(document) {
  const existing = document.getElementById(STYLE_ID)
  const element = existing ?? document.createElement('style')
  element.id = STYLE_ID
  element.textContent = INBOX_CSS
  if (existing === null) document.head.appendChild(element)
  return () => {
    if (element.isConnected) element.remove()
  }
}

/**
 * Register the Inbox page, the sidebar occupant that shadows the Workspace
 * browser while the Inbox view is on, and the foot control that swaps them.
 * @param {object} ctx - Cordis client context carrying the injected services.
 */
export function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, dictionaries), 'session-inbox: dictionaries')
  const t = ctx.locale.bind(NS)

  ctx.effect(() => {
    if (typeof document === 'undefined') return () => {}
    return installStyles(document)
  }, 'session-inbox: stylesheet')

  // The Session namespace of the remote API is its own service; it arrives
  // after this plugin applies and may leave during reconnects.
  const remote = { session: undefined, agentPresets: undefined }
  for (const key of ['session', 'agentPresets']) {
    ctx.inject([`remote.${key}`], (scope) => {
      remote[key] = scope.remote[key]
      scope.effect(() => () => { remote[key] = undefined }, `session-inbox: ${key} remote`)
    })
  }

  const actions = () => ({
    openSession: sessionId => { ctx.uiWorkspace.openSession(sessionId) },
    archiveSession: sessionId => ctx.uiWorkspace.archiveSession(sessionId),
    unarchiveSession: sessionId => ctx.uiWorkspace.unarchiveSession(sessionId),
    // A new task is a new conversation in the chosen project with its prompt
    // already in the composer: DSH has no client call that sends in the background.
    startTask: (workspaceId, prompt, agentPreset) => {
      ctx.uiWorkspace.startSession(workspaceId, {
        prompt,
        clearPreviousDraft: true,
        ...(agentPreset === undefined ? {} : { agentPreset }),
      })
    },
    // A follow-up goes into the existing Session as a queued turn, the same
    // remote call the composer makes, so the conversation never has to open.
    sendPrompt: async (sessionId, text) => {
      if (remote.session === undefined) throw new Error('the session service is not connected yet')
      const result = await remote.session.prompt({
        requestId: globalThis.crypto.randomUUID(),
        sessionId,
        mode: 'queue',
        content: [{ type: 'text', text }],
        clientTimeZone: new Intl.DateTimeFormat().resolvedOptions().timeZone,
      })
      if (result?.ok !== true) throw new Error(result?.error?.message ?? 'the prompt was refused')
    },
    listAgents: async () => {
      const presets = remote.agentPresets
      if (presets === undefined) return []
      const result = await presets.list()
      if (!result?.ok) return []
      return (result.value?.presets ?? [])
        .map(row => ({ id: row.id ?? row.name, label: row.title ?? row.label ?? row.name ?? row.id }))
        .filter(row => typeof row.id === 'string' && row.id !== '')
    },
  })

  // Panel entries and their page are declared by other packages whose apply
  // order is not ordered against this one, so each registration waits for its
  // slot declaration instead of assuming it.
  ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main',
    key: PANEL_ID,
    locale: NS,
    inject: actions,
  }, InboxPage))

  ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
    name: 'sidebar.footer.action',
    id: 'session-inbox-switch',
    // Beside Settings, where the drawer is already under the thumb.
    order: 5,
    locale: NS,
    inject: actions,
  }, QuickSwitchFooter))

  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist',
    id: PANEL_ID,
    // Beside the shipped entries: Plugins is 0 and Tasks is 10.
    order: 5,
    locale: NS,
    label: () => t('panel'),
  }, InboxIcon))

  // ⌘I (⌘⌥I on the web, where ⌘I belongs to the browser) opens the full Inbox page;
  // pressed again on the page it returns to the Conversation.
  ctx.inject(['layout', 'shortcuts'], (scope) => {
    scope.effect(() => scope.shortcuts.register({
      id: 'session-inbox.open',
      label: () => t('panel'),
      aliases: ['inbox', 'open inbox', 'hộp thư'],
      defaults: {
        'desktop:macos': { code: 'KeyI', modifiers: ['primary'] },
        'desktop:windows': { code: 'KeyI', modifiers: ['primary'] },
        'desktop:linux': { code: 'KeyI', modifiers: ['primary'] },
        'web:macos': { code: 'KeyI', modifiers: ['primary', 'alt'] },
        'web:windows': { code: 'KeyI', modifiers: ['primary', 'alt'] },
      },
      regions: ['page', 'editable'],
      modals: [],
      resolve: () => ({
        status: 'handled',
        run: () => {
          const active = scope.layout.panelInfo.getSnapshot().activePanelId === PANEL_ID
          scope.layout.selectPanel(active ? null : PANEL_ID)
        },
      }),
    }), 'session-inbox: open shortcut')
  })

}
