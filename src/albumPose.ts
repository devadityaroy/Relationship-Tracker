import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { group, mesh, oval, sides, type Parent } from './clay'
import { pitch, type journalWalk } from './journalWalk'

export function albumModel(scene: Parent, carrier: Parent) {
  const book = group(scene)
  const spine = group(book)
  const pages = sides.map((s) => {
    const page = group(spine)
    const cover = mesh(page, new RoundedBoxGeometry(75, 90, 8, 2, 4), '#923446')
    cover.position.x = s * 37
    const paper = mesh(page, new RoundedBoxGeometry(69, 83, 6, 2, 2), '#fff0d2')
    paper.position.set(s * 36, 0, -7)
    for (const d of sides)
      oval(page, '#ffb65e', s * 37 + d * 6, 0, 6, 8, 14, 3).rotation.z = -d * 0.55
    return page
  })
  return ({ shelf, book: target, carried, read }: ReturnType<typeof journalWalk>) => {
    const parent = carried ? carrier : scene
    if (book.parent !== parent) parent.add(book)
    if (carried) {
      book.scale.setScalar(1)
      book.position.set(target.x, target.y, target.z)
      book.rotation.set(target.tilt, 0, 0)
    } else {
      book.scale.setScalar(shelf.size)
      book.position.set(shelf.x, -shelf.y, -220)
      book.rotation.set(pitch, Math.PI / 2, 0)
      book.rotateX(target.tilt)
    }
    spine.position.set(-37 * (1 - read), 0, 10 * (1 - read))
    pages[0].position.z = -20 * (1 - read)
    pages[0].rotation.y = Math.PI * (1 - read) + 0.15 * read
    pages[1].rotation.y = -0.15 * read
  }
}
