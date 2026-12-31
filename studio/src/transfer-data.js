// Only the explicitly saved library is portable. Drafts, payment data,
// postage, gift text, native paths and arbitrary storage keys never enter it.
import { calendarDay, checkCover, moods, parseProject } from './works.js'
import { check } from './state.js'
import { interiors, seasons } from './scenery.js'
import { roomPhotos } from './room.js'
import {
  ensure,
  encryptedBytes,
  fileLimit,
  maxFrames,
  packageRecords,
  unpackRecords,
} from './transfer-codec.js'

const format = 'FloraFold/Library/1'
const bad = '备份包含不完整或不支持的作品，本机内容没有改变。'
const valid = (ok) => ensure(ok, bad)
const integer = (v, min = 0, max = Number.MAX_SAFE_INTEGER - 1) =>
  Number.isSafeInteger(v) && v >= min && v <= max
const id = (v) => typeof v === 'string' && /^[a-f0-9]{32}$/.test(v)
const day = (v) => v === '' || (calendarDay(v) && v.slice(0, 4) !== '0000')
const time = (v) => integer(v, 0, 253402300799999)
function fields(obj, required, optional = '') {
  valid(obj && typeof obj === 'object' && !Array.isArray(obj))
  const names = required.split(' ')
  const allowed = new Set([...names, ...optional.split(' ').filter(Boolean)])
  valid(names.every((key) => Object.hasOwn(obj, key)))
  valid(Object.keys(obj).every((key) => allowed.has(key)))
}

// Reject remote, active and oversized image sources before a preview can
// reference them. Read dimensions before decoding with the platform decoder.
function picture(src) {
  checkCover(src)
  if (!src) return
  const [prefix, content] = src.split(',')
  valid(content.length % 4 === 0)
  const raw = atob(content)
  const byte = (i) => raw.charCodeAt(i)
  const little = (i) => byte(i) + 256 * byte(i + 1)
  const big = (i) => byte(i) * 256 + byte(i + 1)
  const u24 = (i) => little(i) + 65536 * byte(i + 2)
  let w, h
  if (prefix === 'data:image/png;base64') {
    valid(
      raw.startsWith('\x89PNG\r\n\x1a\n') &&
        raw.slice(12, 16) === 'IHDR' &&
        big(16) === 0 &&
        big(20) === 0 &&
        raw.slice(-8, -4) === 'IEND',
    )
    w = big(18)
    h = big(22)
  } else if (prefix === 'data:image/webp;base64') {
    valid(
      raw.startsWith('RIFF') &&
        raw.slice(8, 12) === 'WEBP' &&
        u24(4) === raw.length - 8 &&
        byte(7) === 0,
    )
    const kind = raw.slice(12, 16)
    if (kind === 'VP8X') {
      valid(!(byte(20) & 2))
      w = u24(24) + 1
      h = u24(27) + 1
    } else if (kind === 'VP8L') {
      valid(byte(20) === 47)
      w = (little(21) & 0x3fff) + 1
      h = ((u24(22) >>> 6) & 0x3fff) + 1
    } else {
      valid(kind === 'VP8 ' && raw.slice(23, 26) === '\x9d\x01\x2a')
      w = little(26) & 0x3fff
      h = little(28) & 0x3fff
    }
  } else {
    valid(raw.startsWith('\xff\xd8') && raw.endsWith('\xff\xd9'))
    for (let p = 2; p < raw.length - 8; ) {
      valid(byte(p++) === 255)
      while (byte(p) === 255) p++
      const marker = byte(p++)
      const length = big(p)
      valid(length >= 2 && p + length <= raw.length)
      if ([192, 193, 194].includes(marker)) {
        h = big(p + 3)
        w = big(p + 5)
        break
      }
      p += length
    }
  }
  valid(integer(w, 1, 2048) && integer(h, 1, 2048))
}
function project(text, meta) {
  const doc = parseProject(text)
  // Apply legacy normalization to a temporary object only. The file saved
  // after a restore must still match the original project byte for byte.
  check(doc)
  valid(doc.title === meta.title && doc.stems.length === meta.count)
  valid(meta.bg === undefined || meta.bg === doc.camera.bg)
  return doc
}
function checkWork(card, text) {
  fields(
    card,
    'id revision title updated count hand cover favorite',
    'createdDay entries lastEntry journalSeq vessel bg sourceId',
  )
  valid(
    id(card.id) &&
      (card.sourceId === undefined || id(card.sourceId)) &&
      integer(card.revision, 1) &&
      time(card.updated) &&
      typeof card.favorite === 'boolean' &&
      (card.createdDay === undefined || day(card.createdDay)) &&
      integer(card.entries ?? 0, 0, maxFrames) &&
      integer(card.journalSeq ?? 0, card.entries ?? 0) &&
      time(card.lastEntry ?? 0),
  )
  const doc = project(text, card)
  valid(
    doc.hand === card.hand &&
      (card.vessel === undefined || doc.vessel === card.vessel),
  )
  picture(card.cover)
}
function checkEntry(item, entry) {
  fields(entry, 'moment project cover')
  const row = entry.moment
  fields(row, 'day mood note number revision origin edits title count bg time')
  valid(
    day(row.day) &&
      (row.mood === '' || moods.includes(row.mood)) &&
      typeof row.note === 'string' &&
      row.note.length <= 160 &&
      integer(
        row.number,
        (item.history.at(-1)?.moment.number || 0) + 1,
        item.card.journalSeq,
      ) &&
      integer(row.revision, 1, item.card.revision) &&
      typeof row.origin === 'boolean' &&
      (!row.origin ||
        (!item.history.length && row.day === item.card.createdDay)) &&
      integer(row.edits) &&
      time(row.time) &&
      row.count > 0,
  )
  project(entry.project, row)
  picture(entry.cover)
}
function checkLayout(layout, items) {
  fields(layout, 'room windows')
  const { room, windows } = layout
  fields(room, 'slots light')
  fields(windows, 'season style')
  valid(['day', 'dusk', 'night'].includes(room.light))
  valid(['auto', ...Object.keys(seasons)].includes(windows.season))
  valid(
    typeof windows.style === 'string' &&
      Object.hasOwn(interiors, windows.style),
  )
  const allowed = new Set([
    ...Object.keys(roomPhotos),
    ...items.filter((i) => i.card.count).map((i) => i.card.id),
  ])
  valid(Array.isArray(room.slots) && room.slots.length === 3)
  for (const key of room.slots) valid(key === null || allowed.delete(key))
}
export function totals(items) {
  return {
    works: items.length,
    entries: items.reduce((n, i) => n + i.history.length, 0),
  }
}
// Covers are validated ASCII base64 data URLs. Count them without copying
// hundreds of kilobytes per record. Cache only within a single preview, never
// in IndexedDB or in the serialised document.
const utf8 = new TextEncoder()
const bytesOf = (value) => utf8.encode(JSON.stringify(value)).length
const cardBytes = (card, project) =>
  card.cover.length + bytesOf({ card: { ...card, cover: '' }, project })
const entryBytes = (entry) =>
  entry.cover.length + bytesOf({ ...entry, cover: '' })

function* validate(value, sizes) {
  const seen = new Set()
  for (const { card, project, history } of value.items) {
    valid(!seen.has(card.id))
    seen.add(card.id)
    checkWork(card, project)
    sizes?.set(card, cardBytes(card, project))
    let historyBytes = 0
    yield
    valid(
      (card.entries ?? 0) === history.length &&
        (card.lastEntry ?? 0) === (history.at(-1)?.moment.time ?? 0),
    )
    const prior = { card, history: [] }
    for (const entry of history) {
      checkEntry(prior, entry)
      prior.history.push(entry)
      if (sizes) historyBytes += entryBytes(entry)
      yield
    }
    sizes?.set(history, historyBytes)
  }
  checkLayout(value.layout, value.items)
  return value
}
export async function verifyLibrary(value, { signal, sizes } = {}) {
  // Validate every full editor document, but give mobile users chances to
  // cancel instead of blocking input for the whole library.
  try {
    let start = performance.now()
    for (const _ of validate(value, sizes)) {
      if (performance.now() - start > 12) {
        await new Promise((resolve) => setTimeout(resolve, 0))
        start = performance.now()
      }
      if (signal?.aborted) throw new DOMException('操作已取消', 'AbortError')
    }
    return value
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw Error(bad)
  }
}
const metadata = (layout, counts, savedAt) => ({
  format,
  savedAt,
  layout,
  ...counts,
})

// Measure the actual result, including skipped duplicates and redirected IDs.
// A conflicting work receives a new card and reuses its original history.
export function fitsEncryptedBackup(layout, items, counts, sizes) {
  const frames = counts.works + counts.entries + 1
  if (frames > maxFrames) return false
  let bytes = bytesOf(metadata(layout, counts, Date.now()))
  for (const { card, project, history } of items) {
    bytes += sizes?.get(card) ?? cardBytes(card, project)
    bytes +=
      sizes?.get(history) ??
      history.reduce((n, entry) => n + entryBytes(entry), 0)
    if (encryptedBytes(bytes, frames) > fileLimit) return false
  }
  return true
}

function* records(snapshot, counts, savedAt) {
  yield metadata(snapshot.layout, counts, savedAt)
  for (const { card, project, history } of snapshot.items) {
    yield { card, project }
    yield* history
  }
}
export async function createArchive(snapshot, options) {
  const counts = totals(snapshot.items)
  await verifyLibrary(snapshot, options)
  return packageRecords(
    records(snapshot, counts, Date.now()),
    counts.works + counts.entries + 1,
    options,
  )
}
export async function readArchive(file, options) {
  let first,
    current,
    left = 0
  const items = []
  await unpackRecords(
    file,
    (obj, index, count) => {
      if (index === 0) {
        fields(obj, 'format savedAt layout works entries')
        valid(
          obj.format === format &&
            time(obj.savedAt) &&
            integer(obj.works) &&
            integer(obj.entries) &&
            obj.works + obj.entries + 1 === count,
        )
        first = obj
      } else if (left === 0) {
        fields(obj, 'card project')
        valid(obj.card && integer(obj.card.entries ?? 0, 0, count - index - 1))
        current = { card: obj.card, project: obj.project, history: [] }
        items.push(current)
        left = obj.card.entries ?? 0
      } else {
        current.history.push(obj)
        left--
      }
    },
    options,
  )
  valid(!left && first.works === items.length)
  return verifyLibrary(
    { savedAt: first.savedAt, layout: first.layout, items },
    options,
  )
}
