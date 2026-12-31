// The home screen must be able to open the library without a WebGL context,
// a flower catalog or a live draft. Only an explicit save writes here.
const albumStores = ['moments', 'portraits', 'versions']
const database = 'flora.studio.works'
const messages = {
  incomplete: '作品与相册记录不一致，操作已停止。请保留原始数据。',
  large: '当前作品库超出 128 MiB 或记录上限，未改动任何作品。',
  unavailable: '本机作品库暂不可用，请下载工程备份',
  quota: '本机空间不足，请下载工程备份后再试',
  conflict: '作品已在别处更新，请重新打开或另存副本',
  missing: '找不到这份作品，可能已在别处删除',
  invalid: '作品数据不完整，未能保存',
  newer: '作品库已由新版工作室更新，请先更新离线资源再修改。',
}
export function problem(code) {
  return Object.assign(new Error(messages[code]), { code })
}
function failure(error) {
  if (error?.code && Object.hasOwn(messages, error.code)) return error
  return problem(error?.name === 'QuotaExceededError' ? 'quota' : 'unavailable')
}

function requireValue(ok) {
  if (!ok) throw problem('invalid')
}

// The editor validates all model references in serializeProject / openProject.
// Also constrain the *shape* at this boundary. In particular, never persist
// the surrounding editor, letter, stamps or withdrawal data as an artwork.
function fields(value, names, nested = []) {
  requireValue(value && typeof value === 'object' && !Array.isArray(value))
  const allowed = names.split(' ')
  for (const [key, field] of Object.entries(value)) {
    requireValue(allowed.includes(key))
    if (!nested.includes(key))
      requireValue(
        typeof field === 'number' ||
          typeof field === 'boolean' ||
          (typeof field === 'string' &&
            [
              'format',
              'title',
              'wrapShape',
              'vessel',
              'silk',
              'focusMode',
              'bg',
              'color',
            ].includes(key)),
      )
  }
}
export function parseProject(text) {
  requireValue(typeof text === 'string' && text.length <= 200000)
  let p
  try {
    p = JSON.parse(text)
  } catch {
    throw problem('invalid')
  }
  fields(
    p,
    'format scene originalWrap wrapShape vessel spread title hand stems layers ribbon silk camera drape',
    ['stems', 'layers', 'camera'],
  )
  requireValue(
    p.format === 'FloraFold/1' &&
      typeof p.title === 'string' &&
      p.title.length <= 48 &&
      typeof p.hand === 'boolean' &&
      Array.isArray(p.stems) &&
      p.stems.length <= 32 &&
      Array.isArray(p.layers) &&
      p.layers.length <= 6,
  )
  fields(
    p.camera,
    'yaw nativeDOF focusMode target pitch lift zoom lens light focus aperture bg manual iso shutter ev',
    ['target'],
  )
  if (p.camera.target != null) {
    fields(p.camera.target, 'id type point cut', ['point'])
    requireValue(
      Array.isArray(p.camera.target.point) &&
        p.camera.target.point.every(Number.isFinite),
    )
  }
  for (const s of p.stems) {
    fields(
      s,
      'id type tilt az spin depth x z cut removed seat bloom petals legacyPetals',
      ['removed', 'petals', 'legacyPetals'],
    )
    requireValue(Array.isArray(s.removed) && s.removed.every(Number.isInteger))
    if (s.petals) fields(s.petals, 'color scale')
    if (s.legacyPetals) fields(s.legacyPetals, 'color scale')
  }
  for (const layer of p.layers) fields(layer, 'color mat')
  return p
}
function titleOf(value) {
  requireValue(
    typeof value === 'string' && value.trim() && value.trim().length <= 48,
  )
  return value.trim()
}
function copyTitle(title) {
  const suffix = ' 副本'
  const base = (title.trim() || '未命名花束')
    .slice(0, 48 - suffix.length)
    .replace(/[\uD800-\uDBFF]$/, '')
  return base.trimEnd() + suffix
}
export function checkCover(cover) {
  requireValue(
    typeof cover === 'string' &&
      cover.length <= 500000 &&
      (!cover ||
        /^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(
          cover,
        )),
  )
}

export function newWorkId() {
  return [...crypto.getRandomValues(new Uint32Array(4))]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('')
}

const schema = 3
function connect(version = schema) {
  return new Promise((resolve, reject) => {
    const request = version
      ? indexedDB.open(database, version)
      : indexedDB.open(database)
    let abandoned = false
    const stop = () => {
      abandoned = true
      clearTimeout(timer)
      reject(problem('unavailable'))
    }
    // If Safari cannot open storage, let callers offer a file instead. A
    // later success must not execute an edit that we already reported failed.
    const timer = setTimeout(stop, 6000)
    request.onblocked = stop
    request.onerror = () => {
      clearTimeout(timer)
      if (!abandoned && version && request.error?.name === 'VersionError') {
        // Read a newer library without downgrading it.
        resolve(connect(null))
      } else reject(failure(request.error))
    }
    request.onupgradeneeded = (event) => {
      if (abandoned || !version) return request.transaction.abort()
      const db = request.result
      if (event.oldVersion < 1) {
        const cards = db.createObjectStore('cards', { keyPath: 'id' })
        cards.createIndex('updated', 'updated')
        db.createObjectStore('projects')
      }
      // Upgrade without touching a single v1 work. The album can read dates,
      // thumbnails and full 3D documents independently, using [work,sequence].
      if (event.oldVersion < 2)
        for (const name of albumStores) db.createObjectStore(name)
      if (event.oldVersion < 3) db.createObjectStore('settings')
    }
    request.onsuccess = () => {
      clearTimeout(timer)
      const db = request.result
      if (abandoned) return db.close()
      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}

// No async gaps between requests. Safari may close an idle transaction. Only
// resolve after commit, including for writes that appear successful but hit
// the quota when the browser flushes the transaction.
export async function transact(
  mode,
  run,
  includeAlbum = mode === 'readwrite',
  exact = false,
) {
  let db
  try {
    db = await connect()
    // Never let an older pinned app replace fields or delete only part of
    // a work after a later version has upgraded the database.
    if (db.version > schema && (mode === 'readwrite' || exact))
      throw problem('newer')
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(
        ['cards', 'projects', 'settings', ...(includeAlbum ? albumStores : [])],
        mode,
      )
      let value, cause
      tx.oncomplete = () => resolve(value)
      tx.onabort = () => reject(failure(cause || tx.error))
      tx.onerror = (event) => {
        cause ??= event.target.error
      }
      function advance(fn, result) {
        try {
          fn(result)
        } catch (error) {
          cause = error
          tx.abort()
        }
      }
      function read(req, next) {
        req.onsuccess = () => advance(next, req.result)
      }
      // Even an edit of a single mood changes this token. Restore checks the
      // token from the preview before any write, inside the same transaction.
      const settings = tx.objectStore('settings')
      const generation = exact ? settings.get('generation') : null
      if (mode === 'readwrite') settings.put(newWorkId(), 'generation')
      advance(run, {
        settings,
        checkGeneration(expected, next) {
          read(generation, (value) => {
            if (value !== expected) throw problem('conflict')
            next()
          })
        },
        generation,
        cards: tx.objectStore('cards'),
        projects: tx.objectStore('projects'),
        ...(includeAlbum
          ? Object.fromEntries(
              albumStores.map((name) => [name, tx.objectStore(name)]),
            )
          : {}),
        read,
        done: (result) => {
          value = result
        },
      })
    })
  } catch (error) {
    throw failure(error)
  } finally {
    db?.close()
  }
}

export function listWorks(limit = Infinity) {
  return transact('readonly', ({ cards, read, done }) => {
    const list = []
    read(cards.index('updated').openCursor(null, 'prev'), (cursor) => {
      if (cursor && list.length < limit) list.push(cursor.value)
      if (!cursor || list.length >= limit) done(list)
      else cursor.continue()
    })
  })
}

// The windowsill only needs the visible covers and, on arrival from a
// save, the one being placed. Queue every read before yielding to Safari.
export function getCards(ids) {
  const keys = [...new Set(ids)].filter((id) => /^[a-f0-9]{32}$/.test(id))
  if (!keys.length) return Promise.resolve([])
  return transact('readonly', ({ cards, read, done }) => {
    const list = []
    let left = keys.length
    for (const id of keys)
      read(cards.get(id), (card) => {
        if (card) list.push(card)
        if (!--left) done(list)
      })
  })
}

function existing({ cards, projects, read }, id, revision, next) {
  requireValue(typeof id === 'string' && id)
  read(cards.get(id), (card) => {
    if (!card) throw problem('missing')
    if (revision !== null && revision !== card.revision)
      throw problem('conflict')
    read(projects.get(id), (project) => {
      const p = parseProject(project)
      requireValue(p.title === card.title && p.stems.length === card.count)
      next(card, p, project)
    })
  })
}

export function getWork(id) {
  return transact('readonly', (tx) =>
    existing(tx, id, null, (card, p, project) => tx.done({ ...card, project })),
  )
}

function write(
  tx,
  old,
  p,
  cover,
  {
    favorite = old?.favorite ?? false,
    capture = false,
    previous,
    journal,
  } = {},
) {
  const { cards, projects, read, done } = tx
  const project = JSON.stringify(p)
  const at = Date.now()
  const entry = journal
    ? cleanJournal(journal)
    : { day: localDay(new Date(at)), mood: '', note: '' }
  const id = old?.id ?? newWorkId()
  const card = {
    id,
    ...(old?.sourceId ? { sourceId: old.sourceId } : {}),
    revision: (old?.revision ?? 0) + 1,
    updated: at,
    createdDay: old ? (old.createdDay ?? '') : entry.day,
    entries: old?.entries ?? 0,
    lastEntry: old?.lastEntry ?? 0,
    journalSeq: old?.journalSeq ?? 0,
    title: p.title,
    count: p.stems.length,
    hand: p.hand,
    vessel: p.vessel ?? 'vase',
    bg: p.camera.bg,
    cover,
    favorite,
  }
  // A reduced-precision clock may give consecutive saves the same time.
  // Serialize the sort order across tabs so “continue” finds the latest.
  read(cards.index('updated').openKeyCursor(null, 'prev'), (latest) => {
    if (latest) card.updated = Math.max(card.updated, latest.key + 1)
    if (capture) {
      const changed =
        !previous || JSON.stringify({ ...previous, title: p.title }) !== project
      // A v1 work's last update might have been a rename. Keep its old
      // arrangement but do not present that timestamp as a creation date.
      if (previous?.stems.length && !old?.journalSeq && changed) {
        archive(
          tx,
          card,
          old.revision,
          previous,
          old.cover,
          { day: old.createdDay || '', mood: '', note: '' },
          true,
          old.updated,
        )
      }
      if (p.stems.length && (changed || journal || !card.entries)) {
        archive(
          tx,
          card,
          card.revision,
          p,
          cover,
          entry,
          !old || (!card.createdDay && !card.entries),
        )
        if (!card.createdDay && card.entries === 1 && (!old || journal))
          card.createdDay = entry.day
      }
    }
    if (old) cards.put(card)
    else cards.add(card)
    projects.put(project, id)
    read(projects.get(id), (stored) => {
      requireValue(stored === project)
      done({ ...card, project })
    })
  })
}

export async function saveWork({ id, revision, project, cover = '', journal }) {
  const p = parseProject(project)
  checkCover(cover)
  return transact('readwrite', (tx) => {
    if (id == null && revision == null)
      return write(tx, null, p, cover, { capture: true, journal })
    requireValue(revision != null)
    existing(tx, id, revision, (card, previous) =>
      write(tx, card, p, cover, { capture: true, previous, journal }),
    )
  })
}

function edit(id, revision, change) {
  return transact('readwrite', (tx) => {
    requireValue(revision != null)
    existing(tx, id, revision, (card, p) => change(tx, card, p))
  })
}
export function duplicateWork(id, revision) {
  return edit(id, revision, (tx, card, p) => {
    p.title = copyTitle(p.title)
    write(tx, null, p, card.cover, { capture: true })
  })
}
export function renameWork(id, revision, title) {
  return edit(id, revision, (tx, card, p) => {
    p.title = titleOf(title)
    write(tx, card, p, card.cover)
  })
}
export function toggleFavorite(id, revision) {
  return edit(id, revision, (tx, card, p) =>
    write(tx, card, p, card.cover, { favorite: !card.favorite }),
  )
}
export function deleteWork(id, revision) {
  return edit(id, revision, (tx) => {
    tx.cards.delete(id)
    tx.projects.delete(id)
    for (const name of albumStores) tx[name].delete(albumRange(id))
  })
}

// Local dates are plain calendar days. Never parse them as UTC midnights.
export const moods = ['平静', '愉悦', '期待', '想念', '疲惫', '低落']
export function localDay(d = new Date()) {
  return [
    String(d.getFullYear()).padStart(4, '0'),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function calendarDay(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d\d-\d\d$/.test(value) ||
    value < '0001-01-01'
  )
    return false
  return localDay(new Date(value + 'T12:00:00')) === value
}
export function validDay(value) {
  return calendarDay(value) && value <= localDay()
}
function cleanJournal({ day, mood = '', note = '' }) {
  requireValue(
    validDay(day) &&
      (!mood || moods.includes(mood)) &&
      typeof mood === 'string',
  )
  requireValue(typeof note === 'string' && note.length <= 160)
  return { day, mood, note: note.trim() }
}
export function albumRange(id) {
  requireValue(typeof id === 'string' && /^[a-f0-9]{32}$/.test(id))
  return IDBKeyRange.bound([id, 0], [id, Number.MAX_SAFE_INTEGER])
}
function archive(
  tx,
  card,
  revision,
  p,
  cover,
  entry,
  origin,
  at = card.updated,
) {
  checkCover(cover)
  const number = (card.journalSeq = (card.journalSeq ?? 0) + 1)
  const key = [card.id, number]
  const row = {
    ...entry,
    number,
    revision,
    origin,
    edits: 0,
    title: p.title,
    count: p.stems.length,
    bg: p.camera.bg,
    time: at,
  }
  tx.moments.add(row, key)
  tx.portraits.add(cover, key)
  tx.versions.add(JSON.stringify(p), key)
  card.entries++
  card.lastEntry = at
}
function readCard(tx, id, next) {
  requireValue(typeof id === 'string' && /^[a-f0-9]{32}$/.test(id))
  tx.read(tx.cards.get(id), (card) => {
    if (!card) throw problem('missing')
    next(card)
  })
}
export function albumFor(id) {
  return transact(
    'readonly',
    (tx) =>
      readCard(tx, id, (card) => {
        tx.read(tx.moments.getAll(albumRange(id)), (rows) =>
          tx.done({ card, rows: rows.reverse() }),
        )
      }),
    true,
  )
}
export function portraitsFor(id, numbers) {
  requireValue(
    Array.isArray(numbers) &&
      numbers.length <= 16 &&
      numbers.every(Number.isSafeInteger),
  )
  return transact(
    'readonly',
    (tx) =>
      readCard(tx, id, () => {
        const shots = {}
        for (const n of numbers)
          tx.read(tx.portraits.get([id, n]), (src) => {
            if (src !== undefined) {
              checkCover(src)
              shots[n] = src
            }
          })
        tx.done(shots)
      }),
    true,
  )
}
function moment(tx, id, n, edits, next) {
  requireValue(Number.isSafeInteger(n) && Number.isSafeInteger(edits))
  const key = [id, n]
  readCard(tx, id, (card) => {
    tx.read(tx.moments.get(key), (row) => {
      if (!row) throw problem('missing')
      if (edits !== row.edits) throw problem('conflict')
      next(key, row, card)
    })
  })
}
export function editMoment(id, n, edits, input) {
  return transact('readwrite', (tx) =>
    moment(tx, id, n, edits, (key, row, card) => {
      const entry = cleanJournal(input)
      const revised = { ...row, ...entry, edits: row.edits + 1 }
      tx.moments.put(revised, key)
      if (row.origin && card.createdDay !== entry.day) {
        card.createdDay = entry.day
        tx.cards.put(card)
      }
      tx.done(revised)
    }),
  )
}
// Only used when the first recording was removed or a work predates
// albums. If a first snapshot exists, its day is edited with that record.
export function setCreationDay(id, expected, day) {
  return transact('readwrite', (tx) =>
    readCard(tx, id, (card) => {
      requireValue(validDay(day))
      if ((card.createdDay || '') !== expected) throw problem('conflict')
      tx.read(tx.moments.openCursor(albumRange(id)), (first) => {
        if (first?.value.origin) throw problem('conflict')
        tx.cards.put({ ...card, createdDay: day })
      })
    }),
  )
}
export function deleteMoment(id, n, edits) {
  return transact('readwrite', (tx) =>
    moment(tx, id, n, edits, (key, row, card) => {
      for (const name of albumStores) tx[name].delete(key)
      card.entries = Math.max(0, (card.entries ?? 1) - 1)
      tx.read(tx.moments.openCursor(albumRange(id), 'prev'), (last) => {
        card.lastEntry = last?.value.time || 0
        tx.cards.put(card)
      })
    }),
  )
}
// Reopening a selected moment as a distinct work is explicit. It never
// modifies the current editor, the previous revision or the user's originals.
export function copyMoment(id, n, edits) {
  return transact('readwrite', (tx) =>
    moment(tx, id, n, edits, (key) => {
      tx.read(tx.versions.get(key), (doc) => {
        const p = parseProject(doc)
        tx.read(tx.portraits.get(key), (cover) => {
          checkCover(cover)
          p.title = copyTitle(p.title)
          write(tx, null, p, cover, { capture: true })
        })
      })
    }),
  )
}
// A user can add a memory without touching the work revision, edit date,
// placement or drafts. Reserve monotonic keys even between two explicit saves.
export function recordMoment(id, revision, input) {
  return edit(id, revision, (tx, card, p) => {
    requireValue(p.stems.length > 0)
    const entry = cleanJournal(input)
    const origin = !card.entries && !card.createdDay
    if (origin) card.createdDay = entry.day
    archive(tx, card, card.revision, p, card.cover, entry, origin, Date.now())
    tx.cards.put(card)
    tx.done(card.journalSeq)
  })
}
