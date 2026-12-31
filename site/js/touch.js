// PHONE: steering by dragging the left thumb, buttons for the right one, the throttle opens by itself. The buttons press the same keys as a keyboard, so the game has only one set of rules.
import { opt, buzz } from './settings.js'
const Q = new URLSearchParams(location.search)
export const PHONE = Q.has('touch') || matchMedia('(hover: none) and (pointer: coarse)').matches
export const pad = { steer: 0, tilt: 0 }

export function touchControls(down, act) {
  if (!PHONE) return
  document.body.classList.add('touch')
  const zone = document.querySelector('#steer'), knob = document.querySelector('#knob'), base = document.querySelector('#stick'); let id = null, x0 = 0
  const move = (e) => { if (e.pointerId !== id) return; const reach = 58, d = e.clientX - x0; if (Math.abs(d) > reach * 1.25) x0 = e.clientX - Math.sign(d) * reach * 1.25; const v = Math.max(-1, Math.min(1, d / reach)); pad.steer = Math.sign(v) * Math.abs(v) ** 1.35; knob.style.transform = `translateX(${v * 44}px)` }     // fine near the middle, full lock at the end
  const free = (e) => { if (e && e.pointerId !== id) return; id = null; pad.steer = 0; knob.style.transform = ''; base.style.transform = ''; base.classList.remove('on') }
  zone.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; x0 = e.clientX; zone.setPointerCapture?.(id); const b = zone.getBoundingClientRect(), r = base.offsetWidth / 2; base.style.transform = `translate(${Math.max(8, Math.min(b.width - 2 * r - 4, e.clientX - b.left - r)) - base.offsetLeft}px,${Math.max(0, Math.min(b.height - base.offsetHeight, e.clientY - b.top - base.offsetHeight / 2)) - base.offsetTop}px)`; base.classList.add('on') })
  zone.addEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(n, free)
  for (const b of document.querySelectorAll('#touch button')) {
    const key = b.dataset.key, name = b.dataset.act, up = () => { b.classList.remove('on'); if (key) down.delete(key) }
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('on'); buzz(8); if (key) { b.setPointerCapture?.(e.pointerId); down.add(key) } else act[name]() })
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, up)
  }
  addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('blur', () => free())
  for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, (e) => e.preventDefault(), { passive: false })
}

// TILT: the phone is the handlebar. How far its right edge hangs down, from the direction of gravity, so it works upright, sideways either way round and lying back
let felt = false
export function roll(beta, gamma, angle) {
  const D = Math.PI / 180, b = beta * D, g = gamma * D, a = angle * D, down = Math.cos(b) * Math.sin(g) * Math.cos(a) + Math.sin(b) * Math.sin(a)
  return Math.asin(Math.max(-1, Math.min(1, down))) / D
}
function feel(e) {
  if (e.beta === null || e.gamma === null) return
  felt = true; const r = roll(e.beta, e.gamma, screen.orientation?.angle ?? window.orientation ?? 0), v = Math.min(1, Math.max(0, Math.abs(r) - 2) / (opt.lock - 2))          // 2 degrees of rest in the middle
  pad.tilt = Math.sign(r) * v ** 1.2
}
// has to start from a tap: iPhones ask the player first. False: refused, or no sensor
export async function tiltOn() {
  const E = window.DeviceOrientationEvent
  if (E?.requestPermission && await E.requestPermission().catch(() => 'denied') !== 'granted') return false
  addEventListener('deviceorientation', feel)
  for (let i = 0; i < 12 && !felt; i++) await new Promise((ok) => setTimeout(ok, 100))
  return felt
}

// full screen and sideways, where the phone allows it. iPhones have no full screen for pages: there the game goes to the home screen
const full = () => document.fullscreenElement || document.webkitFullscreenElement
export function fullScreen(tell) {
  const d = document.documentElement, go = d.requestFullscreen || d.webkitRequestFullscreen
  if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) return
  if (!go) { tell('On iPhone: tap Share, then Add to Home Screen. Open the game from there for full screen.'); return }
  if (full()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return }
  Promise.resolve(go.call(d, { navigationUI: 'hide' })).then(() => PHONE && screen.orientation?.lock?.('landscape')?.catch?.(() => {})).catch(() => tell('This browser did not allow full screen.'))
}
export function onFull(show) { for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => show(!!full())) }
export function wide() { if (!PHONE || full()) return; const p = document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); p?.then?.(() => screen.orientation?.lock?.('landscape')?.catch?.(() => {})).catch(() => {}) }

// a narrow picture would show only a strip of the road: open the lens upwards until enough of it is in view
export function lens(camera) {
  const plain = camera.updateProjectionMatrix.bind(camera), D = Math.PI / 180
  camera.updateProjectionMatrix = () => { const f = camera.fov; if (camera.aspect < 1) camera.fov = Math.min(97, 2 * Math.atan(Math.tan(f * D / 2) * (1 / camera.aspect) ** 0.72) / D); plain(); camera.fov = f }
}
