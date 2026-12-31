import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import type { Plugin } from 'vite'

const POLITICA = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; "
  + "connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"

/** Código del service worker: al instalarse guarda todo lo compilado, pedido al servidor y no al caché del navegador, y responde desde esa copia. */
export function serviceWorker(archivos: string[], version: string): string {
  return `const CACHE = 'un-disco-mas-${version}'
const ARCHIVOS = ${JSON.stringify(['./', ...archivos])}
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((claves) => Promise.all(claves.filter((c) => c.startsWith('un-disco-mas-') && c !== CACHE).map((c) => caches.delete(c))))
    .then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }))
    .then((r) => r ?? fetch(e.request)))
})
`
}

/** Agrega la política de contenido y escribe sw.js con la lista de lo compilado. Solo al compilar. */
export function publicacion(): Plugin {
  let salida = ''
  return {
    name: 'publicacion',
    apply: 'build',
    configResolved: (c) => {
      salida = join(c.root, c.build.outDir)
    },
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLITICA }, injectTo: 'head-prepend' },
    ],
    closeBundle: () => {
      const archivos = readdirSync(salida, { recursive: true, withFileTypes: true })
        .filter((d) => d.isFile() && d.name !== 'sw.js')
        .map((d) => relative(salida, join(d.parentPath, d.name)).replaceAll('\\', '/'))
        .sort()
      const huella = createHash('sha256')
      for (const a of archivos) huella.update(a).update(readFileSync(join(salida, a)))
      writeFileSync(join(salida, 'sw.js'), serviceWorker(archivos, huella.digest('hex').slice(0, 12)))
    },
  }
}
