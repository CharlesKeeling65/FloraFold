addEventListener('DOMContentLoaded', async () => {
  const send = (message) =>
    window.__TAURI__.core.invoke('check_studio', { message })
  const $ = (selector) => document.querySelector(selector)
  const pause = (n) => new Promise((resolve) => setTimeout(resolve, n))
  async function until(fn) {
    for (let i = 0; i < 1200; i++) {
      if (fn()) return
      await pause(100)
    }
    throw Error('timeout ' + $('#bootMessage')?.textContent + ' ' + fn)
  }
  const click = (act) => $('[data-act="' + act + '"]').click()
  const ready = () =>
    until(() => !$('#boot') && $('#lighting')?.dataset.state === 'ready')
  try {
    await send('START ' + location.origin + ' ' + navigator.userAgent)
    addEventListener(
      'error',
      (e) => send('JS ' + e.message + ' ' + e.lineno),
      true,
    )
    addEventListener(
      'unhandledrejection',
      (e) => send('Promise ' + e.reason),
      true,
    )
    await ready()
    await send('READY: ' + $('#renderer').textContent)
    for (const [scene, n] of [
      [1, 22],
      [4, 7],
      [5, 15],
    ]) {
      if (scene !== 1) click('sample:' + scene)
      await until(() => Number($('#tabs b').textContent) === n)
      await ready()
      await send('EDITOR ' + scene)
      await pause(1150)
      click('export')
      await until(() => $('#modal img')?.naturalHeight === 1600)
      await send(
        'Scene ' +
          scene +
          ' ' +
          n +
          ' stems ' +
          $('#modal img').naturalWidth +
          'x' +
          $('#modal img').naturalHeight +
          ' ' +
          $('#modal img').src.length +
          ' data URL chars',
      )
      await window.floraFoldSave($('#modal img').src, '测试' + scene + '.png')
      await pause(1050)
      click('close')
    }
    click('new')
    click('blank')
    await until(() => Number($('#tabs b').textContent) === 0)
    click('spacing:auto')
    click('guard')
    for (const type of [12, 21, 33, 38]) {
      click('add:' + type)
      await ready()
    }
    await until(() => Number($('#tabs b').textContent) === 4)
    click('save')
    await until(() => $('#notice').textContent.includes('已保存可编辑'))
    await send('VASE 4')
    await pause(1200)
    await send('DONE')
  } catch (error) {
    await send('ERROR ' + String(error))
  }
})
