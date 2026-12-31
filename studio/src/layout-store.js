// Settings share the work transaction on import. Earlier installations
// stored the two values separately. Keep reading those until the first write.
import { readRoom, writeRoom } from './room.js'
import { cleanScenery, readScenery, writeScenery } from './scenery.js'
import { transact } from './works.js'

export const migrationSignal = 'flora.studio.library-changed.1'
export function getLayout(tx, next) {
  const room = tx.settings.get('room')
  const windows = tx.settings.get('windows')
  tx.read(windows, (choice) => {
    next({
      room: room.result ?? readRoom(),
      windows: choice ? cleanScenery(choice) : readScenery(),
    })
  })
}
export function loadLayout() {
  return transact('readonly', (tx) => getLayout(tx, tx.done))
}

// The native Android preferences and browser storage are compatibility
// mirrors. Never expose an uncommitted restore through them.
export function mirrorLayout({ room, windows }, notify = false) {
  try {
    if (room) writeRoom(room)
  } catch {}
  if (windows) writeScenery(windows)
  if (notify) {
    try {
      localStorage.setItem(migrationSignal, String(Date.now()))
    } catch {}
  }
}
export async function rememberLayout(update) {
  const copy = structuredClone(update)
  await transact(
    'readwrite',
    ({ settings }) => {
      for (const [name, value] of Object.entries(copy))
        settings.put(value, name)
    },
    false,
  )
  mirrorLayout(copy)
}
