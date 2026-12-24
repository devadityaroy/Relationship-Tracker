import type { Connection } from './journal.ts'

// Aggregate metadata only. The server never needs the contents of a log.
export const progressSchema = `CREATE TABLE IF NOT EXISTS sorries_progress (
  tree char(64) PRIMARY KEY, logs integer NOT NULL,
  since timestamptz NOT NULL, quiet integer NOT NULL
)`

// Work in the journal's time zone so a Jan 31 start matures on Apr 30.
function tier(start: string, end: string) {
  const local = (v: string) => `(${v} AT TIME ZONE 'Asia/Kolkata')`
  return `CASE
    WHEN ${local(end)} >= ${local(start)} + interval '3 months' THEN 3
    WHEN ${local(end)} >= ${local(start)} + interval '1 month' THEN 2
    WHEN ${local(end)} >= ${local(start)} + interval '7 days' THEN 1
    ELSE 0 END`
}

// Backfill existing trees, including completed gaps between historical logs.
// Start a never-used tree's first quiet interval at its first connection.
export async function ensureProgress(db: Connection, tree: string) {
  await db.query(
    `INSERT INTO sorries_progress (tree, logs, since, quiet)
    SELECT $1, count(*)::int, coalesce(max(created), now()), coalesce(max(${tier('created', 'following')}),0)
    FROM (SELECT created, lead(created) OVER (ORDER BY created) AS following
      FROM sorries_reflections WHERE tree=$1
        AND NOT EXISTS (SELECT 1 FROM sorries_progress WHERE tree=$1)) past
    ON CONFLICT DO NOTHING`,
    [tree],
  )
}

// Runs inside the same statement as the insert. A duplicate, edit or deletion
// cannot increment the count, restart the clock or fabricate a quiet period.
export const recordProgress = `, earned AS (
  UPDATE sorries_progress p SET logs=p.logs+1,
    since=greatest(p.since,c.created), quiet=greatest(p.quiet,${tier('p.since', 'c.created')})
    FROM changed c WHERE p.tree=$1
)`

export async function readProgress(db: Connection, tree: string) {
  const { rows } = await db.query(
    `SELECT logs, since, quiet, now() AS sampled
    FROM sorries_progress WHERE tree=$1`,
    [tree],
  )
  return rows[0]
}
