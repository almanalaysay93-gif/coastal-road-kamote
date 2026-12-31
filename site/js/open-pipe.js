// Four-stroke single. One combustion pulse every two revolutions.
// Build a seamless bank of uneven pulses once, then let Web Audio resample it.
function cycleBank(ctx) {
  const count=64, size=960
  const buffer=ctx.createBuffer(1,count*size,48000)
  const out=buffer.getChannelData(0)
  let seed=150
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648-1)
  for(let n=0;n<count;n++){
    const start=n*size+Math.round(12*noise()), force=.91+.09*noise()
    for(let j=0;j<size*2;j++){
      const t=j/size, a=2*Math.PI*t
      const pressure=Math.sin(a*1.8)*Math.exp(-5*t)
      const bark=Math.sin(a*(6.1+2.2*Math.exp(-18*t)))*Math.exp(-12*t)
      const rush=noise()*Math.exp(-9*t)
      const value=1.45*pressure+.48*bark+.25*rush+.21*Math.sin(a*3)*Math.exp(-3*t)
      out[(start+j+out.length)%out.length]+=force*value
    }
  }
  return buffer
}

export class OpenPipe {
  constructor(ctx,output){
    this.ctx=ctx
    this.gear=0
    this.cut=0
    this.source=ctx.createBufferSource()
    this.source.buffer=cycleBank(ctx)
    this.source.loop=true
    this.source.playbackRate.value=.26
    const filter=(type,hz,q,gain=0)=>{
      const node=ctx.createBiquadFilter()
      node.type=type
      node.frequency.value=hz
      node.Q.value=q
      node.gain.value=gain
      return node
    }
    this.tone=filter('lowpass',850,.68)
    const drive=ctx.createWaveShaper()
    drive.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh(2.35*(i/512-1)))
    drive.oversample='2x'
    this.source.connect(filter('highpass',48,.65)).connect(filter('peaking',163,1.3,5))
      .connect(filter('peaking',740,1.6,4)).connect(drive).connect(this.tone).connect(output)
    this.source.start()
    this.volume=output.gain
    this.pops=ctx.createBuffer(1,4800,48000)
    const samples=this.pops.getChannelData(0)
    for(let i=0;i<samples.length;i++){
      const t=i/48000
      samples[i]=.12*Math.exp(-62*t)*(Math.sin(1060*t)+(Math.random()-.5)*1.5)
    }
  }
  update(speed,throttle,air){
    const t=this.ctx.currentTime
    const limits=[12.8,19.5,26.5,33,39,47]
    const old=this.gear
    while(this.gear<5 && speed>limits[this.gear]) this.gear++
    while(this.gear>0 && speed<limits[this.gear-1]*.80) this.gear--
    if(this.gear>old && throttle) this.cut=t+.085
    if(this.loaded && !throttle && speed>16){
      const pop=this.ctx.createBufferSource()
      pop.buffer=this.pops
      pop.connect(this.tone)
      pop.start(t+.055)
    }
    this.loaded=throttle
    const load=throttle && t>=this.cut
    const revs=Math.min(11300,Math.max(1550+65*Math.sin(t*11),speed/limits[this.gear]*10800)+(load?(air?1300:390):0))
    const level=t<this.cut ? .026:load ? .21:.082
    this.source.playbackRate.setTargetAtTime(revs/6000,t,load ? .07:.041)
    this.tone.frequency.setTargetAtTime((load?2100:540)+revs*(load ? .29:.09),t,.037)
    this.volume.setTargetAtTime(level,t,.018)
  }
}
