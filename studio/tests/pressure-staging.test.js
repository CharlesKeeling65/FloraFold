import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lightController } from '../src/lighting.js'

test('an early light reply stays hidden until the exact final pressure is verified', (ctx) => {
  function temporary(name, value) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { configurable: true, value })
    ctx.after(() => {
      if (original) Object.defineProperty(globalThis, name, original)
      else delete globalThis[name]
    })
  }
  let worker
  temporary('navigator', { hardwareConcurrency: 1 })
  temporary(
    'Worker',
    class {
      constructor() {
        worker = this
      }
      postMessage(message) {
        this.request = message
      }
      reply(n) {
        this.onmessage({
          data: { ms: 10, result: [new Uint8Array(6).fill(n)] },
        })
        assert.equal(this.onmessage, null)
        assert.equal(this.onerror, null)
      }
    },
  )
  const light = lightController(() => {})
  const attr = () => ({ array: new Uint8Array(3), count: 1 })
  const frontLight = attr()
  const mesh = {
    userData: {},
    geometry: { userData: {}, attributes: { frontLight, rearLight: attr() } },
  }
  const p = { scene: 0, stems: [{}] }
  const target = {
    mesh,
    source: { key: 'hydrangea', position: new Float32Array(3) },
    matrix: [1],
  }
  const pressure = { values: new Float32Array([0.05]) }
  const forecast = () => new Map([[mesh, pressure]])
  light.update('start', p, [target], false, false)
  worker.reply(1)
  light.update('move', p, [], false, true)
  light.stage(p, [target], forecast)
  assert.deepEqual(worker.request.objects[0].elastic, pressure)
  worker.reply(2)
  assert.equal(light.status, 'pending')
  assert.equal(frontLight.array[0], 1)
  mesh.userData.restingPressure = structuredClone(pressure)
  light.update('held', p, [target], false, false)
  assert.equal(light.status, 'ready')
  assert.equal(frontLight.array[0], 2)

  light.update('move', p, [], false, true)
  light.stage(p, [target], forecast)
  worker.reply(3)
  mesh.userData.restingPressure.values[0] = 0.01
  light.update('retreat', p, [target], false, false)
  assert.equal(light.status, 'pending')
  assert.equal(frontLight.array[0], 2)
  worker.reply(4)
  assert.equal(frontLight.array[0], 4)
  assert.equal(light.status, 'ready')

  // Pause twice within one drag. The first held pose must not block
  // preparation of the second or become visible while the finger is down.
  light.update('move', p, [], false, true)
  light.stage(p, [target], forecast)
  worker.reply(5)
  const moved = { ...target, matrix: [2] }
  light.stage(p, [moved], forecast)
  assert.deepEqual(worker.request.objects[0].matrix, [2])
  worker.reply(6)
  assert.equal(frontLight.array[0], 4)
  mesh.userData.restingPressure = structuredClone(pressure)
  light.update('second', p, [moved], false, false)
  assert.equal(frontLight.array[0], 6)
  assert.equal(light.status, 'ready')
})
