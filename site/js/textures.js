// PS2-ERA TEXTURE LIBRARY: crisp 256-512px procedural canvas textures with baked grime, panel seams, windows, grilles, and Filipino liveries.
import * as THREE from 'three'

function makeTex(w, h, draw, repeatX = 1, repeatY = 1) {
  const cv = document.createElement('canvas')
  cv.width = w; cv.height = h
  draw(cv.getContext('2d'), w, h)
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.anisotropy = 8
  return tex
}

export function createPS2Textures() {
  // 1. Davao City concrete building facade (weathered plaster, dark windows, AC units, bottom grime)
  const building = makeTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#78736a'; ctx.fillRect(0, 0, w, h)
    // Weathering streaks
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(30,28,24,0.12)' : 'rgba(220,210,195,0.09)'
      ctx.fillRect((i * 37) % w, (i * 53) % h, 18, 60)
    }
    // Floor ledges & windows
    const rows = 8, cols = 4
    for (let r = 0; r < rows; r++) {
      const y = 20 + r * 58
      ctx.fillStyle = '#5a564f'; ctx.fillRect(0, y - 6, w, 5)
      for (let c = 0; c < cols; c++) {
        const x = 16 + c * 60
        ctx.fillStyle = '#1d2630'; ctx.fillRect(x, y, 36, 38)
        ctx.fillStyle = '#314457'; ctx.fillRect(x + 3, y + 3, 14, 16)
        ctx.fillStyle = '#253342'; ctx.fillRect(x + 19, y + 3, 14, 16)
        ctx.fillStyle = '#908a80'; ctx.fillRect(x - 2, y + 38, 40, 5) // sill
      }
    }
    // Street-level shopfront awning & grime
    const grd = ctx.createLinearGradient(0, h - 90, 0, h)
    grd.addColorStop(0, 'rgba(20,18,15,0)'); grd.addColorStop(1, 'rgba(18,16,14,0.65)')
    ctx.fillStyle = grd; ctx.fillRect(0, h - 90, w, 90)
    ctx.fillStyle = '#9b2c24'; ctx.fillRect(0, h - 64, w, 16)
  }, 1, 1)

  // 2. Kamote Rider Jacket Back ("KAMOTE" in cream lettering on faded charcoal fabric + fold lines)
  const kamoteBack = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2a2e35'; ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.12)'
      ctx.fillRect(0, (i * 19) % h, w, 3)
    }
    // Orange racing stripes on shoulders
    ctx.fillStyle = '#ff6a00'; ctx.fillRect(0, 26, w, 12); ctx.fillRect(0, 212, w, 10)
    // Cream KAMOTE lettering
    ctx.fillStyle = '#f4ead5'; ctx.font = '900 44px Impact, system-ui, sans-serif'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('KAMOTE', w / 2, h / 2 - 6)
    ctx.fillStyle = '#ff6a00'; ctx.font = 'bold 20px system-ui, sans-serif'
    ctx.fillText('DAVAO COASTAL', w / 2, h / 2 + 34)
  })

  // 3. Vehicle side panel (baked door seams, window trim, lower grime gradient, optional Davao Taxi livery)
  const makeCarSide = (hex, taxiLabel = null) => makeTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = hex; ctx.fillRect(0, 0, w, h)
    // Lower road-grime AO gradient (classic PS2 grounded car look)
    const grd = ctx.createLinearGradient(0, h * 0.55, 0, h)
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.48)')
    ctx.fillStyle = grd; ctx.fillRect(0, h * 0.55, w, h * 0.45)
    // Door seams & handles
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 3
    ctx.strokeRect(58, 12, 68, 92); ctx.strokeRect(128, 12, 68, 92)
    ctx.fillStyle = '#181a1f'; ctx.fillRect(108, 36, 12, 5); ctx.fillRect(178, 36, 12, 5)
    if (taxiLabel) {
      // Checker band + DAVAO TAXI text
      for (let x = 0; x < w; x += 16) {
        ctx.fillStyle = (x / 16) % 2 === 0 ? '#111216' : '#f5b800'
        ctx.fillRect(x, 56, 16, 12)
      }
      ctx.fillStyle = taxiLabel === 'yellow' ? '#111216' : '#f5b800'
      ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center'
      ctx.fillText('DAVAO TAXI', w / 2, 46)
    }
  })

  // 4. Vehicle front/rear grille + Philippine license plate
  const carFront = makeTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#242830'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#111317'; ctx.fillRect(58, 30, 140, 44) // grille
    for (let y = 36; y < 70; y += 8) { ctx.fillStyle = '#4a525e'; ctx.fillRect(62, y, 132, 3) }
    // PH white plate
    ctx.fillStyle = '#f4f4ee'; ctx.fillRect(92, 82, 72, 24)
    ctx.fillStyle = '#111'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center'; ctx.fillText('LAE 724', 128, 99)
  })

  // 5. Jeepney colorful side livery
  const jeepSide = makeTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#facc15'; ctx.fillRect(0, 20, w, 18)
    ctx.fillStyle = '#1d4ed8'; ctx.fillRect(0, 44, w, 24)
    ctx.fillStyle = '#f4f4ee'; ctx.font = '900 22px Impact, sans-serif'; ctx.textAlign = 'center'
    ctx.fillText('TALOMO - BAGO APLAYA', w / 2, 92)
    const grd = ctx.createLinearGradient(0, h * 0.65, 0, h)
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.45)')
    ctx.fillStyle = grd; ctx.fillRect(0, h * 0.65, w, h * 0.35)
  })

  // 6. Tatay D Black Leather Jacket texture (lapels, zipper, subtle leather sheen)
  const leather = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#141518'; ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.03)'
      ctx.fillRect((i * 29) % w, (i * 41) % h, 30, 8)
    }
    ctx.fillStyle = '#9aa0a8'; ctx.fillRect(w / 2 - 3, 20, 6, h - 40) // chrome zipper
  })

  return { building, kamoteBack, makeCarSide, carFront, jeepSide, leather }
}
