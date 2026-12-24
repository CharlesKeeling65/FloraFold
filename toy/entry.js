// All paths are constants generated at build time. A packaged Toy may run
// below an arbitrary prefix, with no access to other sites or APIs.
const parts = TOY_MANIFEST
const loaded = new Map()
const completed = new Set()
function load(name) {
  if (loaded.has(name)) return loaded.get(name)
  const p = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = './' + name
    script.onload = () => {
      completed.add(name)
      resolve()
    }
    script.onerror = () => {
      script.remove()
      loaded.delete(name)
      reject(Error('无法载入花材文件'))
    }
    document.head.append(script)
  })
  loaded.set(name, p)
  return p
}
const scenes = [4, 1, 5]
const active =
  [1, 4, 5].find((n) => location.hash === '#' + n) ??
  (location.hash === '#blank' ? 0 : 4)
const byId = (id) => document.getElementById(id)
const entry = byId('boot')
const dialog = byId('switchProject')
let ticket = 0

async function ensure(scene, progress) {
  // The catalogue contains every stem ID. Large mesh and light channels
  // arrive by bouquet. Blank compositions may mix all of them.
  const names = (scene ? [scene] : scenes).flatMap((n) => parts[n])
  if (names.some((name) => !completed.has(name))) progress()
  await Promise.all(names.map(load))
  for (const id of scene ? [scene] : scenes) {
    const asset = globalThis.FloraFoldPack
    if (
      !asset.sheets[id] ||
      !asset.isolated[id] ||
      asset.scenes[id].chunks.some((chunk) => !chunk.bytes)
    ) {
      for (const name of parts[id]) {
        loaded.delete(name)
        completed.delete(name)
      }
      throw Error('花材数据不完整')
    }
  }
}
function choose(scene, dirty, open) {
  const rev = ++ticket
  const yes = byId('acceptProject'),
    no = byId('retainProject'),
    why = byId('switchInfo')
  const show = () => {
    if (!dialog.open) dialog.showModal()
  }
  no.onclick = () => {
    ticket++
    dialog.close()
  }
  dialog.oncancel = () => {
    ticket++
  }
  const proceed = async () => {
    try {
      await ensure(scene, () => {
        yes.hidden = true
        no.textContent = '取消'
        why.textContent = scene ? '正在准备花束…' : '正在准备全部花材…'
        show()
      })
    } catch {
      if (rev !== ticket) return
      why.textContent = '花材未能载入，原作品已保留。'
      yes.hidden = false
      yes.textContent = '重试'
      show()
      return
    }
    if (rev !== ticket) return
    if (dialog.open) dialog.close()
    open()
  }
  yes.onclick = proceed
  if (!dirty) return proceed()
  why.textContent = '切换后，当前作品的调整会丢失。'
  yes.hidden = false
  yes.textContent = scene ? '换一束' : '从空瓶开始'
  no.textContent = '继续编辑'
  show()
}
function print(image) {
  const modal = image.closest('dialog')
  const flip = () => {
    const large = modal.classList.toggle('printLarge')
    image.setAttribute('aria-label', large ? '返回成片预览' : '放大欣赏')
  }
  image.onclick = flip
  image.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      flip()
    }
  }
  modal.addEventListener('close', () => modal.classList.remove('printLarge'), {
    once: true,
  })
}
function save(image) {
  const anchor = document.createElement('a')
  anchor.href = image.src
  anchor.download = 'FloraFold.png'
  // Never navigate the host away if the WebView has no download support.
  if ('download' in anchor && !matchMedia('(pointer:coarse)').matches) {
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
  } else image.click()
}

globalThis.toyGarden = { active, choose, print, save }
async function start() {
  const message = byId('bootMessage'),
    retry = byId('retry')
  retry.hidden = true
  entry.setAttribute('aria-busy', 'true')
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) {
      message.textContent =
        '当前环境不支持 WebGL 2。请开启硬件加速或更新客户端。'
      entry.removeAttribute('aria-busy')
      return
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    message.textContent = '正在准备花材…'
    await load('catalog.js')
    if (!globalThis.FloraFoldPack?.scenes) {
      loaded.delete('catalog.js')
      throw Error('花材目录为空')
    }
    await ensure(active, () => {})
    message.textContent = '正在布置光线…'
    await load('studio.js')
  } catch {
    entry.removeAttribute('aria-busy')
    message.textContent = '载入中断，请检查网络后重试。'
    retry.hidden = false
    retry.onclick = start
  }
}
start()
