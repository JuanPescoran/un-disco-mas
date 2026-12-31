import * as THREE from 'three'
import { num } from '../nucleo/errores'
import { aspecto, soloPorLaPunta } from './discos'

export interface EstadoBarra {
  puestos: number[]
  fantasmas: number[]
  abierta: boolean
}

interface Pieza {
  grupo: THREE.Group
  peso: number
  meta: number
  velocidad: number
  fantasma: boolean
  sale: boolean
}

const EJE_Y = 0.86
const INICIO = 0.56
const LARGO = 0.46

function lienzoTextura(ancho: number, alto: number, pinta: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const lienzo = document.createElement('canvas')
  lienzo.width = ancho
  lienzo.height = alto
  pinta(lienzo.getContext('2d')!)
  const textura = new THREE.CanvasTexture(lienzo)
  textura.colorSpace = THREE.SRGBColorSpace
  textura.anisotropy = 4
  return textura
}

function concreto(base: string, semilla: number): THREE.CanvasTexture {
  let s = semilla
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647
  const textura = lienzoTextura(512, 512, (c) => {
    c.fillStyle = base
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 90; i++) {
      const [x, y, r] = [azar() * 512, azar() * 512, 20 + azar() * 80]
      const mancha = c.createRadialGradient(x, y, 0, x, y, r)
      const tono = azar() > 0.5 ? '255,252,244' : '70,68,66'
      mancha.addColorStop(0, `rgba(${tono},.09)`)
      mancha.addColorStop(1, `rgba(${tono},0)`)
      c.fillStyle = mancha
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    for (let i = 0; i < 4200; i++) {
      c.fillStyle = azar() > 0.45 ? 'rgba(40,38,36,.22)' : 'rgba(255,255,255,.3)'
      c.fillRect(azar() * 512, azar() * 512, azar() * 1.8, azar() * 1.8)
    }
  })
  textura.wrapS = textura.wrapT = THREE.RepeatWrapping
  textura.repeat.set(3, 2)
  return textura
}

function luzDeVentana(): THREE.CanvasTexture {
  return lienzoTextura(512, 340, (c) => {
    c.filter = 'blur(7px)'
    c.fillStyle = 'rgba(255,232,190,.2)'
    for (let columna = 0; columna < 3; columna++) {
      for (let fila = 0; fila < 2; fila++) {
        const x = 40 + columna * 118 + fila * 52
        const y = 30 + fila * 138
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + 100, y + 14)
        c.lineTo(x + 146, y + 134)
        c.lineTo(x + 46, y + 120)
        c.fill()
      }
    }
  })
}

function torno(puntos: [number, number][]): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(puntos.map(([r, y]) => new THREE.Vector2(r, y)), 72).toNonIndexed()
  g.computeVertexNormals()
  g.rotateZ(-Math.PI / 2)
  return g
}

function disco(peso: number): THREE.Group {
  const { color, tinta, radio: R, grosor: T } = aspecto(peso)
  const h = T / 2
  const c = Math.min(0.009, T * 0.18)
  const hueco = 0.033
  const cubo = Math.max(hueco + 0.012, R * 0.3)
  const cuerpo = new THREE.Mesh(
    torno([[hueco, -h], [cubo, -h], [cubo + 0.006, -h * 0.5], [R * 0.84, -h * 0.5], [R * 0.87, -h], [R - c, -h], [R, -h + c],
      [R, h - c], [R - c, h], [R * 0.87, h], [R * 0.84, h * 0.5], [cubo + 0.006, h * 0.5], [cubo, h], [hueco, h], [hueco, -h]]),
    new THREE.MeshStandardMaterial({ color, roughness: 0.46, metalness: 0.08 }),
  )
  cuerpo.castShadow = cuerpo.receiveShadow = true
  const aro = new THREE.Mesh(
    torno([[hueco, -h - 0.002], [hueco + 0.014, -h - 0.002], [hueco + 0.014, h + 0.002], [hueco, h + 0.002]]),
    new THREE.MeshStandardMaterial({ color: '#c9ccd1', roughness: 0.3, metalness: 0.85 }),
  )
  const marca = lienzoTextura(512, 512, (x) => {
    x.fillStyle = tinta
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    const texto = num(peso)
    x.font = `800 ${texto.length > 3 ? 92 : 118}px "Archivo Variable", sans-serif`
    x.fillText(texto, 256, 108)
    x.font = '700 62px "Archivo Variable", sans-serif'
    x.fillText('KG', 256, 420)
  })
  const cara = new THREE.Mesh(
    new THREE.CircleGeometry(R * 0.82, 48),
    new THREE.MeshStandardMaterial({ map: marca, transparent: true, roughness: 0.5, depthWrite: false }),
  )
  cara.rotation.y = Math.PI / 2
  cara.position.x = h * 0.5 + 0.0015
  const grupo = new THREE.Group()
  grupo.add(cuerpo, aro, cara)
  return grupo
}

function halo(peso: number): THREE.Mesh {
  const aro = new THREE.Mesh(
    new THREE.TorusGeometry(aspecto(peso).radio + 0.028, 0.009, 10, 64),
    new THREE.MeshBasicMaterial({ color: '#1257e0', toneMapped: false }),
  )
  aro.rotation.y = Math.PI / 2
  aro.name = 'halo'
  return aro
}

function transparentar(grupo: THREE.Group, fantasma: boolean): void {
  grupo.traverse((o) => {
    if (o.name === 'halo') o.visible = fantasma
    if (!(o instanceof THREE.Mesh) || o.name === 'halo') return
    const m = o.material as THREE.MeshStandardMaterial
    o.castShadow = !fantasma
    m.transparent = fantasma || m.map !== null
    m.opacity = fantasma ? 0.5 : 1
    m.emissive.set(fantasma ? m.color : '#000000')
    m.emissiveIntensity = fantasma ? 0.25 : 0
    m.needsUpdate = true
  })
}

function suelta(objeto: THREE.Object3D): void {
  objeto.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    const m = o.material as THREE.MeshStandardMaterial
    m.map?.dispose()
    m.dispose()
    o.geometry.dispose()
  })
}

/** Dibuja la barra en un lienzo. Solo vuelve a pintar mientras algo se mueve. Lanza si no hay WebGL. */
export function crearBarra(lienzo: HTMLCanvasElement) {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)')
  const pintor = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true })
  pintor.shadowMap.enabled = true
  pintor.shadowMap.type = THREE.PCFShadowMap
  pintor.toneMapping = THREE.NeutralToneMapping
  const mundo = new THREE.Scene()
  mundo.background = new THREE.Color('#cbc8c1')
  mundo.fog = new THREE.Fog('#cbc8c1', 4, 9)
  const camara = new THREE.PerspectiveCamera(32, 1, 0.1, 30)

  mundo.add(new THREE.HemisphereLight('#f4f7ff', '#8b847a', 1.5))
  const sol = new THREE.DirectionalLight('#fff0d8', 2.3)
  sol.position.set(1.2, 3.2, 2.4)
  sol.castShadow = true
  sol.shadow.mapSize.set(1024, 1024)
  sol.shadow.radius = 4
  sol.shadow.bias = -0.0005
  Object.assign(sol.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2 })
  mundo.add(sol)

  const piso = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.MeshStandardMaterial({ map: concreto('#aeaaa2', 11), roughness: 0.92 }))
  piso.rotation.x = -Math.PI / 2
  piso.receiveShadow = true
  const muro = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ map: concreto('#cfccc5', 29), roughness: 1 }))
  muro.position.set(0, 3, -1.25)
  muro.receiveShadow = true
  const zocalo = new THREE.Mesh(new THREE.BoxGeometry(14, 0.09, 0.03), new THREE.MeshStandardMaterial({ color: '#7f7b74', roughness: 0.8 }))
  zocalo.position.set(0, 0.045, -1.235)
  zocalo.receiveShadow = true
  const ventana = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.7),
    new THREE.MeshBasicMaterial({ map: luzDeVentana(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  )
  ventana.position.set(-0.35, 1.25, -1.235)
  mundo.add(piso, muro, zocalo, ventana)

  const mancha = lienzoTextura(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 6, 64, 64, 64)
    g.addColorStop(0, 'rgba(35,28,20,.55)')
    g.addColorStop(1, 'rgba(35,28,20,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const apoyar = (x: number, z: number, ancho: number, fondo: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, fondo), new THREE.MeshBasicMaterial({ map: mancha, transparent: true, depthWrite: false }))
    m.rotation.x = -Math.PI / 2
    m.position.set(x, 0.003, z)
    mundo.add(m)
  }

  const acero = new THREE.MeshStandardMaterial({ color: '#d5d8dd', roughness: 0.28, metalness: 0.8 })
  const pintura = new THREE.MeshStandardMaterial({ color: '#2a2e34', roughness: 0.55, metalness: 0.35 })
  const caja = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pintura)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    mundo.add(m)
  }
  for (const x of [-0.42, 0.42]) {
    caja(0.075, 1.02, 0.075, x, 0.51, -0.12)
    caja(0.075, 0.03, 0.17, x, EJE_Y - 0.038, -0.03)
    caja(0.075, 0.07, 0.025, x, EJE_Y - 0.02, 0.06)
    caja(0.12, 0.035, 0.6, x, 0.017, 0)
  }
  for (const [peso, x, z, giro] of [[25, -1.15, -1.1, 0.16], [15, -0.72, -1.12, 0.14], [10, -1.55, -1.12, 0.15]] as const) {
    const d = disco(peso)
    d.rotation.set(0, -Math.PI / 2, 0)
    const apoyo = new THREE.Group()
    apoyo.add(d)
    d.position.y = aspecto(peso).radio
    apoyo.rotation.x = -giro
    apoyo.position.set(x, 0, z + 0.02)
    mundo.add(apoyo)
    apoyar(x, z + 0.06, aspecto(peso).radio * 2.4, 0.36)
  }
  for (const x of [-0.42, 0.42]) apoyar(x, 0, 0.32, 0.85)

  const barra = new THREE.Group()
  barra.position.y = EJE_Y
  mundo.add(barra)
  const cilindro = (radio: number, largo: number, x: number, material: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, largo, 32), material)
    m.rotation.z = Math.PI / 2
    m.position.x = x
    m.castShadow = true
    barra.add(m)
    return m
  }
  cilindro(0.017, 2 * INICIO, 0, acero)
  for (const lado of [-1, 1]) {
    cilindro(0.046, 0.035, lado * (INICIO - 0.018), acero)
    cilindro(0.03, LARGO, lado * (INICIO + LARGO / 2), acero)
    cilindro(0.034, 0.012, lado * (INICIO + LARGO), pintura)
  }

  const piezas = new Map<string, Pieza>()
  let estado: EstadoBarra = { puestos: [], fantasmas: [], abierta: false }
  let primera = true
  let altura = 0
  let salto = 0
  let giro = 0
  let cuadro = 0
  let antes = 0

  function acomodar(previos: number[]): void {
    const rearmar = !soloPorLaPunta(previos, estado.puestos)
    if (rearmar) {
      for (const p of piezas.values()) {
        barra.remove(p.grupo)
        suelta(p.grupo)
      }
      piezas.clear()
    }
    const todos = [...estado.puestos.map((p) => [p, false] as const), ...estado.fantasmas.map((p) => [p, true] as const)]
    const usados = new Map<number, number>()
    const vivas = new Set<string>()
    const hueco = estado.abierta ? 0.11 : 0.004
    const gruesos = estado.puestos.reduce((n, p) => n + aspecto(p).grosor, 0)
    const escala = Math.min(1, (LARGO - 0.04) / (gruesos || 1))
    let x = INICIO + 0.004
    let fuera = INICIO + LARGO + 0.1
    for (const [peso, fantasma] of todos) {
      const n = usados.get(peso) ?? 0
      usados.set(peso, n + 1)
      const clave = `${peso}-${n}`
      vivas.add(clave)
      const g = aspecto(peso).grosor * escala
      let meta: number
      if (fantasma) {
        meta = fuera + g / 2
        fuera += g + 0.07
      } else {
        meta = x + g / 2
        x += g + hueco
        fuera = Math.max(fuera, x + 0.1)
      }
      let pieza = piezas.get(clave)
      if (!pieza) {
        const grupo = disco(peso)
        const aro = halo(peso)
        aro.visible = false
        grupo.add(aro)
        grupo.scale.x = escala
        grupo.position.x = primera || fantasma ? meta : rearmar ? meta + 0.5 : INICIO + LARGO + 0.55
        const otro = grupo.clone()
        otro.rotation.y = Math.PI
        const par = new THREE.Group()
        par.add(grupo, otro)
        barra.add(par)
        pieza = { grupo: par, peso, meta, velocidad: 0, fantasma: false, sale: false }
        piezas.set(clave, pieza)
      }
      if (pieza.fantasma !== fantasma) transparentar(pieza.grupo, fantasma)
      if (rearmar && !primera && !fantasma) (pieza.grupo.children[1] as THREE.Object3D).position.x = -pieza.grupo.children[0]!.position.x
      Object.assign(pieza, { meta, fantasma, sale: false })
    }
    for (const [clave, pieza] of piezas) {
      if (!vivas.has(clave)) Object.assign(pieza, { sale: true, meta: INICIO + LARGO + 0.9 })
    }
    primera = false
  }

  function paso(dt: number): boolean {
    let mueve = false
    for (const [clave, p] of piezas) {
      const [uno, otro] = p.grupo.children as [THREE.Object3D, THREE.Object3D]
      const x = uno.position.x
      let nueva = p.meta
      if (!quieto.matches) {
        p.velocidad += ((p.meta - x) * 48 - p.velocidad * 10) * dt
        nueva = x + p.velocidad * dt
        const choca = !p.fantasma && !p.sale && p.velocidad < 0 && nueva < p.meta
        if (choca) {
          if (p.velocidad < -0.2) salto = Math.max(salto, Math.min(0.55, 0.22 - p.velocidad * p.peso ** 0.35 * 0.12))
          nueva = p.meta
          p.velocidad *= -0.22
        }
      }
      if (Math.abs(nueva - p.meta) < 0.0005 && Math.abs(p.velocidad) < 0.01) {
        nueva = p.meta
        p.velocidad = 0
      } else mueve = true
      uno.position.x = nueva
      otro.position.x = -nueva
      if (p.sale && nueva > INICIO + LARGO + 0.6) {
        barra.remove(p.grupo)
        suelta(p.grupo)
        piezas.delete(clave)
      }
    }
    if (salto !== 0 || altura > 0) {
      salto -= 6 * dt
      altura += salto * dt
      if (altura <= 0) {
        altura = 0
        salto = salto < -0.12 ? -salto * 0.42 : 0
      }
      mueve = true
    }
    barra.position.y = EJE_Y + altura
    const metaGiro = estado.abierta ? 1 : 0
    giro = quieto.matches || Math.abs(metaGiro - giro) < 0.002 ? metaGiro : giro + (metaGiro - giro) * Math.min(1, dt * 6)
    if (giro !== metaGiro) mueve = true
    encuadrar()
    return mueve
  }

  function encuadrar(): void {
    const ancho = camara.aspect
    const angulo = THREE.MathUtils.degToRad(46 - 26 * giro)
    const lejos = (2.3 + 0.35 * giro) * Math.max(1, 1.3 / ancho)
    const centro = new THREE.Vector3(0.48 + 0.36 * giro, 0.74, 0)
    camara.position.set(centro.x + Math.sin(angulo) * lejos, centro.y + lejos * 0.27, Math.cos(angulo) * lejos)
    camara.lookAt(centro.x, centro.y + 0.07, 0)
  }

  function dibujar(ahora: number): void {
    cuadro = 0
    const dt = Math.min(0.032, antes ? (ahora - antes) / 1000 : 0.016)
    antes = ahora
    let mueve = false
    for (let i = 0; i < 4; i++) mueve = paso(dt / 4)
    pintor.render(mundo, camara)
    if (mueve) pedir()
    else antes = 0
    lienzo.dataset.quieto = String(!mueve)
  }

  function pedir(): void {
    if (!cuadro) cuadro = requestAnimationFrame(dibujar)
  }

  const observador = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = lienzo
    if (!w || !h) return
    pintor.setPixelRatio(Math.min(2, devicePixelRatio))
    pintor.setSize(w, h, false)
    camara.aspect = w / h
    camara.updateProjectionMatrix()
    pedir()
  })
  observador.observe(lienzo)
  lienzo.addEventListener('webglcontextrestored', pedir)

  return {
    poner(nuevo: EstadoBarra, desdeCero = false): void {
      if (desdeCero) {
        for (const p of piezas.values()) {
          barra.remove(p.grupo)
          suelta(p.grupo)
        }
        piezas.clear()
        primera = true
      }
      const previos = desdeCero ? nuevo.puestos : estado.puestos
      estado = nuevo
      acomodar(previos)
      lienzo.dataset.quieto = 'false'
      pedir()
    },
    quita(): void {
      cancelAnimationFrame(cuadro)
      observador.disconnect()
      lienzo.removeEventListener('webglcontextrestored', pedir)
      suelta(mundo)
      pintor.dispose()
    },
  }
}
