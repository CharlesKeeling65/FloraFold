(()=>{var Ke=`dialog.moving {
  width: min(452px, 100% - 28px);
  max-height: min(90dvh, 860px);
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.moving #sheetTitle:focus {
  outline: none;
}
.moving .section {
  margin-bottom: 14px;
}
.moving [role='alert']:empty {
  display: none;
}
.moving button:disabled {
  opacity: 0.48;
  cursor: default;
}
.migration h3 {
  font-size: 19px;
  font-weight: 600;
  margin: 16px 0 12px;
  letter-spacing: -0.03em;
}
.migration .link,
.migration .primary,
.migration .move-danger {
  width: 100%;
  min-height: 46px;
  margin-top: 8px;
  font-size: 16px;
}
.migration .link + .link {
  margin-top: 0;
}
.migration p:not(:empty) {
  margin: 14px 0;
  line-height: 1.58;
  font-size: 14px;
}
.migration p.transfer-tip {
  font-size: 13px;
  margin-bottom: 0;
}
.migration small {
  font-size: 13px;
  line-height: 1.6;
  display: block;
}
.migration .move-options {
  border-block: 1px solid var(--rule);
  padding: 2px 0;
}
.move-option {
  padding: 12px 0;
  justify-content: start;
  gap: 13px;
  width: 100%;
  text-align: left;
  line-height: 1.45;
}
.move-option + .move-option {
  border-top: 1px solid var(--rule);
}
.move-option b {
  font-weight: 580;
  font-size: 16px;
}
.move-option span {
  flex: 1;
}
.move-option > svg,
.move-check > svg,
.transfer-file > svg,
.move-success svg {
  color: var(--blue);
  width: 24px;
  height: 24px;
  flex: none;
}
.move-option > svg:last-child {
  width: 18px;
  color: var(--muted);
}
.transfer-sill {
  height: clamp(84px, 14vh, 138px);
  padding: 3% 5%;
  background-color: #eee4d9;
  border-radius: 16px;
  display: flex;
  align-items: end;
  justify-content: space-around;
  overflow: hidden;
  isolation: isolate;
  position: relative;
}
.transfer-sill .window {
  z-index: -1;
}
.transfer-sill::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(transparent, #f3eddf60 76%, #dfcebb 77%, #eedcc3);
  z-index: -1;
}
.transfer-sill[data-light='dusk']::before {
  background: linear-gradient(#ffa67847, #f0b68567 76%, #b78868 77%, #dca57f);
}
.transfer-sill[data-light='night']::before {
  background: linear-gradient(#102443a6, #23395691 76%, #6b5345 77%, #ab8b6a);
}
.transfer-sill img,
.transfer-sill span {
  display: block;
  width: 31%;
  height: 100%;
  object-fit: contain;
  object-position: bottom;
  color: #333;
  font-size: 12px;
  overflow: hidden;
  word-break: break-all;
  text-align: center;
}
.transfer-sill img {
  filter: drop-shadow(0 3px 2px #29181024);
  border-radius: 6px;
}
.transfer-caption {
  color: var(--muted);
  text-align: center;
  font-size: 13px;
  margin: 6px 0 12px;
}
.move-check,
.move-field,
.move-opt {
  min-height: 44px;
  gap: 8px;
  font-size: 15px;
  line-height: 1.47;
}
.move-check {
  padding: 9px 0 14px;
  border-bottom: 1px solid var(--rule);
  font-weight: 550;
}
.move-check > svg {
  width: 19px;
}
.move-check input,
.move-opt input {
  width: 20px;
  height: 20px;
  accent-color: #0072de;
  margin: 0 3px 0 0;
  flex: none;
}
.move-check input {
  margin-left: auto;
}
.move-field {
  display: block;
  margin-top: 14px;
  font-size: 14px;
  font-weight: 500;
}
.move-field input {
  box-sizing: border-box;
  display: block;
  border: 1px solid var(--rule);
  background: var(--surface);
  color: var(--ink);
  outline-offset: 2px;
  width: 100%;
  padding: 9px 12px;
  border-radius: 12px;
  margin-top: 6px;
  height: 46px;
  font-size: 16px;
}
.move-field input:focus-visible {
  outline: 2px solid var(--blue);
}
.transfer-file,
.move-success {
  padding: 18px 12px;
  border-radius: 16px;
  background: var(--surface);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.move-success h3 {
  margin: 3px 0;
}
.transfer-file b {
  white-space: normal;
  overflow-wrap: anywhere;
  font-size: 14px;
  max-width: 100%;
}
.move-lines {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 12px;
  line-height: 1.5;
  margin: 0 0 4px;
}
.move-lines span {
  text-align: right;
}
.move-toggle {
  display: flex;
  padding: 3px;
  gap: 4px;
  background: var(--surface);
  border-radius: 13px;
  margin-top: 15px;
}
.move-toggle button {
  flex: 1;
  font-size: 15px;
  font-weight: 530;
  min-height: 40px;
  border-radius: 10px;
}
.move-toggle button[aria-pressed='true'] {
  background: var(--active);
  box-shadow: 0 1px 5px #0002;
}
.migration p.restore-result {
  margin: 12px 0 5px;
}
.move-final {
  margin: 8px 0 12px;
  font-size: 15px;
  line-height: 1.5;
  font-weight: 550;
}
.move-remove {
  padding: 0 0 0 20px;
  max-height: 130px;
  overflow-y: auto;
  font-size: 14px;
  overflow-wrap: anywhere;
}
.move-danger {
  background: #bf201b;
  color: #fff;
  font-weight: 550;
  border-radius: 24px;
}
.migration progress {
  display: block;
  width: 100%;
  accent-color: var(--blue);
}
@media (max-width: 680px) {
  dialog.moving {
    width: min(454px, 100% - 16px);
    max-height: calc(100dvh - 55px - env(safe-area-inset-bottom));
  }
  .moving .section {
    margin-bottom: 9px;
  }
  .migration p:not(:empty) {
    margin: 10px 0;
  }
  .move-option {
    padding: 12px 0;
    gap: 10px;
  }
  .move-option small {
    font-size: 12px;
  }
}
@media (max-width: 359px) {
  dialog.moving {
    padding-inline: 15px;
  }
  .transfer-sill {
    height: 90px;
  }
  .migration h3 {
    font-size: 17px;
  }
}
@media (max-height: 540px) {
  .migration .transfer-sill {
    height: 80px;
    padding: 5px 10%;
  }
  dialog.moving {
    max-height: calc(100dvh - 26px);
  }
}

.move-archive,
.move-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.move-archive button {
  color: var(--blue);
  flex: none;
  font-size: 14px;
  min-height: 44px;
  padding: 0 2px;
}
.move-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.move-list li {
  padding: 12px 0;
  border-top: 1px solid var(--rule);
}
.move-list li div {
  font-weight: 550;
  overflow-wrap: anywhere;
}
.move-list small,
.move-list span {
  color: var(--muted);
  font-weight: 400;
}
.move-list small {
  margin-top: 3px;
}
.move-list span {
  flex: none;
  font-size: 14px;
}
`;var Ae=["moments","portraits","versions"],He="flora.studio.works",_e={incomplete:"\u4F5C\u54C1\u4E0E\u76F8\u518C\u8BB0\u5F55\u4E0D\u4E00\u81F4\uFF0C\u64CD\u4F5C\u5DF2\u505C\u6B62\u3002\u8BF7\u4FDD\u7559\u539F\u59CB\u6570\u636E\u3002",large:"\u5F53\u524D\u4F5C\u54C1\u5E93\u8D85\u51FA 128 MiB \u6216\u8BB0\u5F55\u4E0A\u9650\uFF0C\u672A\u6539\u52A8\u4EFB\u4F55\u4F5C\u54C1\u3002",unavailable:"\u672C\u673A\u4F5C\u54C1\u5E93\u6682\u4E0D\u53EF\u7528\uFF0C\u8BF7\u4E0B\u8F7D\u5DE5\u7A0B\u5907\u4EFD",quota:"\u672C\u673A\u7A7A\u95F4\u4E0D\u8DB3\uFF0C\u8BF7\u4E0B\u8F7D\u5DE5\u7A0B\u5907\u4EFD\u540E\u518D\u8BD5",conflict:"\u4F5C\u54C1\u5DF2\u5728\u522B\u5904\u66F4\u65B0\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00\u6216\u53E6\u5B58\u526F\u672C",missing:"\u627E\u4E0D\u5230\u8FD9\u4EFD\u4F5C\u54C1\uFF0C\u53EF\u80FD\u5DF2\u5728\u522B\u5904\u5220\u9664",invalid:"\u4F5C\u54C1\u6570\u636E\u4E0D\u5B8C\u6574\uFF0C\u672A\u80FD\u4FDD\u5B58",newer:"\u4F5C\u54C1\u5E93\u5DF2\u7531\u65B0\u7248\u5DE5\u4F5C\u5BA4\u66F4\u65B0\uFF0C\u8BF7\u5148\u66F4\u65B0\u79BB\u7EBF\u8D44\u6E90\u518D\u4FEE\u6539\u3002"};function N(e){return Object.assign(new Error(_e[e]),{code:e})}function De(e){return e?.code&&Object.hasOwn(_e,e.code)?e:N(e?.name==="QuotaExceededError"?"quota":"unavailable")}function J(e){if(!e)throw N("invalid")}function X(e,t,o=[]){J(e&&typeof e=="object"&&!Array.isArray(e));let s=t.split(" ");for(let[a,i]of Object.entries(e))J(s.includes(a)),o.includes(a)||J(typeof i=="number"||typeof i=="boolean"||typeof i=="string"&&["format","title","wrapShape","vessel","silk","focusMode","bg","color"].includes(a))}function Ye(e){J(typeof e=="string"&&e.length<=2e5);let t;try{t=JSON.parse(e)}catch{throw N("invalid")}X(t,"format scene originalWrap wrapShape vessel spread title hand stems layers ribbon silk camera drape",["stems","layers","camera"]),J(t.format==="FloraFold/1"&&typeof t.title=="string"&&t.title.length<=48&&typeof t.hand=="boolean"&&Array.isArray(t.stems)&&t.stems.length<=32&&Array.isArray(t.layers)&&t.layers.length<=6),X(t.camera,"yaw nativeDOF focusMode target pitch lift zoom lens light focus aperture bg manual iso shutter ev",["target"]),t.camera.target!=null&&(X(t.camera.target,"id type point cut",["point"]),J(Array.isArray(t.camera.target.point)&&t.camera.target.point.every(Number.isFinite)));for(let o of t.stems)X(o,"id type tilt az spin depth x z cut removed seat bloom petals legacyPetals",["removed","petals","legacyPetals"]),J(Array.isArray(o.removed)&&o.removed.every(Number.isInteger)),o.petals&&X(o.petals,"color scale"),o.legacyPetals&&X(o.legacyPetals,"color scale");for(let o of t.layers)X(o,"color mat");return t}function Ze(e){J(typeof e=="string"&&e.length<=5e5&&(!e||/^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(e)))}function ce(){return[...crypto.getRandomValues(new Uint32Array(4))].map(e=>e.toString(16).padStart(8,"0")).join("")}var Xe=3;function Qe(e=Xe){return new Promise((t,o)=>{let s=e?indexedDB.open(He,e):indexedDB.open(He),a=!1,i=()=>{a=!0,clearTimeout(l),o(N("unavailable"))},l=setTimeout(i,6e3);s.onblocked=i,s.onerror=()=>{clearTimeout(l),!a&&e&&s.error?.name==="VersionError"?t(Qe(null)):o(De(s.error))},s.onupgradeneeded=n=>{if(a||!e)return s.transaction.abort();let u=s.result;if(n.oldVersion<1&&(u.createObjectStore("cards",{keyPath:"id"}).createIndex("updated","updated"),u.createObjectStore("projects")),n.oldVersion<2)for(let r of Ae)u.createObjectStore(r);n.oldVersion<3&&u.createObjectStore("settings")},s.onsuccess=()=>{clearTimeout(l);let n=s.result;if(a)return n.close();n.onversionchange=()=>n.close(),t(n)}})}async function ae(e,t,o=e==="readwrite",s=!1){let a;try{if(a=await Qe(),a.version>Xe&&(e==="readwrite"||s))throw N("newer");return await new Promise((i,l)=>{let n=a.transaction(["cards","projects","settings",...o?Ae:[]],e),u,r;n.oncomplete=()=>i(u),n.onabort=()=>l(De(r||n.error)),n.onerror=g=>{r??(r=g.target.error)};function d(g,D){try{g(D)}catch(T){r=T,n.abort()}}function c(g,D){g.onsuccess=()=>d(D,g.result)}let f=n.objectStore("settings"),x=s?f.get("generation"):null;e==="readwrite"&&f.put(ce(),"generation"),d(t,{settings:f,checkGeneration(g,D){c(x,T=>{if(T!==g)throw N("conflict");D()})},generation:x,cards:n.objectStore("cards"),projects:n.objectStore("projects"),...o?Object.fromEntries(Ae.map(g=>[g,n.objectStore(g)])):{},read:c,done:g=>{u=g}})})}catch(i){throw De(i)}finally{a?.close()}}function et(e){let t=[...new Set(e)].filter(o=>/^[a-f0-9]{32}$/.test(o));return t.length?ae("readonly",({cards:o,read:s,done:a})=>{let i=[],l=t.length;for(let n of t)s(o.get(n),u=>{u&&i.push(u),--l||a(i)})}):Promise.resolve([])}var tt=["\u5E73\u9759","\u6109\u60A6","\u671F\u5F85","\u60F3\u5FF5","\u75B2\u60EB","\u4F4E\u843D"];function Fe(e=new Date){return[String(e.getFullYear()).padStart(4,"0"),String(e.getMonth()+1).padStart(2,"0"),String(e.getDate()).padStart(2,"0")].join("-")}function ot(e){return typeof e!="string"||!/^\d{4}-\d\d-\d\d$/.test(e)||e<"0001-01-01"?!1:Fe(new Date(e+"T12:00:00"))===e}function Me(e){return J(typeof e=="string"&&/^[a-f0-9]{32}$/.test(e)),IDBKeyRange.bound([e,0],[e,Number.MAX_SAFE_INTEGER])}var st="flora.studio.windows.1",H={spring:"\u6625\u6A31",summer:"\u590F\u8377",autumn:"\u79CB\u67AB",winter:"\u51AC\u96EA"},ne={veil:"\u6E56\u7554\u767D\u7EB1",cedar:"\u5C71\u5C45\u6728\u7A97",arches:"\u6696\u77F3\u62F1\u5ECA",plaster:"\u7D20\u5899\u5149\u5F71"},at=Object.keys(H).map(e=>"season-"+e+".webp");function Le(e=new Date){return Object.keys(H)[Math.floor((e.getMonth()+10)%12/3)]}function de(e){return{season:typeof e?.season=="string"&&Object.hasOwn(H,e.season)?e.season:"auto",style:typeof e?.style=="string"&&Object.hasOwn(ne,e.style)?e.style:"veil"}}function Ee(e){try{return de(JSON.parse((e??globalThis.localStorage).getItem(st)))}catch{return de()}}function nt(e,t){try{return(t??globalThis.localStorage).setItem(st,JSON.stringify(de(e))),!0}catch{return!1}}var rt="flora.studio.room.1",Q={"coral-vase":"window-coral.webp",lotus:"window-lotus.webp","freckle-vase":"window-freckle.webp"},Do=[...Object.values(Q),...at],pe=Object.keys(Q),_t=e=>e===null||pe.includes(e)||typeof e=="string"&&/^[a-f0-9]{32}$/.test(e);function ye(e){let t=e?.slots,o=Array.isArray(t)&&t.length===pe.length?pe.map((a,i)=>_t(t[i])&&t.indexOf(t[i])===i?t[i]:null):[...pe],s=["day","dusk","night"].includes(e?.light)?e.light:"day";return{slots:o,light:s}}function it(e){try{return e===void 0&&(e=globalThis.FloraFoldRoom??globalThis.localStorage),ye(JSON.parse(e.getItem(rt)))}catch{return ye()}}function lt(e,t){try{t===void 0&&(t=globalThis.FloraFoldRoom??globalThis.localStorage),t.setItem(rt,JSON.stringify(ye(e)))}catch{throw new Error("\u82B1\u623F\u5E03\u7F6E\u672A\u80FD\u4FDD\u5B58\uFF0C\u8BF7\u68C0\u67E5\u6D4F\u89C8\u5668\u7684\u5B58\u50A8\u6743\u9650\u548C\u53EF\u7528\u7A7A\u95F4\u3002")}}function he(e,t){let o=ye(e);return o.slots=o.slots.map(s=>pe.includes(s)||s&&t.some(a=>a.id===s&&a.count>0)?s:null),o}var Yt="flora.studio.library-changed.1";function ge(e,t){let o=e.settings.get("room"),s=e.settings.get("windows");e.read(s,a=>{t({room:o.result??it(),windows:a?de(a):Ee()})})}function ct({room:e,windows:t},o=!1){try{e&&lt(e)}catch{}if(t&&nt(t),o)try{localStorage.setItem(Yt,String(Date.now()))}catch{}}var Pe=new TextEncoder,Zt=new TextDecoder("utf-8",{fatal:!0}),ee=Pe.encode(`FloraFoldLibrary/1
`),U=ee.length+1+16+8+4,ve=16,ut=(e,t)=>U+e+t*(4+ve),ze="\u65E0\u6CD5\u8BC6\u522B\u8FD9\u4EFD\u6574\u5E93\u5907\u4EFD\u3002\u8BF7\u786E\u8BA4\u6587\u4EF6\u5B8C\u6574\uFF0C\u6216\u5728\u65B0\u7248 FloraFold \u4E2D\u6253\u5F00\u3002",Te="\u6587\u4EF6\u4E0D\u5B8C\u6574\u6216\u6821\u9A8C\u672A\u901A\u8FC7\uFF0C\u672C\u673A\u5185\u5BB9\u6CA1\u6709\u6539\u53D8\u3002",dt="\u8FD9\u4EFD\u5907\u4EFD\u8D85\u8FC7\u672C\u7248\u7684 128 MiB \u6216\u8BB0\u5F55\u4E0A\u9650\uFF0C\u672A\u751F\u6210\u4E0D\u5B8C\u6574\u7684\u526F\u672C\u3002",Xt="\u6B64\u73AF\u5883\u6682\u4E0D\u652F\u6301\u52A0\u5BC6\u5907\u4EFD\u3002\u8BF7\u5728 HTTPS\u3001\u4E3B\u5C4F\u5E55\u5DE5\u4F5C\u5BA4\u6216\u652F\u6301\u52A0\u5BC6\u7684\u8BBE\u5907\u4E0A\u6253\u5F00\u3002",Ne=()=>!!globalThis.crypto?.subtle;function A(e,t=Te){if(!e)throw Error(t)}function ue(e){let t=new Uint8Array(4);return new DataView(t.buffer).setUint32(0,e),t}function Ie(e,t=0){return new DataView(e.buffer,e.byteOffset+t,4).getUint32(0)}var Qt=Uint32Array.from({length:256},(e,t)=>{for(let o=0;o<8;o++)t=t>>>1^(t&1?3988292384:0);return t});function ft(e,t,o){let s=4294967295;for(let a of[e,ue(t),o])for(let i=0;i<a.length;i++)s=Qt[(s^a[i])&255]^s>>>8;return(s^4294967295)>>>0}async function mt(e,t,o){A(Ne(),Xt),A(typeof t=="string"&&t.length>0&&t.length<=256,"\u8BF7\u8F93\u5165\u5907\u4EFD\u5BC6\u7801\u3002");let s=Pe.encode(t.normalize("NFC"));try{let a=await crypto.subtle.importKey("raw",s,"PBKDF2",!1,["deriveKey"]);return await crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",iterations:6e5,salt:e.subarray(ee.length+1,ee.length+17)},a,{name:"AES-GCM",length:256},!1,[o])}finally{s.fill(0)}}function yt(e,t){let o=new Uint8Array(12);return o.set(e.subarray(e.length-12,e.length-4)),o.set(ue(t),8),{name:"AES-GCM",iv:o,tagLength:ve*8,additionalData:e}}function pt(e){if(e?.aborted)throw new DOMException("\u64CD\u4F5C\u5DF2\u53D6\u6D88","AbortError")}async function be(e,t,o){pt(e.signal),(t%12===0||t===o)&&(e.progress?.(t,o),await new Promise(s=>setTimeout(s,0)),pt(e.signal))}async function ht(e,t,{password:o,...s}={}){A(Number.isInteger(t)&&t>0&&t<=100001,dt),A(o===null||typeof o=="string"&&o.trim().length>=8,"\u5BC6\u7801\u81F3\u5C11 8 \u4F4D\u3002");let a=crypto.getRandomValues(new Uint8Array(U));a.set(ee),a[ee.length]=o===null?0:1,a.set(ue(t),U-4);let i=o===null?null:await mt(a,o,"encrypt"),l=[a],n=U,u=0;for(let r of e){await be(s,u,t);let d=Pe.encode(JSON.stringify(r));A(u<t&&d.length>0&&d.length<=2097152);let c=i?new Uint8Array(await crypto.subtle.encrypt(yt(a,u),i,d)):d;n+=c.length+(i?4:8),A(n<=134217728,dt),l.push(ue(c.length)),i||l.push(ue(ft(a,u,c))),l.push(new Blob([c])),u++}return A(u===t),await be(s,u,t),new Blob(l,{type:"application/octet-stream"})}async function Re(e,t,o){A(t+o<=e.size);let s=new Uint8Array(await e.slice(t,t+o).arrayBuffer());return A(s.length===o),s}async function Ce(e){A(e&&e.size>=U,ze),A(e.size<=134217728,"\u5907\u4EFD\u6587\u4EF6\u8D85\u8FC7 128 MiB\uFF0C\u672A\u8BFB\u53D6\u3002");let t=await Re(e,0,U);A(ee.every((a,i)=>a===t[i]),ze);let o=t[ee.length],s=Ie(t,U-4);return A((o===0||o===1)&&s>0&&s<=100001&&s<=(e.size-U)/(o?21:9),ze),{head:t,encrypted:!!o,count:s}}async function gt(e,t,{password:o,...s}={}){let{head:a,encrypted:i,count:l}=await Ce(e),n=i?await mt(a,o,"decrypt"):null,u=U;for(let r=0;r<l;r++){await be(s,r,l);let d=await Re(e,u,n?4:8);u+=d.length;let c=Ie(d);A(c>(n?ve:0)&&c<=2097152+(n?ve:0));let f=await Re(e,u,c);if(u+=c,n)try{f=new Uint8Array(await crypto.subtle.decrypt(yt(a,r),n,f))}catch{throw Error(r===0?"\u5BC6\u7801\u4E0D\u6B63\u786E\u6216\u6587\u4EF6\u5DF2\u635F\u574F\u3002\u672C\u673A\u5185\u5BB9\u6CA1\u6709\u6539\u53D8\u3002":Te)}else A(Ie(d,4)===ft(a,r,f));let x;try{x=JSON.parse(Zt.decode(f))}catch{throw Error(Te)}t(x,r,l)}A(u===e.size),await be(s,l,l)}var We=[{type:53,leaves:3},{type:54,leaves:3},{type:55,leaves:3},{type:56,leaves:3},{type:57,leaves:4},{type:58,leaves:0},{type:59,leaves:3},{type:60,leaves:4},{type:61,leaves:4},{type:62,leaves:2},{type:63,leaves:2},{type:64,leaves:2},{type:65,leaves:2},{type:66,leaves:4},{type:67,leaves:7},{type:68,leaves:1},{type:69,leaves:11},{type:70,leaves:0},{type:71,leaves:0},{type:72,leaves:3},{type:73,leaves:3},{type:74,leaves:4},{type:75,leaves:12},{type:76,leaves:3},{type:77,leaves:12},{type:78,leaves:0},{type:79,leaves:3},{type:80,leaves:4},{type:81,leaves:4},{type:82,leaves:6},{type:83,leaves:0},{type:84,leaves:0},{type:85,leaves:0},{type:86,leaves:8},{type:87,leaves:8},{type:88,leaves:8},{type:89,leaves:10},{type:90,leaves:7},{type:91,leaves:8},{type:92,leaves:6},{type:93,leaves:0},{type:94,leaves:0},{type:95,leaves:0},{type:96,leaves:2},{type:97,leaves:0},{type:98,leaves:4},{type:99,leaves:6},{type:100,leaves:3},{type:101,leaves:4},{type:102,leaves:4},{type:103,leaves:0},{type:104,leaves:0},{type:105,leaves:4},{type:106,leaves:3},{type:107,leaves:0},{type:108,leaves:7},{type:109,leaves:3},{type:110,leaves:2},{type:111,leaves:5},{type:112,leaves:0},{type:113,leaves:8},{type:114,leaves:7},{type:115,leaves:3},{type:116,leaves:8},{type:117,leaves:7},{type:118,leaves:9},{type:119,leaves:5},{type:120,leaves:4},{type:121,leaves:0},{type:122,leaves:8},{type:123,leaves:7},{type:124,leaves:8},{type:125,leaves:0},{type:126,leaves:0},{type:127,leaves:0},{type:128,leaves:0},{type:129,leaves:0},{type:130,leaves:0},{type:131,leaves:0},{type:132,leaves:0},{type:133,leaves:0},{type:134,leaves:0},{type:135,leaves:0},{type:136,leaves:0},{type:137,leaves:0},{type:138,leaves:0},{type:139,leaves:0},{type:140,leaves:0},{type:141,leaves:7},{type:142,leaves:4},{type:143,leaves:8},{type:144,leaves:7},{type:145,leaves:9},{type:146,leaves:6},{type:147,leaves:0},{type:148,leaves:8},{type:149,leaves:5},{type:150,leaves:0},{type:151,leaves:7},{type:152,leaves:3},{type:153,leaves:4},{type:154,leaves:6},{type:155,leaves:2},{type:156,leaves:3},{type:157,leaves:4},{type:158,leaves:2},{type:159,leaves:3},{type:160,leaves:4},{type:161,leaves:5},{type:162,leaves:5},{type:163,leaves:5},{type:164,leaves:0},{type:165,leaves:5},{type:166,leaves:6},{type:167,leaves:0},{type:168,leaves:0},{type:169,leaves:5},{type:170,leaves:5},{type:171,leaves:6},{type:172,leaves:5},{type:173,leaves:5},{type:174,leaves:5},{type:175,leaves:5},{type:176,leaves:3},{type:177,leaves:3},{type:178,leaves:3},{type:179,leaves:0},{type:180,leaves:4},{type:181,leaves:5},{type:182,leaves:4},{type:183,leaves:4},{type:184,leaves:8},{type:185,leaves:7},{type:186,leaves:8},{type:187,leaves:2},{type:188,leaves:5},{type:189,leaves:0},{type:190,leaves:2},{type:191,leaves:2},{type:192,leaves:2},{type:193,leaves:4},{type:194,leaves:5},{type:195,leaves:3},{type:196,leaves:3},{type:197,leaves:3},{type:198,leaves:3},{type:199,leaves:6},{type:200,leaves:5},{type:201,leaves:5},{type:202,leaves:5},{type:203,leaves:5},{type:204,leaves:3},{type:205,leaves:3},{type:206,leaves:4},{type:207,leaves:3},{type:208,leaves:6},{type:209,leaves:2},{type:210,leaves:6},{type:211,leaves:0},{type:212,leaves:2},{type:213,leaves:3},{type:214,leaves:2},{type:215,leaves:7},{type:216,leaves:3},{type:217,leaves:3},{type:218,leaves:5},{type:219,leaves:5},{type:220,leaves:7},{type:221,leaves:6},{type:222,leaves:0},{type:223,leaves:0},{type:224,leaves:0},{type:225,leaves:4},{type:226,leaves:5},{type:227,leaves:6},{type:228,leaves:3}],we=e=>We[e-53];var vt={slim:{name:"\u7EC6\u53E3\u74F6",diameter:6.4},vase:{name:"\u6807\u51C6\u74F6",diameter:9.6},wide:{name:"\u5BBD\u53E3\u74F6",diameter:14.4}};var bt={scenes:{1:{num:1,rot:[[1,0,0],[0,.9790610074996948,.20356716215610504],[0,-.20356716215610504,.9790610074996948]],fstop:1.7999999523162842,lens:58.28241729736328,focus:122.65457153320312,stems:[{name:"\u767D\u82B1\u6BDB\u831B",key:"R1",height:42.7,base:[-.914612,-.237843,.866968],heads:[[-6.246335,41.17538,-8.333773]],leaves:2},{name:"\u767D\u82B1\u6BDB\u831B",key:"R2",height:34.3,base:[.193581,.298061,-1.539931],heads:[[-4.306728,32.394619,.907199]],leaves:2},{name:"\u767D\u82B1\u6BDB\u831B",key:"R3",height:28.5,base:[.974853,-.064959,1.156599],heads:[[7.056109,26.164227,.976962]],leaves:2},{name:"\u5976\u6CB9\u9EC4\u73AB\u7470",key:"Y1",height:27.9,base:[-1.468305,-.029372,-.35767],heads:[[.917134,26.30061,5.177148]],leaves:2},{name:"\u5976\u6CB9\u9EC4\u73AB\u7470",key:"Y2",height:30.8,base:[1.452272,.138162,-.990747],heads:[[-8.498658,29.143627,-4.238758]],leaves:2},{name:"\u5976\u6CB9\u9EC4\u73AB\u7470",key:"Y3",height:29.9,base:[-.374611,-.392287,1.651896],heads:[[8.246271,27.341414,-3.86404]],leaves:2},{name:"\u767D\u8272\u6F0F\u6597\u82B1\uFF08\u62DF\u5251\u5170\uFF09",key:"F1",height:36.8,base:[-.754476,-.586695,-1.729738],heads:[[-4.685108,32.925132,-6.679658]],leaves:2},{name:"\u767D\u7EE3\u7403",key:"H1",height:32.4,base:[1.821878,.565439,.593182],heads:[[-.591916,22.238582,-5.499517]],leaves:0},{name:"\u6D45\u84DD\u8774\u8776\u5170",key:"P1",height:33.5,base:[-1.723364,.638211,.698272],heads:[[3.54945,30.555578,.431608],[6.741162,31.266153,-2.412596]],leaves:1},{name:"\u6D45\u84DD\u8774\u8776\u5170",key:"P2",height:28.5,base:[.92463,-.152969,-1.97813],heads:[[-8.558071,25.453942,1.431061]],leaves:1},{name:"\u9EC4\u516D\u51FA\u82B1",key:"A1",height:37.6,base:[.696268,-.411423,2.007353],heads:[[7.605417,34.112637,-5.455768],[10.166635,31.415611,-2.259822]],leaves:2},{name:"\u9EC4\u516D\u51FA\u82B1",key:"A2",height:22.8,base:[-1.804913,-.169448,-1.207031],heads:[[.261304,18.328969,6.099219],[3.436273,19.382656,4.286772]],leaves:2},{name:"\u6DE1\u84DD\u98DE\u71D5\u8349",key:"D1",height:48.5,base:[2.260683,.722686,-.576193],heads:[[-14.570861,46.864524,-6.391221],[-18.093747,44.855729,-7.321781],[-12.105,44.101038,-7.164866],[-14.754349,40.138517,-8.424604],[-16.485676,41.02911,-5.974599],[-11.558241,39.771953,-4.671394],[-9.961728,37.904659,-6.611908],[-15.063054,37.723754,-5.777612],[-12.079639,36.008294,-4.501685],[-9.012155,34.242919,-4.012059],[-12.31497,32.773605,-5.177355],[-9.764255,30.605371,-5.707066]],leaves:2},{name:"\u6DE1\u84DD\u98DE\u71D5\u8349",key:"D2",height:34.1,base:[-1.263079,-.310877,1.904057],heads:[[-13.445983,32.32307,.24796],[-11.424125,31.348749,-2.000787],[-14.485434,28.724263,.87366],[-13.538727,27.276473,-.786377],[-10.261392,27.567392,2.646277],[-12.105074,24.991396,1.465951],[-10.310573,21.834197,-.69663],[-8.219588,20.681737,.339673]],leaves:2},{name:"\u6DE1\u84DD\u98DE\u71D5\u8349",key:"D3",height:37.9,base:[-.237555,-.411672,-2.549768],heads:[[3.007231,36.375821,-9.174341],[1.088437,35.751455,-7.26731],[2.795683,33.675077,-7.632269],[.844317,31.851142,-6.21122]],leaves:2},{name:"\u6DE1\u84DD\u98DE\u71D5\u8349",key:"D4",height:46.2,base:[1.958674,.105909,1.585748],heads:[[15.338221,45.134387,-8.237685],[11.961756,43.47641,-8.750923],[12.982262,43.624554,-6.575529],[15.193635,41.410289,-6.789253],[11.659401,40.749307,-9.409564],[12.387977,39.379697,-6.796032],[9.065588,37.874322,-8.995645],[12.02896,35.667389,-7.801379],[9.098259,34.168199,-9.450729],[10.170556,30.816174,-8.386075],[8.897228,28.798709,-7.292486]],leaves:2},{name:"\u6DE1\u84DD\u98DE\u71D5\u8349",key:"D5",height:29.3,base:[-2.472806,.061766,.03593],heads:[[12.580832,28.531404,3.303805],[11.449524,28.215709,2.940462],[9.237262,26.839958,4.145757],[10.915483,25.405784,4.382669],[8.360601,23.54188,3.912248],[8.735974,20.938054,1.818459]],leaves:2},{name:"\u9EC4\u6587\u5FC3\u5170",key:"O1",height:42.5,base:[1.927808,-.543096,-2.001886],heads:[[-1.199182,40.114294,-10.135497],[-1.198617,38.385432,-9.285766]],leaves:2},{name:"\u9EC4\u6587\u5FC3\u5170",key:"O2",height:38.2,base:[-.05417,.237544,2.735081],heads:[[4.874139,37.392176,-10.243628],[5.251048,35.279649,-8.701291]],leaves:1},{name:"\u9EC4\u6587\u5FC3\u5170",key:"O3",height:38.5,base:[-1.705968,-.432456,-2.293275],heads:[[12.98076,34.923637,-4.214878],[14.872807,35.17731,-3.409658],[17.479003,36.28388,-3.884868],[13.143574,31.434327,-3.366811]],leaves:2},{name:"\u9EC4\u6587\u5FC3\u5170",key:"O4",height:25.9,base:[2.89241,.29232,.321908],heads:[[-8.588465,25.277286,8.944344],[-9.05142,20.188573,9.512127],[-5.122768,20.238581,9.317879],[-3.26857,23.102456,6.822642],[-2.388669,19.773846,7.698578]],leaves:2},{name:"\u9EC4\u6587\u5FC3\u5170",key:"O5",height:21.1,base:[-2.329199,.683001,1.667376],heads:[[-3.333923,20.402356,9.651528],[-1.450434,16.008048,10.503912]],leaves:2}]},4:{num:4,rot:[[.983562171459198,-.17301027476787567,.051699720323085785],[.01963474042713642,.38708969950675964,.9218329787254333],[-.17949901521205902,-.9056649804115295,.384123831987381]],fstop:2.5,lens:43.56476593017578,focus:122.3849868774414,stems:[{name:"\u7C73\u767D\u7EE3\u7403",key:"H1",height:62.8,base:[-4.412143,-.571714,-1.491427],heads:[[-10.476839,50.607021,6.565845]],leaves:0},{name:"\u7C73\u767D\u7EE3\u7403",key:"H2",height:62.7,base:[2.721857,-.571714,.248571],heads:[[9.263142,51.458319,-1.094944]],leaves:0},{name:"\u6D45\u7D2B\u7EE3\u7403",key:"L1",height:59.1,base:[-3.020143,-.571714,3.032571],heads:[[3.74173,48.515637,16.58277]],leaves:0},{name:"\u6D45\u7D2B\u7EE3\u7403",key:"L2",height:57.5,base:[.633858,-.571715,-3.231428],heads:[[-7.322902,48.024376,-6.859237]],leaves:0},{name:"\u767D\u8774\u8776\u5170",key:"P",height:71.6,base:[2.634857,.646285,3.902571],heads:[[6.628696,67.655819,9.328498],[2.729507,62.446659,12.422404],[-3.273035,59.871796,19.131429],[.237078,66.633761,7.336541]],leaves:0},{name:"\u7D2B\u94C1\u7EBF\u83B2",key:"CA",height:72.4,base:[-1.367143,.820286,-1.230429],heads:[[.306331,68.679812,-.236483],[-2.814676,59.14449,-17.136329]],leaves:1},{name:"\u7D2B\u94C1\u7EBF\u83B2",key:"CB",height:64.8,base:[2.808857,.820287,-1.230429],heads:[[14.542239,61.827925,5.929568],[19.716646,57.460611,11.721527],[15.896289,51.711443,14.564848],[18.227375,59.328402,7.802787]],leaves:1}]},5:{num:5,rot:[[1,0,0],[0,.9829737544059753,.18374629318714142],[0,-.18374629318714142,.9829737544059753]],fstop:2.3499999046325684,lens:55,focus:176.71499252319336,stems:[{name:"\u6CB3\u5185\u6D0B\u7261\u4E39",key:"R1",height:41,base:[.675718,-.085305,-.241453],heads:[[-8.691784,37.070347,9.221197]],leaves:0},{name:"\u6CB3\u5185\u6D0B\u7261\u4E39",key:"R2",height:29.5,base:[.265934,-.188471,-.533469],heads:[[-4.884479,23.404228,13.418765]],leaves:0},{name:"\u767D\u82B1\u96EA\u67F3",key:"W1",height:76.4,base:[-.801929,-.407704,-1.154001],heads:[[-36.644597,74.764961,-7.346979],[-26.336995,53.264765,-3.735171]],leaves:0},{name:"\u767D\u82B1\u96EA\u67F3",key:"W2",height:59.4,base:[-1.543129,.022162,.062729],heads:[[-49.112559,57.534775,-3.608866]],leaves:0},{name:"\u767D\u82B1\u96EA\u67F3",key:"W3",height:46.1,base:[-1.767374,-.264416,-.748424],heads:[[-26.136132,44.73226,-2.663961]],leaves:0},{name:"\u767D\u82B1\u96EA\u67F3",key:"W4",height:59.6,base:[-.174126,-.579651,-1.640693],heads:[[-3.72895,53.262333,-11.41494],[4.465273,56.356729,-15.590798]],leaves:0},{name:"\u767D\u82B1\u96EA\u67F3",key:"W5",height:54.5,base:[.969162,-.149785,-.423963],heads:[[7.611097,44.540209,-.533086]],leaves:0},{name:"\u767D\u82B1\u96EA\u67F3",key:"W6",height:34.3,base:[.222785,.251423,.711652],heads:[[-6.323374,31.652638,14.298123]],leaves:0},{name:"\u7D2B\u7F57\u5170",key:"V1",height:50.6,base:[.759946,.366056,1.036113],heads:[[-5.531214,49.565371,-11.360142],[-1.778185,37.527655,-5.864073],[-6.992285,37.444958,-9.201214],[-1.044031,38.219239,-10.216953],[-4.9251,39.430477,-5.414544],[-5.534383,39.465109,-11.634722],[-1.19886,41.097258,-7.888296],[-7.132403,41.962708,-7.979003],[-3.009613,41.498469,-12.216396],[-3.426893,43.692697,-6.676154],[-7.225473,43.678001,-11.200099],[-1.757695,44.527005,-10.768614],[-6.437667,45.583662,-7.567566],[-5.56042,45.466298,-13.248637],[-2.82238,46.984462,-8.930428],[-5.955016,47.895812,-8.588663],[-6.561447,47.576803,-12.875056],[-3.57499,48.351506,-10.368206],[-7.506122,48.830818,-10.450207],[-4.92402,48.883036,-11.144695],[-6.391434,49.119429,-10.845284],[-5.579769,49.061874,-12.043524],[-5.369711,49.460052,-10.742664],[-6.35218,49.450621,-11.575012],[-5.096086,49.574179,-11.662242],[-5.879505,49.859451,-10.864506],[-5.810913,49.789809,-11.959283],[-5.113289,50.066251,-11.210153],[-6.039466,50.181002,-11.347382],[-5.290136,50.228495,-11.87943]],leaves:1},{name:"\u7D2B\u7F57\u5170",key:"V2",height:43.7,base:[-.05287,.417638,1.182121],heads:[[3.521713,42.442535,-16.168209],[7.398124,33.512017,-13.686893],[2.796922,33.853499,-16.654439],[8.083422,34.758457,-17.476306],[4.647568,36.48173,-13.319757],[4.105369,36.378173,-18.739055],[7.89291,38.129748,-15.435095],[2.674561,38.84076,-15.418922],[6.195046,38.798746,-19.024209],[5.753515,40.451478,-14.057414],[2.214952,40.508651,-17.935241],[3.791746,42.1146,-14.755611],[3.190666,41.708802,-18.571522],[5.859363,42.397646,-16.154363],[2.224152,42.669476,-16.071703],[4.560998,42.711052,-16.663937],[3.216776,42.847875,-16.331057],[3.894851,42.718729,-17.329755],[4.03527,42.990855,-16.107305],[3.113419,42.897691,-16.781248],[4.179809,42.920631,-16.793017],[3.432354,43.086075,-16.018238],[3.441952,42.935652,-16.925722],[4.011047,43.093346,-16.194142],[3.137774,43.108629,-16.250341],[3.755503,43.066334,-16.657334]],leaves:1},{name:"\u7D2B\u7F57\u5170",key:"V3",height:37,base:[-.635102,.185512,.525086],heads:[[13.610673,35.956661,.436258],[10.783444,26.09511,3.802976],[6.021723,26.231672,.85599],[11.974947,26.067346,.317898],[8.328676,27.522401,5.305858],[7.947366,26.998974,-.434604],[12.448282,28.651401,3.395627],[7.092342,29.20956,3.420386],[11.370467,28.599593,-.585101],[11.374921,30.089842,4.901081],[8.063839,30.089148,.399698],[13.739464,30.610992,.811417],[9.611569,31.672284,3.839935],[10.800614,30.878128,-1.597122],[13.976539,32.50327,2.793898],[9.035535,32.916809,1.303484],[11.472517,33.973993,2.984015],[11.203881,33.625745,-1.230318],[14.365325,34.502808,1.23553],[10.790469,34.851824,1.257507],[13.494023,34.98927,.549642],[12.182337,35.234968,.848834],[13.05041,35.202748,-.294961],[13.326988,35.613569,.967127],[12.445768,35.635127,.174506],[13.713502,35.787062,.099043],[13.0133,36.096081,.875559],[13.132324,36.063746,-.170416],[13.858593,36.364178,.559305],[13.025443,36.507427,.435728],[13.812731,36.583511,-.067669]],leaves:1},{name:"\u767D\u8354\u679D",key:"L",height:28.1,base:[1.150863,.082343,.233071],heads:[[-11.230039,23.139366,2.832183]],leaves:0},{name:"\u90C1\u91D1\u9999",key:"T",height:40.6,base:[1.28598,.198407,.561589],heads:[[-20.448213,36.134991,2.132369]],leaves:1},{name:"\u516D\u51FA\u82B1",key:"A1",height:40.5,base:[.053528,.211303,.598091],heads:[[6.183912,33.136989,9.524096],[-1.457511,33.072604,4.088375],[3.255508,32.311837,-.784809],[6.998522,33.778066,-6.939006],[11.246821,37.169801,-6.275936]],leaves:1},{name:"\u674F\u7C89\u8774\u8776\u5170",key:"P",height:32.7,base:[-.409386,-.059512,-.16845],heads:[[3.544894,26.613077,6.85235]],leaves:0}]}}};var wt=bt.scenes,eo={1:["\u98DE\u71D5\u8349\u4E0E\u5976\u6CB9\u73AB\u7470","\u84DD\u9EC4\u82B1\u675F \xB7 \u6B63\u9762","#a39e95"],4:["\u7EE3\u7403\u4E0E\u94C1\u7EBF\u83B2","\u6D45\u7D2B\u82B1\u675F \xB7 \u4FEF\u62CD","#8b8c90"],5:["\u6D0B\u7261\u4E39\u4E0E\u96EA\u67F3","\u674F\u7C89\u82B1\u675F \xB7 \u6B63\u9762","#6c706b"]},to=Object.values(wt),re=[];for(let e of to){let[t,o,s]=eo[e.num],a=Math.round(Math.asin(e.rot[1][2])*1800/Math.PI)/10;e.fstop=Number(e.fstop.toFixed(2)),e.title=t,e.subtitle=o,e.camera={nativeDOF:!0,pitch:a,yaw:0,lens:e.lens,focus:e.focus,aperture:e.fstop,lift:0,zoom:1,bg:s,light:5500,iso:100,ev:0,manual:!1,shutter:125},e.stems.forEach((i,l)=>{i.type=9+re.length,re.push({...i,doc:e,slot:l+1})})}var xe=e=>wt[e],ie=e=>re[e-9];function oo(e){let t=0,o=-1/0;for(let[i,l,n]of e.heads)t=Math.max(t,Math.hypot(i-e.base[0],l-e.base[1],n-e.base[2])),o=Math.max(o,l);let s=t+e.height-o,a=Math.min(46/s,e.doc.num===4?.64:Math.max(1,28.5/t));return{scale:a,length:s*a}}var Wo=re.map(oo);function xt(e,t){let o=ie(e),s=we(e)?.leaves??o?.leaves??[3,3,3,3,3,12,3,2,0][e];if(!s)return[];let a=t===0&&o?.doc.num===1?1:0;return Array.from({length:s-a},(i,l)=>a+l)}var kt=e=>[...new Set([35,50,85,xe(e.scene)?.lens].filter(Boolean))].sort((t,o)=>t-o);var fe=[["\u7C89\u8354\u679D\u73AB\u7470","Garden rose",34,5.1,"#f399a8"],["\u5976\u6CB9\u6D0B\u7261\u4E39","Ranunculus",35,4.6,"#ffe6ad"],["\u73CA\u745A\u90C1\u91D1\u9999","Tulip",40,3.3,"#ff836b"],["\u767D\u8272\u5C0F\u96CF\u83CA","Daisy",36,3.5,"#fffbee"],["\u84DD\u7D2B\u98DE\u71D5\u8349","Delphinium",44,3,"#958ccd"],["\u5706\u53F6\u5C24\u52A0\u5229","Eucalyptus",37,2.5,"#86a998"],["\u767D\u90C1\u91D1\u9999","Tulipa",38.93,3.2,"#fffbee"],["\u5976\u6CB9\u9EC4\u73AB\u7470","Garden rose",26.3,4.5,"#ffe6ad"],["\u6D45\u84DD\u8774\u8776\u5170","Phalaenopsis",33.3,2.95,"#b1d3ef"]];fe.push(...re.map(e=>[e.name,e.key+" \xB7 \u82B1 "+e.doc.num,e.height,3,"#eee"]));for(let e of We){if(e.type!==fe.length)throw Error("\u82B1\u6750\u7F16\u53F7\u4E0D\u8FDE\u7EED");fe.push([e.name,e.code,e.height,e.radius,e.color])}var so=[1.8,2.35,2.5,2.8,4,5.6,8,11,16],ao=[15,30,60,125,250,500,1e3,2e3,4e3],no=[100,200,400,800,1600,3200],ro=e=>Math.round(e*10)/10;var io=(e,t,o=12,s=30,a=0,i=10,l=0,n=0)=>({id:e,type:t,tilt:o,az:s,spin:a,depth:i,x:l,z:n,cut:0,removed:[]});function lo(e=!1,t=1){let o=e?null:xe(t);return{format:"FloraFold/1",scene:o?.num||0,originalWrap:!!o,wrapShape:"fold",vessel:"vase",spread:1,title:o?.title||"\u672A\u547D\u540D\u82B1\u675F",hand:!!o,stems:o?o.stems.map((s,a)=>io(a+1,s.type,0,0,0,10)):[],layers:[{color:"#fff4dd",mat:1},{color:o?"#dfa5a6":"#ecdec5",mat:0}],ribbon:1,silk:o?"#a44951":"#b59071",camera:o?{...o.camera,focusMode:"single",target:null}:{yaw:0,nativeDOF:!1,focusMode:"single",target:null,pitch:9,lift:0,zoom:1,lens:50,light:5500,focus:0,aperture:5.6,bg:"#99978f",manual:!1,iso:100,shutter:125,ev:0}}}var qe=class extends Error{};function St(e){let t=r=>{if(!r)throw Error("\u4F5C\u54C1\u5185\u5BB9\u6216\u7248\u672C\u4E0D\u517C\u5BB9")},o=(r,d,c)=>t(Number.isFinite(r)&&r>=d&&r<=c),s=(r,d,c)=>{o(r,d,c),t(Number.isInteger(r))},a=r=>t(typeof r=="string"&&/^#[0-9a-f]{6}$/i.test(r)),i=(r,d)=>t(r&&typeof r=="object"&&!Array.isArray(r)&&Object.keys(r).length===Object.keys(d).length&&Object.keys(d).every(c=>Object.prototype.hasOwnProperty.call(r,c))),l=lo();e&&!("scene"in e)&&!("originalWrap"in e)&&Object.assign(e,{scene:0,originalWrap:!1}),e&&typeof e=="object"&&!("wrapShape"in e)&&(e.wrapShape=e.scene&&e.originalWrap?"fold":"roll"),e.vessel??(e.vessel="vase"),e.spread??(e.spread=1),Object.hasOwn(e,"drape")&&(l.drape=!0,t(e.drape===!0&&e.hand&&!e.originalWrap&&e.layers?.length&&e.stems?.length)),i(e,l),t([...Object.keys(vt),"large","small","mini"].includes(e.vessel)),t(e.vessel==="mini"?e.hand:e.vessel==="vase"||!e.hand),o(e.spread,.74,1.72),t(["fold","roll"].includes(e.wrapShape)),t([0,1,4,5].includes(e.scene)&&typeof e.originalWrap=="boolean"&&(!e.originalWrap||e.scene)),t(e.format===l.format&&typeof e.hand=="boolean"&&typeof e.title=="string"&&e.title.length<=48),t(Array.isArray(e.stems)&&e.stems.length<=32&&new Set(e.stems.map(r=>r.id)).size===e.stems.length);for(let r of e.stems){let d={...l.stems[0]};"seat"in r&&(d.seat=0,s(r.seat,0,52),t(e.scene&&(r.seat===0||ie(r.seat)?.doc.num===e.scene))),"bloom"in r&&(d.bloom=1,o(r.bloom,0,1.3));let c=r.type<5?"petals":"legacyPetals";if(c in r&&(d[c]=null,i(r[c],{color:"",scale:1}),a(r[c].color),o(r[c].scale,.65,1.6)),i(r,d),s(r.id,1,1e9),s(r.type,0,fe.length-1),t(!e.scene||"seat"in r||!ie(r.type)||ie(r.type).doc.num===e.scene),o(r.tilt,0,65),o(r.az,-180,180),o(r.spin,-180,180),o(r.depth,1,24),o(r.x,-12,12),o(r.z,-12,12),o(r.cut,0,8),t(Array.isArray(r.removed)&&r.removed.length<=12),r.removed.forEach(f=>s(f,0,11)),we(r.type)||(!e.scene||"seat"in r)&&ie(r.type)){let f=xt(r.type,0);t(r.removed.every(x=>f.includes(x)))}}t(Array.isArray(e.layers)&&e.layers.length<=6);for(let r of e.layers)i(r,l.layers[0]),a(r.color),s(r.mat,0,2);a(e.silk),s(e.ribbon,0,2);let n=e.camera;if(n&&!("manual"in n)&&!("iso"in n)&&!("shutter"in n)&&Object.assign(n,{manual:!1,iso:100,shutter:125}),n&&!("lift"in n)&&(n.lift=0),n&&!("nativeDOF"in n)&&(n.nativeDOF=!1),n&&!("focusMode"in n)&&!("target"in n)&&Object.assign(n,{focusMode:"single",target:null}),i(n,l.camera),t(["single","track","group"].includes(n.focusMode)),t(n.focusMode==="single"||n.focus>0),t(n.focusMode!=="track"||n.target),t(n.focusMode!=="group"||!n.target&&!n.nativeDOF),n.target!==null){let r=n.target;i(r,{id:0,type:0,point:[],cut:0}),t(n.focus>0),s(r.id,1,1e9),s(r.type,0,fe.length-1),t(Array.isArray(r.point)&&r.point.length===3),r.point.forEach(d=>o(d,-500,500)),o(r.cut,0,8)}t(typeof n.nativeDOF=="boolean"),o(n.lift,-12,22),t(typeof n.manual=="boolean"&&no.includes(n.iso)&&ao.includes(n.shutter)),a(n.bg),o(n.ev,-1,1),o(n.focus,0,500),t(so.includes(n.aperture)||xe(e.scene)?.fstop===n.aperture),o(n.zoom,.55,2),o(n.yaw,-180,180),o(n.pitch,-15,89),t(kt(e).includes(n.lens)&&[3200,5500,6500].includes(n.light));let u=n.target;if(u&&!e.stems.some(r=>r.id===u.id&&r.type===u.type))throw new qe("\u5BF9\u7126\u70B9\u5DF2\u5931\u6548");return n.pitch=ro(n.pitch),e}var jt="FloraFold/Library/1",At="\u5907\u4EFD\u5305\u542B\u4E0D\u5B8C\u6574\u6216\u4E0D\u652F\u6301\u7684\u4F5C\u54C1\uFF0C\u672C\u673A\u5185\u5BB9\u6CA1\u6709\u6539\u53D8\u3002",w=e=>A(e,At),C=(e,t=0,o=Number.MAX_SAFE_INTEGER-1)=>Number.isSafeInteger(e)&&e>=t&&e<=o,Ot=e=>typeof e=="string"&&/^[a-f0-9]{32}$/.test(e),Dt=e=>e===""||ot(e)&&e.slice(0,4)!=="0000",ke=e=>C(e,0,0xe677d21fdbff);function _(e,t,o=""){w(e&&typeof e=="object"&&!Array.isArray(e));let s=t.split(" "),a=new Set([...s,...o.split(" ").filter(Boolean)]);w(s.every(i=>Object.hasOwn(e,i))),w(Object.keys(e).every(i=>a.has(i)))}function Ft(e){if(Ze(e),!e)return;let[t,o]=e.split(",");w(o.length%4===0);let s=atob(o),a=d=>s.charCodeAt(d),i=d=>a(d)+256*a(d+1),l=d=>a(d)*256+a(d+1),n=d=>i(d)+65536*a(d+2),u,r;if(t==="data:image/png;base64")w(s.startsWith(`\x89PNG\r

`)&&s.slice(12,16)==="IHDR"&&l(16)===0&&l(20)===0&&s.slice(-8,-4)==="IEND"),u=l(18),r=l(22);else if(t==="data:image/webp;base64"){w(s.startsWith("RIFF")&&s.slice(8,12)==="WEBP"&&n(4)===s.length-8&&a(7)===0);let d=s.slice(12,16);d==="VP8X"?(w(!(a(20)&2)),u=n(24)+1,r=n(27)+1):d==="VP8L"?(w(a(20)===47),u=(i(21)&16383)+1,r=(n(22)>>>6&16383)+1):(w(d==="VP8 "&&s.slice(23,26)==="\x9D*"),u=i(26)&16383,r=i(28)&16383)}else{w(s.startsWith("\xFF\xD8")&&s.endsWith("\xFF\xD9"));for(let d=2;d<s.length-8;){for(w(a(d++)===255);a(d)===255;)d++;let c=a(d++),f=l(d);if(w(f>=2&&d+f<=s.length),[192,193,194].includes(c)){r=l(d+3),u=l(d+5);break}d+=f}}w(C(u,1,2048)&&C(r,1,2048))}function Mt(e,t){let o=Ye(e);return St(o),w(o.title===t.title&&o.stems.length===t.count),w(t.bg===void 0||t.bg===o.camera.bg),o}function co(e,t){_(e,"id revision title updated count hand cover favorite","createdDay entries lastEntry journalSeq vessel bg sourceId"),w(Ot(e.id)&&(e.sourceId===void 0||Ot(e.sourceId))&&C(e.revision,1)&&ke(e.updated)&&typeof e.favorite=="boolean"&&(e.createdDay===void 0||Dt(e.createdDay))&&C(e.entries??0,0,100001)&&C(e.journalSeq??0,e.entries??0)&&ke(e.lastEntry??0));let o=Mt(t,e);w(o.hand===e.hand&&(e.vessel===void 0||o.vessel===e.vessel)),Ft(e.cover)}function po(e,t){_(t,"moment project cover");let o=t.moment;_(o,"day mood note number revision origin edits title count bg time"),w(Dt(o.day)&&(o.mood===""||tt.includes(o.mood))&&typeof o.note=="string"&&o.note.length<=160&&C(o.number,(e.history.at(-1)?.moment.number||0)+1,e.card.journalSeq)&&C(o.revision,1,e.card.revision)&&typeof o.origin=="boolean"&&(!o.origin||!e.history.length&&o.day===e.card.createdDay)&&C(o.edits)&&ke(o.time)&&o.count>0),Mt(t.project,o),Ft(t.cover)}function uo(e,t){_(e,"room windows");let{room:o,windows:s}=e;_(o,"slots light"),_(s,"season style"),w(["day","dusk","night"].includes(o.light)),w(["auto",...Object.keys(H)].includes(s.season)),w(typeof s.style=="string"&&Object.hasOwn(ne,s.style));let a=new Set([...Object.keys(Q),...t.filter(i=>i.card.count).map(i=>i.card.id)]);w(Array.isArray(o.slots)&&o.slots.length===3);for(let i of o.slots)w(i===null||a.delete(i))}function B(e){return{works:e.length,entries:e.reduce((t,o)=>t+o.history.length,0)}}var fo=new TextEncoder,$e=e=>fo.encode(JSON.stringify(e)).length,Lt=(e,t)=>e.cover.length+$e({card:{...e,cover:""},project:t}),Et=e=>e.cover.length+$e({...e,cover:""});function*mo(e,t){let o=new Set;for(let{card:s,project:a,history:i}of e.items){w(!o.has(s.id)),o.add(s.id),co(s,a),t?.set(s,Lt(s,a));let l=0;yield,w((s.entries??0)===i.length&&(s.lastEntry??0)===(i.at(-1)?.moment.time??0));let n={card:s,history:[]};for(let u of i)po(n,u),n.history.push(u),t&&(l+=Et(u)),yield;t?.set(i,l)}return uo(e.layout,e.items),e}async function Se(e,{signal:t,sizes:o}={}){try{let s=performance.now();for(let a of mo(e,o))if(performance.now()-s>12&&(await new Promise(i=>setTimeout(i,0)),s=performance.now()),t?.aborted)throw new DOMException("\u64CD\u4F5C\u5DF2\u53D6\u6D88","AbortError");return e}catch(s){throw s.name==="AbortError"?s:Error(At)}}var zt=(e,t,o)=>({format:jt,savedAt:o,layout:e,...t});function Tt(e,t,o,s){let a=o.works+o.entries+1;if(a>100001)return!1;let i=$e(zt(e,o,Date.now()));for(let{card:l,project:n,history:u}of t)if(i+=s?.get(l)??Lt(l,n),i+=s?.get(u)??u.reduce((r,d)=>r+Et(d),0),ut(i,a)>134217728)return!1;return!0}function*yo(e,t,o){yield zt(e.layout,t,o);for(let{card:s,project:a,history:i}of e.items)yield{card:s,project:a},yield*i}async function It(e,t){let o=B(e.items);return await Se(e,t),ht(yo(e,o,Date.now()),o.works+o.entries+1,t)}async function Rt(e,t){let o,s,a=0,i=[];return await gt(e,(l,n,u)=>{n===0?(_(l,"format savedAt layout works entries"),w(l.format===jt&&ke(l.savedAt)&&C(l.works)&&C(l.entries)&&l.works+l.entries+1===u),o=l):a===0?(_(l,"card project"),w(l.card&&C(l.card.entries??0,0,u-n-1)),s={card:l.card,project:l.project,history:[]},i.push(s),a=l.card.entries??0):(s.history.push(l),a--)},t),w(!a&&o.works===i.length),Se({savedAt:o.savedAt,layout:o.layout,items:i},t)}var Ct=["cards","projects","moments","portraits","versions"],Oe=(e,t)=>e.room.light===t.room.light&&e.room.slots.every((o,s)=>o===t.room.slots[s])&&e.windows.season===t.windows.season&&e.windows.style===t.windows.style,Pt=(e,t)=>{let o=Object.keys(e).filter(s=>s!=="id"&&s!=="sourceId");return o.length===Object.keys(t).filter(s=>s!=="id"&&s!=="sourceId").length&&o.every(s=>e[s]===t[s])};function Nt(e,t){return e.project===t.project&&Pt(e.card,t.card)&&e.history.length===t.history.length&&e.history.every((o,s)=>{let a=t.history[s];return o.project===a.project&&o.cover===a.cover&&Pt(o.moment,a.moment)})}function Wt(){return ae("readonly",e=>{let t=e.cards.count(),o=e.moments.count();ge(e,s=>e.done({works:t.result,entries:o.result,layout:s}))},!0,!0)}async function Je({signal:e,sizes:t,exporting:o=!1}={}){let s=await ae("readonly",a=>{let i={items:[]},l=Ct.map(c=>a[c].count()),n=c=>{if(!c)throw N("incomplete")},u=0,r=0;function d(c,f){if(e?.aborted)throw new DOMException("\u64CD\u4F5C\u5DF2\u53D6\u6D88","AbortError");if(n(typeof c=="string"&&typeof f=="string"),u+=c.length+f.length,u>134217728||r+i.items.length+1>100001)throw N("large")}ge(a,c=>{i.layout=c,i.generation=a.generation.result;let[f,x,g,D,T]=l.map(z=>z.result);if(n(f===x&&g===D&&g===T),f+g+1>100001)throw N("large");a.read(a.cards.openCursor(),z=>{if(!z)return n(i.items.length===f&&r===g),c.room=he(c.room,i.items.map(k=>k.card)),a.done(i);let O=z.value,L=a.projects.get(O.id),y={card:O,history:[]};i.items.push(y),a.read(a.moments.openCursor(Me(O.id)),k=>{if(!k)return y.project=L.result,d(y.project,O.cover),z.continue();n(k.value.number===k.key[1]);let I=a.versions.get(k.key);a.read(a.portraits.get(k.key),W=>{r++,d(I.result,W),y.history.push({moment:k.value,project:I.result,cover:W}),k.continue()})})})})},!0,!0);return o?s:Se(s,{signal:e,sizes:t})}var Ve=e=>e.card.sourceId||e.card.id;function qt(e,t,{replace:o=!1,useLayout:s=!0,sizes:a}={}){let i=new Map,l=new Map;for(let y of e.items){let k=Ve(y),I=i.get(k)||[];I.push(y),i.set(k,I),l.set(y.card.id,y)}let n=new Set([...l.keys(),...t.items.map(y=>y.card.id)]),u=new Set,r=new Map,d=[],c=[],f=0,x=0,g=[];for(let y of t.items){let k=y.card.id,I=i.get(Ve(y))||[],W=l.get(k),Z=W&&!u.has(k)&&Nt(W,y)?W:I.find(te=>!u.has(te.card.id)&&Nt(te,y));if(Z&&!u.has(Z.card.id)){f++,u.add(Z.card.id),r.set(k,Z.card.id);continue}let E=k;if(W){do E=ce();while(n.has(E));n.add(E)}(W||I.length)&&(x++,g.length<3&&g.push(y.card.title)),r.set(k,E),d.push(E===k?y:{...y,card:{...y.card,id:E,sourceId:Ve(y)}})}if(o)for(let y of e.items)u.has(y.card.id)||c.push(y.card.id);let D=o||s?{room:{slots:t.layout.room.slots.map(y=>r.get(y)??y),light:t.layout.room.light},windows:{...t.layout.windows}}:e.layout,T=t.items.find(y=>y.card.id===t.layout.room.slots[1]&&y.history.length)||t.items.reduce((y,k)=>k.history.length>(y?.history.length??0)?k:y,null),z=o?t.items:e.items.concat(d),O=B(z);return{exceedsLimit:!o&&e.items.length>0&&d.length>0&&!Tt(D,z,O,a),generation:e.generation,layout:D,append:d,remove:c,matches:f,conflicts:x,previews:g,result:O,replace:o,changedLayout:!Oe(D,e.layout),archived:B(t.items),focus:r.get(T?.card.id)}}function*ho(e,t,o){for(let s of t){e.cards.delete(s),e.projects.delete(s);let a=Me(s);e.moments.delete(a),e.portraits.delete(a),yield e.versions.delete(a)}for(let{card:s,project:a,history:i}of o){e.cards.add(s),yield e.projects.add(a,s.id);for(let l of i){let n=[s.id,l.moment.number];e.moments.add(l.moment,n),e.portraits.add(l.cover,n),yield e.versions.add(l.project,n)}}}async function Bt(e,{progress:t}={}){if(e.exceedsLimit)throw N("large");let{generation:o,layout:s,append:a,remove:i}=e,l=i.length+a.length+B(a).entries+1;await ae("readwrite",n=>{let u=ho(n,i,a),r=0;function d(){n.settings.put(s.room,"room"),n.settings.put(s.windows,"windows");let f=Ct.map(x=>n[x].count());ge(n,x=>{let{works:g,entries:D}=e.result,T=[g,g,D,D,D];if(!Oe(x,s)||!f.every((z,O)=>z.result===T[O]))throw N("incomplete")})}function c(){t?.(r,l);let f=performance.now();for(let x=1;x<=12;x++){let g=u.next();if(g.done)return d();if(r++,x===12||performance.now()-f>6)return n.read(g.value,c)}}n.checkGeneration(o,c)},!0,!0),ct(s,!0)}function go(){let e=o=>`M${o+16} 395V186a170 170 0 0 1 340 0v209`;return`<svg class="arches" viewBox="0 0 1200 386" preserveAspectRatio="none" aria-hidden="true">
 <defs>
 <linearGradient id="limewash" x1="0" x2="1" y1="0" y2=".2"><stop stop-color="#a88669"/><stop offset=".18" stop-color="#eedcc1"/><stop offset=".49" stop-color="#fff2db"/><stop offset=".77" stop-color="#dbc3a5"/><stop offset="1" stop-color="#b29176"/></linearGradient>
 <linearGradient id="reveal" x1="0" x2="1" y1="0" y2=".15"><stop stop-color="#7d5a41"/><stop offset=".19" stop-color="#bb9a76"/><stop offset=".76" stop-color="#eed9ae"/><stop offset="1" stop-color="#fff2cf"/></linearGradient>
 </defs>
 <path fill-rule="evenodd" fill="url(#limewash)" d="M0 0h1200v386H0Z${[44,414,784].map(o=>e(o)+"Z").join("")}"/>
 ${[44,414,784].map(o=>`<path fill="none" stroke="url(#reveal)" stroke-width="15" d="${e(o)}"/><path d="M${o+8} 386V186a178 178 0 0 1 356 0v200" fill="none" stroke="#fff7dc" opacity=".85" stroke-width="1.8"/>`).join("")}
 </svg>`}function $t(e=""){return`<div class="window" aria-hidden="true">
      <div class="outside"${e}></div><div class="sky"></div>
      <div class="inside"><div class="fabric left"></div><div class="fabric right"></div>
        <div class="wood"><i></i><i></i><i></i><i></i></div>${go()}</div>
      <div class="casing"></div>
    </div>`}var Vt=e=>e<1024*1024?Math.ceil(e/1024)+" KB":(e/1048576).toFixed(1)+" MiB",Y=({works:e,entries:t})=>e+" \u4EF6\u4F5C\u54C1 \xB7 "+t+" \u6761\u8BB0\u5F55",vo=e=>new Date(e).toLocaleString("zh-CN",{year:"numeric",month:"long",day:"numeric",hour:"2-digit",minute:"2-digit"}),bo={day:"\u6674\u65E5",dusk:"\u9EC4\u660F",night:"\u5165\u591C"},wo=({room:e,windows:t})=>{let o=t.season==="auto"?"\u968F\u5B63":H[t.season];return(t.style==="plaster"?"":o+" \xB7 ")+ne[t.style]+" \xB7 "+bo[e.light]},xo={lotus:"\u8377\u98CE","coral-vase":"\u73CA\u745A\u679D","freckle-vase":"\u7EDB\u96E8"},ko={send:"M12 15V3m-5 5 5-5 5 5M5 12H3v8c0 1 .8 1 2 1h14q2 0 2-1v-8h-2",load:"M4 19V6a2 2 0 0 1 2-2h4l2 3h7a2 2 0 0 1 2 2v10q0 1-2 1H6q-2 0-2-1M12 10v7m-3-3 3 3 3-3",arrow:"M9 6l6 6-6 6",lock:"M6 10h12q1 0 1 2v8H5v-8q0-2 1-2m2 0V7a4 4 0 0 1 8 0v3m-4 4v2",check:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M8 12l3 3 5-6"},Jt=document.createElement("style");Jt.textContent=Ke;document.head.append(Jt);globalThis.FloraFoldTransfer=function({sheet:t,modal:o,escape:s,svg:a,refresh:i}){let l=!0,n=!1,u,r,d,c=p=>t.querySelector(p),f=(p,h)=>c(p).onclick=h,x=p=>a(ko[p]),g=(p,h="next")=>'<button class="primary" data-move="'+h+'">'+p+"</button>",D='<button class="link migration-back" data-move="back">\u8FD4\u56DE</button>';function T(){if(r?.abort(),r=null,u){let p=u;setTimeout(()=>URL.revokeObjectURL(p),5e3),u=null}}let z=p=>{n&&p.preventDefault()};t.addEventListener("cancel",z),t.classList.add("moving"),t.addEventListener("close",()=>{l=!1,T(),t.removeEventListener("cancel",z),t.classList.remove("moving")},{once:!0});let O=()=>l&&t.open;function L(p,h,m){O()&&(o(p,'<div class="migration">'+h+(m?D:"")+"</div>"),t.scrollTop=0,c("[data-close]").disabled=n,m&&f("[data-move=back]",m),c("#sheetTitle").tabIndex=-1,c("#sheetTitle").focus({preventScroll:!0}))}function y(p){if(O()){let h=c("[role=alert]");h.textContent=p,h.scrollIntoView({block:"nearest"})}}function k(p,h=E){if(!O()||p.name==="AbortError")return;let m=p.code==="conflict"?"\u9884\u89C8\u540E\u672C\u673A\u5E93\u5DF2\u6709\u6539\u52A8\u3002\u8BF7\u91CD\u65B0\u9009\u62E9\u6587\u4EF6\uFF0C\u6838\u5BF9\u6700\u65B0\u7684\u5408\u5E76\u7ED3\u679C\u3002":p.code==="quota"?"\u672C\u673A\u7A7A\u95F4\u4E0D\u8DB3\u3002\u5DF2\u53D6\u6D88\u6574\u6B21\u6062\u590D\uFF0C\u8BF7\u91CA\u653E\u7A7A\u95F4\u540E\u91CD\u8BD5\u3002":p.name==="Error"?p.message:"\u65E0\u6CD5\u5B8C\u6210\u64CD\u4F5C\u3002\u8BF7\u68C0\u67E5\u6587\u4EF6\u3001\u5B58\u50A8\u6743\u9650\u548C\u53EF\u7528\u7A7A\u95F4\u3002";L("\u672A\u5B8C\u6210",'<p role="status">'+s(m)+"</p>"+g("\u8FD4\u56DE","return")),f("[data-move=return]",h)}function I(p,h,m=!0){r=new AbortController,L(p,"<p>"+h+'</p><progress aria-label="\u5904\u7406\u8FDB\u5EA6"></progress><p id="movingProgress" role="status"></p>'+(m?'<button class="link" data-move="cancel">\u53D6\u6D88</button>':""));let b=r.signal;return m&&f("[data-move=cancel]",E),{signal:b,progress(S,j){if(!O()||b.aborted)return;let F=c("progress");F&&(F.max=j,F.value=S,c("#movingProgress").textContent=Math.round(100*S/j)+"%")}}}function W(p,h){let m=p.room.slots,{style:b,season:S}=p.windows,j=S==="auto"?Le():S,F=b==="plaster"?"":"season-"+j+".webp",oe=R=>globalThis.FloraFoldWindows?.[R]||"./gallery/"+R,q=F?' style="background-image:url(&quot;'+oe(F)+'&quot;)"':"";return'<div class="transfer-sill" data-light="'+p.room.light+'" data-season="'+j+'" data-interior="'+b+'">'+$t(q)+m.map(R=>{let se=h.find(je=>je.id===R),le=Object.hasOwn(Q,R)?oe(Q[R]):se?.cover,$=s(se?.title||xo[R]||"\u7A7A\u4F4D");return le&&(!se||/^data:image\/(?:png|webp|jpeg);base64,[a-zA-Z0-9+/]+=*$/.test(le))?'<img src="'+le+'" alt="'+$+'">':"<span>"+(se?$:"")+"</span>"}).join("")+'</div><div class="transfer-caption">'+wo(p)+"</div>"}function Z(p,h,m){return'<button class="move-option" data-move="'+p+'">'+x(p)+"<span><b>"+h+"</b><small>"+m+"</small></span>"+x("arrow")+"</button>"}async function E(){if(O()){T();try{L("\u5907\u4EFD\u4E0E\u8FC1\u79FB",'<p role="status">\u6B63\u5728\u67E5\u770B\u672C\u673A\u4F5C\u54C1\u2026</p>'),d=await Wt();let p=await et(d.layout.room.slots);if(!O())return;d.layout.room=he(d.layout.room,p),L("\u5907\u4EFD\u4E0E\u8FC1\u79FB",W(d.layout,p)+"<h3>"+Y(d)+'</h3><div class="move-options">'+Z("send","\u5BFC\u51FA\u6574\u5E93\u5907\u4EFD","\u542B\u6536\u85CF\u3001\u82B1\u623F\u5E03\u7F6E\u3001\u5386\u53F2\u7248\u672C\u4E0E\u5FC3\u60C5")+Z("load","\u4ECE\u6587\u4EF6\u6062\u590D","\u5148\u6838\u5BF9\u5185\u5BB9\uFF0C\u518D\u9009\u62E9\u5982\u4F55\u5408\u5E76")+'</div><p class="transfer-tip">\u628A\u5907\u4EFD\u6587\u4EF6\u9001\u5230\u53E6\u4E00\u53F0\u8BBE\u5907\uFF0C\u5728\u540C\u4E00\u5165\u53E3\u6062\u590D\u3002\u5168\u7A0B\u53EF\u79BB\u7EBF\uFF0C\u4E0D\u5305\u542B\u81EA\u52A8\u8349\u7A3F\u3001\u82B1\u4FE1\u548C\u90AE\u7968\u3002</p><input type="file" id="libraryFile" aria-label="\u9009\u62E9\u6574\u5E93\u5907\u4EFD" hidden>'),f("[data-move=send]",Ut),f("[data-move=load]",()=>c("#libraryFile").click()),c("#libraryFile").onchange=h=>{let m=h.target.files[0];h.target.value="",m&&Ue(m)}}catch(p){k(p)}}}let te=(p,h)=>'<label class="move-field">'+h+'<input type="password" id="'+p+'" autocomplete="new-password" autocapitalize="none" spellcheck="false" maxlength="256"></label>';function Ut(){let p=Ne();L("\u5BFC\u51FA\u6574\u5E93\u5907\u4EFD","<p>"+Y(d)+'\uFF0C\u542B\u521B\u4F5C\u65E5\u671F\u3001\u5FC3\u60C5\u548C\u968F\u7B14\u3002</p><label class="move-check">'+x("lock")+'\u4F7F\u7528\u5BC6\u7801\u52A0\u5BC6<input type="checkbox" id="lockFile" '+(p?"checked":"disabled")+'></label><div id="protected">'+te("newPassword","\u8BBE\u7F6E\u5BC6\u7801 \xB7 \u81F3\u5C11 8 \u4F4D")+te("repeatPassword","\u518D\u6B21\u8F93\u5165\u5BC6\u7801")+'<p>\u8BF7\u5355\u72EC\u4FDD\u7BA1\u5BC6\u7801\u3002\u5BC6\u7801\u4E0D\u4F1A\u4E0A\u4F20\uFF0C\u5FD8\u8BB0\u540E\u65E0\u6CD5\u627E\u56DE\u3002</p></div><div id="plain" hidden><p>'+(p?"":"\u6B64\u73AF\u5883\u6682\u4E0D\u652F\u6301\u52A0\u5BC6\u3002")+'\u672A\u52A0\u5BC6\u6587\u4EF6\u53EF\u88AB\u83B7\u5F97\u5B83\u7684\u4EBA\u8BFB\u53D6\u3002\u53EA\u5728\u81EA\u5DF1\u4FE1\u4EFB\u7684\u8BBE\u5907\u4E4B\u95F4\u4F20\u9001\u3002</p><label class="move-opt"><input type="checkbox" id="acceptPlain">\u6211\u4E86\u89E3\u6587\u4EF6\u4F1A\u5305\u542B\u79C1\u4EBA\u8BB0\u5F55</label></div>'+g("\u751F\u6210\u5907\u4EFD","create"),E);let h=()=>{let m=c("#lockFile").checked;c("#plain").hidden=m,c("#protected").hidden=!m,c("#acceptPlain").checked=!1,c("[role=alert]").textContent=""};c("#lockFile").onchange=h,h(),f("[data-move=create]",async()=>{let m=null;if(c("#lockFile").checked){if(m=c("#newPassword").value,m.trim().length<8)return y("\u8BF7\u8BBE\u7F6E\u81F3\u5C11 8 \u4F4D\u7684\u5907\u4EFD\u5BC6\u7801\u3002");if(m!==c("#repeatPassword").value)return y("\u4E24\u6B21\u8F93\u5165\u7684\u5BC6\u7801\u4E0D\u4E00\u81F4\u3002")}else if(!c("#acceptPlain").checked)return y("\u8BF7\u786E\u8BA4\u5DF2\u4E86\u89E3\u672A\u52A0\u5BC6\u6587\u4EF6\u7684\u4FDD\u5B58\u98CE\u9669\u3002");let b=I("\u751F\u6210\u5907\u4EFD","\u6B63\u5728\u6253\u5305\u4F5C\u54C1\u3001\u76F8\u518C\u548C\u82B1\u623F\u5E03\u7F6E\u2026");try{let S=await Je({signal:b.signal,exporting:!0});if(b.signal.aborted)return;let j=await It(S,{...b,password:m});if(!O()||b.signal.aborted)return;Gt(j,B(S.items),m!==null)}catch(S){b.signal.aborted||k(S)}finally{m=null}})}function Gt(p,h,m){let b="FloraFold_"+Fe().replaceAll("-","")+"_"+ce().slice(0,6),S=!!globalThis.FloraFoldExport;if(L("\u5907\u4EFD\u5DF2\u751F\u6210","<p>"+Y(h)+'</p><div class="transfer-file">'+x(m?"lock":"send")+"<b>"+b+".florafold</b><small>"+(m?"\u5DF2\u52A0\u5BC6":"\u672A\u52A0\u5BC6")+" \xB7 "+Vt(p.size)+"</small></div><p>\u8BF7\u5148\u4FDD\u5B58\u5230\u300C\u6587\u4EF6\u300D\u6216\u4E0B\u8F7D\u76EE\u5F55\uFF0C\u518D\u628A\u6587\u4EF6\u4F20\u5230\u65B0\u8BBE\u5907\u3002\u8981\u68C0\u67E5\u6587\u4EF6\uFF0C\u53EF\u91CD\u65B0\u9009\u62E9\u5B83\u5E76\u505C\u5728\u9884\u89C8\u9875\u3002</p>"+(S?g("\u4FDD\u5B58\u5230\u6587\u4EF6","save"):'<a id="saveLibrary" class="primary">\u4E0B\u8F7D\u5907\u4EFD</a>')+'<button class="link" data-move="done">\u8FD4\u56DE\u5907\u4EFD\u4E0E\u8FC1\u79FB</button>'),f("[data-move=done]",E),S)f("[data-move=save]",async j=>{let F=j.currentTarget;F.disabled=!0;try{await globalThis.FloraFoldExport(p,"florafold",b),F.textContent="\u518D\u6B21\u4FDD\u5B58\u5230\u6587\u4EF6"}catch{y("\u672A\u80FD\u6253\u5F00\u7CFB\u7EDF\u4FDD\u5B58\u754C\u9762\u3002\u8BF7\u786E\u8BA4\u53EF\u7528\u7A7A\u95F4\u540E\u91CD\u8BD5\u3002")}finally{F.disabled=!1}});else{u=URL.createObjectURL(p);let j=c("#saveLibrary");j.download=b+".florafold",j.href=u,j.onclick=()=>{j.textContent="\u518D\u6B21\u4E0B\u8F7D\u5907\u4EFD"}}}async function Ue(p){r?.abort();let h=new AbortController;r=h;try{if(/\.(flower|arrangement)\.json$/i.test(p.name))return y("\u8FD9\u662F\u5355\u4EF6\u5DE5\u7A0B\u6216\u914D\u65B9\uFF0C\u8BF7\u7528\u300C\u6211\u7684\u4F5C\u54C1\u300D\u53F3\u4E0A\u89D2\u7684\u300C\u5BFC\u5165\u300D\u3002");let{encrypted:m}=await Ce(p);if(!O()||h.signal.aborted)return;L("\u68C0\u67E5\u5907\u4EFD",'<div class="transfer-file">'+x(m?"lock":"load")+"<b>"+s(p.name)+"</b><small>"+(m?"\u5DF2\u52A0\u5BC6":"\u672A\u52A0\u5BC6")+" \xB7 "+Vt(p.size)+"</small></div>"+(m?te("unlock","\u5907\u4EFD\u5BC6\u7801"):"<p>\u8FD9\u4EFD\u6587\u4EF6\u672A\u52A0\u5BC6\uFF0C\u8BF7\u53EA\u6062\u590D\u4F60\u4FE1\u4EFB\u7684\u6765\u6E90\u3002</p>")+"<p>\u9884\u89C8\u53EA\u8BFB\u53D6\u6587\u4EF6\uFF0C\u786E\u8BA4\u524D\u4E0D\u4F1A\u66F4\u6539\u672C\u673A\u4F5C\u54C1\u3002</p>"+g("\u67E5\u770B\u5907\u4EFD","open"),E),f("[data-move=open]",async()=>{let b=c("#unlock")?.value;if(m&&!b)return y("\u8BF7\u8F93\u5165\u5907\u4EFD\u5BC6\u7801\u3002");let S=I("\u6B63\u5728\u6838\u5BF9","\u68C0\u67E5\u6BCF\u4EF6\u4F5C\u54C1\u548C\u5386\u53F2\u7248\u672C\u2026");S.sizes=new WeakMap;try{let j=await Rt(p,{...S,password:b});if(!O()||S.signal.aborted)return;let F=await Je(S);if(!O()||S.signal.aborted)return;Kt(F,j,S.sizes)}catch(j){if(!O()||S.signal.aborted)return;m&&j.message.includes("\u5BC6\u7801")?(await Ue(p),y(j.message)):k(j)}finally{b=null}}),m&&(c("#unlock").onkeydown=b=>{b.key==="Enter"&&!b.isComposing&&c("[data-move=open]").click()})}catch(m){O()&&!h.signal.aborted&&y(m.name==="Error"?m.message:"\u65E0\u6CD5\u8BFB\u53D6\u6587\u4EF6\uFF0C\u8BF7\u5148\u4FDD\u5B58\u5230\u672C\u673A\u3002")}}function Kt(p,h,m){let b=B(p.items),{room:S,windows:j}=p.layout,F=!b.works&&j.style==="veil"&&j.season==="auto"&&S.light==="day"&&S.slots.join(",")==="coral-vase,lotus,freckle-vase",oe=F,q=!1,R=B(h.items),se=W(h.layout,h.items.map(v=>v.card));function le(){let v=h.items.map(P=>P.card).sort((P,M)=>M.updated-P.updated),G=0;L("\u5907\u4EFD\u91CC\u7684\u4F5C\u54C1","<p>"+Y(R)+'\u3002\u9009\u62E9\u6062\u590D\u65B9\u5F0F\u524D\uFF0C\u53EF\u6838\u5BF9\u6BCF\u4EF6\u4F5C\u54C1\u7684\u521B\u4F5C\u65E5\u4E0E\u8BB0\u5F55\u6570\u3002</p><ul class="move-list"></ul><button data-move="more" class="link">\u67E5\u770B\u66F4\u591A</button>',$);let V=c("[data-move=more]");function K(){let P=v.slice(G,G+12);G+=P.length,c(".move-list").insertAdjacentHTML("beforeend",P.map(M=>"<li><div>"+s(M.title||"\u672A\u547D\u540D\u82B1\u675F")+"<small>"+(M.createdDay||"\u521B\u4F5C\u65E5\u672A\u8BB0\u5F55")+(M.favorite?" \xB7 \u5DF2\u6536\u85CF":"")+"</small></div><span>"+(M.entries||0)+" \u6761</span></li>").join("")),V.hidden=G>=v.length}V.onclick=K,K()}function $(){let v=qt(p,h,{useLayout:oe,replace:q,sizes:m}),G=Oe(p.layout,h.layout)&&!v.conflicts,V=v.remove.length>0,K=!v.append.length&&!v.remove.length&&!v.changedLayout,P=b.works?'<div class="move-toggle" role="group" aria-label="\u6062\u590D\u65B9\u5F0F"><button id="mergeLibrary" aria-pressed="'+!q+'">\u5408\u5E76\u4FDD\u7559</button><button id="replaceLibrary" aria-pressed="'+q+'">\u5B8C\u6574\u8FD8\u539F</button></div>':"";L("\u6062\u590D\u9884\u89C8",se+'<div class="move-lines"><b>\u5907\u4EFD</b><span>'+Y(R)+"</span><b>\u672C\u673A</b><span>"+Y(b)+'</span></div><div class="move-archive"><small>'+vo(h.savedAt)+" \u5907\u4EFD</small>"+(R.works?'<button data-move="inventory">\u67E5\u770B\u6E05\u5355</button>':"")+"</div>"+P+'<p class="restore-result" role="status">'+(v.exceedsLimit?"<strong>\u65E0\u6CD5\u5408\u5E76\u3002\u672C\u673A\u5185\u5BB9\u6CA1\u6709\u6539\u53D8\u3002</strong>":q?"\u672C\u673A\u5C06\u6062\u590D\u5230\u5907\u4EFD\u65F6\u7684\u72B6\u6001\u3002"+(V?"\u5C06\u79FB\u9664 "+v.remove.length+" \u4EF6\u672C\u673A\u4F5C\u54C1\u53CA\u5176\u76F8\u518C\u3002":"\u6CA1\u6709\u989D\u5916\u4F5C\u54C1\u9700\u8981\u79FB\u9664\u3002"):(v.append.length?"\u65B0\u589E "+v.append.length+" \u4EF6\u4F5C\u54C1\u3002":"\u6CA1\u6709\u65B0\u4F5C\u54C1\u3002")+(v.matches?"\u8DF3\u8FC7 "+v.matches+" \u4EF6\u76F8\u540C\u4F5C\u54C1\u3002":"")+(v.conflicts?"\u6709 "+v.conflicts+" \u4EF6\u5185\u5BB9\u4E0D\u540C\uFF0C\u4FDD\u7559\u53CC\u65B9\u3002":"\u4E0D\u8986\u76D6\u73B0\u6709\u4F5C\u54C1\u3002"))+"</p>"+(!q&&!v.exceedsLimit&&v.previews.length?"<small>\u5C06\u5206\u522B\u4FDD\u7559\u300C"+v.previews.map(s).join("\u300D\u300C")+"\u300D"+(v.conflicts>3?"\u7B49":"")+"\u3002</small>":"")+(!q&&!G?'<label class="move-opt"><input type="checkbox" id="useLayout" '+(oe?"checked":"")+">\u91C7\u7528\u5907\u4EFD\u4E2D\u7684\u82B1\u623F\u5E03\u7F6E</label>":"")+'<div class="move-final">'+(v.exceedsLimit?"\u9884\u8BA1\u5408\u8BA1\u3000":"\u5B8C\u6210\u540E\u3000")+Y(v.result)+"</div>"+(v.exceedsLimit?"<p>\u5408\u5E76\u540E\u4F1A\u8D85\u8FC7"+(v.result.works+v.result.entries>1e5?" 10 \u4E07\u6761\u8BB0\u5F55":" 128 MiB")+" \u7684\u4E0A\u9650\uFF0C\u65E0\u6CD5\u518D\u6B21\u6574\u5E93\u5907\u4EFD\u3002\u8BF7\u4FDD\u7559\u672C\u673A\u4F5C\u54C1\uFF0C\u5728\u7A7A\u767D\u4F5C\u54C1\u5E93\u4E2D\u6062\u590D\u8FD9\u4EFD\u6587\u4EF6\u3002</p>":K?"<p>\u5DF2\u4E0E\u6240\u9009\u5185\u5BB9\u4E00\u81F4\uFF0C\u65E0\u9700\u518D\u6B21\u6062\u590D\u3002</p>"+g("\u5B8C\u6210","noop"):g(V?"\u6838\u5BF9\u5C06\u79FB\u9664\u7684\u4F5C\u54C1":v.replace?"\u786E\u8BA4\u8FD8\u539F":F?"\u6062\u590D\u5230\u8FD9\u53F0\u8BBE\u5907":"\u786E\u8BA4\u5408\u5E76","restore")),E),R.works&&f("[data-move=inventory]",le),P&&(f("#mergeLibrary",()=>{q=!1,$()}),f("#replaceLibrary",()=>{q=!0,$()})),c("#useLayout")&&(c("#useLayout").onchange=M=>{oe=M.target.checked,$(),c("#useLayout")?.focus({preventScroll:!0})}),!v.exceedsLimit&&(K?f("[data-move=noop]",()=>t.close()):f("[data-move=restore]",()=>{if(V)return je(v);Ge(v)}))}function je(v){let G=new Set(v.remove),V=p.items.filter(M=>G.has(M.card.id)),K=B(V);L("\u5B8C\u6574\u8FD8\u539F\u524D\u786E\u8BA4","<p>\u5C06\u6C38\u4E45\u79FB\u9664\u672C\u673A\u7684 "+K.works+" \u4EF6\u4F5C\u54C1\u548C "+K.entries+' \u6761\u8BB0\u5F55\uFF0C\u5E76\u91C7\u7528\u5907\u4EFD\u4E2D\u7684\u82B1\u623F\u5E03\u7F6E\u3002\u8BF7\u5148\u5355\u72EC\u5907\u4EFD\u5F53\u524D\u4F5C\u54C1\u5E93\u3002</p><ul class="move-remove">'+V.map(M=>"<li>"+s(M.card.title||"\u672A\u547D\u540D\u82B1\u675F")+" \xB7 "+M.history.length+" \u6761</li>").join("")+'</ul><label class="move-field">\u8F93\u5165\u300C\u8FD8\u539F\u300D\u786E\u8BA4<input id="typeRestore" autocomplete="off" maxlength="4"></label><button class="move-danger" disabled data-move="replace">\u79FB\u9664\u5E76\u8FD8\u539F</button>',$);let P=c("[data-move=replace]");c("#typeRestore").oninput=M=>{P.disabled=M.target.value!=="\u8FD8\u539F"},P.onclick=()=>{c("#typeRestore").value==="\u8FD8\u539F"&&Ge(v)}}$()}async function Ge(p){n=!0;let h=I("\u6B63\u5728\u6062\u590D","\u8BF7\u4FDD\u6301\u5F53\u524D\u7A97\u53E3\u6253\u5F00\uFF0C\u6B63\u5728\u4FDD\u5B58\u4F5C\u54C1\u4E0E\u82B1\u623F\u3002",!1);try{if(await Bt(p,h),n=!1,!O())return;L("\u6062\u590D\u5B8C\u6210",'<div class="move-success">'+x("check")+"<h3>"+Y(p.result)+"</h3></div><p>"+(p.changedLayout?"\u82B1\u623F\u5DF2\u6309\u5907\u4EFD\u5E03\u7F6E\u3002":"\u5DF2\u4FDD\u7559\u5F53\u524D\u82B1\u623F\u5E03\u7F6E\u3002")+(p.matches?"\u76F8\u540C\u7684 "+p.matches+" \u4EF6\u4F5C\u54C1\u6CA1\u6709\u91CD\u590D\u5BFC\u5165\u3002":"")+"</p>"+g("\u770B\u770B\u82B1\u623F","room")+(p.focus?'<button class="link" data-move="album">\u7FFB\u5F00\u6210\u957F\u76F8\u518C</button>':"")+'<button class="link" data-move="library">\u8FD4\u56DE\u6211\u7684\u4F5C\u54C1</button>');let m=b=>{t.close(),location.hash=b};f("[data-move=room]",()=>m("room")),p.focus&&f("[data-move=album]",()=>m("album-"+p.focus)),f("[data-move=library]",()=>m("works")),t.addEventListener("close",i,{once:!0})}catch(m){n=!1,k(m)}}E()};})();
