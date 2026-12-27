import { serializeProject, check } from './state.js'
import { papers } from './gift-print.js'

// Per-document keys keep separate tabs from replacing each other's work.
// Each atomic write retains the previous *project*, never a second copy of a note.
import { draftPrefix as prefix } from './navigation.js'
export const newKey = () =>
  prefix + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)

function safeLetter(v) {
  if (!v || typeof v !== 'object') return
  const { title, text, to, from, envelope, plain, zoom, power, paper } = v
  if (
    [title, to, from, text].some(
      (s, i) => typeof s !== 'string' || s.length > (i === 3 ? 96 : 16),
    ) ||
    typeof envelope !== 'boolean' ||
    typeof plain !== 'boolean' ||
    !Number.isInteger(paper) ||
    !papers[paper] ||
    !Number.isFinite(zoom) ||
    zoom < 1.4 ||
    zoom > 6 ||
    !Number.isFinite(power) ||
    power < 0 ||
    power > 1
  )
    return
  const note = { title, text, to, from, envelope, plain, zoom, power, paper }
  if (v.focus) {
    const { id, type, u, v: y } = v.focus
    if ([id, type, u, y].every(Number.isFinite))
      note.focus = { id, type, u, v: y }
  }
  return note
}

function read(storage, key) {
  try {
    const raw = storage.getItem(key)
    if (!raw || raw.length > 1000000) return
    const { time, project, previous, letter } = JSON.parse(raw)
    if (!Number.isSafeInteger(time)) return
    const entry = { key, time, letter: safeLetter(letter) }
    for (const [field, value] of Object.entries({ project, previous })) {
      try {
        entry[field] = check(JSON.parse(value))
      } catch {}
    }
    if (!entry.project && !entry.previous) return
    return entry
  } catch {}
}
export function recent(storage) {
  const entries = []
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (!key?.startsWith(prefix)) continue
    const record = read(storage, key)
    if (record) entries.push(record)
  }
  return entries.sort((a, b) => b.time - a.time)
}
export function checkpoint(storage, key, p, gift) {
  const project = serializeProject(p)
  const old = read(storage, key)
  const previous =
    old?.project && JSON.stringify(old.project) !== project
      ? old.project
      : old?.previous
  const time = Date.now()
  storage.setItem(
    key,
    JSON.stringify({
      time,
      project,
      previous: JSON.stringify(previous),
      letter: safeLetter(gift),
    }),
  )
  if (!old) {
    for (const entry of recent(storage)
      .filter((x) => x.key !== key)
      .slice(2))
      storage.removeItem(entry.key)
  }
}
