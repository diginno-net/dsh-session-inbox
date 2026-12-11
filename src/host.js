/**
 * Host face of dsh-session-inbox.
 *
 * The page projection (which Session needs you, runs, or finished) is built in
 * the browser from the standard Session hooks. The board cards and the detail
 * panel need more than those hooks carry — what the agent is doing, how much it
 * read and called, its last steps, whether the last turn failed, which agent
 * preset it runs — so this face serves one read-only route over the Session
 * logs: `GET /api/session-inbox.details?id=<id>&v=<version>[&id=…&v=…]`.
 *
 * `v` is the version the browser last saw (the Session's `updatedAt`). A cached
 * fold is reused while the version matches, so an idle board costs no log reads.
 * The route sits inside Connection's authentication fence (owner Peers only).
 */
import { foldDetails } from './inbox/details.js'

/** Plugin name registered in the profile composition. */
export const name = 'session-inbox'

/** The details route needs Connection; Session reads attach when their service exists. */
export const inject = ['connection']

/** Route path, shared with the browser face. */
export const DETAILS_PATH = '/api/session-inbox.details'

/** Most Sessions one request may ask about. */
export const MAX_IDS = 60

/** Folds kept between requests; the oldest entry leaves first. */
const CACHE_LIMIT = 300

/** Log reads in flight at once, so one board refresh cannot flood persistence. */
const CONCURRENCY = 4

/**
 * Read the `id`/`v` pairs of a request URL.
 * @param {URL} url - request URL.
 * @returns {{id: string, version: string}[]} at most {@link MAX_IDS} distinct pairs.
 */
export function parseRequest(url) {
  const ids = url.searchParams.getAll('id')
  const versions = url.searchParams.getAll('v')
  const seen = new Set()
  const pairs = []
  for (let index = 0; index < ids.length && pairs.length < MAX_IDS; index += 1) {
    const id = ids[index]
    if (id === '' || seen.has(id)) continue
    seen.add(id)
    pairs.push({ id, version: versions[index] ?? '' })
  }
  return pairs
}

/**
 * Fold the requested Sessions, reusing cached folds whose version still matches.
 * @param {{id: string, version: string}[]} pairs - requested Sessions.
 * @param {Map<string, {version: string, details: object}>} cache - fold cache, mutated.
 * @param {(id: string) => Promise<{events: object[], session?: object}>} read - Session log reader.
 * @returns {Promise<Record<string, object>>} details by Session id; a Session that cannot be read is omitted.
 */
export async function collectDetails(pairs, cache, read) {
  const items = {}
  const pending = []
  for (const { id, version } of pairs) {
    const hit = cache.get(id)
    if (hit !== undefined && hit.version === version && version !== '') items[id] = hit.details
    else pending.push({ id, version })
  }

  let next = 0
  const worker = async () => {
    while (next < pending.length) {
      const { id, version } = pending[next]
      next += 1
      try {
        const snapshot = await read(id)
        const details = foldDetails(snapshot.events, snapshot.session)
        items[id] = details
        cache.delete(id)
        cache.set(id, { version, details })
        if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value)
      } catch {
        // A Session mid-write or failing replay keeps no entry; the next request retries it.
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, pending.length) }, worker))
  return items
}

/**
 * Mount the details route.
 * @param {object} ctx - Cordis context of this plugin fiber.
 */
export function apply(ctx) {
  const logger = ctx.logger('session-inbox')
  const cache = new Map()
  const state = { read: undefined }

  ctx.connection.fetch.register({
    path: DETAILS_PATH,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: async (request) => {
      const headers = { 'cache-control': 'no-store' }
      if (state.read === undefined) return Response.json({ items: {}, ready: false }, { headers })
      const pairs = parseRequest(new URL(request.url))
      const items = await collectDetails(pairs, cache, state.read)
      return Response.json({ items, ready: true }, { headers })
    },
  })

  ctx.inject(['sessionQuery'], (readCtx) => {
    state.read = id => readCtx.sessionQuery.readSession(id)
    readCtx.effect(() => () => { state.read = undefined })
  })

  logger.info('session-inbox host face ready')
}
