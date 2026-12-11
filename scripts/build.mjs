/**
 * Build the browser face into `lib/client.js`.
 *
 * The dsh module system loads a browser plugin as a factory registered on
 * `window.__ModuleLoader__`, with the baseline libraries handed in through
 * `require`. esbuild produces the CommonJS body; this script wraps it in that
 * registration and keeps React external, so the bundle shares the app's React.
 */
import { readdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')

/**
 * Load esbuild from this repo, else from a DeepSeek Harness checkout beside it.
 * @returns {Promise<typeof import('esbuild')>} the builder.
 */
async function loadEsbuild() {
  try {
    return await import('esbuild')
  } catch {
    const checkout = process.env.DSH_CHECKOUT ?? join(root, '..', 'deepseek-harness')
    const store = join(checkout, 'node_modules', '.pnpm')
    if (!existsSync(store)) throw new Error(`esbuild is not installed; set DSH_CHECKOUT to a checkout that has it`)
    const candidates = (await readdir(store))
      .filter(name => name.startsWith('esbuild@'))
      .sort()
      .reverse()
    for (const name of candidates) {
      const path = join(store, name, 'node_modules', 'esbuild', 'lib', 'main.js')
      if (existsSync(path)) return await import(path)
    }
    throw new Error(`esbuild not found under ${store}`)
  }
}

const esbuild = await loadEsbuild()

const result = await esbuild.build({
  entryPoints: [join(root, 'src/client.jsx')],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'neutral',
  target: 'es2022',
  jsx: 'automatic',
  external: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime', '@deepseek-ai/dsh-client-ui-primitives'],
  logLevel: 'warning',
})

const body = result.outputFiles[0].text
const wrapped = `window.__ModuleLoader__.load({
\tid: "dsh-session-inbox",
\tfactory: (require) => {
\t\tvar module = { exports: {} };
\t\tvar exports = module.exports;
${body}
\t\treturn module.exports;
\t}
});
`

await writeFile(join(root, 'lib/client.js'), wrapped)
console.log(`built lib/client.js (${(wrapped.length / 1024).toFixed(1)} kB)`)

// The Host face is plain ESM for Node; bundling inlines the shared details fold.
const host = await esbuild.build({
  entryPoints: [join(root, 'src/host.js')],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  logLevel: 'warning',
})
await writeFile(join(root, 'lib/host.js'), host.outputFiles[0].text)
console.log(`built lib/host.js (${(host.outputFiles[0].text.length / 1024).toFixed(1)} kB)`)
