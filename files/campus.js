;(()=>{
'use strict'
const pc=!!window.isCurioDesktop&&location.hostname==='127.0.0.1'
const phone=!!window.isCurioDesktop&&!pc
const key='curio.device',stamp='curio.lastSync',cur=()=>localStorage.getItem(key)
window.curioLocal=pc||!!(phone&&cur())
window.curioFetch=(name,opts={})=>{
 const url=new URL(name,location.href)
 if(!window.isCurioDesktop||url.origin!==location.origin||!url.pathname.startsWith('/_curio/'))throw Error('Start the Windows edition to reach your local professor.')
 const headers=new Headers(opts.headers)
 headers.set('X-Curio','study')
 if(phone&&cur())headers.set('X-Curio-Device',cur())
 return fetch(url,{...opts,headers,redirect:'error',cache:'no-store'})
}
window.curioPDF=async file=>{
 await import('./vendor/pdf-compat.js')
 const pdf=await import('./vendor/pdf.min.mjs')
 pdf.GlobalWorkerOptions.workerSrc=new URL('./vendor/worker.js',location.href).href
 const data=file instanceof Blob?await file.arrayBuffer():file
 const doc=await pdf.getDocument({data:new Uint8Array(data),isEvalSupported:false,disableAutoFetch:true,disableStream:true,useWorkerFetch:false,enableXfa:false,disableFontFace:true,stopAtErrors:false}).promise
 const pages=[]
 try{
  for(let i=1;i<=doc.numPages;i++){
   const p=await doc.getPage(i),t=await p.getTextContent()
   pages.push(t.items.map(v=>(v.str||'')+(v.hasEOL?'\n':' ')).join('').trim())
   p.cleanup()
  }
 }finally{await doc.destroy()}
 return {pages}
}
const valid=k=>k==='curio'||/^ca\.(learn|lab|prof|study)\.[\w.-]+$/.test(k)
const json=(s,f)=>{try{return JSON.parse(s)}catch{return f}}
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)
const stored=(chat=true)=>Object.fromEntries(Object.keys(localStorage).filter(k=>valid(k)&&(chat||!k.startsWith('ca.prof.'))).map(k=>[k,json(localStorage[k],localStorage[k])]))
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function check(data){
 if(!obj(data)||!obj(data.curio)||!['done','code','notes','started'].every(k=>obj(data.curio[k]))||Object.keys(data).some(k=>!valid(k)))throw Error('Select a Curio progress export.')
 if(!data.curio.portfolio)data.curio.portfolio={}
 JSON.stringify(data,(k,v)=>{if(['__proto__','prototype','constructor'].includes(k))throw Error('Invalid key in backup.');return v})
 const last=data.curio.last
 if(last!=null&&(!Array.isArray(last)||last.length!==2||!last.every(Number.isInteger)||!courses[last[0]]?.lessons[last[1]]))throw Error('Unrecognized lesson in file.')
 for(const [key,r] of Object.entries(data)){
  if(!key.startsWith('ca.learn.'))continue
  if(r?.id!=null&&!/^[a-z0-9_.-]+$/i.test(r.id))throw Error('Invalid study record.')
  if(key==='ca.learn.settings'&&r.goal!=null&&(!Number.isInteger(r.goal)||r.goal<1||r.goal>7))throw Error('Invalid study preferences.')
  if(key.startsWith('ca.learn.links.')&&(!Array.isArray(r)||r.some(x=>!/^\d+-\d+$/.test(x)||!courses[x.split('-')[0]]?.lessons[x.split('-')[1]])))throw Error('Unrecognized lesson link.')
 }
 return data
}
function combine(base,a,b,conflicts,path=[],take=false){
 if(path[0]==='ca.study.lastPos'||/^ca\.study\.resume\.\d+$/.test(path[0]))return !b||a&&(a.at||0)>=(b.at||0)?a:b
 if(same(a,b)||path.length&&same(b,base))return a
 if(path.length&&same(a,base))return b
 if(obj(a)&&obj(b)){
  const out=Object.create(null)
  for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
   const v=combine(base?.[k],a[k],b[k],conflicts,path.concat(k),take)
   if(v!==undefined)out[k]=v
  }
  return out
 }
 if(['last','lastPage','currentDeep','largePrint','branch','started','lastPos'].includes(path[1]))return a??b
 conflicts.push({path:path.join(' › '),here:a,other:b})
 return take?b:a
}
function vault(id,value){
 return new Promise((ok,no)=>{
  const r=indexedDB.open('curio.safety',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('snapshots')
  r.onerror=()=>no(Error('Allow site storage to protect local changes.'))
  r.onsuccess=()=>{
   const db=r.result,t=db.transaction('snapshots',value===undefined?'readonly':'readwrite'),b=t.objectStore('snapshots')
   const a=value===undefined?b.get(id):b.put(value,id)
   t.oncomplete=()=>{db.close();ok(a.result)}
   t.onabort=()=>{db.close();no(Error('Backup storage unavailable.'))}
  }
 })
}
function apply(data,chat=true){
 check(data)
 const before=stored(chat)
 function fill(d){
  for(const k of Object.keys(stored(chat)))if(!Object.hasOwn(d,k))localStorage.removeItem(k)
  for(const [k,v] of Object.entries(d))if(chat||!k.startsWith('ca.prof.'))localStorage[k]=JSON.stringify(v)
 }
 try{fill(data)}catch(e){fill(before);throw Error('Browser storage is full. Nothing was imported.')}
}
async function api(name,v){
 const res=await window.curioFetch('./_curio/'+name,v?{method:'POST',body:JSON.stringify(v),headers:{'Content-Type':'application/json'}}:{})
 const out=await res.json()
 if(!res.ok)throw Error(out.error||'Connection failed.')
 return out
}
function exportFile(data,name='Curio-backup'){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 download(name+'-'+new Date().toISOString().slice(0,10)+'.json',url)
 setTimeout(()=>URL.revokeObjectURL(url),120000)
}
function say(m){const a=$('caMsg');if(a)a.textContent=m}
function summary(data){
 const d=data.curio
 const total=(n,title)=>n+' '+title+(n===1?'':'s')
 return [total(Object.values(d.done).filter(Boolean).length,'completed lesson'),total(Object.values(d.notes).filter(Boolean).length,'lesson note'),total(Object.keys(data).filter(k=>k.startsWith('ca.learn.card.')).length,'flashcard')].join(', ')
}
async function reconcile(incoming,isSync){
 const chat=!isSync&&Object.keys(incoming).some(k=>k.startsWith('ca.prof.'))
 const old=stored(chat),stampBefore=JSON.stringify(old)
 const base=isSync?.revision&&incoming.curio?(await vault('baseline'))||{}:{}
 const other=Object.keys(incoming).length?check(incoming):{}
 migratePosition(other)
 const conflicts=[]
 let merged=check(combine(base,old,other,conflicts))
 const review=$('caReview')
 if(!review||$('caAccept')?.disabled)return
 review.innerHTML='<h3>'+(isSync?'Review sync':'Review import')+'</h3><p>Here · '+summary(old)+'</p><p>Incoming · '+(other.curio?summary(other):'First sync to PC')+'</p><p>'+conflicts.length+' conflicting values. Both versions of conflicts are saved in the recovery file.</p>'
 if(conflicts.length){
  review.innerHTML+='<details><summary>Compare differences</summary>'+conflicts.map(r=>'<p>'+clean(r.path)+'</p><pre>'+clean(JSON.stringify(r,null,2))+'</pre>').join('')+'</details><label><input type=checkbox id=prefer> Prefer incoming values for conflicts</label>'
 }
 if(!isSync)review.innerHTML+='<label><input type=checkbox id=caReplace> Replace this browser’s study records instead of merging</label>'
 review.innerHTML+='<div class=caTools><button class=on id=caAccept>'+(isSync?'Sync with PC':'Apply import')+'</button><button id=caCancel>Cancel</button></div>'
 $('caCancel').onclick=()=>{review.innerHTML='';say('No changes made.')}
 $('caAccept').onclick=async()=>{
  try{
   if(stampBefore!==JSON.stringify(stored(chat)))throw Error('Local work has changed. Please preview again.')
   const replace=$('caReplace')?.checked
   if(replace&&!confirm('Replace study records with this file? A recovery copy will be saved locally.'))return
   if(replace)merged=other
   else if($('prefer')?.checked)merged=check(combine(base,old,other,[],[],true))
   $('caAccept').disabled=true
   await vault('safety',{format:'curio-v1',values:stored(chat),conflicts,at:Date.now()})
   if(conflicts.length)exportFile({conflicts},'Curio-differences')
   if(isSync){
    await api('sync',{revision:isSync.revision,values:merged})
   }
   if(stampBefore!==JSON.stringify(stored(chat)))throw Error('New edits detected. Sync again to include them.')
   apply(merged,chat)
   await vault('baseline',isSync?merged:{})
   if(isSync)localStorage[stamp]=new Date().toLocaleString()
   sessionStorage.campusNotice=isSync?'Synced. Your PC copy is up to date.':'Import completed.'
   location.reload()
  }catch(e){say(e.message);if($('caAccept'))$('caAccept').disabled=false}
 }
 review.scrollIntoView({block:'center'})
}
let promptInstall
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptInstall=e;if($('caInstall'))$('caInstall').hidden=false})
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-cact]'),m=$('caMenu')
 if(m&&(!m.contains(e.target)||e.target.closest('button,a')))m.open=false
 if(el){
  const cmd=el.dataset.cact
  if(cmd==='ask')CurioProf.open()
  if(cmd==='books')CurioProf.library()
  if(cmd==='print')window.print()
  if(cmd==='listen')listen(el)
  if(cmd==='savepage')bookmark()
 }
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('caMenu').open=false})
let currentVoice=0
function stopVoice(){
 currentVoice++
 if(window.speechSynthesis)speechSynthesis.cancel()
 for(const el of document.querySelectorAll('[data-cact="listen"]'))el.textContent='Listen'
}
function listen(el){
 const stop=el.dataset.play==='yes'
 stopVoice();el.dataset.play=''
 if(stop)return
 if(!window.speechSynthesis)return alert('Speech synthesis is unavailable in this browser.')
 const voices=speechSynthesis.getVoices().filter(v=>v.localService&&/^en/i.test(v.lang))
 if(!voices.length)return alert('No local English voice is ready. Try again after your system loads its voices or install an English voice.')
 const passages=Array.from(document.querySelectorAll('#app h1,#app h2,#app h3,#app p')).filter(n=>n.offsetHeight>0).flatMap(n=>n.innerText.match(/[^.!?]+[.!?]*/g)||[])
 const run=currentVoice
 el.dataset.play='yes';el.textContent='Stop audio'
 function read(){
  if(currentVoice!==run)return
  if(!passages.length){el.textContent='Listen';el.dataset.play='';return}
  const u=new SpeechSynthesisUtterance(passages.shift())
  u.voice=voices[0];u.rate=.98;u.onend=read;u.onerror=()=>{el.textContent='Listen';el.dataset.play=''}
  speechSynthesis.speak(u)
 }
 read()
}
const latestKey='ca.study.lastPos',courseKey=i=>'ca.study.resume.'+i
function address(hash){
 const m=typeof hash==='string'&&hash.match(/^#(reading|lesson|chapter)\/(\d+)\/(\d+)(?:\/(\d+|practice|case|figure))?$/)
 if(!m)return null
 const c=courses[m[2]],item=m[1]==='chapter'?c?.projects[m[3]]:c?.lessons[m[3]]
 return item?{i:+m[2],page:m[1]}:null
}
function migratePosition(data){
 const v=data[latestKey],m=address(v?.hash)
 if(!m)return
 const k=courseKey(m.i),prev=data[k]
 if(!prev||address(prev.hash)?.i!==m.i||v.at>prev.at)data[k]=v
}
try{
 const original=json(localStorage[latestKey],null),m=address(original?.hash)
 if(m){
  const k=courseKey(m.i),data={[latestKey]:original,[k]:json(localStorage[k],null)}
  migratePosition(data)
  if(data[k]===original)localStorage[k]=JSON.stringify(original)
 }
}catch{}
function resumeAt(i){
 const v=json(localStorage[courseKey(i)],null)
 return address(v?.hash)?.i===+i?v:null
}
let last='',posTimer
const inset=()=>$('cfBar')?.offsetHeight||0
function anchors(){
 return Array.from(document.querySelectorAll('#app article :is(p,h2,h3,figure,pre,blockquote,textarea,canvas,iframe)')).filter(b=>!b.closest('.caAdded,dialog'))
}
function bookmark(hash=location.hash){
 const where=address(hash)
 if(!where||!document.querySelector('#app article.reader'))return
 const value={at:Date.now(),hash,position:Math.max(0,Math.round(scrollY)),name:document.querySelector('#app h1')?.textContent||'Lesson'}
 const blocks=anchors(),top=inset(),n=blocks.findIndex(el=>el.offsetHeight&&el.getBoundingClientRect().bottom>top+8)
 if(n>=0){
  const el=blocks[n],r=el.getBoundingClientRect()
  value.anchor=n
  value.fraction=(r.top-top)/Math.max(r.height,1)
  if(r.top>top)value.gap=r.top-top
  const section=el.closest('section[id]')?.id
  const heading=blocks.slice(0,n+1).reverse().find(b=>b.offsetHeight&&b.matches('h2,h3'))
  const stage=where.page==='lesson'?({part0:'Learn',part1:'Worked example',part2:'Check your understanding',part3:'Practice',part4:'Sources',part5:'Figure',part6:'Case study'})[section]:null
  if(value.position>50)value.section=stage||heading?.textContent?.trim().slice(0,80)||''
 }
 try{
  const raw=JSON.stringify(value)
  localStorage[courseKey(where.i)]=raw
  localStorage[latestKey]=raw
 }catch{}
}
function restorePosition(pos){
 let y=Number(pos.position)||0
 if(y>0){
  const el=Number.isInteger(pos.anchor)?anchors()[pos.anchor]:
    Number.isInteger(pos.block)&&Array.from(document.querySelectorAll('#app article :is(p,h2,h3,figure,pre,blockquote)')).filter(b=>b.offsetHeight&&!b.closest('details:not([open]),.caAdded,dialog'))[pos.block]
  if(el?.offsetHeight&&Number.isFinite(pos.fraction)){
   const r=el.getBoundingClientRect()
   y=scrollY+r.top-inset()-(Number.isFinite(pos.gap)?pos.gap:r.height*pos.fraction)
  }
 }
 scrollTo(0,Math.max(0,y))
}
function flushPosition(){
 clearTimeout(posTimer)
 bookmark(last)
}
// Capture the outgoing page before the router replaces its article and scrolls to the top.
window.addEventListener('hashchange',flushPosition,true)
window.addEventListener('pagehide',flushPosition)
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushPosition()})
window.addEventListener('scroll',()=>{
 if(!address(last)||last!==location.hash)return
 clearTimeout(posTimer)
 posTimer=setTimeout(flushPosition,240)
},{passive:true})
document.addEventListener('click',e=>{
 const a=e.target.closest('a[data-resume]')
 if(a&&address(a.hash)&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)sessionStorage.resume=a.hash
},true)
function route(page,i,j){
 stopVoice()
 if(location.hash!==last)$('caMenu').open=false
 last=location.hash
 const box=$('app')
 const row=box.querySelector('.storyHead')
 if(['course','reading','lesson','chapter','project'].includes(page)&&courses[i]){
  const line=document.createElement('details')
  line.className='caAdded'
  line.innerHTML='<summary>Study tools · '+(page==='lesson'||page==='reading'?'Notes, quiz &amp; audio':'Skills &amp; practice')+'</summary>'+
  (['lesson','reading'].includes(page)?CurioLearn.lesson(i,j):'')+
  '<div class=caTools><a href="#hub/skills/'+i+'">Skill tree</a><a href="#hub/portfolio/'+i+'">Portfolio</a>'+CurioLabs.link(i)+'<button data-cact="listen">Listen</button><button data-cact="print">Print / PDF</button></div>'
  if(row)row.after(line);else box.querySelector('h1')?.after(line)
 }
 if(address(last)){
  const pos=sessionStorage.resume===last?resumeAt(i):null
  sessionStorage.removeItem('resume')
  if(pos?.hash===last){
   requestAnimationFrame(()=>{
    if(location.hash!==pos.hash)return
    restorePosition(pos)
    bookmark()
   })
  }else bookmark()
 }
 if(!page||page==='home')window.CurioHome?.lead(box)
}
const desk=[
['hub/today','Today','One next lesson and due practice'],['hub/skills','Skill tree','See the evidence behind your progress'],['hub/reviewcards','Flashcards','Recall and spaced review'],['hub/test','Assessment','Placement, practice and review'],['hub/journal','Notebook','Quotes, lesson notes and bookmarks'],['hub/portfolio','Portfolio','Drafts, reviews and project work'],['labs','Interactive labs','Run experiments and save observations'],['majors','Degree paths','Study sequences and interdisciplinary capstones'],['electives','Electives','Specialist reading and independent work'],['plans','Programs','Access the existing eight-stage programs'],['tools','Practice tools','Open the original tool shelf'],['settings','Offline & sync','Back up, transfer, pair and install']]
function display(){
 document.body.classList.toggle('caDay',localStorage.curioDay==='yes')
}
display()
function show(page){
 if(page==='desk'){
  $('app').innerHTML='<div class=caSheet><div class=tag>Curio Academy</div><h1>Study desk</h1><div class=caTools><button class=on data-cact=ask>Ask Professor</button><button data-cact=books>Open my library</button></div><div class=caGrid>'+desk.map(([r,t,d])=>'<a href="#'+r+'"><b>'+t+'</b><small>'+d+'</small></a>').join('')+'</div></div>';return
 }
 $('app').innerHTML=`<article class=caSheet><div class=tag>${pc?'Windows · Local server':phone?'Companion · Private connection':'Private web edition'}</div><h1>Settings &amp; sync</h1>
 <section class=panel><h2>Study records</h2><p>${summary(stored())} in this browser. Transfer between the website and Windows with a progress file. Only import your own exports. Keep these private.</p>
 <label><input id=caChat type=checkbox> Include professor conversations and preferences in the export</label>
 <div class=caTools><button class=on id=caExport>Export progress</button><button id=caImport>Import file</button><button id=caRecover>Last recovery copy</button></div><input type=file accept=".json" hidden id=caFile>
 <small>Includes course work, labs, journal, cards and study records. Original documents and device access keys stay on this device. Imports and sync make a local recovery copy before changing records.</small></section>
 ${window.isCurioDesktop?`<section class=panel><h2>Pair &amp; sync</h2>${phone?`<label>One-time desktop code <input id=caCode inputmode=numeric autocomplete=off maxlength=8></label><div class=caTools><button id=caPair>Pair phone</button><button id=caForget>Forget connection</button></div>`:`<p>For a phone, choose File → Restart with phone companion and use the private HTTPS address in the setup guide.</p><div class=caTools><button id=caNew>New pairing code</button><button id=caDrop>Revoke all devices</button></div>`}
 <p id=caState></p><p>Sync on each device to exchange progress with the PC. Chat and documents are excluded. The PC keeps the five previous sync snapshots locally.</p><button id=caSync>Preview sync</button> <small>Last sync · ${clean(localStorage[stamp]||'Never')}</small><p id=caPending></p></section>`:
 '<section class=panel><h2>Local professor</h2><p>This site works independently. For local Gemma tutoring, open the Windows edition or pair through its private companion address. You can still search imported readings and copy questions here.</p><button data-cact=books>My library</button></section>'}
 <div id=caReview></div>
 <section class=panel><h2>Study reminders</h2><p>Choose when to study. Import the downloaded event into your calendar to schedule four weekly sessions in local time. Curio does not access your calendar.</p>
 <div class=caTools><label>First day <input type=date id=caDate required></label><label>Time <input type=time id=caTime value=18:00 required></label><button id=caCalendar>Save calendar file</button></div></section><section class=panel><h2>Install &amp; study offline</h2><p>In Chrome on Android, use the browser menu and choose Add to Home screen or Install app. Desktop browsers may also offer an install icon.</p><p>Save the whole academy for offline reading, including the diagrams and tools. Allow about 45 MB. External sites and live desktop answers still require a connection. Only save private content on your own device.</p><div class=caTools>
 <button hidden id=caInstall>Install Curio</button><button id=caOffline>Save for offline use</button><button id=caErase>Remove offline course files</button></div><small id=caCache>Checking offline availability…</small></section>
 <section class=panel><h2>Reading preferences</h2><label><input type=checkbox id=caDay> Light paper for full lesson readings</label><label><input type=checkbox id=caLarge> Larger text in full readings</label><p>Use Study tools inside a lesson to listen with an installed English voice or print a PDF.</p></section><div id=caMsg role=status></div></article>`
 const on=(id,fn)=>{if($(id))$(id).onclick=async e=>{try{say('');await fn(e)}catch(err){say(err.message)}}}
 $('caDay').checked=localStorage.curioDay==='yes';$('caLarge').checked=!!s.largePrint
 on('caDay',()=>{localStorage.curioDay=$('caDay').checked?'yes':'no';display()})
 on('caLarge',()=>{s.largePrint=$('caLarge').checked;save()})
 const day=new Date();day.setDate(day.getDate()+1)
 $('caDate').value=[day.getFullYear(),day.getMonth()+1,day.getDate()].map(v=>String(v).padStart(2,'0')).join('-')
 on('caCalendar',()=>{
  const day=$('caDate').value,time=$('caTime').value
  if(!day||!time)throw Error('Choose a start date and time.')
  const start=day.replaceAll('-','')+'T'+time.slice(0,5).replace(':','')+'00'
  const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Curio Academy//Study sessions//EN','BEGIN:VEVENT','UID:'+start+'-study@curio.local','DTSTAMP:'+stamp,'DTSTART:'+start,'DURATION:PT25M','RRULE:FREQ=WEEKLY;COUNT=4','SUMMARY:Curio Academy study time','DESCRIPTION:Open Today and review one skill or continue your reading.','BEGIN:VALARM','TRIGGER:-PT5M','ACTION:DISPLAY','DESCRIPTION:Curio Academy study time','END:VALARM','END:VEVENT','END:VCALENDAR','']
  const url=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}))
  download('Curio-study.ics',url)
  setTimeout(()=>URL.revokeObjectURL(url),120000)
  say('Calendar file prepared. Open it in your calendar to confirm the reminders.')
 })
 on('caExport',()=>exportFile({format:'curio-v1',at:Date.now(),values:stored($('caChat').checked)}))
 on('caRecover',async()=>{const f=await vault('safety');if(!f)throw Error('No previous import or sync on this device.');exportFile(f,'Curio-recovery')})
 on('caImport',()=>$('caFile').click())
 $('caFile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return
  try{if(f.size>18*1024*1024)throw Error('Backup is too large.');const d=JSON.parse(await f.text());await reconcile(check(d.values||d),false)}catch(err){say(err.message)}
  e.target.value=''
 }
 on('caSync',async()=>{say('Connecting to your PC…');const o=await api('sync');say('Review the changes below.');await reconcile(o.values,o)})
 on('caNew',async()=>{const x=await api('code',{});say('Pairing code · '+x.code+' · Valid for five minutes')})
 on('caPair',async()=>{const x=await api('pair',{code:$('caCode').value.trim()});localStorage[key]=x.token;window.curioLocal=true;$('caCode').value='';say('Paired. You can now ask your professor.');state()})
 on('caForget',()=>{localStorage.removeItem(key);window.curioLocal=false;state()})
 on('caDrop',async()=>{await api('revoke',{});say('All devices disconnected.');state()})
 async function state(){
  if(!$('caState'))return
  try{const t=await api('status');if(!$('caState'))return;$('caState').textContent=t.remote?'Paired · PC reachable':t.share?'Paired devices · '+t.count:'Local only · Companion disabled';if($('caNew'))$('caNew').disabled=!t.share}
  catch(e){if($('caState'))$('caState').textContent=e.message}
 }
 state()
 if($('caPending'))vault('baseline').then(copy=>{
  if(!$('caPending'))return
  const data=stored(false),keys=new Set([...Object.keys(data),...Object.keys(copy||{})])
  const dirty=[...keys].filter(k=>!same(data[k],copy?.[k]))
  $('caPending').textContent=!copy?'No sync baseline on this device.':dirty.length?'Local changes awaiting sync. Preview to compare with the PC.':'No new local edits since the last sync.'
 }).catch(()=>{})
 $('caInstall').hidden=!promptInstall
 on('caInstall',async()=>{if(promptInstall)await promptInstall.prompt();promptInstall=null;$('caInstall').hidden=true})
 on('caOffline',()=>cacheApp(true))
 on('caErase',async()=>{if(confirm('Remove downloaded course files? Your study records will stay on this device.'))await cacheApp(false)})
 checkCache()
 say(sessionStorage.campusNotice||'');delete sessionStorage.campusNotice
}
async function checkCache(){
 let state='Available online. Offline copy not saved.'
 try{
  const ready=await caches.match(new URL('./offline.release',location.href).href,{cacheName:'curio-ready'})
  if(ready){
   state='Saved for offline use.'
   const raw=await ready.text()
   const name=raw.startsWith('{')?JSON.parse(raw).version:raw
   if(window.curioRelease&&name!=='curio-files-'+window.curioRelease)state='A newer version is open. Save again to update the offline copy.'
  }
 }catch{state='Offline storage unavailable here.'}
 if($('caCache'))$('caCache').textContent=state
}
async function cacheApp(enable){
 if(!navigator.serviceWorker||!('caches' in window))throw Error('Offline installation requires a secure browser context.')
 if(!enable){
  for(const name of await caches.keys())if(name.startsWith('curio-'))await caches.delete(name)
  say('Course files removed.');return checkCache()
 }
 say('Downloading course files. Keep this screen open…')
 const r=await navigator.serviceWorker.register('./sw.js')
 await r.update()
 const worker=(await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('This browser or host does not allow offline installation.')),18000))])).active
 const channel=new MessageChannel()
 channel.port1.onmessage=e=>{
  say(e.data)
  if(!e.data.startsWith('Checking offline files')){
   if($('caOffline'))$('caOffline').disabled=false
   if($('caErase'))$('caErase').disabled=false
   channel.port1.close();checkCache()
  }
 }
 if($('caOffline'))$('caOffline').disabled=true
 if($('caErase'))$('caErase').disabled=true
 worker.postMessage('save',[channel.port2])
}
if(navigator.serviceWorker)navigator.serviceWorker.register('./sw.js').catch(()=>{})
window.CurioDesk={route,show,resumeAt,async snapshot(){await vault('beforeUpdate',{format:'curio-v1',at:Date.now(),values:stored(true)})},async recovery(){const copy=await vault('beforeUpdate');if(!copy)throw Error('No pre-update copy in this browser yet.');exportFile(copy,'Curio-before-update')}}
})()
