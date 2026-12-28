const { chromium } = require('playwright')
const fs = require('node:fs')
const { buildSync } = require('esbuild')
const source = buildSync({
  stdin: {
    contents: `
import * as T from 'three'
import {grow, additions} from './studio/src/varieties.js'
window.types=additions.map(a=>a.type)
const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
r.setSize(250,280)
const scene=new T.Scene()
const key=new T.DirectionalLight(0xfff9ee,2.32)
key.position.set(-4,6,5)
const rim=new T.DirectionalLight(0xfff5ec,1.3)
rim.position.set(2,5,-3)
scene.add(key,rim,new T.HemisphereLight(0xfffaff,0xf4e6de,1.67))
window.draw=t=>{
 const m=grow({type:t,cut:0,removed:[],id:1})
 scene.add(m)
 const {position:p,organ:a}=m.geometry.attributes,box=new T.Box3()
 const v=new T.Vector3()
 for(let i=0;i<p.count;i++)if([1,4].includes(a.getX(i)))box.expandByPoint(v.fromBufferAttribute(p,i))
 m.geometry.computeBoundingBox()
 if(box.isEmpty()||!m.geometry.userData.focusHeads.length)box.copy(m.geometry.boundingBox)
 if(t===75)box.min.y=10
 if(t===77)box.min.y=9
 if(t===78)box.min.y=13
 if(t===80||t===82||t===83)box.max.y+=3
 const size=box.getSize(new T.Vector3()), center=box.getCenter(new T.Vector3())
 if(t===84)center.x+=1
 const w=Math.max(11,size.x*1.18,size.z*1.14,size.y*1.02)
 const cam=new T.OrthographicCamera(-w/2,w/2,w*.56,-w*.56,.1,300)
 if(m.geometry.userData.focusHeads.length)center.y-=w*.075
 cam.position.copy(center).add((t===75||t===78||t===79||t===80||t===82||t===84)?new T.Vector3(14,16,94):new T.Vector3(18,54,88))
 if(t>=85){
  const lift=new T.Vector3(.10,.17,1).normalize(),right=new T.Vector3().crossVectors(cam.up,lift).normalize()
  const up=new T.Vector3().crossVectors(lift,right), extent=new T.Box3()
  for(let i=0;i<p.count;i++) {
    v.fromBufferAttribute(p,i)
    if(v.y>=Math.min(15,.43*m.geometry.boundingBox.max.y))extent.expandByPoint(new T.Vector3(v.dot(right),v.dot(up),v.dot(lift)))
  }
  const mid=extent.getCenter(new T.Vector3()), ext=extent.getSize(new T.Vector3())
  const half=Math.max(5,ext.x*.555,ext.y*.49)
  center.copy(lift).multiplyScalar(mid.z).addScaledVector(right,mid.x).addScaledVector(up,mid.y)
  cam.position.copy(center).addScaledVector(lift,96)
  Object.assign(cam,{left:-half,right:half,top:half*1.12,bottom:-half*1.12})
  cam.updateProjectionMatrix()
 }
 cam.lookAt(center)
 r.render(scene,cam)
 scene.remove(m);m.geometry.dispose();m.material.dispose()
 const c=document.createElement('canvas');c.width=125;c.height=140
 c.getContext('2d').drawImage(r.domElement,0,0,125,140)
 return [r.domElement.toDataURL(),c.toDataURL('image/webp',.82)]
}`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'iife',
}).outputFiles[0].text
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    args: process.env.VK_ICD_FILENAMES
      ? [
          '--enable-gpu',
          '--use-gl=angle',
          '--use-angle=vulkan',
          '--enable-features=Vulkan',
          '--use-vulkan=native',
          '--disable-software-rasterizer',
        ]
      : [],
  })
  try {
    const page = await browser.newPage()
    await page.route('**/*', (r) => r.abort())
    await page.addScriptTag({ content: source })
    const { newPlants } = await import('../studio/src/plant-list.js')
    const selected = newPlants
      .filter((d) => process.argv.includes('--' + d.batch))
      .map((d) => d.type)
    const batch = selected.length
      ? selected
      : process.argv.includes('--c1')
        ? [83, 84]
        : process.argv.includes('--b2')
          ? [81, 82]
          : process.argv.includes('--b1')
            ? [79, 80]
            : process.argv.includes('--a2')
              ? [77, 78]
              : process.argv.includes('--a1')
                ? [75, 76]
                : null
    const out = batch ? JSON.parse(fs.readFileSync('media/specimens.json')) : {}
    fs.mkdirSync('dist/thumbs', { recursive: true })
    for (const t of await page.evaluate(() => window.types)) {
      if (batch && !batch.includes(t)) continue
      const [png, src] = await page.evaluate((t) => window.draw(t), t)
      fs.writeFileSync(
        'dist/thumbs/' + t + '.png',
        Buffer.from(png.split(',')[1], 'base64'),
      )
      out[t] = src
    }
    fs.writeFileSync('media/specimens.json', JSON.stringify(out) + '\n')
  } finally {
    await browser.close()
  }
})()
