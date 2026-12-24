import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

function canUseWebGL(canvas: HTMLCanvasElement): boolean {
  try {
    const context =
      canvas.getContext('webgl2') ??
      canvas.getContext('webgl') ??
      canvas.getContext('experimental-webgl')
    return Boolean(context)
  } catch {
    return false
  }
}

function createGlassFacadeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 512
  const ctx = c.getContext('2d')
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 512)
    grad.addColorStop(0, '#E8F1FF')
    grad.addColorStop(0.45, '#C4DCFF')
    grad.addColorStop(1, '#DCE8FF')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 256, 512)

    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
      ctx.fillRect(0, y, 256, 4)
      ctx.fillStyle = 'rgba(37, 99, 235, 0.12)'
      ctx.fillRect(0, y + 4, 256, 3)
    }

    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
      ctx.fillRect(x, 0, 3, 512)
    }
  }

  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createCardTexture(
  cinLabel: string,
  statusLabel: string,
  accentColor: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 300
  const ctx = c.getContext('2d')

  if (ctx) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
    ctx.fillRect(0, 0, c.width, c.height)

    ctx.strokeStyle = 'rgba(37, 99, 235, 0.55)'
    ctx.lineWidth = 5
    ctx.strokeRect(4, 4, c.width - 8, c.height - 8)

    ctx.fillStyle = '#0B1F3A'
    ctx.font = '700 25px "Plus Jakarta Sans", Inter, sans-serif'
    ctx.fillText(cinLabel, 34, 66)

    ctx.fillStyle = accentColor
    ctx.fillRect(34, 90, 134, 34)
    ctx.fillStyle = '#FFFFFF'
    ctx.font = '600 16px Inter, sans-serif'
    ctx.fillText(statusLabel, 48, 113)

    ctx.fillStyle = 'rgba(11, 31, 58, 0.1)'
    ctx.fillRect(34, 156, 370, 16)
    ctx.fillRect(34, 188, 285, 14)
    ctx.fillStyle = 'rgba(37, 99, 235, 0.28)'
    ctx.fillRect(34, 228, 200, 16)
  }

  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 4
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

interface BuildingSpec {
  x: number
  z: number
  w: number
  d: number
  floors: number
  floorH?: number
  accentColor?: 'blue' | 'navy'
  entranceSide?: 'front' | 'side'
}

/**
 * Interactive Three.js miniature corporate intelligence district migrated
 * faithfully from the approved FileSure landing page design.
 *
 * Includes full resource disposal, WebGL fallback, ResizeObserver handling,
 * off-screen render pause, and `prefers-reduced-motion` support.
 */
export function CorporateDistrictScene() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [webglFailed, setWebglFailed] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) {
      return
    }

    if (!canUseWebGL(canvas)) {
      queueMicrotask(() => setWebglFailed(true))
      return
    }

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      queueMicrotask(() => setWebglFailed(true))
      return
    }

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xf5f8ff)
    scene.fog = new THREE.FogExp2(0xf5f8ff, 0.022)

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120)
    camera.position.set(14.2, 9.8, 16.8)
    camera.lookAt(0, 2.8, 0)

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.18

    // Track disposable textures so cleanup releases every GPU resource cleanly.
    const disposableTextures: THREE.Texture[] = []

    // Bright procedural studio PMREM environment map for glass & metallic reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer)
    const envScene = new THREE.Scene()
    envScene.background = new THREE.Color(0xf0f5ff)
    const panelGeo = new THREE.PlaneGeometry(18, 12)
    const brightPanelMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    })
    const skyPanelMat = new THREE.MeshBasicMaterial({
      color: 0xbfd7ff,
      side: THREE.DoubleSide,
    })

    const topPanel = new THREE.Mesh(panelGeo, brightPanelMat)
    topPanel.position.set(0, 12, 0)
    topPanel.rotation.x = Math.PI / 2
    envScene.add(topPanel)

    const leftPanel = new THREE.Mesh(panelGeo, skyPanelMat)
    leftPanel.position.set(-14, 4, 0)
    leftPanel.rotation.y = Math.PI / 2
    envScene.add(leftPanel)

    const rightPanel = new THREE.Mesh(panelGeo, brightPanelMat)
    rightPanel.position.set(14, 6, 4)
    rightPanel.rotation.y = -Math.PI / 2
    envScene.add(rightPanel)

    const envRT = pmremGenerator.fromScene(envScene, 0.04)
    scene.environment = envRT.texture
    panelGeo.dispose()
    brightPanelMat.dispose()
    skyPanelMat.dispose()
    pmremGenerator.dispose()

    // Bright Architectural Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xdce8ff, 1.15)
    hemiLight.position.set(0, 20, 0)
    scene.add(hemiLight)

    const keyLight = new THREE.DirectionalLight(0xfffdf8, 1.1)
    keyLight.position.set(11, 20, 13)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(1024, 1024)
    keyLight.shadow.camera.near = 2
    keyLight.shadow.camera.far = 48
    const shadowBound = 11
    keyLight.shadow.camera.left = -shadowBound
    keyLight.shadow.camera.right = shadowBound
    keyLight.shadow.camera.top = shadowBound
    keyLight.shadow.camera.bottom = -shadowBound
    keyLight.shadow.bias = -0.0005
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.55)
    rimLight.position.set(-12, 8, -10)
    scene.add(rimLight)

    const district = new THREE.Group()
    scene.add(district)

    // Circular marble plinth
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 7.15, 0.42, 72),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.28,
        metalness: 0.06,
      }),
    )
    plinth.position.y = -0.22
    plinth.receiveShadow = true
    district.add(plinth)

    // Brushed silver trim ring
    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xdce6f5,
      metalness: 0.85,
      roughness: 0.22,
    })
    const trimRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.82, 0.045, 16, 80),
      silverMat,
    )
    trimRing.rotation.x = Math.PI / 2
    trimRing.position.y = -0.01
    district.add(trimRing)

    // Electric Blue orbital rings around platform
    const plinthRing = new THREE.Mesh(
      new THREE.RingGeometry(5.92, 6.01, 72),
      new THREE.MeshBasicMaterial({
        color: 0x2563eb,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.35,
      }),
    )
    plinthRing.rotation.x = -Math.PI / 2
    plinthRing.position.y = 0.01
    district.add(plinthRing)

    const outerOrbit = new THREE.Mesh(
      new THREE.RingGeometry(7.35, 7.4, 80),
      new THREE.MeshBasicMaterial({
        color: 0x2563eb,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.2,
      }),
    )
    outerOrbit.rotation.x = -Math.PI / 2
    outerOrbit.position.y = 0.05
    district.add(outerOrbit)

    // Shared luminous materials
    const glassTex = createGlassFacadeTexture()
    disposableTextures.push(glassTex)

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.36,
      metalness: 0.04,
    })
    const stoneSoftMat = new THREE.MeshStandardMaterial({
      color: 0xf0f5ff,
      roughness: 0.4,
      metalness: 0.05,
    })
    const navyMat = new THREE.MeshStandardMaterial({
      color: 0x0b1f3a,
      roughness: 0.34,
      metalness: 0.25,
    })
    const skyGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xbfd7ff,
      map: glassTex,
      metalness: 0.14,
      roughness: 0.08,
      transparent: true,
      opacity: 0.88,
      reflectivity: 0.92,
    })
    const lobbyGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6f2ff,
      emissive: 0xdbeafe,
      emissiveIntensity: 0.35,
      metalness: 0.08,
      roughness: 0.06,
      transparent: true,
      opacity: 0.78,
    })
    const clearGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdce8ff,
      metalness: 0.08,
      roughness: 0.06,
      transparent: true,
      opacity: 0.72,
    })
    const blueAccentMat = new THREE.MeshBasicMaterial({ color: 0x2563eb })
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.32,
    })
    const foliageMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      roughness: 0.82,
      metalness: 0.02,
    })
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.9,
    })

    const addTree = (x: number, z: number, scale = 1) => {
      const tree = new THREE.Group()
      tree.position.set(x, 0, z)
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035 * scale, 0.05 * scale, 0.38 * scale, 8),
        trunkMat,
      )
      trunk.position.y = 0.19 * scale
      tree.add(trunk)

      const canopy = new THREE.Mesh(
        new THREE.SphereGeometry(0.24 * scale, 14, 12),
        foliageMat,
      )
      canopy.scale.set(1, 0.88, 1)
      canopy.position.y = 0.48 * scale
      canopy.castShadow = true
      tree.add(canopy)
      district.add(tree)
    }

    const createCompanyHQ = ({
      x,
      z,
      w,
      d,
      floors,
      floorH = 0.56,
      accentColor = 'blue',
      entranceSide = 'front',
    }: BuildingSpec) => {
      const group = new THREE.Group()
      group.position.set(x, 0, z)

      const lobbyH = 0.82
      const totalH = lobbyH + floors * floorH
      const fasciaMat = accentColor === 'navy' ? navyMat : blueAccentMat

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.18, 0.12, d + 0.18),
        stoneSoftMat,
      )
      base.position.y = 0.06
      base.receiveShadow = true
      group.add(base)

      const lobby = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.16, lobbyH, d - 0.16),
        lobbyGlassMat,
      )
      lobby.position.y = 0.12 + lobbyH / 2
      group.add(lobby)

      const colOffsets: Array<[number, number]> = [
        [-w / 2 + 0.1, -d / 2 + 0.1],
        [w / 2 - 0.1, -d / 2 + 0.1],
        [-w / 2 + 0.1, d / 2 - 0.1],
        [w / 2 - 0.1, d / 2 - 0.1],
      ]
      for (const [ox, oz] of colOffsets) {
        const col = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, lobbyH, 0.14),
          stoneMat,
        )
        col.position.set(ox, 0.12 + lobbyH / 2, oz)
        col.castShadow = true
        group.add(col)
      }

      const canopyDepth = 0.48
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.56, 0.07, canopyDepth),
        silverMat,
      )
      const canopyAccent = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.56, 0.03, 0.04),
        fasciaMat,
      )
      if (entranceSide === 'front') {
        canopy.position.set(0, 0.72, d / 2 + canopyDepth / 2 - 0.06)
        canopyAccent.position.set(0, 0.72, d / 2 + canopyDepth - 0.06)
      } else {
        canopy.rotation.y = Math.PI / 2
        canopyAccent.rotation.y = Math.PI / 2
        canopy.position.set(w / 2 + canopyDepth / 2 - 0.06, 0.72, 0)
        canopyAccent.position.set(w / 2 + canopyDepth - 0.06, 0.72, 0)
      }
      canopy.castShadow = true
      group.add(canopy, canopyAccent)

      for (let i = 0; i < floors; i += 1) {
        const yBase = 0.12 + lobbyH + i * floorH
        const glass = new THREE.Mesh(
          new THREE.BoxGeometry(w - 0.1, floorH - 0.09, d - 0.1),
          skyGlassMat,
        )
        glass.position.y = yBase + (floorH - 0.09) / 2
        glass.castShadow = true
        glass.receiveShadow = true
        group.add(glass)

        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.06, 0.095, d + 0.06),
          stoneMat,
        )
        slab.position.y = yBase + floorH - 0.045
        slab.castShadow = true
        slab.receiveShadow = true
        group.add(slab)
      }

      const mullionCount = Math.max(2, Math.floor(w / 0.65))
      for (let m = 0; m <= mullionCount; m += 1) {
        const mx = -w / 2 + (m / mullionCount) * w
        for (const mz of [-d / 2 - 0.01, d / 2 + 0.01]) {
          const mullion = new THREE.Mesh(
            new THREE.BoxGeometry(0.055, floors * floorH, 0.055),
            stoneMat,
          )
          mullion.position.set(mx, 0.12 + lobbyH + (floors * floorH) / 2, mz)
          group.add(mullion)
        }
      }

      const parapetY = 0.12 + totalH + 0.12
      const pThick = 0.1
      const pFront = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.06, 0.22, pThick),
        stoneMat,
      )
      pFront.position.set(0, parapetY, d / 2)
      const pBack = pFront.clone()
      pBack.position.z = -d / 2
      const pLeft = new THREE.Mesh(
        new THREE.BoxGeometry(pThick, 0.22, d + 0.06),
        stoneMat,
      )
      pLeft.position.set(-w / 2, parapetY, 0)
      const pRight = pLeft.clone()
      pRight.position.x = w / 2
      group.add(pFront, pBack, pLeft, pRight)

      const fascia = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.62, 0.14, 0.06),
        fasciaMat,
      )
      fascia.position.set(0, 0.12 + totalH + 0.14, d / 2 + 0.04)
      group.add(fascia)

      const penthouse = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.44, 0.42, d * 0.42),
        stoneSoftMat,
      )
      penthouse.position.set(-w * 0.14, 0.12 + totalH + 0.21, -d * 0.12)
      penthouse.castShadow = true
      group.add(penthouse)

      const hvac = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.22, 0.22, d * 0.22),
        silverMat,
      )
      hvac.position.set(w * 0.22, 0.12 + totalH + 0.11, d * 0.14)
      hvac.castShadow = true
      group.add(hvac)

      const edgeBoxGeo = new THREE.BoxGeometry(w + 0.04, floors * floorH, d + 0.04)
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(edgeBoxGeo),
        edgeMat,
      )
      edgeBoxGeo.dispose()
      edges.position.y = 0.12 + lobbyH + (floors * floorH) / 2
      group.add(edges)

      district.add(group)
    }

    // Corporate campus layout
    createCompanyHQ({ x: 0.0, z: 0.2, w: 2.35, d: 2.1, floors: 9, floorH: 0.56, accentColor: 'blue', entranceSide: 'front' })
    createCompanyHQ({ x: -2.65, z: -0.9, w: 2.0, d: 1.85, floors: 6, floorH: 0.55, accentColor: 'navy', entranceSide: 'front' })
    createCompanyHQ({ x: 2.6, z: -1.1, w: 2.05, d: 1.8, floors: 5, floorH: 0.54, accentColor: 'blue', entranceSide: 'front' })
    createCompanyHQ({ x: 2.35, z: 2.1, w: 1.75, d: 1.65, floors: 3, floorH: 0.54, accentColor: 'navy', entranceSide: 'side' })
    createCompanyHQ({ x: -2.4, z: 2.15, w: 1.8, d: 1.6, floors: 4, floorH: 0.52, accentColor: 'blue', entranceSide: 'front' })

    // Minimalist plaza trees
    addTree(-0.9, 2.9, 1.0)
    addTree(0.95, 2.85, 0.85)
    addTree(-4.1, 0.9, 0.92)
    addTree(4.15, 0.55, 0.88)
    addTree(0.2, -2.9, 1.05)
    addTree(-1.1, -2.85, 0.78)

    // Translucent glass skybridges
    const addSkybridge = (a: [number, number], b: [number, number], y: number, width = 0.44) => {
      const start = new THREE.Vector3(a[0], y, a[1])
      const end = new THREE.Vector3(b[0], y, b[1])
      const dist = start.distanceTo(end)

      const bridge = new THREE.Mesh(
        new THREE.BoxGeometry(dist, 0.36, width),
        clearGlassMat,
      )
      bridge.position.copy(start).lerp(end, 0.5)
      bridge.lookAt(end.x, y, end.z)
      bridge.rotateY(Math.PI / 2)
      district.add(bridge)

      const floorDeck = new THREE.Mesh(
        new THREE.BoxGeometry(dist, 0.06, width + 0.08),
        stoneMat,
      )
      floorDeck.position.copy(bridge.position)
      floorDeck.position.y -= 0.18
      floorDeck.rotation.copy(bridge.rotation)
      district.add(floorDeck)

      const roofDeck = floorDeck.clone()
      roofDeck.position.y += 0.36
      district.add(roofDeck)
    }

    addSkybridge([0.0, 0.2], [-2.65, -0.9], 2.95)
    addSkybridge([0.0, 0.2], [2.6, -1.1], 2.38)

    // Floating 3D Magnifying Glass
    const magnifier = new THREE.Group()
    magnifier.position.set(3.5, 4.9, 3.2)
    magnifier.rotation.set(0.28, -0.58, 0.22)

    magnifier.add(
      new THREE.Mesh(
        new THREE.TorusGeometry(1.38, 0.125, 24, 64),
        new THREE.MeshStandardMaterial({
          color: 0xe6eef9,
          metalness: 0.92,
          roughness: 0.14,
        }),
      ),
    )
    magnifier.add(
      new THREE.Mesh(
        new THREE.TorusGeometry(1.51, 0.032, 14, 64),
        blueAccentMat,
      ),
    )
    magnifier.add(
      new THREE.Mesh(
        new THREE.CircleGeometry(1.32, 48),
        new THREE.MeshPhysicalMaterial({
          color: 0xcfe2ff,
          transparent: true,
          opacity: 0.34,
          roughness: 0.04,
          metalness: 0.05,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          side: THREE.DoubleSide,
        }),
      ),
    )

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.22, 24),
      blueAccentMat,
    )
    collar.position.set(1.12, -1.12, 0)
    collar.rotation.z = Math.PI / 4
    magnifier.add(collar)

    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.145, 1.85, 24),
      new THREE.MeshStandardMaterial({
        color: 0x0b1f3a,
        metalness: 0.35,
        roughness: 0.28,
      }),
    )
    handle.position.set(1.75, -1.75, 0)
    handle.rotation.z = Math.PI / 4
    magnifier.add(handle)
    scene.add(magnifier)

    // Floating translucent intelligence cards
    const cardConfigs: Array<{
      pos: [number, number, number]
      rotY: number
      tex: THREE.CanvasTexture
    }> = [
      {
        pos: [-4.8, 4.5, 1.5],
        rotY: 0.52,
        tex: createCardTexture('CIN · U16488TG1997', 'ACTIVE', '#2563EB'),
      },
      {
        pos: [0.3, 7.6, -1.4],
        rotY: 0.22,
        tex: createCardTexture('PREV NAME MATCH', 'VERIFIED', '#0B1F3A'),
      },
      {
        pos: [4.8, 2.7, -1.8],
        rotY: -0.62,
        tex: createCardTexture('STATE · TELANGANA', 'FILINGS', '#2563EB'),
      },
    ]

    const cardGeo = new THREE.BoxGeometry(2.85, 1.68, 0.055)
    const cards = cardConfigs.map((cfg, index) => {
      disposableTextures.push(cfg.tex)
      const group = new THREE.Group()
      group.position.set(...cfg.pos)
      group.rotation.y = cfg.rotY

      const panel = new THREE.Mesh(
        cardGeo,
        new THREE.MeshPhysicalMaterial({
          map: cfg.tex,
          color: 0xffffff,
          transparent: true,
          opacity: 0.94,
          roughness: 0.12,
          metalness: 0.04,
        }),
      )
      group.add(panel)
      scene.add(group)
      return { mesh: group, baseY: cfg.pos[1], phase: index * 1.9 }
    })

    // Curved connection lines + travelling light pulses
    const connectionCurves = [
      new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-2.1, 4.8, -1.1),
        new THREE.Vector3(-3.6, 5.4, 0.2),
        new THREE.Vector3(-4.8, 4.5, 1.5),
      ),
      new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0.1, 7.0, 0.3),
        new THREE.Vector3(0.2, 7.4, -0.6),
        new THREE.Vector3(0.3, 7.6, -1.4),
      ),
      new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(2.5, 3.2, 1.4),
        new THREE.Vector3(3.8, 3.6, -0.2),
        new THREE.Vector3(4.8, 2.7, -1.8),
      ),
      new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(1.9, 4.2, -1.6),
        new THREE.Vector3(2.9, 5.1, 1.0),
        new THREE.Vector3(3.4, 4.9, 3.2),
      ),
    ]

    const lineMat = new THREE.LineBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.4,
    })
    const pulseGeo = new THREE.SphereGeometry(0.085, 12, 12)
    const pulses = connectionCurves.map((curve, index) => {
      const lineGeo = new THREE.BufferGeometry().setFromPoints(
        curve.getPoints(36),
      )
      scene.add(new THREE.Line(lineGeo, lineMat))
      const dot = new THREE.Mesh(pulseGeo, blueAccentMat)
      scene.add(dot)
      return { curve, dot, offset: index * 0.25, speed: 0.24 + index * 0.04 }
    })

    const resizeRenderer = () => {
      const width = container.clientWidth || 500
      const height = container.clientHeight || 500
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
    }
    resizeRenderer()

    const resizeObserver =
      typeof ResizeObserver === 'function'
        ? new ResizeObserver(resizeRenderer)
        : null
    resizeObserver?.observe(container)
    window.addEventListener('resize', resizeRenderer)

    let targetPointerX = 0
    let targetPointerY = 0
    let currentPointerX = 0
    let currentPointerY = 0

    const handlePointerMove = (event: PointerEvent) => {
      targetPointerX = (event.clientX / window.innerWidth) * 2 - 1
      targetPointerY = (event.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', handlePointerMove, { passive: true })

    let isVisible = true
    const intersectionObserver =
      'IntersectionObserver' in window
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries.some((entry) => entry.isIntersecting)
            },
            { threshold: 0.02 },
          )
        : null
    intersectionObserver?.observe(container)

    const startTime = performance.now()
    let animationFrameId = 0
    let disposed = false

    const renderFrame = (now: number) => {
      if (disposed) {
        return
      }

      if (!prefersReducedMotion && isVisible) {
        const elapsed = (now - startTime) / 1000
        currentPointerX += (targetPointerX - currentPointerX) * 0.04
        currentPointerY += (targetPointerY - currentPointerY) * 0.04

        district.rotation.y = elapsed * 0.045 + currentPointerX * 0.24
        district.rotation.x = currentPointerY * 0.06

        magnifier.position.y = 4.9 + Math.sin(elapsed * 0.85) * 0.28
        magnifier.rotation.y = -0.58 + Math.sin(elapsed * 0.42) * 0.18

        for (const card of cards) {
          card.mesh.position.y =
            card.baseY + Math.cos(elapsed * 0.72 + card.phase) * 0.22
          card.mesh.lookAt(camera.position)
        }

        for (const pulse of pulses) {
          const t = (elapsed * pulse.speed + pulse.offset) % 1
          pulse.dot.position.copy(pulse.curve.getPoint(t))
        }

        renderer.render(scene, camera)
      }

      if (!prefersReducedMotion) {
        animationFrameId = window.requestAnimationFrame(renderFrame)
      }
    }

    // Always render an initial frame (and the static frame for reduced motion).
    for (const card of cards) {
      card.mesh.lookAt(camera.position)
    }
    for (const pulse of pulses) {
      pulse.dot.position.copy(pulse.curve.getPoint(pulse.offset % 1))
    }
    renderer.render(scene, camera)

    if (!prefersReducedMotion) {
      animationFrameId = window.requestAnimationFrame(renderFrame)
    }

    return () => {
      disposed = true
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId)
      }
      resizeObserver?.disconnect()
      intersectionObserver?.disconnect()
      window.removeEventListener('resize', resizeRenderer)
      window.removeEventListener('pointermove', handlePointerMove)

      const geometries = new Set<THREE.BufferGeometry>()
      const materials = new Set<THREE.Material>()

      scene.traverse((object) => {
        if (
          object instanceof THREE.Mesh ||
          object instanceof THREE.Line ||
          object instanceof THREE.LineSegments
        ) {
          geometries.add(object.geometry)
          if (Array.isArray(object.material)) {
            for (const mat of object.material) {
              materials.add(mat)
            }
          } else {
            materials.add(object.material)
          }
        }
      })

      for (const geo of geometries) {
        geo.dispose()
      }
      for (const mat of materials) {
        mat.dispose()
      }
      for (const tex of disposableTextures) {
        tex.dispose()
      }
      envRT.dispose()
      renderer.dispose()
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="relative mx-auto aspect-square w-full max-w-[580px] overflow-hidden rounded-3xl"
    >
      {!webglFailed && (
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          aria-label="Interactive 3D miniature business district with floating magnifying glass and intelligence cards"
        />
      )}

      {!webglFailed && (
        <div className="pointer-events-none hidden sm:flex absolute top-5 left-5 items-center gap-2 rounded-full border border-navy/10 bg-white/75 px-3 py-1.5 text-[11px] font-medium text-navy backdrop-blur-md shadow-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-electric" />
          CIN Graph Index
        </div>
      )}

      {webglFailed && (
        <div className="flex h-full w-full flex-col items-center justify-center rounded-3xl border border-navy/10 bg-white/85 p-8 text-center backdrop-blur-md">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-white">
            <svg
              className="h-7 w-7"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M4 20V6l8-3 8 3v14" />
              <path d="M9 20v-7h6v7" />
              <circle cx="17.5" cy="7.5" r="3" stroke="#60A5FA" />
            </svg>
          </div>
          <h3 className="font-display text-lg font-bold text-navy">
            Connected Corporate District
          </h3>
          <p className="mt-1 max-w-sm text-sm text-navy/70">
            Interactive 3D rendering is unavailable on this device. Company
            search and directory intelligence remain fully active below.
          </p>
        </div>
      )}
    </div>
  )
}
