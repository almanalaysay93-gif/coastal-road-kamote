// node tests/ride.mjs : headless physics test for Coastal Road Kamote.
import * as K from '../site/js/route.js'
import { Ride } from '../site/js/ride.js'
import { pilot } from '../site/js/pilot.js'

const log = []
const R = new Ride((name, data) => {
  if (name !== 'jump' && name !== 'edge') log.push(`${R?.time.toFixed(1)} s, ${Math.round(R?.r.dist)} m: ${name} ${typeof data === 'number' ? data.toFixed(1) : data ?? ''}`)
})
R.bossFinish = 2400 // 2.4 km coastal stretch in headless test

let t = 0, top = 0
while (!R.done && t < 200) {
  pilot(R)
  R.update(1 / 60)
  t += 1 / 60
  top = Math.max(top, R.r.v)
}
for (const l of log.slice(0, 20)) console.log(l)
console.log(`${R.done ? 'FINISH' : 'STUCK'} at ${Math.round(R.r.dist)} m (${Math.round(K.LEN)} m loop), ${R.time.toFixed(1)} s, ${R.falls} falls, score ${Math.round(R.score)}, top speed ${Math.round(top * 3.6)} km/h`)
process.exitCode = R.done && !R.falls ? 0 : 1
