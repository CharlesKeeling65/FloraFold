// Injected only by --smoke. All selections, imports and exports go through
// regular studio actions. The Rust test path writes and rereads temporary files.
addEventListener('DOMContentLoaded', async () => {
  const send = (message) =>
    window.__TAURI__.core.invoke('check_studio', { message })
  const $ = (selector) => document.querySelector(selector)
  const pause = (n) => new Promise((resolve) => setTimeout(resolve, n))
  const check = (ok, reason) => {
    if (!ok) throw Error(reason)
  }
  async function until(fn) {
    for (let i = 0; i < 1200; i++) {
      if (fn()) return
      await pause(100)
    }
    throw Error('timeout ' + $('#bootMessage')?.textContent + ' ' + fn)
  }
  const click = (act) => {
    const parent = $('dialog')?.open ? $('#modal') : document
    const button = parent.querySelector('[data-act="' + act + '"]')
    check(button && !button.disabled, 'Unavailable action ' + act)
    button.click()
  }
  const ready = () =>
    until(() => !$('#boot') && $('#lighting')?.dataset.state === 'ready')
  const range = async (key, value) => {
    const slider = $('[data-range="' + key + '"]')
    check(slider, 'Missing slider ' + key)
    slider.value = value
    for (const event of ['input', 'change'])
      slider.dispatchEvent(new Event(event, { bubbles: true }))
    await ready()
  }
  try {
    await send('START ' + location.origin + ' ' + navigator.userAgent)
    const report = (e) =>
      send('ERROR ' + (e.message || e.reason || 'WebView error'))
    addEventListener('error', report)
    addEventListener('unhandledrejection', report)
    await ready()
    await send('READY: ' + $('#renderer').textContent)
    const nativeSave = window.floraFoldSave
    let saved
    window.floraFoldSave = async (source, name) => {
      const ok = await nativeSave(source, name)
      if (ok && name.endsWith('.flower.json')) saved = await source.text()
      return ok
    }
    const save = async () => {
      saved = null
      click('save')
      await until(
        () => saved && $('#notice').textContent.includes('已保存可编辑'),
      )
      return JSON.parse(saved)
    }
    const newMenu = async () => {
      click('new')
      const entries = [
        ...document.querySelectorAll('#modal [data-act^="sample:"]'),
      ]
      check(entries.length === 7, 'Unexpected number of presets')
      await Promise.all(entries.map((el) => el.querySelector('img').decode()))
    }
    for (const [scene, n, width] of [
      [1, 22, 1200],
      [2, 25, 1600],
      [3, 10, 1600],
      [4, 7, 1200],
      [5, 15, 1200],
      [6, 25, 1600],
      [7, 17, 1600],
    ]) {
      if (scene !== 1) {
        await newMenu()
        click('sample:' + scene)
      }
      await until(() => Number($('#tabs b').textContent) === n)
      await ready()
      check(
        $('#shelfCount').textContent === '27 组 · 75 款',
        'Missing flower variants',
      )
      await send('EDITOR ' + scene)
      await pause(1150)
      click('export')
      await until(() => $('#modal img')?.naturalHeight === 1600)
      check($('#modal img').naturalWidth === width, 'Unexpected export width')
      await send('Scene ' + scene + ' ' + n + ' stems ' + width + 'x1600')
      await nativeSave($('#modal img').src, '测试' + scene + '.png')
      await pause(1050)
      click('close')
    }
    await newMenu()
    click('blank')
    await until(() => Number($('#tabs b').textContent) === 0)
    click('spacing:auto')
    click('guard')
    click('forms:12')
    click('chooseAdd:55')
    await ready()
    await range('depth', 1)
    await range('bloom', 0.42)
    const before = (await save()).stems[0]
    click('variant')
    click('change:12')
    await ready()
    const after = (await save()).stems[0]
    check(
      before.type === 55 &&
        after.type === 12 &&
        after.bloom === 0.42 &&
        after.depth === 1,
      'Variant did not retain settings',
    )
    for (const k of ['id', 'tilt', 'az', 'spin', 'cut', 'x', 'z'])
      check(before[k] === after[k], 'Changed ' + k)
    click('undo')
    await ready()
    for (const type of [21, 33, 38]) {
      click('add:' + type)
      await ready()
    }
    check(Number($('#tabs b').textContent) === 4, 'Free composition')
    await send('VASE 4')
    await pause(1000)
    for (const vessel of ['large', 'small', 'mini']) {
      click('containers')
      click('vessel:' + vessel)
      await ready()
      if (vessel === 'mini') {
        click('wrap')
        await range('spread', 1.24)
      }
      const project = await save()
      check(
        project.vessel === vessel && project.stems[0].type === 55,
        'Vessel or undo mismatch',
      )
      if (vessel === 'mini') check(project.spread === 1.24, 'Paper width')
      await send('HOLDER ' + vessel)
      await pause(1000)
    }
    const original = saved
    await newMenu()
    click('blank')
    await until(() => Number($('#tabs b').textContent) === 0)
    const data = new DataTransfer()
    data.items.add(
      new File([original], 'roundtrip.flower.json', {
        type: 'application/json',
      }),
    )
    $('#file').files = data.files
    $('#file').dispatchEvent(new Event('change', { bubbles: true }))
    await until(() => Number($('#tabs b').textContent) === 4)
    await ready()
    await save()
    check(saved === original, 'Desktop round-trip changed document')
    await send('DONE')
  } catch (error) {
    await send('ERROR ' + String(error))
  }
})
