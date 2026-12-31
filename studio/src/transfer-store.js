import { albumRange, newWorkId, problem, transact } from './works.js'
import { getLayout, mirrorLayout } from './layout-store.js'
import { resolveRoom } from './room.js'
import { fileLimit, maxFrames } from './transfer-codec.js'
import { fitsEncryptedBackup, totals, verifyLibrary } from './transfer-data.js'

const stores = ['cards', 'projects', 'moments', 'portraits', 'versions']
export const sameLayout = (a, b) =>
  a.room.light === b.room.light &&
  a.room.slots.every((key, i) => key === b.room.slots[i]) &&
  a.windows.season === b.windows.season &&
  a.windows.style === b.windows.style
const sameRecord = (a, b) => {
  const fields = Object.keys(a).filter((k) => k !== 'id' && k !== 'sourceId')
  return (
    fields.length ===
      Object.keys(b).filter((k) => k !== 'id' && k !== 'sourceId').length &&
    fields.every((k) => a[k] === b[k])
  )
}
function sameWork(a, b) {
  return (
    a.project === b.project &&
    sameRecord(a.card, b.card) &&
    a.history.length === b.history.length &&
    a.history.every((r, i) => {
      const other = b.history[i]
      return (
        r.project === other.project &&
        r.cover === other.cover &&
        sameRecord(r.moment, other.moment)
      )
    })
  )
}

export function librarySize() {
  return transact(
    'readonly',
    (tx) => {
      const works = tx.cards.count()
      const entries = tx.moments.count()
      getLayout(tx, (layout) =>
        tx.done({ works: works.result, entries: entries.result, layout }),
      )
    },
    true,
    true,
  )
}

// Read the six stores in one isolated snapshot. Cursor order preserves
// missing sequence numbers after deleting a middle or an origin entry.
export async function readLibrary({ signal, sizes, exporting = false } = {}) {
  const value = await transact(
    'readonly',
    (tx) => {
      const snapshot = { items: [] }
      const counts = stores.map((k) => tx[k].count())
      const requireComplete = (ok) => {
        if (!ok) throw problem('incomplete')
      }
      let approx = 0,
        entries = 0
      function budget(project, cover) {
        if (signal?.aborted) throw new DOMException('操作已取消', 'AbortError')
        requireComplete(
          typeof project === 'string' && typeof cover === 'string',
        )
        approx += project.length + cover.length
        if (
          approx > fileLimit ||
          entries + snapshot.items.length + 1 > maxFrames
        )
          throw problem('large')
      }
      getLayout(tx, (layout) => {
        snapshot.layout = layout
        snapshot.generation = tx.generation.result
        const [n, docs, m, pictures, versions] = counts.map((r) => r.result)
        requireComplete(n === docs && m === pictures && m === versions)
        if (n + m + 1 > maxFrames) throw problem('large')
        tx.read(tx.cards.openCursor(), (cursor) => {
          if (!cursor) {
            requireComplete(snapshot.items.length === n && entries === m)
            layout.room = resolveRoom(
              layout.room,
              snapshot.items.map((i) => i.card),
            )
            return tx.done(snapshot)
          }
          const card = cursor.value
          const origin = tx.projects.get(card.id)
          const item = { card, history: [] }
          snapshot.items.push(item)
          tx.read(tx.moments.openCursor(albumRange(card.id)), (row) => {
            if (!row) {
              item.project = origin.result
              budget(item.project, card.cover)
              return cursor.continue()
            }
            requireComplete(row.value.number === row.key[1])
            const version = tx.versions.get(row.key)
            tx.read(tx.portraits.get(row.key), (cover) => {
              entries++
              budget(version.result, cover)
              item.history.push({
                moment: row.value,
                project: version.result,
                cover,
              })
              row.continue()
            })
          })
        })
      })
    },
    true,
    true,
  )
  // The encoder validates the export before writing its first frame.
  return exporting ? value : verifyLibrary(value, { signal, sizes })
}

const source = (item) => item.card.sourceId || item.card.id
export function planRestore(
  local,
  incoming,
  { replace = false, useLayout = true, sizes } = {},
) {
  const byFamily = new Map()
  const existing = new Map()
  for (const item of local.items) {
    const family = source(item)
    const group = byFamily.get(family) || []
    group.push(item)
    byFamily.set(family, group)
    existing.set(item.card.id, item)
  }
  const taken = new Set([
    ...existing.keys(),
    ...incoming.items.map((i) => i.card.id),
  ])
  const used = new Set(),
    redirect = new Map()
  const append = [],
    remove = []
  let matches = 0,
    conflicts = 0
  const previews = []
  for (const item of incoming.items) {
    const id = item.card.id
    const members = byFamily.get(source(item)) || []
    const direct = existing.get(id)
    const equal =
      direct && !used.has(id) && sameWork(direct, item)
        ? direct
        : members.find(
            (candidate) =>
              !used.has(candidate.card.id) && sameWork(candidate, item),
          )
    if (equal && !used.has(equal.card.id)) {
      matches++
      used.add(equal.card.id)
      redirect.set(id, equal.card.id)
      continue
    }
    // Never let an open editor pointing to a former revision overwrite
    // an imported version. A collision gets a fresh local ID, even in
    // replacement mode. The portable source ID keeps later merges idempotent.
    let target = id
    if (direct) {
      do {
        target = newWorkId()
      } while (taken.has(target))
      taken.add(target)
    }
    if (direct || members.length) {
      conflicts++
      if (previews.length < 3) previews.push(item.card.title)
    }
    redirect.set(id, target)
    append.push(
      target === id
        ? item
        : {
            ...item,
            card: { ...item.card, id: target, sourceId: source(item) },
          },
    )
  }
  if (replace)
    for (const item of local.items)
      if (!used.has(item.card.id)) remove.push(item.card.id)
  const layout =
    replace || useLayout
      ? {
          room: {
            slots: incoming.layout.room.slots.map(
              (id) => redirect.get(id) ?? id,
            ),
            light: incoming.layout.room.light,
          },
          windows: { ...incoming.layout.windows },
        }
      : local.layout
  // If the centrepiece has a journal, the success shortcut should
  // lead to that album, independent of random IndexedDB key order.
  const focus =
    incoming.items.find(
      (i) => i.card.id === incoming.layout.room.slots[1] && i.history.length,
    ) ||
    incoming.items.reduce(
      (best, item) =>
        item.history.length > (best?.history.length ?? 0) ? item : best,
      null,
    )
  const merged = replace ? incoming.items : local.items.concat(append)
  const result = totals(merged)
  const exceedsLimit =
    !replace &&
    local.items.length > 0 &&
    append.length > 0 &&
    !fitsEncryptedBackup(layout, merged, result, sizes)
  return {
    exceedsLimit,
    generation: local.generation,
    layout,
    append,
    remove,
    matches,
    conflicts,
    previews,
    result,
    replace,
    changedLayout: !sameLayout(layout, local.layout),
    archived: totals(incoming.items),
    focus: redirect.get(focus?.card.id),
  }
}

// Each yield exposes the last request of a logical record. Continue only
// from the success callback of an IndexedDB request in the same transaction.
// Waiting for a timer or animation frame here would risk a partial commit.
function* writeRows(tx, remove, append) {
  for (const id of remove) {
    tx.cards.delete(id)
    tx.projects.delete(id)
    const range = albumRange(id)
    tx.moments.delete(range)
    tx.portraits.delete(range)
    yield tx.versions.delete(range)
  }
  for (const { card, project, history } of append) {
    tx.cards.add(card)
    yield tx.projects.add(project, card.id)
    for (const entry of history) {
      const key = [card.id, entry.moment.number]
      tx.moments.add(entry.moment, key)
      tx.portraits.add(entry.cover, key)
      yield tx.versions.add(entry.project, key)
    }
  }
}

// A concurrent mood edit invalidates the plan. Errors, even if the quota
// is exhausted on the last write, roll back works, versions and settings.
export async function applyRestore(plan, { progress } = {}) {
  if (plan.exceedsLimit) throw problem('large')
  const { generation, layout, append, remove } = plan
  const count = remove.length + append.length + totals(append).entries + 1
  await transact(
    'readwrite',
    (tx) => {
      const rows = writeRows(tx, remove, append)
      let completed = 0
      function finish() {
        tx.settings.put(layout.room, 'room')
        tx.settings.put(layout.windows, 'windows')
        const verification = stores.map((name) => tx[name].count())
        getLayout(tx, (stored) => {
          const { works, entries } = plan.result
          const expected = [works, works, entries, entries, entries]
          if (
            !sameLayout(stored, layout) ||
            !verification.every((r, i) => r.result === expected[i])
          )
            throw problem('incomplete')
        })
      }
      function more() {
        progress?.(completed, count)
        const start = performance.now()
        // Bound structured-clone work per turn on slower WebViews.
        for (let i = 1; i <= 12; i++) {
          const next = rows.next()
          if (next.done) return finish()
          completed++
          if (i === 12 || performance.now() - start > 6)
            return tx.read(next.value, more)
        }
      }
      tx.checkGeneration(generation, more)
    },
    true,
    true,
  )
  mirrorLayout(layout, true)
}
