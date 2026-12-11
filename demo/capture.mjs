/**
 * Capture README screenshots from demo/index.html.
 *
 * Serve the package root first (`npm run demo`), then run
 * `PLAYWRIGHT_CORE=<path>/playwright-core npm run capture`.
 * Uses the installed Google Chrome; images land in docs/ at 2x.
 */
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const { chromium } = await import(process.env.PLAYWRIGHT_CORE ?? 'playwright-core')
const OUT = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '../docs')
// Serve the directory that CONTAINS this repository, so the demo can also read
// the DeepSeek Harness theme tokens beside it.
const ORIGIN = process.env.DEMO_ORIGIN ?? 'http://127.0.0.1:8766/dsh-session-inbox'

const browser = await chromium.launch({ channel: 'chrome' })

/**
 * Open the demo in a fresh context.
 * @param {string} query - URL query string without '?'.
 * @param {string} scheme - color scheme for the page.
 */
async function open(query, scheme, selector = '.siRow') {
  const context = await browser.newContext({
    viewport: { width: 900, height: 780 },
    deviceScaleFactor: 2,
    colorScheme: scheme,
  })
  const page = await context.newPage()
  await page.goto(`${ORIGIN}/demo/index.html?${query}`)
  await page.waitForSelector(selector)
  // Let the status clock and font settle before the shot.
  await page.waitForTimeout(1_200)
  return page
}

/**
 * @param {import('playwright-core').Page} page - page to capture.
 * @param {string} name - output file stem.
 */
async function shot(page, name) {
  await page.screenshot({ path: join(OUT, `${name}.png`) })
  console.log('saved', `${name}.png`)
}

await shot(await open('', 'light'), 'inbox-light')
await shot(await open('scheme=dark', 'dark'), 'inbox-dark')
await shot(await open('lang=vi', 'light'), 'inbox-vi')
await shot(await open('state=empty', 'light', '.siEmptyPage'), 'inbox-empty')

await browser.close()
