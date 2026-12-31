// makes the exported models smaller: webp pictures, small numbers for normals, uv and weights. Positions stay as they are: the game reads them.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, quantize, textureCompress, weld } from '@gltf-transform/functions'
import sharp from 'sharp'
import fs from 'node:fs'
const [src, dst] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
let a = 0, b = 0
for (const f of fs.readdirSync(src).filter((f) => f.endsWith('.glb'))) {
  const d = await io.read(`${src}/${f}`), npc = /runner|cyclist|lto|char_patrol\.|flatbed/.test(f)
  await d.transform(weld(), dedup(), prune({ keepAttributes: false, keepLeaves: true }), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 82, resize: npc ? [512, 512] : [1024, 1168] }), quantize({ pattern: /^(NORMAL|TEXCOORD_0|WEIGHTS_0)$/ }))
  const u = await io.writeBinary(d); a += fs.statSync(`${src}/${f}`).size; b += u.length; fs.writeFileSync(`${dst}/${f}`, u); console.log(f, (fs.statSync(`${src}/${f}`).size / 1024) | 0, '->', (u.length / 1024) | 0)
}
console.log('MB', (a / 1e6).toFixed(1), '->', (b / 1e6).toFixed(1))
