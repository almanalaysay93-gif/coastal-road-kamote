import assert from 'node:assert/strict'
import { Ride } from '../site/js/ride.js'
import { humps } from '../site/js/route.js'

for (const s of humps) {
  for (const air of [0,1]) {
    let hits=0
    const ride=new Ride(name=>{ if(name==='hump')hits++ })
    ride.reset(s-2,25)
    ride.r.air=air
    ride.r.y+=air
    ride.update(.09)
    ride.update(.09)
    assert.equal(hits,1-air)
    assert.ok(air ? ride.r.v>24 : ride.r.v<16)
  }
}
console.log('Passed grounded and airborne crossings at all '+humps.length+' humps')
