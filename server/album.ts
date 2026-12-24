import { FULL } from '../src/cycle.ts'
import sharp, { type OverlayOptions } from 'sharp'
import type { Connection } from './journal.ts'
import { base, canopyMask, maskWidth, maskHeight, treeWidth } from '../src/branches.ts'

export const albumSchema = `CREATE TABLE IF NOT EXISTS sorries_photos (
  tree char(64) NOT NULL, starts timestamptz NOT NULL, ends timestamptz NOT NULL,
  blooms integer NOT NULL, photo bytea NOT NULL, PRIMARY KEY(tree,ends)
)`

// Render the tree without UI, weather or personal text. The saved bytes are
// independent of the current artwork and any later changes to the journal.
async function photograph(count: number) {
  const pair = await sharp('public/bunnies.webp')
    .extract({ left: 934, top: 592, width: 342, height: 290 })
    .resize(88)
    .png()
    .toBuffer()
  const stage = Math.min(count, FULL)
  const width = Math.round(treeWidth * 12),
    height = Math.round(width / 1.5)
  const left = Math.round(0.49 * 1200 - width / 2),
    top = Math.round(base * 7.5) - height
  const wood = await sharp('public/sapling.webp')
    .resize(width, height)
    .modulate({ brightness: 1.09 })
    .png()
    .toBuffer()
  const layers: OverlayOptions[] = [{ input: wood, left, top }]
  if (stage < FULL) {
    const alpha = canopyMask(stage)
    const rgba = Buffer.alloc(alpha.length * 4)
    alpha.forEach((a, i) => {
      rgba[4 * i + 3] = a
    })
    const mask = await sharp(rgba, { raw: { width: maskWidth, height: maskHeight, channels: 4 } })
      .resize(width, height)
      .png()
      .toBuffer()
    const crown = await sharp('public/dogwood.webp')
      .resize(width, height)
      .modulate({ brightness: 1.06 })
      .composite([{ input: mask, blend: 'dest-in' }])
      .png()
      .toBuffer()
    layers.push({ input: crown, left, top })
  }
  layers.push({ input: pair, left: 620, top: 503 })
  return sharp('public/grove-twilight.webp')
    .resize(1200, 750)
    .composite(layers)
    .webp({ quality: 89 })
    .toBuffer()
}

type Pending = { starts: Date; ends: Date; blooms: number }
// Materialize on the first request after a boundary, even if neither
// partner was online. Do it before allowing an archived card to change.
export async function archive(db: Connection, tree: string) {
  const result = await db.query(
    `SELECT
  CASE WHEN r.starts='epoch' THEN coalesce(min(e.created),r.ends-interval '3 months') ELSE r.starts END AS starts,
  r.ends, count(e.id)::integer AS blooms
 FROM sorries_renewals r
 LEFT JOIN sorries_reflections e ON e.tree=r.tree AND e.created>=r.starts AND e.created<r.ends
 WHERE r.tree=$1 AND r.ends<=now()
 AND NOT EXISTS(SELECT 1 FROM sorries_photos p WHERE p.tree=r.tree AND p.ends=r.ends)
 GROUP BY r.starts,r.ends ORDER BY r.ends`,
    [tree],
  )
  for (const period of result.rows as Pending[]) {
    const bytes = await photograph(period.blooms)
    await db.query(
      'INSERT INTO sorries_photos(tree,starts,ends,blooms,photo) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',
      [tree, period.starts, period.ends, period.blooms, bytes],
    )
  }
}
