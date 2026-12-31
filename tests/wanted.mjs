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
ride.pursuit('wreck')
assert.equal(ride.wanted,3)
ride.pursuit('ticket')
ride.pursuit('escape')
assert.equal(ride.wanted,0)
ride.pursuit('start')
assert.equal(ride.wanted,1)
ride.start()
assert.equal(ride.wanted,0)
console.log('Wanted tests passed')
