/**
 * Record the README demo video of demo/showcase.html (invented sample data, no DSH app).
 *
 * Serve the directory that contains this repository first:
 *   (cd .. && python3 -m http.server 8766 --bind 127.0.0.1)
 * then run
 *   PLAYWRIGHT_CORE=<path>/playwright-core/index.mjs node demo/record-gif.mjs <out-dir>
 * and encode `<out-dir>/demo.webm` into docs/inbox-demo.gif with any WebM→GIF encoder.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const { chromium } = await import(process.env.PLAYWRIGHT_CORE ?? 'playwright-core')
const ORIGIN = process.env.DEMO_ORIGIN ?? 'http://127.0.0.1:8766/dsh-session-inbox'
const out = process.argv[2] ?? '/tmp/dsh-session-inbox-gif'
mkdirSync(out, { recursive: true })

const size = { width: 1280, height: 800 }
const browser = await chromium.launch({ channel: 'chrome' })
const context = await browser.newContext({ viewport: size, recordVideo: { dir: join(out, 'videos'), size } })
const page = await context.newPage()
const video = page.video()
const hold = ms => page.waitForTimeout(ms)
const press = async (key, ms = 2200) => { await page.keyboard.press(key); await hold(ms) }

try {
  await page.goto(`${ORIGIN}/demo/showcase.html`)
  await page.waitForSelector('.siRich')
  await hold(2500)
  // Scroll the list to show every status group, then back.
  await page.mouse.move(640, 500)
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 140); await hold(180) }
  await hold(900)
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, -140); await hold(120) }
  await hold(800)

  // Find a project by its initials, pick it with Enter.
  await press('p', 500)
  await page.keyboard.type('bs', { delay: 380 })
  await hold(1300)
  await press('Enter', 2400)
  await page.getByRole('button', { name: 'All projects', exact: true }).click()
  await hold(900)

  // The four views.
  await press('2', 2600)
  await press('3', 2600)
  await press('4', 3000)

  // Full-text search narrows every view.
  await press('/', 400)
  await page.keyboard.type('invoice', { delay: 140 })
  await hold(2200)
  await page.keyboard.press('Escape')
  await hold(400)
  await press('1', 2200)
  await page.waitForSelector('.siRich', { state: 'visible' })
} finally {
  await context.close()
  await video.saveAs(join(out, 'demo.webm'))
  await browser.close()
}
console.log(join(out, 'demo.webm'))
