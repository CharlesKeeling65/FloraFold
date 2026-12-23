// Build a local gallery from the three fully offline recipient test exports.
// Run tools/gift-check.cjs --video first. No user workspace is read.
import { readFile, writeFile, copyFile, mkdir, access } from 'node:fs/promises'
import {
  stageStyle,
  decodeLetter,
  stageMarkup,
  safeJSON,
  icon,
} from '../studio/src/gift-view.js'
import { scenes } from '../studio/src/gift-print.js'
const folder = 'dist/gifts/'
// --pages stages only the approved demos, never the offline studio or QA files.
const publish = process.argv.includes('--pages')
const out = folder + (publish ? 'pages/' : 'collection/')
const studio = publish ? '../' : 'FloraFold.html'
await mkdir(out, { recursive: true })
if (!publish) await copyFile('dist/FloraFold.html', out + 'FloraFold.html')
const player = await readFile('studio/src/gift-player.js', 'utf8')
const bouquets = ['飞燕草与奶油玫瑰', '绣球与铁线莲', '洋牡丹与雪柳']
const data = [],
  cards = []
for (const [num, { title }] of Object.entries(scenes)) {
  const html = await readFile(folder + title + '.html', 'utf8')
  const json = JSON.parse(
    html.match(
      /<script type="application\/json" id="gift">(.*?)<\/script>/s,
    )[1],
  )
  if (json.frontText !== title || !html.includes(player))
    throw Error('Recreate demo ' + num)
  let movie = ''
  for (const ext of ['.mp4', '.webm']) {
    try {
      await access(folder + title + ext)
      movie = title + ext
      break
    } catch {}
  }
  const file = publish ? num : title
  if (publish) {
    const preset = scenes[num]
    if (
      !json.wrap ||
      !['pocket','flap','liner','wax'].every(k=>json.wrap[k]?.startsWith('data:image/webp;base64,')) ||
      movie !== title + '.mp4' ||
      json.backText !== [preset.to, preset.text, preset.from].join('，')
    )
      throw Error('Check the example message and MP4 file for ' + num)
    await writeFile(
      out + file + '.html',
      html.replace(
        '<title>花信 · FloraFold</title>',
        '<title>' + title + ' · FloraFold 花信</title>',
      ),
    )
  } else await copyFile(folder + title + '.html', out + file + '.html')
  await copyFile(folder + title + '.png', out + file + '.png')
  if (movie) {
    await copyFile(folder + movie, out + file + movie.slice(title.length))
    movie = file + movie.slice(title.length)
  }
  const n = cards.length
  data.push(json)
  cards.push(`<article data-phase="${[0.6, 3.2, 5.6][n]}">
 ${stageMarkup}
 <h2><span>${['金晷', '藤笺', '雪柳'][n]}</span>${bouquets[n]}</h2>
 <div class="links">
 <a href="${file}.html">单独欣赏</a>
 ${movie ? '<a href="' + movie + '">短片</a>' : ''}
 <a href="${file}.png">合图</a>
 <a href="${studio}#gift-${num}">编辑花礼 ↗</a>
 </div>
 </article>`)
}
await writeFile(
  out + 'index.html',
  `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1,viewport-fit=cover">
<title>花信 · FloraFold</title>
<style>
${stageStyle}
body{color:#292824;font:14px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;margin:0;min-height:100vh;min-height:100dvh;background:linear-gradient(122deg,#d5cec3aa,transparent 16%,#fff9 31%,#ede9e692 65%,#dad5c991),#f7f4ee}
body:before{content:'';position:fixed;inset:0;pointer-events:none;z-index:-1;background:linear-gradient(115deg,#58482b0c 0% 8%,transparent 8% 23%,#927b550d 23% 25%,transparent 25% 89%,#fff6 89%);filter:blur(15px)}
header,.intro,main{width:min(1460px,94vw);margin:auto}
header,.brand,.intro,nav,.links{display:flex;align-items:center}
header{height:76px;justify-content:space-between;border-bottom:1px solid #55422427}
.brand{font-weight:590;font-size:21px;letter-spacing:-.05em;gap:9px}
.brand svg{color:#896b38}
.brand b{border-left:1px solid #81765957;margin-left:9px;padding-left:19px;letter-spacing:.2em;font:500 19px "Songti SC","Noto Serif CJK SC",serif}
nav{gap:14px}
nav button{font-size:13px;color:#514c43}
a{color:inherit;text-decoration:none}
.new{border-radius:28px;padding:10px 20px;background:#282922;color:#fffdf8;font-size:14px;letter-spacing:.045em}
.new:hover{background:#4b4d42}
.intro{justify-content:center;gap:12px;letter-spacing:.11em;height:62px;color:#696051;font-size:13px}
.intro span{font-size:20px;color:#94703b}
main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:-12px;gap:0}
article{min-width:0;text-align:center}
.fg-view{height:min(47vw,max(430px,calc(100vh - 235px)));height:min(47vw,max(430px,calc(100dvh - 235px)));background:transparent;overflow:visible;display:grid;grid-template-rows:1fr}
.fg-view:before,.fg-view:after,.fg-controls{display:none}
.fg-stage{width:min(30vw,56vh);width:min(99cqw,66.4cqh)}
.fg-stage canvas{filter:drop-shadow(0 14px 15px #33231330) drop-shadow(0 3px 2px #1e1b132a)}
h2{font:500 19px/1.5 "Songti SC","Noto Serif CJK SC","SimSun",serif;letter-spacing:.09em;margin:0 0 7px}
h2 span{font-size:.8em;color:#805e35;border-right:1px solid #9a815766;padding-right:12px;margin-right:12px;vertical-align:2px}
#replay{font-size:13px;letter-spacing:0;border:1px solid #97826661;border-radius:20px;padding:5px 13px}
.links{color:#635b51;font-size:13px;gap:0;justify-content:center;margin-bottom:18px}
.links a{display:block;padding:7px 12px;position:relative}
.links a+a:before{content:"";background:#baa88c80;width:1px;height:12px;position:absolute;left:0;top:11px}
.links a:hover,nav button:hover{color:#774511;text-decoration:underline;text-underline-offset:4px}
.pager{display:none}
@media(max-width:1050px){
 .links a{padding:7px 7px;font-size:12px}
 header,.intro,main{width:97vw}
 header{padding:0 12px}
}
@media(max-width:780px){
 header{height:62px}
 .brand{font-size:18px;gap:5px}
 .brand b{padding-left:10px;margin-left:5px;letter-spacing:.07em;font-size:16px}
 .brand svg{width:27px}
 .new{font-size:13px;padding:9px 14px}
 nav{gap:5px}
 nav button{font-size:12px;padding:9px 6px}
 .intro{font-size:12px;height:50px;letter-spacing:0;gap:8px}.intro span{display:none}
 main{display:block}
 .fg-view{height:min(145vw,max(335px,calc(100vh - 252px)));height:min(145vw,max(335px,calc(100dvh - 252px)))}
 article:not(.current){display:none}
 .fg-stage{width:min(94vw,54vh);width:min(99cqw,66.4cqh)}
 h2{font-size:17px}
 .links a{padding:9px 12px;font-size:13px}
 .links a+a:before{top:13px}
 .links{margin:0}
 .pager{display:flex;justify-content:center;align-items:center;gap:15px;margin:10px 0 max(12px,env(safe-area-inset-bottom));font-variant-numeric:tabular-nums}
 .pager button{border-radius:40px;background:#fff9;border:1px solid #74562333;width:44px;height:44px}
}
@media(max-width:360px){.brand b{display:none}}
</style></head><body>
<header>
 <div class="brand"><svg width="33" height="33" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M22 29C9 26 5 18 6 9c7 3 14 6 16 13 2-7 9-10 16-13 1 9-3 17-16 20Zm-8-16q7-12 16 0M22 29v12M5 30q13 0 17 10Q8 40 5 30Zm34 0q-13 0-17 10 14 0 17-10Z"/></svg>FloraFold <b>花 信</b></div>
 <nav><button id="pause">暂停动效</button><a class="new" href="${studio}#blank">自己插花 ↗</a></nav>
</header>
<div class="intro"><span>✧</span>轻点拆信 · 翻面读寄语 · 拖动看流光<button id="replay">重新封好</button></div>
<main>${cards.join('')}</main>
<div class="pager"><button id="prev" aria-label="上一封">${icon('back')}</button><span id="num">1 / 3</span><button aria-label="下一封" id="next" style="transform:rotate(180deg)">${icon('back')}</button></div>
<script type="application/json" id="all">${safeJSON(data)}</script>
<script>${player}
const list=JSON.parse(document.getElementById('all').textContent),roots=[...document.querySelectorAll('article')]
let current=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
const small=matchMedia('(max-width:780px)'),players=[]
const label=document.getElementById('pause')
const update=()=>label.textContent=paused?'播放动效':'暂停动效'
label.onclick=()=>{paused=!paused;update();for(const root of roots)if(root.dataset.side)root.querySelector('[data-play]').click()}
update()
document.getElementById('replay').onclick=()=>players.forEach((app,i)=>{if(!small.matches||i===current)app.seal()})
async function mount(i){
 const r=roots[i],d=list[i]
 if(r.dataset.loading||r.dataset.side)return
 r.dataset.loading='true'
 await (${decodeLetter.toString()})(d)
 const app=flowerLetter(r);app.set(d);players[i]=app
 if((r.querySelector('[data-play] span').textContent==='播放')!==paused)r.querySelector('[data-play]').click()
}
function change(i){
 current=(i+3)%3
 roots.forEach((root,j)=>root.classList.toggle('current',j===current))
 document.getElementById('num').textContent=(current+1)+' / 3'
 if(small.matches)mount(current);else roots.forEach((_,j)=>mount(j))
}
document.getElementById('prev').onclick=()=>change(current-1)
document.getElementById('next').onclick=()=>change(current+1)
small.addEventListener('change',()=>change(current))
change(0)
</script></body></html>`,
)
console.log('Gallery ready at ' + out + 'index.html')
