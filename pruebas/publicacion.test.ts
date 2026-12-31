import { describe, expect, it } from 'vitest'
import { serviceWorker } from '../complemento-publicacion'

describe('service worker', () => {
  const guardado = new Map<string, string>()
  const oyentes: Record<string, (e: unknown) => void> = {}
  const pedidos: string[] = []
  class Pedido {
    constructor(readonly url: string, { cache }: { cache: string }) {
      pedidos.push(cache)
    }
  }
  const cache = {
    addAll: async (l: (string | Pedido)[]) => l.map((u) => (typeof u === 'string' ? u : u.url)).forEach((u) => guardado.set(u, `copia de ${u}`)),
    match: async (p: string | { url: string }) => guardado.get(typeof p === 'string' ? p : p.url),
  }
  const caches = { open: async () => cache, keys: async () => [], delete: async () => true }
  const self = {
    addEventListener: (n: string, f: (e: unknown) => void) => { oyentes[n] = f },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
    registration: { scope: 'https://x.test/un-disco-mas/' },
  }
  new Function('self', 'caches', 'fetch', 'Request', serviceWorker(['index.html', 'assets/a.js'], 'v1'))(self, caches, async () => 'red', Pedido)

  it('guarda todo al instalarse y abre la página desde la copia', async () => {
    let listo: Promise<unknown> = Promise.resolve()
    oyentes.install!({ waitUntil: (p: Promise<unknown>) => { listo = p } })
    await listo
    expect([...guardado.keys()]).toEqual(['./', 'index.html', 'assets/a.js'])
    expect(pedidos).toEqual(['reload', 'reload', 'reload'])
    let respuesta: Promise<unknown> = Promise.resolve()
    oyentes.fetch!({
      request: { method: 'GET', mode: 'navigate', url: 'https://x.test/un-disco-mas/?a=1' },
      respondWith: (p: Promise<unknown>) => { respuesta = p },
    })
    expect(await respuesta).toBe('copia de ./')
  })
})
