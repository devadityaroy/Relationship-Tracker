// The Roys. Install once in a NEW standalone project at script.google.com.
// Use the copy supplied in Logs. It contains this tree's verifier, never its invite.
const FILE_ID = '1UmZnC9Lr4xcsErcgJSPB-in3Jf2AFCrrCIVDF4Ua7mM'
const VERIFIER = '__TREE_VERIFIER__'
const TITLE = 'Day logs'
const HEAD = [
  'Logged (IST)',
  'What happened',
  'Why it mattered',
  'Duration',
  'Gratitude or support',
  'Reflection',
  'Day type and tags',
  'Log ID',
]
const ID_PATTERN = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/

function digest(value) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value, Utilities.Charset.UTF_8)
    .map((b) => ('0' + (b & 255).toString(16)).slice(-2))
    .join('')
}
function result(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON,
  )
}
// Running doPost from the editor checks authorization without changing any data.
function doPost(e) {
  if (!e) {
    if (DriveApp.getFileById(FILE_ID).getSharingAccess() !== DriveApp.Access.PRIVATE)
      throw Error('Set General access to Restricted before syncing.')
    SpreadsheetApp.openById(FILE_ID).getSheetByName(TITLE)
    console.log('Spreadsheet accessible. General access is Restricted.')
    return
  }
  const lock = LockService.getScriptLock()
  try {
    const msg = JSON.parse(e.postData.contents)
    if (msg.action === 'probe') return result({ file: FILE_ID, verifier: VERIFIER })
    if (typeof msg.key !== 'string' || digest(msg.key) !== VERIFIER)
      return result({ error: 'Wrong tree. Copy the setup script from this tree.' })
    if (!lock.tryLock(10000)) return result({ error: 'Sheet busy. Try again shortly.' })
    if (DriveApp.getFileById(FILE_ID).getSharingAccess() !== DriveApp.Access.PRIVATE)
      return result({ error: 'Change General access to Restricted before syncing.' })
    const state = PropertiesService.getScriptProperties()
    const meta = state.getProperties()
    const book = SpreadsheetApp.openById(FILE_ID)
    let tab = book.getSheetByName(TITLE)
    if (!meta.tab) {
      if (tab || msg.action !== 'connect')
        return result({
          error:
            'Cannot claim an existing tab. Use the original deployment or rename the existing Day logs tab.',
        })
      tab = book.insertSheet(TITLE)
      tab
        .getRange(1, 1, 1, 8)
        .setValues([HEAD])
        .setBackground('#463357')
        .setFontColor('#fff1d2')
        .setFontWeight('bold')
      tab.setFrozenRows(1)
      tab.getRange('A:H').setNumberFormat('@').setWrap(true).setVerticalAlignment('top')
      ;[165, 255, 230, 140, 230, 210, 180, 285].forEach((w, i) => tab.setColumnWidth(i + 1, w))
      tab
        .getRange('H1')
        .setNote('Managed by The Roys. Leave blank on new rows. Sort entire rows only.')
      state.setProperties({ tab: String(tab.getSheetId()), tree: VERIFIER })
      SpreadsheetApp.flush()
      return result({ ok: true })
    }
    if (!tab || String(tab.getSheetId()) !== meta.tab || meta.tree !== VERIFIER)
      return result({ error: 'Managed tab or tree changed. Restore the original Day logs tab.' })
    if (msg.action === 'connect') return result({ ok: true })
    if (
      msg.action !== 'sync' ||
      !Number.isSafeInteger(msg.revision) ||
      msg.revision < 0 ||
      !Array.isArray(msg.logs)
    )
      return result({ error: 'Invalid snapshot.' })
    if (msg.revision < Number(meta.revision || 0))
      return result({ error: 'Waiting for the latest app records.' })
    if (tab.getLastColumn() > 8) return result({ error: 'Keep extra columns in a separate tab.' })
    const range = tab.getRange(1, 1, Math.max(1, tab.getLastRow()), HEAD.length)
    const rows = range.getDisplayValues()
    if (
      JSON.stringify(rows.shift()) !== JSON.stringify(HEAD) ||
      range.getFormulas().some((r) => r.some(Boolean))
    )
      return result({
        error: 'Restore the original headers and use plain text only in Day logs.',
      })
    const changes = plan(rows, msg.logs, meta, msg.resolve || [])
    if (changes.error) return result(changes)
    // Reject older snapshots even when a write times out and must be retried.
    state.setProperty('revision', String(msg.revision))
    for (const write of changes.writes) {
      if (write.row > tab.getMaxRows()) tab.insertRowsAfter(tab.getMaxRows(), 100)
      const target = tab.getRange(write.row, 1, 1, 8)
      if (JSON.stringify(target.getDisplayValues()[0]) !== JSON.stringify(write.before))
        return result({ error: 'A row moved during sync. Retrying.' })
      // RichTextValue always stores typed text literally, even if it begins with '='.
      target.setRichTextValues([
        write.values.map((text) => SpreadsheetApp.newRichTextValue().setText(text).build()),
      ])
    }
    for (const row of changes.removals.sort((a, b) => b.row - a.row)) {
      if (
        JSON.stringify(tab.getRange(row.row, 1, 1, 8).getDisplayValues()[0]) !==
        JSON.stringify(row.before)
      )
        return result({ error: 'A row moved during sync. Retrying.' })
      tab.deleteRow(row.row)
    }
    SpreadsheetApp.flush()
    if (Object.keys(changes.record).length) state.setProperties(changes.record)
    changes.forget.forEach((id) => state.deleteProperty(id))
    return result({ ok: true, incoming: changes.incoming, review: changes.review })
  } catch (err) {
    return result({
      error: 'Google could not complete sync. Check the script permissions and deployment.',
    })
  } finally {
    if (lock.hasLock()) lock.releaseLock()
  }
}

// The index contains IDs, versions and fingerprints only. A missing row and
// a first-time export are different operations, even on an empty sheet.
function plan(rows, logs, meta, resolve) {
  const sheet = new Map(),
    app = new Map(),
    writes = [],
    removals = [],
    record = {},
    forget = [],
    incoming = [],
    review = []
  const fingerprint = (fields) => digest(JSON.stringify(fields))
  const blankRow = () => Array(8).fill('')
  let nextRow = rows.length + 2
  for (const log of logs) {
    if (
      !ID_PATTERN.test(log.id) ||
      app.has(log.id) ||
      !Number.isSafeInteger(log.version) ||
      !valid(log.fields)
    )
      return { error: 'Invalid day log.' }
    app.set(log.id, log)
  }
  for (const [n, before] of rows.entries()) {
    if (!before.some(Boolean)) continue
    const fields = before.slice(1, 7)
    fields[5] = fields[5]
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .join(', ')
    let id = before[7]
    if (!id) {
      if (!fields.some(Boolean) || before[0])
        return {
          error: 'Missing log ID on row ' + (n + 2) + '. Add new entries in columns B–G only.',
        }
      id = Utilities.getUuid()
      writes.push({ row: n + 2, before, values: ['', ...fields, id] })
    }
    if (!ID_PATTERN.test(id) || sheet.has(id) || !valid(fields))
      return { error: 'Check the ID, field lengths and tags in row ' + (n + 2) + '.' }
    sheet.set(id, { before, row: n + 2, fields })
  }
  const ids = new Set([
    ...sheet.keys(),
    ...app.keys(),
    ...Object.keys(meta).filter((k) => ID_PATTERN.test(k)),
  ])
  for (const id of ids) {
    const log = app.get(id),
      remote = sheet.get(id)
    const last = meta[id] ? JSON.parse(meta[id]) : null
    const localHash = log && fingerprint(log.fields)
    const remoteHash = remote && fingerprint(remote.fields)
    const match = resolve.some(
      (r) =>
        r.id === id &&
        r.version === (log ? log.version : 0) &&
        r.hash === (remoteHash || 'deleted'),
    )
    function push() {
      if (!log) {
        if (remote) removals.push(remote)
        if (last) forget.push(id)
        return
      }
      const values = [log.time, ...log.fields, id]
      if (!remote || JSON.stringify(remote.before) !== JSON.stringify(values)) {
        writes.push({
          row: remote ? remote.row : nextRow++,
          before: remote ? remote.before : blankRow(),
          values,
        })
      }
      if (!last || last.hash !== localHash || last.version !== log.version)
        record[id] = JSON.stringify({ version: log.version, hash: localHash })
    }
    if (match || (!log && !remote) || (log && remote && localHash === remoteHash)) {
      push()
      continue
    }
    if (!last && !remote) {
      push()
      continue
    }
    if (last && remoteHash === last.hash) {
      push()
      continue
    }
    // Imported rows get their real ID before returning. Replaying a failed
    // import is safe because the journal rejects a duplicate insert.
    if (remote && ((!last && !log) || (last && log && last.version === log.version))) {
      incoming.push({ id, version: log ? log.version : 0, fields: remote.fields })
    } else {
      review.push({
        id,
        version: log ? log.version : 0,
        hash: remoteHash || 'deleted',
        fields: remote ? remote.fields : null,
      })
    }
  }
  return { writes, removals, record, forget, incoming, review }
}
function valid(fields) {
  return (
    Array.isArray(fields) &&
    fields.length === 6 &&
    fields.every(
      (v, i) => typeof v === 'string' && v.length <= (i === 2 ? 80 : i === 5 ? 320 : 1600),
    )
  )
}
