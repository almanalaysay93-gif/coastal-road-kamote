import assert from 'node:assert/strict'
import {Ride} from '../site/js/ride.js'
const ride = new Ride()
const hold=(key,n)=>{
  ride.keys[key]=1
  for(let i=0;i<n;i++)ride.update(1/60)
  ride.keys[key]=0
  ride.update(1/60)
}
hold('jump',35)
assert.equal(ride.wanted,1)
hold('stand',50)
hold('superman',60)
assert.equal(ride.wanted,3)
hold('jump',6)
assert.equal(ride.wanted,4)
hold('superman',36)
hold('stand',35)
assert.equal(ride.wanted,5)
ride.pursuit('escape')
assert.equal(ride.wanted,4)
ride.pursuit('escape')
assert.equal(ride.wanted,3)
ride.pursuit('ticket')
ride.pursuit('escape')
assert.equal(ride.wanted,0)
ride.pursuit('start')
assert.equal(ride.wanted,1)
ride.start()
assert.equal(ride.wanted,0)
console.log('Wanted tests passed')

// taunt meter: fills, multiplies the points, opens the door for an arrest only when full, and cools down again
{
  const { Ride } = await import('../site/js/ride.js'), { default: assert } = await import('node:assert/strict')
  const said = [], R = new Ride((n) => said.push(n))
  assert.equal(R.gain, 1); assert.equal(R.addClosePass(0.8).pts, 100)
  R.asar = 0.5; assert.equal(R.gain, 2); assert.equal(R.addClosePass(0.3).pts, 1000)          // 250 x 2 (meter) x 2 (chain)
  R.asar = 0.9; assert.equal(R.hot, false); R.tease(0.2); assert.equal(R.hot, true); assert.ok(said.includes('full'))
  for (let i = 0; i < 60 * 8; i++) R.update(1 / 60); assert.equal(R.hot, true)
  for (let i = 0; i < 60 * 15; i++) R.update(1 / 60); assert.equal(R.hot, false); assert.ok(said.includes('cool'))
  R.asar = 1; R.hot = true; R.pursuit('ticket'); assert.equal(R.asar, 0); assert.equal(R.hot, false)
}
