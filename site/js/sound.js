import { OpenPipe } from './open-pipe.js'
// PROCEDURAL SOUND: Web Audio 150cc kamote engine, wind, horns, near-miss whoosh, crash, and Tatay D big-bike V-twin rumble.
const MEMES = ['gasp', 'ding', 'galing', 'ulit', 'cheer', 'bangkay', 'talon', 'aray', 'finish', 'tawa', 'oops', 'gigil', 'paano', 'biro', 'problema', 'hoy', 'dun', 'kamote', 'kamote_end']
export class Sound {
  constructor() {
    this.ctx = null
    this.ready = false
    this.musicOn = true
    this.bgm = null
    this.bgmGain = null
    this.bossBgm = null
    this.bossBgmGain = null
  }

  init() {
    if (this.ready) return
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    this.ctx = new AC()
    this.ready = true
    this.load('boss_vo', 'boss_rev', 'boss_hit', 'patrol_vo', 'patrol_siren', 'intro_vo', 'cop1', 'cop2', 'cop3', 'cop4', 'cop_ticket', ...MEMES.map((n) => 'meme/' + n))

    // Background music: cruising Kamote anthem + Tatay D final boss battle theme (both routed through GainNodes for smooth crossfade/ducking)
    const makeTrack = (srcPath) => {
      const a = new Audio(srcPath)
      a.loop = true
      a.preload = 'auto'
      let g = null
      try {
        const node = this.ctx.createMediaElementSource(a)
        g = this.ctx.createGain()
        g.gain.value = 0.0
        node.connect(g).connect(this.ctx.destination)
      } catch {
        g = null
        a.volume = 0.0
      }
      return [a, g]
    }
    ;[this.bgm, this.bgmGain] = makeTrack('./assets/sound/bgm_kamote.mp3')
    ;[this.bossBgm, this.bossBgmGain] = makeTrack('./assets/sound/bgm_boss.mp3')

    this.engGain = this.ctx.createGain()
    this.engGain.gain.value = 0
    this.engGain.connect(this.ctx.destination)
    this.pipe = new OpenPipe(this.ctx,this.engGain)

    // Tatay D Big Bike V-twin rumble
    this.bossOsc = this.ctx.createOscillator()
    this.bossOsc.type = 'triangle'
    this.bossOsc.frequency.value = 36
    this.bossGain = this.ctx.createGain()
    this.bossGain.gain.value = 0.0
    this.bossOsc.connect(this.bossGain).connect(this.ctx.destination)
    this.bossOsc.start()

    // Coastal Patrol siren: a wail that gets louder as the bikes come closer
    this.sirOsc = this.ctx.createOscillator(); this.sirOsc.type = 'triangle'; this.sirOsc.frequency.value = 900
    this.sirGain = this.ctx.createGain(); this.sirGain.gain.value = 0
    this.sirOsc.connect(this.sirGain).connect(this.ctx.destination); this.sirOsc.start()
  }

  // recorded sounds: loaded with the first click, played after a delay; gives back a way to stop them
  load(...names) { this.takes = Object.fromEntries(names.map((n) => [n, fetch(`./assets/sound/${n}.mp3`).then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer() }).then((b) => this.ctx.decodeAudioData(b)).catch(() => { delete this.takes[n]; return null })])) }
  // one speaker at a time: memes, taunts and the loudhailer share this channel. Gives back false when somebody is still talking
  talk(name, vol = 0.8, delay = 0, first = false) {
    if (!this.ready || !this.takes?.[name]) return false
    const now = this.ctx.currentTime; if (now < (this.busy ?? 0)) { if (!first) return false; this.hush?.() }
    this.hush = this.clip(name, delay, vol); this.busy = now + delay + 1.2; this.takes[name].then((b) => { if (b) this.busy = now + delay + b.duration + 0.15 }); return true
  }

  clip(name, delay = 0, vol = 1, rate = 1) {
    if (!this.ready || !this.takes?.[name]) return () => {}
    const t0 = this.ctx.currentTime + delay, g = this.ctx.createGain(); let src = null, off = false; g.gain.value = vol; g.connect(this.ctx.destination)
    this.takes[name].then((buf) => { if (!buf || off) return; src = this.ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate; src.connect(g); src.start(Math.max(t0, this.ctx.currentTime)) })
    return () => { off = true; g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12); src?.stop(this.ctx.currentTime + 0.7) }
  }

  setMusic(on) {
    this.musicOn = !!on
    if (!this.musicOn) {
      for (const [a, g] of [[this.bgm, this.bgmGain], [this.bossBgm, this.bossBgmGain]]) {
        if (!a) continue
        if (g && this.ctx) g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08)
        a.pause()
      }
    }
  }

  restartMusic() {
    for (const [a, g] of [[this.bgm, this.bgmGain], [this.bossBgm, this.bossBgmGain]]) {
      if (!a) continue
      if (g && this.ctx) g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05)
      a.pause()
      try { a.currentTime = 0 } catch { /* not loaded yet */ }
    }
  }

  updateMusic(mode, down, cutName = '', bossActive = false) {
    if (!this.ready || !this.ctx || !this.bgm) return
    const t = this.ctx.currentTime
    const active = this.musicOn && (mode === 'play' || mode === 'crash' || (mode === 'cut' && cutName !== 'intro' && cutName !== 'boss'))
    const useBoss = !!bossActive && !!this.bossBgm
    const tracks = [
      [this.bgm, this.bgmGain, active && !useBoss, 0.42],
      [this.bossBgm, this.bossBgmGain, active && useBoss, 0.46],
    ]
    if (active && this.ctx.state === 'suspended') this.ctx.resume()
    const talking = t < (this.busy ?? 0)
    for (const [a, g, on, full] of tracks) {
      if (!a) continue
      if (!on) {
        if (g) g.gain.setTargetAtTime(0, t, 0.14)
        else a.volume = 0
        if (!a.paused && (!g || g.gain.value < 0.008 || !active)) a.pause()
        continue
      }
      if (a.paused) a.play().catch(() => {})
      const target = mode === 'cut' ? 0.10 : (down || mode === 'crash') ? 0.12 : talking ? 0.16 : full
      if (g) g.gain.setTargetAtTime(target, t, 0.14)
      else a.volume = target
    }
  }

  update(r, playing, bossDist, bossActive, cops = 1e9, yelp = false, throttle = false) {
    if (!this.ready || !this.ctx) return
    if (this.ctx.state === 'suspended' && playing) this.ctx.resume()
    const t = this.ctx.currentTime
    if (!playing) {
      this.engGain.gain.setTargetAtTime(0, t, 0.08)
      this.bossGain.gain.setTargetAtTime(0, t, 0.08)
      this.sirGain.gain.setTargetAtTime(0, t, 0.08)
      return
    }
    this.sirOsc.frequency.setTargetAtTime(yelp ? 800 + 700 * ((t * 4) % 1) : 950 + 380 * Math.sin(t * 1.9), t, 0.02)
    this.sirGain.gain.setTargetAtTime(cops < 90 ? 0.035 * (1 - cops / 90) ** 1.5 : 0, t, 0.1)
    this.pipe.update(r.v, throttle, r.air)

    if (bossActive) {
      const prox = Math.max(0, 1 - bossDist / 130)
      this.bossOsc.frequency.setTargetAtTime(34 + prox * 22, t, 0.05)
      this.bossGain.gain.setTargetAtTime(0.02 + prox * 0.14, t, 0.08)
    } else {
      this.bossGain.gain.setTargetAtTime(0, t, 0.08)
    }
  }

  beep(freq = 440, dur = 0.16, vol = 0.12, type = 'square') {
    if (!this.ready || !this.ctx) return
    const t = this.ctx.currentTime
    const o = this.ctx.createOscillator(), g = this.ctx.createGain()
    o.type = type; o.frequency.setValueAtTime(freq, t)
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur)
  }

  honk() { this.beep(390, 0.18, 0.10, 'sawtooth'); setTimeout(() => this.beep(480, 0.22, 0.09, 'sawtooth'), 90) }
  nearmiss() { this.beep(660, 0.08, 0.08, 'sine'); setTimeout(() => this.beep(880, 0.10, 0.07, 'sine'), 60) }
  thud(v) { this.beep(70 + Math.random() * 30, 0.14, Math.min(0.22, 0.04 + v * 0.02), 'triangle') }
  snap() {
    if (!this.ready) return
    const ctx = this.ctx
    const clip = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .27), ctx.sampleRate)
    const samples = clip.getChannelData(0)
    for (let i = 0; i < samples.length; i++) {
      const t = i / ctx.sampleRate
      const crack = [0,.026,.081].reduce((v,start) => v + (t >= start ? Math.exp(-110*(t-start)) : 0),0)
      samples[i] = .32 * (Math.random()*2-1)*crack + .21*Math.sin(490*t)*Math.exp(-17*t)
    }
    const src = ctx.createBufferSource()
    src.buffer = clip
    src.connect(ctx.destination)
    src.start()
  }
  crash() { this.beep(95, 0.35, 0.18, 'sawtooth') }
  bossAlert() { this.beep(220, 0.25, 0.16, 'sawtooth'); setTimeout(() => this.beep(180, 0.45, 0.18, 'sawtooth'), 260) }
}
