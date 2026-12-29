import {defineConfig} from 'vite'
import {terrainGate} from './tools/terrain-gate.mjs'

// The shared traffic package also runs in the v0.4 driving edition.
export default defineConfig({
 plugins:[terrainGate()],resolve:{dedupe:['three']},
 define:{'import.meta.env.VITE_CLOCKREAL':'"on"','import.meta.env.VITE_REAL_WORLD':'"on"','import.meta.env.VITE_REAL_WEB':'"on"'}
})
