/**
 * Pure fold from one Session log to the facts a board card and its detail panel
 * show: what the agent is doing, how much it read and called, its last steps,
 * and whether the latest turn failed. The Host face runs it per Session; tests
 * run it on literal events. Nothing here touches Node or the browser.
 */

/** Steps kept for the "What it did" timeline. */
export const STEP_LIMIT = 5

/** Preview budgets, sized to a two-line card description and one timeline row. */
const SUMMARY_CHARS = 160
/** Budget for the detail panel, which has room for a paragraph. */
const TEXT_CHARS = 480
const STEP_CHARS = 72
const ARGUMENT_CHARS = 48
/** Budget for the Markdown last reply ("Result") and the last request shown above it. */
const REPLY_CHARS = 4000
const REQUEST_CHARS = 280
/** Budget for one suggested follow-up prompt. */
const SUGGESTION_CHARS = 160
/** Most follow-ups taken from one reply. */
export const SUGGESTION_LIMIT = 3

/** Tool names that read information rather than change it; they count as "sources". */
const SOURCE_TOOL = /(^|[_.\-:/])(read|grep|glob|search|fetch|find|ls|list|view|cat|web)([_.\-:/]|$)/i

/** Argument keys worth quoting beside a tool name, most telling first. */
const ARGUMENT_KEYS = ['path', 'file_path', 'filePath', 'file', 'command', 'cmd', 'query', 'pattern', 'url', 'prompt', 'description']

/**
 * Collapse whitespace and cap at `limit` with a trailing ellipsis.
 * @param {string} text - raw text.
 * @param {number} limit - maximum characters, ellipsis included.
 * @returns {string} one-line preview.
 */
export function clip(text, limit) {
  const flat = String(text).replace(/\s+/g, ' ').trim()
  return flat.length > limit ? `${flat.slice(0, limit - 1).trimEnd()}…` : flat
}

/** Messages the harness injects as user turns; they say nothing about what the user asked. */
const HARNESS_NOISE = /^\s*Time sampled while preparing turn/i

/**
 * Remove markdown that reads as noise in a one-line preview: code fences,
 * heading marks, emphasis stars, backticks, and link targets.
 * @param {string} text - raw message text.
 * @returns {string} the same words without the markup.
 */
export function plain(text) {
  return String(text)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s*/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/[*`~]+/g, '')
}

/**
 * Cap a Markdown reply for the detail panel without breaking its structure:
 * the cut lands on the last paragraph break before the limit when one is near,
 * and a code fence left open by the cut is closed.
 * @param {string} text - raw Markdown reply.
 * @param {number} limit - maximum characters before the ellipsis line.
 * @returns {string} Markdown that renders on its own.
 */
export function excerpt(text, limit) {
  const source = String(text).trim()
  if (source.length <= limit) return source
  let cut = source.slice(0, limit)
  const paragraph = cut.lastIndexOf('\n\n')
  if (paragraph > limit * 0.6) cut = cut.slice(0, paragraph)
  const fences = (cut.match(/^\s*```/gm) ?? []).length
  return `${cut.trimEnd()}${fences % 2 === 1 ? '\n```' : ''}\n\n…`
}

/** A label line that introduces the agent's proposed next steps. */
const NEXT_HEADING = /(ti[eế]p theo|b[uư][oớ]c ti[eế]p|vi[eệ]c c[oò]n l[aạ]i|c[aầ]n (anh |b[aạ]n )?(quy[eế]t|ch[oố]t)|[dđ][eề] xu[aấ]t|g[oợ]i [yý]|next steps?|follow[- ]?ups?|suggest|recommend|remaining|to ?do)/i
/** A closing sentence that waits on the user's go-ahead without a question mark. */
const DECISION = /(duy[eệ]t|ch[oờ] (anh|b[aạ]n|ch[iị])|c[aầ]n (anh|b[aạ]n|ch[iị])|anh (ch[oố]t|quy[eế]t|cho ph[eé]p)|c[oó] mu[oố]n|want me to|should i|shall i|let me know|your call|approve)/i

/** A bullet or numbered list item. */
const LIST_ITEM = /^\s*(?:[-*•+]|\d+[.)])\s+(.+)$/

/**
 * Strip markdown from one suggestion line and cap it.
 * @param {string} line - raw list item or sentence.
 * @returns {string} plain one-line prompt text.
 */
function cleanSuggestion(line) {
  return clip(plain(line).replace(/^\[[ x]\]\s*/i, ''), SUGGESTION_CHARS)
}

/**
 * Read follow-up prompts out of the agent's last reply: the items listed
 * under a "next steps" style label, and the closing line when it asks a
 * question or waits on the user's go-ahead. Nothing is generated; every suggestion quotes the reply.
 * @param {string} raw - the last assistant reply, markdown included.
 * @returns {{kind: 'next' | 'question', text: string}[]} at most {@link SUGGESTION_LIMIT} suggestions.
 */
export function suggestNext(raw) {
  const source = String(raw).replace(/```[\s\S]*?```/g, '')
  const lines = source.split('\n')
  const found = []
  const seen = new Set()
  const add = (kind, text) => {
    const key = text.toLowerCase()
    if (text === '' || seen.has(key) || found.length >= SUGGESTION_LIMIT) return
    seen.add(key)
    found.push({ kind, text })
  }

  let question = ''
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = plain(lines[index]).trim()
    if (line === '') continue
    if (/[?？]$/.test(line) || DECISION.test(line)) question = cleanSuggestion(line.replace(LIST_ITEM, '$1'))
    break
  }
  if (question !== '') add('question', question)

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    if (LIST_ITEM.test(line) || !NEXT_HEADING.test(line) || plain(line).trim().length > 80) continue
    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
      const next = lines[cursor]
      if (next.trim() === '') {
        if (cursor + 1 < lines.length && LIST_ITEM.test(lines[cursor + 1])) continue
        break
      }
      const item = LIST_ITEM.exec(next)
      if (item === null) break
      add('next', cleanSuggestion(item[1]))
    }
  }
  return found
}

/**
 * Remove harness-injected blocks (time samples, reminders) that ride along with a
 * user message; they are context for the model, not what the user asked.
 * @param {string} text - raw user message text.
 * @returns {string} the text the user wrote.
 */
export function stripHarnessBlocks(text) {
  return text
    .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '')
    .replace(/<system-reminder>[\s\S]*$/, '')
    .replace(/^\s*\[Sent by the agent[^\]]*\]\s*(\[[^\]\n]{1,40}\]\s*)?/, '')
    .trim()
}

/**
 * Join the text blocks of a message content array.
 * @param {unknown} content - `content` of a user or assistant message.
 * @returns {string} joined text, empty when the message carries none.
 */
function textOf(content) {
  if (!Array.isArray(content)) return ''
  return content
    .filter(block => block?.type === 'text' && typeof block.text === 'string')
    .map(block => block.text)
    .join('\n\n')
}

/**
 * Short quotation of the most telling argument of a tool call.
 * @param {string} raw - the logged JSON arguments string.
 * @returns {string} the quoted value, or an empty string.
 */
function argumentGist(raw) {
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    return ''
  }
  if (parsed === null || typeof parsed !== 'object') return ''
  for (const key of ARGUMENT_KEYS) {
    const value = parsed[key]
    if (typeof value === 'string' && value.trim() !== '') return clip(value, ARGUMENT_CHARS)
  }
  return ''
}

/**
 * Whether a tool name reads information.
 * @param {string} toolName - logged tool name.
 * @returns {boolean} true for read-style tools.
 */
export function isSourceTool(toolName) {
  return SOURCE_TOOL.test(toolName)
}

/**
 * Fold one Session log.
 * @param {readonly object[]} events - raw Session events in log order.
 * @param {{agentPreset?: string} | undefined} header - the Session header, when known.
 * @returns {{
 *   summary: string, text: string, prompt: string, request: string, reply: string,
 *   suggestions: {kind: 'next' | 'question', text: string}[], tools: number, sources: number,
 *   steps: {time: number, kind: string, label: string}[],
 *   failed: boolean, failure: string, preset: string | undefined, model: string | undefined, lastTime: number,
 * }} board facts.
 */
export function foldDetails(events, header) {
  let prompt = ''
  let reply = ''
  let replyText = ''
  let promptText = ''
  let rawReply = ''
  let tools = 0
  let sources = 0
  let failed = false
  let failure = ''
  let lastTime = 0
  let model = ''
  const steps = []

  const pushStep = (step) => {
    steps.push(step)
    if (steps.length > STEP_LIMIT) steps.shift()
  }

  for (const event of events) {
    const time = typeof event.time === 'number' ? event.time : 0
    if (time > lastTime) lastTime = time
    switch (event.type) {
      case 'turn/start':
        // A new turn supersedes the failure of the previous one.
        failed = false
        failure = ''
        break
      case 'user/message': {
        const text = plain(stripHarnessBlocks(textOf(event.data?.content)))
        if (text.trim() === '' || HARNESS_NOISE.test(text)) break
        prompt = clip(text, SUMMARY_CHARS)
        promptText = clip(text, TEXT_CHARS)
        pushStep({ time, kind: 'user', label: clip(text, STEP_CHARS) })
        break
      }
      case 'assistant/message': {
        const raw = textOf(event.data?.message?.content)
        const text = plain(raw)
        if (text.trim() === '') break
        rawReply = raw
        reply = clip(text, SUMMARY_CHARS)
        replyText = clip(text, TEXT_CHARS)
        pushStep({ time, kind: 'reply', label: clip(text, STEP_CHARS) })
        break
      }
      case 'tool/call': {
        const name = typeof event.data?.name === 'string' ? event.data.name : 'tool'
        tools += 1
        if (isSourceTool(name)) sources += 1
        const gist = argumentGist(event.data?.arguments)
        pushStep({ time, kind: 'tool', label: gist === '' ? name : `${name} ${gist}` })
        break
      }
      case 'request/context':
        // The model of the latest request; a Session can switch models between turns.
        if (typeof event.data?.model === 'string' && event.data.model !== '') model = event.data.model
        break
      case 'turn/end': {
        const reason = event.data?.reason
        if (reason?.kind === 'error') {
          failed = true
          failure = clip(reason.error?.message ?? '', STEP_CHARS)
          pushStep({ time, kind: 'error', label: failure === '' ? 'error' : failure })
        }
        break
      }
      default:
        break
    }
  }

  return {
    summary: reply !== '' ? reply : prompt,
    text: replyText !== '' ? replyText : promptText,
    prompt,
    request: promptText === '' ? '' : clip(promptText, REQUEST_CHARS),
    reply: rawReply === '' ? '' : excerpt(rawReply, REPLY_CHARS),
    suggestions: rawReply === '' ? [] : suggestNext(rawReply),
    tools,
    sources,
    steps,
    failed,
    failure,
    preset: typeof header?.agentPreset === 'string' ? header.agentPreset : undefined,
    model: model === '' ? undefined : model,
    lastTime,
  }
}
