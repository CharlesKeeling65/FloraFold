// The home screen must be able to open the library without a WebGL context,
// a flower catalog or a live draft. Only an explicit save writes here.
const database = 'flora.studio.works'
const messages = {
  unavailable: '本机作品库暂不可用，请下载工程备份',
  quota: '本机空间不足，请下载工程备份后再试',
  conflict: '作品已在别处更新，请重新打开或另存副本',
  missing: '找不到这份作品，可能已在别处删除',
  invalid: '作品数据不完整，未能保存',
  newer: '作品库已由新版工作室更新，请先更新离线资源再修改。',
}
function problem(code) {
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
function parseProject(text) {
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
function checkCover(cover) {
  requireValue(
    typeof cover === 'string' &&
      cover.length <= 500000 &&
      (!cover ||
        /^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(
          cover,
        )),
  )
}

function connect() {
  return new Promise((resolve, reject) => {
    // An older pinned Pages session can still open the common work stores
    // after a later app adds optional object stores.
    const request = indexedDB.open(database)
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
      reject(failure(request.error))
    }
    request.onupgradeneeded = () => {
      const cards = request.result.createObjectStore('cards', { keyPath: 'id' })
      cards.createIndex('updated', 'updated')
      request.result.createObjectStore('projects')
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
async function transact(mode, run) {
  let db
  try {
    db = await connect()
    // Never let an older pinned app replace fields or delete only part of
    // a work after a later version has upgraded the database.
    if (db.version > 1 && mode === 'readwrite') throw problem('newer')
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(['cards', 'projects'], mode)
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
      advance(run, {
        cards: tx.objectStore('cards'),
        projects: tx.objectStore('projects'),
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
  { cards, projects, read, done },
  old,
  p,
  cover,
  favorite = old?.favorite ?? false,
) {
  const project = JSON.stringify(p)
  const id =
    old?.id ??
    [...crypto.getRandomValues(new Uint32Array(4))]
      .map((n) => n.toString(16).padStart(8, '0'))
      .join('')
  const card = {
    id,
    revision: (old?.revision ?? 0) + 1,
    updated: Date.now(),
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
    if (old) cards.put(card)
    else cards.add(card)
    projects.put(project, id)
    read(projects.get(id), (stored) => {
      requireValue(stored === project)
      done({ ...card, project })
    })
  })
}

export async function saveWork({ id, revision, project, cover = '' }) {
  const p = parseProject(project)
  checkCover(cover)
  return transact('readwrite', (tx) => {
    if (id == null && revision == null) return write(tx, null, p, cover)
    requireValue(revision != null)
    existing(tx, id, revision, (card) => write(tx, card, p, cover))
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
    write(tx, null, p, card.cover)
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
    write(tx, card, p, card.cover, !card.favorite),
  )
}
export function deleteWork(id, revision) {
  return edit(id, revision, (tx) => {
    tx.cards.delete(id)
    tx.projects.delete(id)
  })
}
