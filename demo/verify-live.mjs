/**
 * Check the Inbox in the RUNNING DeepSeek Harness Web GUI.
 *
 * Reads a Desktop handoff descriptor named by `DSH_DESCRIPTOR` (JSON with the
 * local `origin` and the process's `authenticatedUrl`), opens that origin in Chrome, clicks the Inbox
 * entry, and reports the sections and row counts it finds. Nothing is written
 * to the app; the screenshot lands in docs/.
 *
 *   DSH_DESCRIPTOR=/path/to/desktop.json PLAYWRIGHT_CORE=/path/to/playwright-core/index.mjs node demo/verify-live.mjs
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const { chromium } = await import(process.env.PLAYWRIGHT_CORE ?? 'playwright-core')
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const descriptorPath = process.env.DSH_DESCRIPTOR
if (descriptorPath === undefined) throw new Error('set DSH_DESCRIPTOR to the Desktop handoff descriptor JSON')

const descriptor = JSON.parse(readFileSync(descriptorPath, 'utf8'))
const token = new URL(descriptor.authenticatedUrl).searchParams.get('token')
const url = `${descriptor.origin}/?token=${token}`

const browser = await chromium.launch({ channel: 'chrome' })
const page = await (await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
})).newPage()

const errors = []
page.on('pageerror', error => errors.push(`pageerror: ${error.message.slice(0, 300)}`))
page.on('console', message => {
  if (message.type() === 'error') errors.push(`console: ${message.text().slice(0, 200)}`)
})

await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 })
await page.waitForTimeout(6_000)

const labels = await page.$$eval('button[aria-label]', els => els.map(el => el.getAttribute('aria-label')))
const entry = labels.find(label => /^(Inbox|Hộp thư|收件箱)$/iu.test(label ?? ''))
if (entry === undefined) {
  console.error('FAIL: no Inbox entry in the sidebar:', JSON.stringify(labels.slice(0, 12)))
  await browser.close()
  process.exit(1)
}

await page.getByRole('button', { name: entry, exact: true }).click()
await page.waitForTimeout(2_500)

const sections = await page.$$eval('.siSection', els => els.map(el => el.getAttribute('aria-label')))
const rows = await page.locator('.siRow').count()
const more = await page.locator('.siMore').count()
await page.evaluate(() => { document.querySelector('.siScroll')?.scrollTo(0, 0) })
await page.screenshot({ path: join(root, 'docs/inbox-live.png') })

console.log('PASS:', entry, '| sections:', sections.join(', '), '| rows:', rows, '| show-more:', more)
const real = errors.filter(error => !/account read failed/.test(error))
if (real.length > 0) console.log('page errors:', real.slice(0, 5))
await browser.close()
