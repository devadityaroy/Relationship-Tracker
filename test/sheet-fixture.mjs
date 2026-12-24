import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

export const key = randomUUID()
export const digest = (s) => createHash('sha256').update(s).digest()
const script = readFileSync(new URL('../integration/Code.gs', import.meta.url), 'utf8')
export function createSheet(
  code = script.replace('__TREE_VERIFIER__', digest(key).toString('hex')),
) {
  const rows = [],
    meta = {}
  const data = { rows, meta, tab: null, access: 'restricted', formula: '', id: 11 }
  function range(n = 1, col = 1, count = 1) {
    const obj = {
      getDisplayValues: () =>
        Array.from({ length: count }, (_, i) => rows[n + i - 1]?.slice() || Array(8).fill('')),
      getFormulas: () => [[data.formula]],
      setValues(values) {
        rows[n - 1] = Array.from(values[0])
        return obj
      },
      setBackground: () => obj,
      setFontColor: () => obj,
      setFontWeight: () => obj,
      setNumberFormat: () => obj,
      setWrap: () => obj,
      setVerticalAlignment: () => obj,
      setNote: () => obj,
    }
    obj.setRichTextValues = obj.setValues
    return obj
  }
  const tab = {
    getRange: range,
    getSheetId: () => data.id,
    setFrozenRows() {},
    setColumnWidth() {},
    getLastRow: () => rows.length,
    getLastColumn: () => 8,
    getMaxRows: () => 1000,
    deleteRow: (n) => rows.splice(n - 1, 1),
  }
  const book = { getSheetByName: () => data.tab, insertSheet: () => (data.tab = tab) }
  const state = {
    getProperties: () => ({ ...meta }),
    setProperty: (k, v) => (meta[k] = v),
    setProperties: (o) => Object.assign(meta, o),
    deleteProperty: (k) => delete meta[k],
  }
  const ctx = {
    LockService: {
      getScriptLock: () => ({ tryLock: () => true, hasLock: () => true, releaseLock() {} }),
    },
    Utilities: {
      DigestAlgorithm: {},
      Charset: {},
      computeDigest: (_, s) => Array.from(digest(s)),
      getUuid: randomUUID,
    },
    ContentService: {
      MimeType: {},
      createTextOutput: (text) => ({ setMimeType: () => JSON.parse(text) }),
    },
    DriveApp: {
      Access: { PRIVATE: 'restricted' },
      getFileById: () => ({ getSharingAccess: () => data.access }),
    },
    PropertiesService: { getScriptProperties: () => state },
    SpreadsheetApp: {
      openById: () => book,
      flush() {},
      newRichTextValue: () => ({ setText: (text) => ({ build: () => text }) }),
    },
  }
  vm.runInNewContext(code, ctx)
  data.post = (msg) => ctx.doPost({ postData: { contents: JSON.stringify(msg) } })
  data.sync = (revision, logs, resolve = []) =>
    data.post({ key, action: 'sync', revision, logs, resolve })
  return data
}
