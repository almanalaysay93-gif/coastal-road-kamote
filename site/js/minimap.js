// THE MAP: a game radar in the colours of a phone map. A round one: the streets round the rider, heading up. The ring round it fills up on the way to the exit, so it is the progress bar too.
// Streets, water and parks: assets/map.json, baked from OpenStreetMap (ODbL), metres from Bago Aplaya, x east, z south.
import * as K from './route.js'

const DAY = { land: '#ecebe6', water: '#9bd2e8', park: '#c3e6c1', edge: '#d3cfc4', small: '#ffffff', mid: '#ffffff', big: '#fbd46d', bigEdge: '#e3ad3c', text: '#3c4043', halo: '#ffffff', done: '#8a9097' }
const NIGHT = { land: '#28323f', water: '#13263d', park: '#23403a', edge: '#1c2531', small: '#3d4858', mid: '#4a5668', big: '#8d7748', bigEdge: '#4d4229', text: '#d7dde5', halo: '#1b2430', done: '#707b88' }
const BLUE = '#1a73e8', TILE = 1400
const PLACES = [['Bago Aplaya', 60, -120], ['Talomo', 3300, -330], ['Dumalag', 4700, 480], ['Ecoland', 6550, -330], ['Times Beach', 7300, -170], ['Bucana', 8130, -560], ['Davao Gulf', 7600, 330], ['M. Roxas Ave', 9200, -2760]]

export function minimap(box, night) {
  const cv = box.querySelector('canvas'), c = cv.getContext('2d'), tile = document.createElement('canvas'), note = box.querySelector('p')
  tile.width = tile.height = TILE
  const road = []; for (let s = 0; s <= K.LEN; s += 10) { const p = K.at(s); road.push([p.x, p.z]) }
  const goal = K.at(K.GOAL)
  let data = null, C = DAY, isNight = null, W = 0, H = 0, D = 1, cx = 1e9, cz = 1e9, wait = 0, clock = 0
  fetch('assets/map.json').then((r) => r.json()).then((d) => { data = d; W = 0 }).catch((e) => console.warn('Map unavailable', e))

  const trace = (x, g) => { x.moveTo(g[0], g[1]); for (let i = 2; i < g.length; i += 2) x.lineTo(g[i], g[i + 1]) }
  const line = (x, from, to, color, wide) => { x.beginPath(); for (let i = Math.max(0, Math.floor(from / 10)), n = Math.min(road.length - 1, Math.ceil(to / 10)), a = i; i <= n; i++) i === a ? x.moveTo(...road[i]) : x.lineTo(...road[i]); x.strokeStyle = color; x.lineWidth = wide; x.stroke() }
  // the country under it all; m: metres for one pixel
  function country(x, m, box4) {
    x.fillStyle = C.water; x.fillRect(box4[0], box4[1], box4[2], box4[3]); x.lineJoin = x.lineCap = 'round'; if (!data) return
    const fill = (list, color) => { x.beginPath(); for (const g of list) { trace(x, g); x.closePath() } x.fillStyle = color; x.fill() }
    const stroke = (list, color, wide) => { x.beginPath(); for (const g of list) trace(x, g); x.strokeStyle = color; x.lineWidth = wide; x.stroke() }
    fill([data.land], C.land); fill(data.park, C.park); fill(data.water, C.water); stroke(data.river, C.water, Math.max(26, 2 * m))
    if (m < 4) { stroke(data.small, C.edge, 9); stroke(data.small, C.small, 6.5); stroke(data.mid, C.edge, 15); stroke(data.mid, C.mid, 12) }
    for (const s of [7431, K.ROXAS]) { const p = K.at(s, -29); x.beginPath(); x.arc(p.x, p.z, 29, 0, 7); x.strokeStyle = C.bigEdge; x.lineWidth = 20; x.stroke(); x.strokeStyle = C.big; x.lineWidth = 16; x.stroke(); x.fillStyle = C.park; x.fill() }
    stroke(data.big, C.bigEdge, Math.max(20, 2.2 * m)); stroke(data.big, C.big, Math.max(16, 1.3 * m))
  }
  const words = (x, t, px, py, size) => { x.font = `700 ${size}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = size / 4; x.strokeStyle = C.halo; x.strokeText(t, px, py); x.fillStyle = C.text; x.fillText(t, px, py) }
  const pin = (x, px, py, r) => { x.beginPath(); x.arc(px, py - r * 1.9, r, Math.PI * 0.86, Math.PI * 2.14); x.lineTo(px, py); x.closePath(); x.fillStyle = '#ea4335'; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = r * 0.25; x.stroke(); x.beginPath(); x.arc(px, py - r * 1.9, r * 0.4, 0, 7); x.fillStyle = '#fff'; x.fill() }
  const arrow = (x, px, py, turn, r) => { x.save(); x.translate(px, py); x.rotate(turn); x.beginPath(); x.moveTo(0, -r); x.lineTo(r * 0.78, r * 0.85); x.lineTo(0, r * 0.42); x.lineTo(-r * 0.78, r * 0.85); x.closePath(); x.fillStyle = BLUE; x.strokeStyle = '#fff'; x.lineWidth = r * 0.34; x.lineJoin = 'round'; x.stroke(); x.fill(); x.restore() }

  function resize() {
    D = Math.min(2, devicePixelRatio || 1); W = Math.round(cv.clientWidth * D); H = Math.round(cv.clientHeight * D); if (!W) return
    cv.width = W; cv.height = H; cx = 1e9
  }

  // enemies: [mesh, colour] of everybody who hunts the rider
  return function update(dt, r, enemies) {
    clock += dt; if ((wait -= dt) > 0) return; wait = 1 / 15
    if (night() !== isNight) { isNight = night(); C = isNight ? NIGHT : DAY; W = 0 }
    if (!W || Math.round(cv.clientWidth * D) !== W || Math.round(cv.clientHeight * D) !== H) { resize(); if (!W) return }
    if (Math.hypot(r.x - cx, r.z - cz) > 280) {
      cx = Math.round(r.x); cz = Math.round(r.z); const x = tile.getContext('2d'); x.setTransform(1, 0, 0, 1, TILE / 2 - cx, TILE / 2 - cz); country(x, 1, [cx - TILE / 2, cz - TILE / 2, TILE, TILE])
    }
    const mid = W / 2, ring = 6 * D, R = mid - ring, mx = mid, my = W * 0.62, scale = W / (250 + 130 * K.smooth(8, 40, r.v)), sin = Math.sin(-r.h), cos = Math.cos(-r.h)
    const rim = ([a, b], q) => { const d = Math.hypot(a - mid, b - mid), k = Math.min(1, (R - q) / Math.max(d, 1)); return [mid + (a - mid) * k, mid + (b - mid) * k] }        // out of view: at the edge, in the right direction
    const spot = (px, pz) => { const a = (px - r.x) * scale, b = (pz - r.z) * scale; return [mx + a * cos - b * sin, my + a * sin + b * cos] }
    c.setTransform(1, 0, 0, 1, 0, 0); c.save(); c.beginPath(); c.clearRect(0, 0, W, H); c.arc(mid, mid, R + D, 0, 7); c.clip(); c.fillStyle = C.water; c.fillRect(0, 0, W, H)
    c.save(); c.translate(mx, my); c.rotate(-r.h); c.scale(scale, scale); c.translate(-r.x, -r.z); c.drawImage(tile, cx - TILE / 2, cz - TILE / 2); c.lineJoin = c.lineCap = 'round'
    line(c, r.s - 300, K.LEN, C.bigEdge, 20); line(c, r.s - 300, K.LEN, C.big, 16); line(c, r.s - 300, Math.min(K.GOAL, r.s + 700), '#fff', 24); line(c, r.s - 300, r.s, C.done, 16); line(c, r.s, Math.min(K.GOAL, r.s + 700), BLUE, 16); c.restore()
    for (const [t, px, pz] of PLACES) { const [a, b] = spot(px, pz); if (a > -40 && a < W + 40 && b > -10 && b < H + 10) words(c, t, a, b, 10 * D) }
    for (const [mesh, color] of enemies) { const q = 4.5 * D, [a, b] = rim(spot(mesh.position.x, mesh.position.z), q + D); c.beginPath(); c.arc(a, b, q, 0, 7); c.fillStyle = color ?? (clock * 5 % 2 < 1 ? '#ff2d2d' : '#2d6bff'); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.6 * D; c.stroke() }
    const q = 5.5 * D, [gx, gz] = rim(spot(goal.x, goal.z), 4 * D); pin(c, gx, Math.max(gz, mid - R + q * 3.1), q); arrow(c, mx, my, 0, 9 * D); c.restore()

    const arc = (share, color, wide) => { c.beginPath(); c.arc(mid, mid, R + ring / 2 - D / 2, -Math.PI / 2, -Math.PI / 2 + share * Math.PI * 2); c.strokeStyle = color; c.lineWidth = wide; c.stroke() }
    c.lineCap = 'butt'; arc(1, '#15171b', ring); arc(K.clamp(r.s / K.GOAL, 0, 1), '#ffd166', ring - 2 * D)

    const left = Math.max(0, K.GOAL - r.s), share = Math.round(r.s / K.GOAL * 100)
    box.setAttribute('aria-valuenow', Math.min(100, share)); note.textContent = left > 0 ? `${left < 1000 ? `${Math.round(left / 10) * 10} m` : `${(left / 1000).toFixed(1)} km · ${Math.max(1, Math.round(left / (18 + r.v * 0.45) / 60))} min`}` : 'Exit!'
  }
}
