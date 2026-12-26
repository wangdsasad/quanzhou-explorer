import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const read = name => readFile(join(root, name), 'utf8')
const out = await build({
  root, publicDir: false, configFile: false, logLevel: 'warn',
  build: {
    write: false, target: 'es2020',
    lib: { entry: join(root, 'main.js'), formats: ['iife'], name: 'Museum' },
    rollupOptions: { output: { inlineDynamicImports: true } }
  }
})
const code = out[0].output.find(o => o.type === 'chunk').code
const [page, css, license] = await Promise.all(
  ['index.html', 'style.css', '../node_modules/three/LICENSE'].map(read))
const html = page.replace('<link rel="stylesheet" href="./style.css">', () => '<style>' + css + '</style>')
  .replace('<script type="module" src="./main.js"></script>', () =>
    '<!-- Three.js\n' + license + '-->\n<script>' + code.replace(/<\/script/gi, '<\\/script') + '</script>')
await writeFile(join(root, '../闽台缘博物馆.html'), html)
console.log('闽台缘博物馆.html', Buffer.byteLength(html), 'bytes')
