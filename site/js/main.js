import { fractureView, hospitalBill } from './fracture.js'
let drawBreak
fractureView().then(view => { drawBreak = view }).catch(error => console.warn('Fracture view unavailable', error))
// THE GAME: Coastal Road Kamote — input, camera, menu, stunts, Tatay D boss chase, automatic quality.
import * as THREE from 'three'
import * as K from './route.js'
import { Ride } from './ride.js'
import { pilot } from './pilot.js'
import { Picture } from './picture.js'
import { light, ground, rider } from './world.js'
import { traffic } from './traffic.js'
import { Ragdoll } from './ragdoll.js'
import { Cutscene } from './cutscene.js'
import { Pursuit } from './pursuit.js'
import { minimap } from './minimap.js'
import { opt, show, note, settings, buzz } from './settings.js'
import { PHONE, pad, tiltOn, touchControls, wide, lens, fullScreen, onFull } from './touch.js'
import { Sound } from './sound.js'

const Q = new URLSearchParams(location.search), BOT = Q.has('bot'), STILL = Q.has('man')
const $ = (q) => document.querySelector(q), canvas = $('#c'), { clamp } = K, ease = (rate, dt) => 1 - Math.exp(-rate * dt)
const wanted = $('#wanted')
wanted.innerHTML = '<svg aria-hidden="true" viewBox="0 0 32 32"><path d="M16 2 20.3 11 30.4 12.3 23 19.3 24.9 29.5 16 24.5 7.1 29.5 9 19.3 1.6 12.3 11.7 11Z"/></svg>'.repeat(5)
function setWanted(level) {
  if (wanted.getAttribute('aria-valuenow') === String(level)) return
  wanted.setAttribute('aria-valuenow', level)
  for (let i=0; i<5; i++) wanted.children[i].classList.toggle('lit', i<level)
}
const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false })
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.1, 9000), picture = new Picture(renderer, scene, camera, PHONE)
lens(camera)
const sun = light(scene, renderer), coastal = ground(scene), man = rider(scene), roadTraffic = traffic(scene), sfx = new Sound(), doll = new Ragdoll(scene, man), cut = new Cutscene(scene, man, roadTraffic, camera, picture, sfx), hunt = new Pursuit(scene, camera, picture, renderer, roadTraffic, { get s() { return ride.r.s }, get t() { return ride.r.t } })

// day or night: chosen in the menu, seen at once behind it, kept for the next visit
let night = Q.has('night'); if (!night) try { night = localStorage.getItem('time') === 'night' } catch { /* private window: day */ }
function setNight(on) {
  night = on; sun.night(on); picture.mat.uniforms.uLight.value = on ? 1.5 : 1.22
  for (const b of document.querySelectorAll('#time button')) b.setAttribute('aria-pressed', String((b.value === 'night') === on))
}
$('#time').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; setNight(b.value === 'night'); try { localStorage.setItem('time', b.value) } catch { /* not kept */ } })
setNight(night)

let mode = 'menu', shake = 0, snap = true, bannerT = 0, helmetCam = false, countDown = 0, wonT = 0
let crash = null, spin = 1
const total = { crashes: 0, hospital: 0, bill: 0, fines: 0 }, eyeAt = new THREE.Vector3(), CAUSE = { taxi: 'a taxi', jeepney: 'a jeepney', van: 'a delivery van', car: 'a car', runner: 'a jogger', cyclist: 'a cyclist', lto: 'an LTO checkpoint', checkpoint: 'a Coastal Patrol checkpoint', patrol: 'a Coastal Patrol big bike' }
const showBanner = (txt, col = '#ffb35c') => {
  const b = $('#banner'); b.textContent = txt; b.style.color = col; b.style.opacity = '1'; bannerT = 2.4
}

const ride = new Ride((name, data) => {
  if (name === 'hump' && data > .1) {
    shake = Math.min(.5,data*.05)
    sfx.thud(data)
    showBanner('HUMP  -' + Math.round(data*3.6) + ' km/h','#ffd166')
  }
  if (name === 'full') { sfx.bossAlert(); if (PHONE) buzz([80, 40, 80]); showBanner('TAUNT METER FULL! NOW THEY CAN CATCH YOU', '#ff3b3b') }
  if (name === 'cool') showBanner('LUMAMIG NA SILA. SAFE FROM ARREST', '#4ade80')
  if (name === 'finish') {
    wonT = 3; roadTraffic.boss.active = false; $('#boss').style.display = 'none'; sfx.nearmiss(); meme(['cheer', 'galing'], { first: true }); showBanner('NAKALABAS KA! ROXAS EXIT', '#4ade80')
    say(`NAKALABAS KA! You took the Roxas exit in ${Math.floor(data / 60)}:${(data % 60).toFixed(1).padStart(4, '0')}. Banked Score: ${Math.round(ride.score)} (${ride.nearMisses} passes, ${ride.falls} crashes, ${peso(total.bill)} repairs, ${peso(total.hospital)} hospital, ${peso(total.fines)} tickets).`, 'Ride again')
  }
  if (name === 'land') shake = Math.min(1, data / 30)
  if (name === 'fall') {
    shake = 0.9; crash = { ...data, over: false, shown: 0 }; total.crashes++; if (helmetCam) man.setHelmetCam(false)
    man.pose({ ...ride.r, v: data.speed }); doll.start({ ...ride.r, v: data.speed }, data.hit); spin = data.hit.side; eyeAt.copy(camera.position)
    const why = typeof data === 'object' ? data.why : data
    const lost = typeof data === 'object' ? data.lost : 0
    showBanner(lost > 0 ? `SAYANG! -${lost} (${String(why).toUpperCase()})` : `CRASHED (${String(why).toUpperCase()})!`, '#ff4d4d')
  }
  if (name === 'bank') { sfx.nearmiss(); showBanner(`BANKED +${data}`, '#4ade80') }
  if (name === 'scrape') shake = 0.35
})

const map = minimap($('#map'), () => night)
const down = new Set(), on = (...k) => (k.some((x) => down.has(x)) ? 1 : 0)
addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ShiftLeft', 'ShiftRight'].includes(e.code) && mode === 'play') e.preventDefault()
  down.add(e.code)
  if (mode === 'cut') { if (['Space', 'Enter', 'Escape'].includes(e.code) && !e.repeat && cut.t > 0.6) { e.preventDefault(); cut.end() } return }
  if (mode === 'crash') { if (['Space', 'Enter'].includes(e.code) && !e.repeat && crash.shown > 0.5) { e.preventDefault(); getUp() } return }
  if (ride.down && mode === 'play' && ['Space', 'Enter'].includes(e.code) && !e.repeat && (crash?.replay || doll.t > 0.7)) { if (crash?.replay) crash.replay.time = 2; else showDamage(); return }
  if (e.code === 'KeyR' && mode === 'play' && !ride.down) { ride.reset(ride.r.s, 10); snap = true }
  if (e.code === 'KeyC' && mode === 'play') { helmetCam = !helmetCam; man.setHelmetCam(helmetCam); snap = true }
  if (e.code === 'KeyB' && mode === 'play') { const amt = ride.bank(); if (amt > 0) { sfx.nearmiss(); meme(amt >= 1000 ? ['cheer'] : ['ding'], { vol: 0.7 }); showBanner(`BANKED +${amt}`, '#4ade80') } }
  if (e.code === 'KeyT' && !e.repeat) taunt()
  if (e.code === 'KeyM' && !e.repeat && mode === 'play') { flip('memes'); showBanner('MEMES ' + opt.memes.toUpperCase(), '#ffd166') }
  if (e.code === 'KeyN' && !e.repeat && (mode === 'play' || mode === 'crash' || mode === 'cut')) { flip('music'); showBanner('MUSIC ' + opt.music.toUpperCase(), '#ffd166') }
  if (e.code === 'Escape' && mode === 'play') pause()
})
addEventListener('keyup', (e) => down.delete(e.code))
addEventListener('blur', () => { down.clear(); if (mode === 'play' && !BOT) pause() })

// THE MEMES: one line at a time, never the same twice in a row, never over the narrator. M switches them off (for videos that have to be free of other people's sounds)
const LINE = { ulit: 'ULIT-ULITIN KO PA BA?', galing: 'GALING MO!', gasp: '', ding: '', cheer: '', bangkay: 'DADAAN SILA SA IBABAW NG AKING BANGKAY!', talon: 'GE, TALON! UNA ULO!', aray: 'ARAY KO!', finish: 'WALA NA, FINISH NA!', tawa: '', oops: 'OOPS! TAMA NA!', gigil: 'HA! NANGGIGIGIL KA?', paano: 'PAANO MO NASABI?', biro: 'NAGBIBIRO LANG AKO!', problema: 'PARANG MAY PROBLEMA KA?', hoy: 'HOY!', dun: '', kamote: 'SA KAMOTE RIN TAYO MAMAMATAY!' }
let lastMeme = '', memeT = 0, stunt = '', stuntT = 0, tauntT = 0, near = false, cutName = ''; const told = {}
function meme(names, { chance = 1, delay = 0, vol = 0.8, first = false } = {}) {
  if (BOT || opt.memes === 'off' || Math.random() > chance) return false
  const pool = names.filter((n) => n !== lastMeme), n = pool.length ? pool[Math.random() * pool.length | 0] : names[0]
  if (!sfx.talk('meme/' + n, vol, delay, first)) return false
  lastMeme = n; if (LINE[n]) { $('#meme').textContent = LINE[n]; $('#meme').classList.add('on'); memeT = 1.9 + delay } return true
}
function memeStep(dt) {
  if (memeT > 0 && (memeT -= dt) <= 0) $('#meme').classList.remove('on')
  const r = ride.r, now = mode === 'play' && !ride.down && !countDown ? (r.superman > 0.6 ? 'superman' : r.stand > 0.6 ? 'stand' : r.wheelie > 0.6 ? 'wheelie' : '') : ''
  if (now !== stunt) { stunt = now; stuntT = 0 } else if (now) {
    const was = stuntT; stuntT += dt                                                       // half a second in: it is a stunt, not a slip; the same one not again for 9 s
    if (was < 0.5 && stuntT >= 0.5 && ride.time - (told[now] ?? -99) > 9 && meme({ superman: ['bangkay'], stand: ['talon'], wheelie: ['cheer'] }[now])) told[now] = ride.time
  }
  const b = roadTraffic.boss, close = b.active && b.distBehind < 32; if (close && !near) meme(['dun'], { vol: 0.6 }); near = close
  tauntT = Math.max(0, tauntT - dt); r.taunt = K.smooth(0, 0.18, tauntT) * (1 - K.smooth(1.15, 1.4, tauntT))
}
function taunt() {
  if (mode !== 'play' || ride.down || countDown > 0 || tauntT > 0) return
  tauntT = 1.4; meme(['gigil', 'paano', 'biro', 'problema', 'hoy'], { vol: 0.95, first: true })
  const who = roadTraffic.provoke(ride), pts = Math.round(({ patrol: 150, boss: 300, car: 50 }[who] ?? 0) * ride.gain); ride.tease(who === 'patrol' || who === 'boss' ? 0.20 : who ? 0.12 : 0.05)
  if (ride.hot) { if (pts) { ride.unbanked += pts; ride.chainT = 4 } } else if (pts) { ride.unbanked += pts; ride.chainT = 4; showBanner(`${{ patrol: 'ASAR NA ANG COASTAL PATROL!', boss: 'INASAR MO SI TATAY!', car: 'ASAR!' }[who]} +${pts}`, '#ff9142') } else showBanner('WALANG NAKARINIG...', '#cfc9bd')
}

function input() {
  const k = ride.keys
  k.steer = clamp(on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') + (opt.steer === 'tilt' ? pad.tilt : pad.steer), -1, 1)
  k.pedal = PHONE ? 1 - on('KeyS', 'ArrowDown') : on('KeyW', 'ArrowUp')
  k.brake = on('KeyS', 'ArrowDown')
  k.jump = on('Space')
  k.superman = on('ShiftLeft', 'ShiftRight', 'KeyE')
  k.stand = on('KeyQ', 'KeyF')
}

const look = { yaw: 0, pitch: 0, tx: 0, ty: 0, lx: 0, ly: 0, idle: 9, home: false }
canvas.addEventListener('click', () => { if (mode === 'cut' && cut.t > 0.6) cut.end(); else if (PHONE && mode === 'play' && ride.down) press('Space') })
addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== canvas) return
  look.tx = clamp(look.tx + e.movementX * 0.0021, -3, 3)
  look.ty = clamp(look.ty - e.movementY * 0.0021, -0.5, 0.5)
  look.idle = 0; look.home = false
})
function mouse(dt) {
  look.yaw = (look.tx + look.lx) / 2; look.pitch = (look.ty + look.ly) / 2
  look.lx = look.tx; look.ly = look.ty; look.idle += dt
  if (look.idle > 2.2 && ride.r.v > 3 && (Math.abs(look.tx) > 0.35 || Math.abs(look.ty) > 0.25)) look.home = true
  if (look.home) {
    const k = ease(1.8, dt); look.tx -= look.tx * k; look.ty -= look.ty * k
    if (Math.abs(look.tx) + Math.abs(look.ty) < 0.006) look.home = false
  }
}

let raw = true
function lock() {
  if (navigator.webdriver || BOT || STILL || PHONE || !canvas.requestPointerLock) return
  const p = raw ? canvas.requestPointerLock({ unadjustedMovement: true }) : canvas.requestPointerLock()
  p?.catch?.((e) => {
    if (raw && e.name === 'NotSupportedError') { raw = false; lock() }
    else setTimeout(() => { if (mode === 'play' && !document.pointerLockElement) canvas.requestPointerLock()?.catch?.(() => {}) }, 1450)
  })
}
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && mode === 'play') pause() })

const say = (text, button) => { $('#text').textContent = text; $('#go').textContent = button }
function setMode(m) {
  mode = m; document.body.classList.toggle('play', m === 'play')
  if (m !== 'play') { document.exitPointerLock?.(); $('#go').focus() }
}
let opened = false
function play() {
  sfx.init()
  sfx.setMusic(opt.music === 'on' && !BOT)
  if (mode === 'end' || mode === 'menu') {
    sfx.restartMusic()
    doll.stop(); crash = null; total.crashes = total.hospital = total.bill = total.fines = 0; for (const k in told) delete told[k]; tauntT = 0; hunt.reset(); ride.start(); roadTraffic.reset(); look.tx = look.ty = 0; snap = true
    $('#boss').style.display = 'none'
    countDown = BOT || STILL ? 0 : 2.6
    if (!opened && !BOT) { opened = true; setMode('play'); lock(); playScene('intro', () => {}); return }       // once per visit
  }
  setMode('play'); lock()
}
// the damage screen: what the rag doll went through, and what the bike will cost
const WORD = { head: ['Okay', 'Bukol (bump)', 'Sugat (cut)', 'Concussion'], limb: ['Okay', 'Gasgas (scraped)', 'Pasa (bruised)', 'Bali (broken)'] }
const PART = { head: 'Head', chest: 'Chest', armL: 'Left arm', armR: 'Right arm', hips: 'Hips', legL: 'Left leg', legR: 'Right leg' }, peso = (n) => '₱' + n.toLocaleString('en-US')
function showDamage() {
  if (mode !== 'play' || !ride.down) return
  document.body.classList.remove('fracture')
  crash.replay = null
  if (crash.why === 'patrol' && !crash.impounded && !BOT) {
    crash.impounded = true
    doll.dots.visible = false
    playScene('impound', () => showDamage())
    return
  }
  $('#up').textContent = crash.impounded ? 'Ride again' : 'Get back up'
  $('#ouch').textContent = crash.impounded ? 'Impounded!' : 'Semplang!'
  const d = doll.report(); if (Object.values(d.body).includes(3)) meme(['finish'], { delay: 0.2 })
  const hospital = hospitalBill(d.body)
  total.hospital += hospital
  $('#hospital').textContent = peso(hospital)
  $('#combined').textContent = peso(hospital + d.bill)
  total.bill += d.bill; crash.shown = 0
  $('#why').textContent = `You hit ${CAUSE[crash.why] || crash.why} at ${Math.round(crash.speed * 3.6)} km/h and flew ${Math.round(d.thrown)} m.`
  $('#injuries').replaceChildren(...Object.keys(PART).map((k) => { const li = document.createElement('li'), n = document.createElement('span'), v = document.createElement('b'); n.textContent = PART[k]; v.textContent = WORD[k === 'head' ? 'head' : 'limb'][d.body[k]]; v.dataset.hurt = d.body[k]; li.append(n, v); return li }))
  for (const k in PART) $(`#fig-${k}`).dataset.hurt = d.body[k]
  $('#parts').replaceChildren(...d.bike.map(([n, p]) => { const li = document.createElement('li'), x = document.createElement('span'), v = document.createElement('b'); x.textContent = n; v.textContent = peso(p); li.append(x, v); return li }))
  $('#bill').textContent = peso(d.bill); $('#health').textContent = `${d.health}%`; $('#healthBar').style.transform = `scaleX(${d.health / 100})`; $('#healthBar').dataset.hurt = d.health > 75 ? 1 : d.health > 45 ? 2 : 3
  $('#lost').textContent = crash.lost > 0 ? `${crash.lost.toLocaleString('en-US')} unbanked points lost` : 'No points lost'
  $('#sofar').textContent = `This ride: ${total.crashes} ${total.crashes === 1 ? 'crash' : 'crashes'}, ${peso(total.bill)} repairs, ${peso(total.hospital)} hospital`
  $('#helmet').hidden = d.body.head < 1
  mode = 'crash'; document.body.classList.remove('play'); document.body.classList.add('crash'); document.exitPointerLock?.(); down.clear(); $('#up').focus({ preventScroll: true })
}
function getUp() {
  if (mode !== 'crash') return
  document.body.classList.remove('crash')
  if (crash.impounded) { mode = 'end'; play(); return }
  standUp(); setMode('play'); lock()
}
function standUp() { doll.stop(); ride.recover(); roadTraffic.clear(ride); crash = null; snap = true; if (helmetCam) man.setHelmetCam(true) }
$('#up').addEventListener('click', () => { wide(); if (crash?.shown > 0.5) getUp() })

function pause() { say('Paused. Tatay D is waiting on the highway.', 'Ride on'); setMode('pause') }
$('#go').addEventListener('click', async () => {
  wide(); if (opt.steer !== 'tilt' || !PHONE) { play(); return }
  sfx.init(); $('#go').disabled = true; const failed = await tiltFails(); $('#go').disabled = false          // sound and sensor both need this tap
  play(); if (failed) showBanner(failed, '#ffd166')
})
const press = (code) => dispatchEvent(new KeyboardEvent('keydown', { code }))
const screenButton = () => fullScreen((t) => { if (mode === 'play') showBanner(t, '#ffd166'); else $('#text').textContent = t })
$('#full').addEventListener('click', screenButton); onFull((on) => { document.body.classList.toggle('full', on); $('#full').textContent = on ? 'Exit full screen' : 'Full screen' })
touchControls(down, { full: screenButton, taunt, bank: () => press('KeyB'), pause: () => { if (mode === 'play' && !ride.down) pause() } })
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !BOT) pause() })
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); say('The graphics of this device gave up. Load the page again.', 'Load again'); setMode('pause'); $('#go').onclick = () => location.reload() })
const set = settings(async (name) => {
  if (name === 'music') sfx.setMusic(opt.music === 'on')
  if (name === 'graphics') quality()
  if (name === 'steer' && opt.steer === 'tilt') { const failed = await tiltFails(); note(failed || 'Hold the phone like a handlebar and turn it left or right.') }
})
const flip = (name) => set(name, opt[name] === 'on' ? 'off' : 'on')
// tilt chosen but not possible: the thumb steers this time, the choice stays saved
async function tiltFails() { if (opt.steer !== 'tilt' || await tiltOn()) return ''; opt.steer = 'thumb'; show(); return 'No tilt sensor or no permission. Steering by thumb.' }

const eye = new THREE.Vector3(), aim = new THREE.Vector3(), ahead = new THREE.Vector3()
let dir = 0, high = 0
function follow(dt) {
  const r = ride.r, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), speed = K.smooth(4, 34, r.v)
  if (snap) { dir = r.h; high = r.y }
  dir += wrap(r.h + 0.25 * wrap(K.heading(K.wrapS(r.s + 12)) - r.h) - dir) * ease(6, dt)
  high += (r.y - high) * ease(r.air ? 7 : 16, dt)
  const a = dir + look.yaw + (on('KeyV') ? Math.PI : 0)          // V: look back
  if (helmetCam) {
    const p = r.pitch, hx = r.x + Math.sin(r.h) * 0.28, hz = r.z - Math.cos(r.h) * 0.28
    eye.set(hx, high + 1.46 - 0.35 * r.superman + 0.35 * r.stand, hz)
    camera.position.copy(eye)
    aim.set(hx + Math.sin(a) * 6, eye.y + Math.sin(look.pitch + p * 0.4) * 3 - 0.2, hz - Math.cos(a) * 6)
    camera.lookAt(aim)
    camera.fov += (76 - camera.fov) * (snap ? 1 : ease(4, dt))
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); snap = false
    return
  }
  const back = 4.3 + 1.2 * speed, tilt = -0.20 + look.pitch
  eye.set(r.x - Math.sin(a) * Math.cos(tilt) * back, high + 1.75 - Math.sin(tilt) * back, r.z + Math.cos(a) * Math.cos(tilt) * back)
  eye.y = Math.max(eye.y, K.ground(eye.x, eye.z) + 0.5)
  shake *= Math.exp(-6 * dt); eye.y += Math.sin(ride.time * 60) * 0.06 * shake
  camera.position.copy(eye)
  aim.set(r.x + Math.sin(a) * 4, high + 1.3 + Math.sin(tilt) * 2, r.z - Math.cos(a) * 4)
  camera.lookAt(aim)
  camera.rotateZ(-r.lean * 0.13 + Math.sin(ride.time * 9) * 0.004 * (r.chased ?? 0))          // leans into the bend with him, nervous when they are close
  const fov = 64 + 16 * speed + 6 * r.superman + 5 * (r.chased ?? 0)
  camera.fov += (fov - camera.fov) * (snap ? 1 : ease(3, dt))
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(); snap = false
}

let copLine = 0
function playScene(name, after) {
  sfx.hush?.(); $('#meme').classList.remove('on'); memeT = tauntT = 0
  if (helmetCam) man.setHelmetCam(false)
  $('#banner').style.opacity = '0'; mode = 'cut'; cutName = name; hunt.reset()
  cut.start(name, ride.r, () => { cutName = ''; mode = 'play'; down.clear(); ride.safe = Math.max(ride.safe, ride.time + 1.5); snap = true; look.tx = look.ty = 0; if (helmetCam) man.setHelmetCam(true); if (name !== 'impound') lock(); after() })
}

function handleTrafficEvent(ev, data) {
  if (ev === 'bump') {
    shake = 1; if (PHONE) buzz(60); sfx.thud(9); sfx.crash(); hunt.burst(data.x, K.axisY() + 0.7, data.z, ride.r.vx, ride.r.vz, 34); meme(['aray', 'hoy', 'oops', 'tawa'], { chance: 0.35 })
    showBanner(ride.asar > 0.7 ? 'BANGGA! METER ALMOST FULL' : 'BANGGA!', '#ff6b5a'); return
  }
  if (ev === 'honk') sfx.honk()
  else if (ev === 'nearmiss') {
    sfx.nearmiss()
    const tag = data.hapit ? 'HAPIT!' : 'CLOSE PASS'
    showBanner(`${tag} +${data.pts} (x${data.mult})`, data.hapit ? '#ffd166' : '#4ade80')
    meme(data.mult >= 4 ? ['ulit', 'cheer'] : data.hapit ? ['gasp', 'galing', 'ding', 'ulit'] : ['ding', 'gasp'], { chance: data.hapit ? 0.85 : 0.3 })
  }
  else if (ev === 'patrol') {
    ride.pursuit(data)
    if (data === 'start' && !BOT) { playScene('patrol', () => showBanner('COASTAL PATROL IS CHASING YOU!', '#ffd21c')); return }
    const [txt, col] = { start: ['COASTAL PATROL BIG BIKE ON YOUR TAIL!', '#ffd21c'], more: ['ANOTHER COASTAL PATROL BIKE JOINED!', '#ffd21c'], flank: ['"ITABI MO!" STOP ON THE RED PATH, OR RUN', '#ffd21c'], huli: ['HULI KA! COASTAL PATROL GOT YOU', '#ff4d4d'], escape: ['NAKALUSOT! COASTAL PATROL DROPPED BACK', '#4ade80'], blockR: ['ROADBLOCK AHEAD: STAY LEFT', '#ff9142'], blockL: ['ROADBLOCK AHEAD: STAY RIGHT', '#ff9142'], blockpass: ['LUSOT SA ROADBLOCK! +200', '#4ade80'], ticket: ['TICKET: ₱500. SIGE, LARGA!', '#ffd21c'] }[data]
    showBanner(txt, col); if (data === 'start') sfx.bossAlert()
    if (data === 'flank' && !BOT) { copLine = 1 + copLine % 4; sfx.talk('cop' + copLine, 1.0, 0, true) }                       // the loudhailer goes first
    if (data === 'ticket') { total.fines += 500; sfx.talk('cop_ticket', 1.0, 0, true) }
    if (data === 'escape') meme(['gigil', 'tawa'], { chance: 0.6 })
  }
  else if (ev === 'crash') { if (PHONE) buzz([90, 40, 140]); sfx.crash(); meme(['aray'], { delay: 0.75, first: true, vol: 0.9 }) }
  else if (ev === 'boss') {
    ride.wanted = 5
    const go = () => { showBanner('TATAY D IS BEHIND YOU. BANK YOUR POINTS!', '#ff3b3b'); $('#boss').style.display = 'block' }
    if (BOT) { sfx.bossAlert(); go(); return }
    playScene('boss', go)
  } else if (ev === 'caught') {
    sfx.crash()
    say(`NAHULI KA NI TATAY! Tatay D caught you at ${data.toFixed(1)}s. Banked Score: ${Math.round(ride.score)} (${ride.nearMisses} passes, ${ride.falls} crashes, ${peso(total.bill)} repairs, ${peso(total.hospital)} hospital, ${peso(total.fines)} tickets).`, 'Ride again')
    if (BOT) setMode('end')
    else playScene('impound', () => setMode('end'))
  }
}

// while the rider is down: slow at the blow, camera swings round to the body
function crashStep(dt) {
  if (mode === 'play' && !BOT && !crash.played && drawBreak && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const body = doll.report().body
    const part = ['legL','legR','armL','armR','chest','hips'].find(key => body[key] === 3)
    if (part) {
      crash.played = true
      crash.replay = { part, time: 0 }
      $('#fractureLabel').textContent = PART[part] + ' / Bali'
      document.body.classList.add('fracture')
    }
  }
  if (crash.replay) {
    const replay = crash.replay
    if (replay.time < .47 && replay.time + dt >= .47) sfx.snap()
    replay.time += dt
    if (replay.time < 1.94) return
    crash.replay = null
    document.body.classList.remove('fracture')
  }
  const k = dt * (doll.t < 0.35 ? 0.30 : doll.t < 0.9 ? 0.6 : 1); crash.shown += dt
  doll.step(k, roadTraffic.entities, (v) => { if (performance.now() - (crash.thud || 0) > 120) { crash.thud = performance.now(); sfx.thud(v) } })
  roadTraffic.update(k, ride, handleTrafficEvent)
  roadTraffic.falls.slide(doll,roadTraffic,k)
  // Frame the whole collision, including anyone hit by the sliding bike.
  const people = roadTraffic.falls.active
  aim.copy(doll.mid)
  for (const {doll:other} of people.values()) aim.add(other.mid)
  aim.divideScalar(people.size+1)
  let radius = aim.distanceTo(doll.mid)
  for (const {doll:other} of people.values()) radius=Math.max(radius,aim.distanceTo(other.mid))
  const a = ride.r.h + spin * Math.min(1.0, doll.t * 0.45)
  const extra = people.size ? Math.min(8,1.25+radius/Math.min(1,camera.aspect)) : 0
  const back = 4 + extra
  eye.set(aim.x - Math.sin(a)*back, K.axisY()+1.9+extra*.48, aim.z + Math.cos(a)*back)
  eyeAt.lerp(eye, ease(3 + 6 * Math.min(1, doll.t), dt))
  shake *= Math.exp(-5*dt)
  camera.position.copy(eyeAt)
  camera.position.y += Math.sin(doll.t * 70) * .07 * shake
  camera.fov += ((people.size ? 61 : 52) - camera.fov) * ease(3,dt)
  aim.y = Math.max(aim.y*.6 + K.axisY()*.4,K.axisY()+.3)
  camera.lookAt(aim)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  if (mode === 'play' && (doll.t > 4.2 || (doll.t > 2.0 && doll.speed < 0.6))) { if (BOT) standUp(); else showDamage() }
}

function step(dt, draw = true) {
  const lying = ride.down && (mode === 'play' || mode === 'crash')
  if (lying) crashStep(dt)
  else if (mode === 'play') {
    if (countDown > 0) {
      countDown -= dt
      const n = Math.ceil(countDown)
      showBanner(n > 0 ? `${n}...` : 'GO!', '#ffd166')
      ride.keys.pedal = ride.keys.brake = ride.keys.steer = 0
    } else {
      if (BOT) pilot(ride, roadTraffic.entities); else input()
      ride.update(dt)
      roadTraffic.update(dt, ride, handleTrafficEvent)
    }
  } else if (mode === 'menu') {
    look.tx = Math.sin(performance.now() / 6000) * 0.45
  }
  const r = ride.r
  memeStep(dt)
  if (mode === 'cut') cut.step(dt)                    // the scene has the camera; its last step gives the mode back
  if (mode === 'cut') camera.getWorldDirection(ahead).setY(0).normalize()
  else if (!ride.down) { mouse(dt); hunt.act(r, mode === 'play' ? roadTraffic.cops.filter((c) => c.state !== 'off').sort((x, y) => Math.abs(x.gap) - Math.abs(y.gap))[0] : null, dt); man.pose(r, ride.keys.brake, dt); follow(dt); hunt.step(dt); ahead.set(Math.sin(dir + look.yaw), 0, -Math.cos(dir + look.yaw)) }
  else camera.getWorldDirection(ahead).setY(0).normalize()
  sun.follow(camera.position, ahead); sun.lamps(man.g, mode === 'cut' ? K.locate(man.g.position.x, man.g.position.z).s : r.s, ride.down, mode === 'cut' ? camera : null)
  coastal.update(dt, camera, mode === 'cut' ? cut.s0 : r.s)
  const pursuing = roadTraffic.cops.filter(c => c.state !== 'off' && c.state !== 'drop')
  const cop = pursuing.sort((a, b) => Math.abs(a.gap) - Math.abs(b.gap))[0]
  sfx.update(r, mode === 'play' && !ride.down, roadTraffic.boss.distBehind, roadTraffic.boss.active, cop ? Math.abs(cop.gap) : 1e9, cop?.state === 'flank' || cop?.state === 'ram', !!ride.keys.pedal && !ride.keys.brake)
  sfx.updateMusic(mode, ride.down, cutName, roadTraffic.boss.active)

  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('#banner').style.opacity = '0' }
  $('#hud b').textContent = `${Math.round(r.v * 3.6)} km/h`
  const m = Math.floor(ride.time / 60), s = (ride.time % 60).toFixed(1).padStart(4, '0')
  $('#hud i').textContent = `${m}:${s}  |  BANKED ${Math.round(ride.score)}`
  const chainEl = $('#chain')
  if (ride.unbanked > 0) {
    chainEl.style.display = 'block'
    $('#chainVal').textContent = `+${Math.round(ride.unbanked)} x${ride.mult}${PHONE ? '' : ' [B]'}`
    $('#chainBar').style.transform = `scaleX(${clamp(ride.chainT / 4.0, 0, 1)})`
  } else {
    chainEl.style.display = 'none'
  }
  const st = r.superman > 0.5 ? 'SUPERMAN +16%' : r.stand > 0.5 ? 'STANDING STUNT' : r.wheelie > 0.5 ? 'WHEELIE' : ''
  $('#stunt').textContent = st
  $('#cops').style.display = cop ? 'block' : 'none'
  if (cop) $('#cops').textContent = `${PHONE ? 'PATROL' : 'COASTAL PATROL'} x${pursuing.length} ${cop.t < r.t ? '◀' : '▶'} ${Math.abs(cop.gap) < 3 ? 'BESIDE' : Math.max(1, Math.round(-cop.gap)) + ' m'}`
  const full = Math.round(ride.asar * 100), box = $('#asar'); box.setAttribute('aria-valuenow', full); box.classList.toggle('hot', ride.hot); box.classList.toggle('angry', !ride.hot && full >= 60)
  $('#asarBar').style.transform = `scaleX(${ride.asar})`; $('#asarX').textContent = ride.hot ? 'HULI MODE' : `x${ride.gain}`
  if (roadTraffic.boss.active) {
    const lat = roadTraffic.boss.t - r.t
    const arrow = lat < -0.6 ? '↙' : lat > 0.6 ? '↘' : '▼'
    $('#boss').textContent = `${arrow} TATAY D ${Math.round(roadTraffic.boss.distBehind)} m`
  }
  setWanted(ride.wanted)
  if (mode === 'play') map(dt, r, [...pursuing.map((c) => [c.mesh]), ...(roadTraffic.block.on ? [[roadTraffic.block.e.mesh, '#ff9142']] : []), ...(roadTraffic.boss.active ? [[roadTraffic.boss.mesh, '#d50000']] : [])])
  if (ride.won && mode === 'play' && (wonT -= dt) <= 0) setMode('end')
  if (draw && mode === 'play' && crash?.replay) drawBreak(renderer, crash.replay.part, crash.replay.time)
  else if (draw) { picture.draw(); hunt.mirror(r, mode === 'play' && !ride.down && countDown <= 0) }
}

const STEPS = PHONE ? [1, 0.85, 0.72, 0.6, 0.5, 0.4, 0.32] : [1, 0.85, 0.72, 0.6, 0.5], cost = (share) => 0.35 + 0.65 * share * share
let level = 0, code = 0, beat = 1 / 60
const listen = () => new Promise((ok) => {
  const t = []; let a = 0
  const f = (n) => { if (a) t.push((n - a) / 1000); a = n; t.length < 14 ? requestAnimationFrame(f) : ok(clamp(t.sort((x, y) => x - y)[5], 1 / 240, 1 / 50)) }
  requestAnimationFrame(f)
})
async function bench() {
  beat = await listen()
  const gl = renderer.getContext(), dot = new Uint8Array(4), finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot)
  let all = 1e9, own = 1e9
  picture.draw(); finish()
  for (let k = 0; k < 3; k++) {
    const t = performance.now(); for (let i = 0; i < 4; i++) picture.draw(); own = Math.min(own, (performance.now() - t) / 4); finish()
    all = Math.min(all, (performance.now() - t) / 4); await new Promise((ok) => setTimeout(ok, 8))
  }
  const room = beat > 0.012 ? beat * 860 : 14
  if (all <= room) return
  if (own > all * 0.6) { coastal.near = Math.min(coastal.near, 0.6); sunSmall() }
  else { level = STEPS.findIndex((s) => all * cost(s) <= room); if (level < 0) level = STEPS.length - 1; picture.size(STEPS[level]); if (level > 2) sunSmall() }
}
const count = { t: 0, n: 0, late: 0, wait: 2 }
function tune(dt) {
  if (opt.graphics !== 'auto' || dt > 0.25) return; if (count.wait > 0) { count.wait -= dt; return }
  count.t += dt; count.n++; if (dt > beat * 1.25 && dt > 0.0152) count.late++
  if (count.t < 1) return
  const late = count.late / count.n; count.t = count.n = count.late = 0
  if (late < 0.25) return; count.wait = 0.5
  if (code > dt * 0.6 && coastal.near > 0.4) { coastal.near -= 0.2; sunSmall() }          // first less scenery, then a smaller picture: a full graphics chip can look like slow code
  else if (level < STEPS.length - 1) { picture.size(STEPS[++level]); if (level > 2) sunSmall() }
}
function sunSmall(on = true) {
  const px = on ? 1024 : 2048; coastal.plain(on)
  scene.traverse((o) => { if (o.isDirectionalLight && o.shadow.mapSize.x !== px) { o.shadow.mapSize.set(px, px); o.shadow.map?.dispose(); o.shadow.map = null } })
}
addEventListener('resize', () => picture.size())
// the choice in the settings. Auto starts high and steps down by itself (bench, tune), High and Low stay
function quality() {
  const low = opt.graphics === 'low'
  coastal.near = low ? 0.4 : PHONE && opt.graphics === 'auto' ? 0.7 : 1; level = low ? 3 : 0; picture.size(STEPS[level]); sunSmall(low)
}

quality(); if (Q.has('share')) picture.size(+Q.get('share')); follow(0); man.pose(ride.r); roadTraffic.update(0, ride, () => {}); coastal.update(0, camera, ride.r.s)
await renderer.compileAsync(scene, camera)
step(1 / 60); if (!STILL && !Q.has('share') && opt.graphics === 'auto') await bench()
say($('#text').textContent, 'Ride'); $('#go').disabled = false; $('#go').focus()

let last = 0
function frame(now) {
  requestAnimationFrame(frame); const dt = (now - last) / 1000; last = now; if (STILL || dt <= 0) return
  const t = performance.now(); step(Math.min(dt, 0.1)); code += (performance.now() - t - code) * 0.08
  if (mode === 'play') tune(dt)
}
requestAnimationFrame(frame)
window.G = { step, play, ride, r: ride.r, K, camera, picture, scene, man, doll, cut, hunt, showDamage, getUp, renderer, roadTraffic, coastal, get mode() { return mode }, get level() { return level }, get code() { return code } }
window.READY = true
