import { test } from 'node:test'
import assert from 'node:assert/strict'
import { STEP_LIMIT, SUGGESTION_LIMIT, clip, foldDetails, isSourceTool, plain, excerpt, suggestNext } from '../src/inbox/details.js'
import { MAX_IDS, collectDetails, parseRequest } from '../src/host.js'

const text = value => [{ type: 'text', text: value }]
const user = (time, value) => ({ type: 'user/message', time, data: { content: text(value) } })
const reply = (time, value) => ({ type: 'assistant/message', time, data: { message: { content: text(value) } } })
const call = (time, name, args) => ({ type: 'tool/call', time, data: { name, arguments: JSON.stringify(args) } })
const end = (time, reason) => ({ type: 'turn/end', time, data: { reason } })

test('clip collapses whitespace and ends an over-long text with an ellipsis', () => {
  assert.equal(clip('  a \n  b  ', 20), 'a b')
  assert.equal(clip('abcdefghij', 5), 'abcd…')
})

test('read-style tools count as sources, changing tools do not', () => {
  for (const name of ['read', 'fs_read', 'web.search', 'grep', 'web_fetch']) assert.equal(isSourceTool(name), true, name)
  for (const name of ['bash', 'write', 'edit', 'todo_write']) assert.equal(isSourceTool(name), false, name)
})

test('the fold counts calls and sources and describes the latest reply', () => {
  const details = foldDetails([
    user(1, 'Split the users table'),
    call(2, 'read', { path: '/db/schema.sql' }),
    call(3, 'bash', { command: 'psql -f 0042.sql' }),
    reply(4, 'Dry run passed with no errors.'),
  ], { agentPreset: 'builder' })

  assert.equal(details.tools, 2)
  assert.equal(details.sources, 1)
  assert.equal(details.summary, 'Dry run passed with no errors.')
  assert.equal(details.prompt, 'Split the users table')
  assert.equal(details.preset, 'builder')
  assert.equal(details.lastTime, 4)
  assert.equal(details.failed, false)
  assert.deepEqual(details.steps.map(step => step.label), [
    'Split the users table',
    'read /db/schema.sql',
    'bash psql -f 0042.sql',
    'Dry run passed with no errors.',
  ])
})

test('a Session with no reply yet describes itself by its prompt, and without a preset', () => {
  const details = foldDetails([user(1, 'Audit dependencies')], undefined)
  assert.equal(details.summary, 'Audit dependencies')
  assert.equal(details.preset, undefined)
})

test('only the last steps are kept', () => {
  const events = Array.from({ length: 12 }, (_, index) => call(index + 1, 'read', { path: `/f${index}` }))
  const details = foldDetails(events, undefined)
  assert.equal(details.tools, 12)
  assert.equal(details.steps.length, STEP_LIMIT)
  assert.equal(details.steps.at(-1).label, 'read /f11')
})

test('a failed turn marks the Session until the next turn starts', () => {
  const failedEnd = end(5, { kind: 'error', error: { message: 'rate limit hit', code: 'RATE' } })
  const failed = foldDetails([{ type: 'turn/start', time: 1, data: { turn: 1 } }, user(2, 'go'), failedEnd], undefined)
  assert.equal(failed.failed, true)
  assert.equal(failed.failure, 'rate limit hit')
  assert.equal(failed.steps.at(-1).kind, 'error')

  const recovered = foldDetails([failedEnd, { type: 'turn/start', time: 6, data: { turn: 2 } }, end(7, { kind: 'completed' })], undefined)
  assert.equal(recovered.failed, false)

  const aborted = foldDetails([end(3, { kind: 'aborted', reason: 'user' })], undefined)
  assert.equal(aborted.failed, false)
})

test('arguments that are not JSON leave the tool name alone', () => {
  const details = foldDetails([{ type: 'tool/call', time: 1, data: { name: 'bash', arguments: '{oops' } }], undefined)
  assert.equal(details.steps[0].label, 'bash')
})

test('parseRequest keeps distinct ids in order, pairs versions, and caps the count', () => {
  const url = new URL('http://x/api?id=a&v=1&id=b&v=2&id=a&v=9&id=&v=3')
  assert.deepEqual(parseRequest(url), [{ id: 'a', version: '1' }, { id: 'b', version: '2' }])

  const many = new URL(`http://x/api?${Array.from({ length: MAX_IDS + 20 }, (_, index) => `id=s${index}&v=1`).join('&')}`)
  assert.equal(parseRequest(many).length, MAX_IDS)
})

test('collectDetails reuses a fold while the version matches and re-reads once it moves', async () => {
  const cache = new Map()
  const reads = []
  const read = async (id) => {
    reads.push(id)
    return { events: [user(1, `prompt ${id}`)], session: {} }
  }

  const first = await collectDetails([{ id: 'a', version: '1' }, { id: 'b', version: '1' }], cache, read)
  assert.deepEqual(Object.keys(first).sort(), ['a', 'b'])
  assert.equal(reads.length, 2)

  await collectDetails([{ id: 'a', version: '1' }], cache, read)
  assert.equal(reads.length, 2, 'same version: served from cache')

  await collectDetails([{ id: 'a', version: '2' }], cache, read)
  assert.equal(reads.length, 3, 'moved version: read again')

  await collectDetails([{ id: 'a', version: '' }], cache, read)
  assert.equal(reads.length, 4, 'an unknown version never trusts the cache')
})

test('a Session that cannot be read is left out instead of failing the request', async () => {
  const read = async (id) => {
    if (id === 'bad') throw new Error('mid-write')
    return { events: [user(1, 'ok')], session: {} }
  }
  const items = await collectDetails([{ id: 'good', version: '1' }, { id: 'bad', version: '1' }], new Map(), read)
  assert.deepEqual(Object.keys(items), ['good'])
})

test('markdown marks and fenced code do not reach a card description', () => {
  assert.equal(plain('## Done\n**Fixed** the `login` bug\n```js\nconst x = 1\n```\nSee [docs](http://x)'), 'Done\nFixed the login bug\n \nSee docs')
  const details = foldDetails([reply(1, '## Heading\nQuét xong. Có **sự cố mới** cần xử lý.')], undefined)
  assert.equal(details.summary, 'Heading Quét xong. Có sự cố mới cần xử lý.')
})

test('a harness clock message is not taken for what the user asked', () => {
  const details = foldDetails([
    user(1, 'Check the invoices'),
    user(2, 'Time sampled while preparing turn 4, step 1: 2026-11-14T10:00:00Z'),
  ], undefined)
  assert.equal(details.prompt, 'Check the invoices')
  assert.deepEqual(details.steps.map(step => step.label), ['Check the invoices'])
})

test('the panel text keeps a paragraph while the card summary stays two lines long', () => {
  const long = 'word '.repeat(150)
  const details = foldDetails([user(1, 'go'), reply(2, long)], undefined)
  assert.ok(details.summary.length <= 160)
  assert.ok(details.text.length > 300 && details.text.length <= 480)
  assert.equal(foldDetails([user(1, 'Only a prompt')], undefined).text, 'Only a prompt')
})

test('the fold keeps the last reply as Markdown and the last request', () => {
  const markdown = '## Done\n\nFixed the **token** refresh.\n\n| a | b |\n|---|---|\n| 1 | 2 |'
  const details = foldDetails([user(1, 'Fix the login bug'), reply(2, markdown)], undefined)
  assert.equal(details.request, 'Fix the login bug')
  assert.equal(details.reply, markdown)
})

test('a Session with no reply has no result and no suggestions', () => {
  const details = foldDetails([user(1, 'Audit dependencies')], undefined)
  assert.equal(details.reply, '')
  assert.deepEqual(details.suggestions, [])
})

test('suggestions quote the closing question and the items under a next-steps label', () => {
  const raw = [
    'Migrated the table.',
    '',
    '**Tiếp theo:**',
    '- Viết test cho `accounts`',
    '',
    '2. Cập nhật README',
    'Ghi chú cuối.',
    '',
    'Anh có muốn em commit luôn không?',
  ].join('\n')
  assert.deepEqual(suggestNext(raw), [
    { kind: 'question', text: 'Anh có muốn em commit luôn không?' },
    { kind: 'next', text: 'Viết test cho accounts' },
    { kind: 'next', text: 'Cập nhật README' },
  ])
})

test('suggestions ignore lists without a next-steps label, code, and stop at the limit', () => {
  assert.deepEqual(suggestNext('Changed:\n- a.ts\n- b.ts\n```\nnext steps?\n```'), [])
  const many = ['Next steps', ...Array.from({ length: 6 }, (_, index) => `- step ${index}`)].join('\n')
  assert.equal(suggestNext(many).length, SUGGESTION_LIMIT)
})

test('excerpt cuts on a paragraph break and closes a fence the cut left open', () => {
  assert.equal(excerpt('short', 10), 'short')
  assert.equal(excerpt(`${'a'.repeat(70)}\n\n${'b'.repeat(60)}`, 100), `${'a'.repeat(70)}\n\n…`)
  const fenced = excerpt(`intro\n\n\`\`\`js\n${'x'.repeat(200)}`, 60)
  assert.match(fenced, /^intro\n\n```js\nx+\n```\n\n…$/)
})

test('a closing line that waits on approval counts as a question even without a question mark', () => {
  assert.deepEqual(suggestNext('Sent it.\n\nCòn treo một việc chờ anh quyết: chuyển worker sang tài khoản Diginno.'), [
    { kind: 'question', text: 'Còn treo một việc chờ anh quyết: chuyển worker sang tài khoản Diginno.' },
  ])
  assert.deepEqual(suggestNext('Sent it.\n\nAll four messages arrived.'), [])
})

test('harness reminders never show as what the user asked', async () => {
  const { stripHarnessBlocks } = await import('../src/inbox/details.js')
  assert.equal(stripHarnessBlocks('<system-reminder>Time sampled at 10:00</system-reminder>\nRun the tests'), 'Run the tests')
  assert.equal(stripHarnessBlocks('Fix it <system-reminder>unclosed context'), 'Fix it')
  assert.equal(stripHarnessBlocks('<system-reminder>only context</system-reminder>'), '')
  assert.equal(stripHarnessBlocks('[Sent by the agent in dsh session s1 through prompt_session, not typed by the user.] [captain erp] Duyệt: dọn ổ'), 'Duyệt: dọn ổ')
})

test('the fold reports the model of the latest request', () => {
  const context = (time, model) => ({ type: 'request/context', time, data: { provider: 'p', model } })
  assert.equal(foldDetails([user(1, 'hi')]).model, undefined)
  assert.equal(foldDetails([context(1, 'opus'), user(2, 'hi'), context(3, 'diginno/glm-5.4')]).model, 'diginno/glm-5.4')
})
