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
const valid=k=>k==='curio'||k!=='ca.study.reset103'&&/^ca\.(learn|lab|prof|study)\.[\w.-]+$/.test(k)
const json=(s,f)=>{try{return JSON.parse(s)}catch{return f}}
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)
const readStudy103=(chat=true)=>Object.fromEntries(Object.keys(localStorage).filter(k=>valid(k)&&(chat||!k.startsWith('ca.prof.'))).map(k=>[k,json(localStorage[k],localStorage[k])]))
const stored=(chat=true)=>chat?readStudy103(true):publicStudy103(readStudy103(false))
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
  const r=indexedDB.open(window.profile103.db('curio.safety'),1)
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
 const before=readStudy103(chat)
 if(!chat)data=restoreMentors103(structuredClone(data),before)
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
// Each explicit reset has one random ID. The PC stores only reset scopes and IDs.
// Apply a scope once to the side which has not seen it, before the three-way merge.
// The other side may already have new work in that scope. Clocks need not agree.
const stateKey103='curio.sync103',logKey103='ca.study.reset103'
const canSync103=()=>!!window.isCurioDesktop&&window.profile103?.id==='main'
const categories103={progress:'progress',exams:'exams',notes:'notes',cards:'cards',projects:'projects',custom:'custom work',stats:'statistics',settings:'study preferences'}
// Some legacy records nest local professor output inside otherwise shared records.
// Split it out for upload and put the original private fields back on local apply.
function privateFields103(data,move){
 const a=data.curio?.academy9
 const each=(rows,f)=>{if(obj(rows))for(const [k,v] of Object.entries(rows))if(obj(v))f(v,k)}
 each(data.curio?.classroom8?.units,(r,k)=>{if(obj(r.journal))move(r.journal,['ask'],['classroom8','units',k,'journal'],true)})
 if(!obj(a))return
 const advice=(rows,path)=>{if(Array.isArray(rows))rows.forEach((r,i)=>{if(obj(r))move(r,['advice'],[...path,i],false)})}
 each(a.ten?.notes,(r,k)=>move(r,['mentor'],['ten','notes',k],true))
 each(a.learn,(r,k)=>{
  move(r,['advice','confusion','focus','readings91','tMode','tTopic'],['learn',k],true)
  advice(r.results,['learn',k,'results'])
 })
 each(a.projects,(r,k)=>move(r,['advice'],['projects',k],false))
 each(a.workshop91,(r,k)=>advice(r.history,['workshop91',k,'history']))
 each(a.papers,(book,k)=>each(book,(page,n)=>advice(page.past,['papers',k,n,'past'])))
}
function publicStudy103(d){
 delete d[logKey103]
 delete d[stateKey103]
 for(const k of Object.keys(d))if(k.startsWith('ca.prof.'))delete d[k]
 privateFields103(d,(r,fields)=>{for(const name of fields)delete r[name]})
 return d
}
function restoreMentors103(d,source){
 privateFields103(source,(r,fields,path,keep)=>{
  if(!fields.some(k=>Object.hasOwn(r,k)))return
  if(!keep&&!d.curio.academy9)return
  let dst=d.curio.academy9
  if(path[0]==='classroom8'){
   path=path.slice(1)
   dst=d.curio.classroom8??={units:{},plans:{},program:{}}
  }else dst=d.curio.academy9??={learn:{},terms:{},papers:{},projects:{}}
  for(const k of path){
   if(!Object.hasOwn(dst,k)){
    if(!keep)return
    dst[k]=k==='ten'?{notes:{},portfolio:{},paths:{}}:{}
   }
   dst=dst[k]
   if(!dst||typeof dst!=='object')return
  }
  // Never put feedback on a different attempt or recreate a cleared exam.
  if(!keep&&r.at!==dst.at)return
  for(const k of fields)if(Object.hasOwn(r,k))dst[k]=r[k]
 })
 return d
}
function requireSync103(ok){
 if(!ok)throw Error('Cannot verify reset history. No changes made. Check that both devices have the latest version.')
}
const isID103=id=>typeof id==='string'&&/^[0-9a-f]{32}$/.test(id)
function scope103(s){
 requireSync103(obj(s)&&typeof s.all==='boolean'&&Array.isArray(s.cats)&&s.cats.length&&s.cats.every(c=>typeof c==='string'&&Object.hasOwn(categories103,c))&&
  Array.isArray(s.courses)&&s.courses.every(i=>Number.isInteger(i)&&i>=0&&i<168)&&
  Array.isArray(s.lessons)&&s.lessons.every(k=>typeof k==='string'&&/^(?:[ln]\d{1,3}-\d{1,3}|s\d{1,3})$/.test(k))&&(s.all||s.courses.length||s.lessons.length))
 if(s.factory)requireSync103(s.factory===true&&s.all&&Object.keys(categories103).every(k=>s.cats.includes(k)))
 return {all:s.all,courses:s.courses,lessons:s.lessons,cats:s.cats,...(s.factory===true?{factory:true}:{})}
}
function events103(xs){
 requireSync103(Array.isArray(xs))
 const ids=new Set()
 return xs.map(e=>{
  requireSync103(isID103(e?.id)&&!ids.has(e.id))
  ids.add(e.id)
  return {id:e.id,...scope103(e)}
 })
}
function localSync103(raw){
 if(raw==null)return {seen:[],pending:[],local:[]}
 const m=json(raw,null)
 requireSync103(obj(m)&&Array.isArray(m.seen)&&m.seen.every(isID103)&&Array.isArray(m.local))
 return {seen:m.seen,pending:events103(m.pending),local:m.local.map(scope103),fresh:m.fresh===true}
}
function changeSync103(before,spec,after){
 const out={...after}
 delete out[logKey103]
 delete out[stateKey103]
 if(!canSync103()||spec?.factory&&!spec.sync)return out
 let meta=localSync103(before[stateKey103])
 if(!spec){
  // Restoring a snapshot may remove a pending action, never schedule or replay one.
  const past=localSync103(after[stateKey103])
  meta={fresh:true,local:past.local,seen:meta.seen.filter(id=>past.seen.includes(id)),
   pending:meta.pending.filter(e=>past.pending.some(p=>same(p,e)))}
 }else{
  if(spec.factory){
   meta={seen:[],pending:[],local:[],fresh:true}
   spec={factory:true,sync:true,all:true,courses:[],lessons:[],cats:Object.keys(categories103)}
  }
  const cats=spec.cats.filter(c=>Object.hasOwn(categories103,c))
  if(cats.length){
   const scope=scope103({all:false,courses:[],lessons:[],...spec,cats})
   if(spec.sync??!spec.factory)meta.pending.push({id:crypto.randomUUID().replaceAll('-',''),...scope})
   else meta.local.push(scope)
  }
 }
 out[stateKey103]=JSON.stringify(meta)
 return out
}
window.sync103=Object.freeze({change:changeSync103})
function plan103(meta,remote,old,other,base){
 const log=events103(remote),known=new Set(meta.seen),pending=new Map(meta.pending.map(e=>[e.id,e]))
 for(const e of log)if(pending.has(e.id))requireSync103(same(pending.get(e.id),e))
 const present=new Set(log.map(e=>e.id))
 const pull=log.filter(e=>!known.has(e.id)&&!pending.has(e.id)),push=meta.pending.filter(e=>!present.has(e.id))
 const blank=()=>({curio:{done:{},notes:{},code:{},started:{},portfolio:{}}})
 const sanitize=(d,list)=>d.curio?list.reduce((r,e)=>e.factory?blank():window.reset103(r,e),d):d
 const events=[...log,...push]
 return {pull,push,events,here:sanitize(old,pull),there:sanitize(other,push),
  base:meta.fresh?{}:sanitize(base,[...meta.local,...pull,...meta.pending]),
  next:{seen:events.map(e=>e.id),pending:[],local:[]}}
}
function describe103(e){
 if(e.factory)return 'All shared study records and study preferences'
 const cat=window.resetCatalog103?.prepare?.()
 const courses=e.courses.map(i=>cat?.rows.find(r=>r[1]===i)?.[4]||'Course '+i)
 const chapters=e.lessons.map(k=>cat?.byKey[k]?cat.byKey[k][3]+' ('+k+')':k)
 const target=e.all?'All courses':[...courses,...chapters].join(' · ')
 return target+' — '+e.cats.map(c=>categories103[c]).join(', ')
}
function preview103(p,meta){
 if(!p)return meta.pending.length?'<p><strong>Applying this import cancels the resets waiting to sync.</strong> The file contains study records only. Its reset history will be ignored.</p>':''
 const impact=(list,title)=>list.length?'<h3>'+title+'</h3><ul>'+list.map(e=>'<li>'+clean(describe103(e))+'</li>').join('')+'</ul>':''
 return (meta.local.length?'<p>You chose a local reset. Matching PC records may return when you sync.</p>':'')+
  impact(p.push,'Reset on the PC and other devices when they sync')+
  impact(p.pull,'Reset on this device before merging')+
  (p.push.length||p.pull.length?'<p><strong>Matching records on the affected side will be cleared, including unsynced edits.</strong> Export a copy first if you need them. Cancel to leave both copies unchanged.</p>':'')
}
async function reconcile(incoming,isSync){
 if(!obj(incoming))throw Error('Select a Curio progress export.')
 if(isSync&&!canSync103())throw Error('Switch to the primary profile to sync.')
 const remote=Object.hasOwn(incoming,logKey103)?incoming[logKey103]:[]
 delete incoming[logKey103]
 delete incoming[stateKey103]
 const chat=!isSync&&!same(incoming,publicStudy103(structuredClone(incoming)))
 const rawMeta=localStorage.getItem(stateKey103),meta=localSync103(canSync103()?rawMeta:null)
 const current=()=>JSON.stringify([window.profile103?.id,localStorage.getItem(stateKey103),localStorage.getItem(stamp),cur(),readStudy103(true)])
 const stampBefore=current()
 const original=check(stored(chat))
 const input=isSync&&!Object.keys(incoming).length&&!isSync.revision?{}:check(incoming)
 if(isSync)publicStudy103(input)
 migratePosition(input)
 const baseline=isSync?.revision&&input.curio&&!meta.fresh?publicStudy103((await vault('baseline'))||{}):{}
 const plan=isSync?plan103(meta,remote,original,input,baseline):null
 const {here:old,there:other,base}=plan||{here:original,there:input,base:{}}
 const conflicts=[]
 let merged=check(combine(base,old,other,conflicts))
 const review=$('caReview')
 if(!review||$('caAccept')?.disabled)return
 review.innerHTML='<h3>'+(isSync?'Review sync':'Review import')+'</h3><p>Here · '+summary(original)+'</p><p>Incoming · '+(input.curio?summary(input):'First sync to PC')+'</p>'+preview103(plan,meta)+'<p>'+conflicts.length+' conflicting values. Both versions of conflicts are saved in the recovery file.</p>'
 if(conflicts.length){
  review.innerHTML+='<details><summary>Compare differences</summary>'+conflicts.map(r=>'<p>'+clean(r.path)+'</p><pre>'+clean(JSON.stringify(r,null,2))+'</pre>').join('')+'</details><label><input type=checkbox id=prefer> Prefer incoming values for conflicts</label>'
 }
 if(!isSync)review.innerHTML+='<label><input type=checkbox id=caReplace> Replace this browser’s study records instead of merging</label>'
 review.innerHTML+='<div class=caTools><button class=on id=caAccept>'+(isSync?'Sync with PC':'Apply import')+'</button><button id=caCancel>Cancel</button></div>'
 const accept=$('caAccept'),cancel=$('caCancel')
 const ensure=()=>{window.profile103.currentOnly();if(!accept.isConnected||current()!==stampBefore||isSync&&!canSync103())throw Error('Local work or connection changed. Preview again before continuing.')}
 cancel.onclick=()=>{review.innerHTML='';say('No changes made.')}
 accept.onclick=async()=>{
  try{
   ensure()
   const replace=$('caReplace')?.checked
   if(replace&&!confirm('Replace study records with this file? A recovery copy will be saved locally.'))return
   if(plan&&(plan.pull.length||plan.push.length)&&!confirm('Apply the listed resets and sync now? Matching records, including unsynced edits, will be cleared '+[plan.pull.length?'on this device':'',plan.push.length?'on the PC and on other devices when they sync':''].filter(Boolean).join(' and ')+'.'))return
   merged=replace?other:check(combine(base,old,other,[],[],!!$('prefer')?.checked))
   if(replace&&chat&&!Object.keys(other).some(k=>k.startsWith('ca.prof.'))){
    merged={...other,...Object.fromEntries(Object.entries(original).filter(([k])=>k.startsWith('ca.prof.')))}
   }
   accept.disabled=cancel.disabled=true
   const commit=async lock=>{
    if(!lock)throw Error('Another change is in progress. Preview again when it finishes.')
    ensure()
    await vault('safety',{format:'curio-v1',values:original,conflicts,at:Date.now()})
    if(conflicts.length)exportFile({conflicts},'Curio-differences')
    ensure()
    if(isSync){
     const values={...merged}
     if(plan.events.length)values[logKey103]=plan.events
     await api('sync',{revision:isSync.revision,values})
     ensure()
    }
    if(canSync103()){
     const next=plan?.next||{seen:meta.seen,local:[],pending:[],fresh:true}
     localStorage.setItem(stateKey103,JSON.stringify(next))
    }
    try{apply(merged,chat)}catch(err){
     if(canSync103())rawMeta===null?localStorage.removeItem(stateKey103):localStorage.setItem(stateKey103,rawMeta)
     throw err
    }
    let notice=isSync?'Synced. Your PC copy is up to date.':'Import completed.'
    const profile=window.profile103
    try{
     if(isSync)localStorage[stamp]=new Date().toLocaleString()
     profile.native.setItem(profile.epoch,profile.token())
     await vault('baseline',isSync?merged:{})
    }catch{notice+=' Could not update the local sync history. Close other tabs and export your work before syncing again.'}
    try{sessionStorage.campusNotice=notice}finally{location.reload()}
   }
   if(navigator.locks)await navigator.locks.request('curio103:write',{ifAvailable:true},commit)
   else await commit(true)
  }catch(e){say(e.message);accept.disabled=cancel.disabled=false}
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
function stopVoice(){window.CurioVoice?.stop()}
function listen(el){
 const passages=Array.from(document.querySelectorAll('#app h1,#app h2,#app h3,#app p')).filter(n=>n.offsetHeight>0&&!n.closest('.caAdded,dialog,[hidden]')).map(n=>n.innerText)
 CurioVoice.play(passages,el)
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
  '<div class=caTools><a href="#hub/skills/'+i+'">Skill tree</a><a href="#hub/portfolio/'+i+'">Portfolio</a>'+CurioLabs.link(i)+'<button data-cact="listen">Listen</button><button type=button data-voice8>Reading voice</button><button data-cact="print">Print / PDF</button></div>'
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
 <section class="panel dmEntry"><div><small>Active profile · ${clean(window.profile103.current.people.find(p=>p.id===window.profile103.id).name)}</small><h2>Data &amp; progress</h2><p>Switch profiles, back up your work or preview a reset.</p></div><a href="#data103">Manage data →</a></section>
 <section class=panel><h2>Study records</h2><p>${summary(stored())} in this browser. Transfer between the website and Windows with a progress file. Only import your own exports. Keep these private.</p>
 <label><input id=caChat type=checkbox> Include professor conversations and preferences in the export</label>
 <div class=caTools><button class=on id=caExport>Export progress</button><button id=caImport>Import file</button><button id=caRecover>Last recovery copy</button></div><input type=file accept=".json" hidden id=caFile>
 <small>Includes course work, labs, journal, cards and study records. Original documents and device access keys stay on this device. Imports and sync make a local recovery copy before changing records.</small></section>
 ${window.isCurioDesktop?`<section class=panel><h2>Pair &amp; sync</h2>${phone?`<label>One-time desktop code <input id=caCode inputmode=numeric autocomplete=off maxlength=8></label><div class=caTools><button id=caPair>Pair phone</button><button id=caForget>Forget connection</button></div>`:`<p>For a phone, choose File → Restart with phone companion and use the private HTTPS address in the setup guide.</p><div class=caTools><button id=caNew>New pairing code</button><button id=caDrop>Revoke all devices</button></div>`}
 <p id=caState></p><p>Only the primary profile syncs. Preview and confirm on each device. Update all devices to 10.3 or later before syncing resets. Conversations and original documents stay local. The PC keeps the five previous sync snapshots locally.</p>${canSync103()?`<button id=caSync>Preview sync</button> <small>Last sync · ${clean(localStorage[stamp]||'Never')}</small><p id=caPending></p>`:'<p>This profile stays on this device. Use Study records above to export or import its work. Switch to the primary profile to sync.</p>'}</section>`:
 '<section class=panel><h2>Local professor</h2><p>This site works independently. For local Gemma tutoring, open the Windows edition or pair through its private companion address. You can still search imported readings and copy questions here.</p><button data-cact=books>My library</button></section>'}
 <div id=caReview></div>
 <section class=panel><h2>Study reminders</h2><p>Choose when to study. Import the downloaded event into your calendar to schedule four weekly sessions in local time. Curio does not access your calendar.</p>
 <div class=caTools><label>First day <input type=date id=caDate required></label><label>Time <input type=time id=caTime value=18:00 required></label><button id=caCalendar>Save calendar file</button></div></section><section class=panel><h2>Install &amp; study offline</h2><p>In Chrome on Android, use the browser menu and choose Add to Home screen or Install app. Desktop browsers may also offer an install icon.</p><p>Save the whole academy for offline reading, including the diagrams and tools. Allow about 45 MB. External sites and live desktop answers still require a connection. Only save private content on your own device.</p><div class=caTools>
 <button hidden id=caInstall>Install Curio</button><button id=caOffline>Save for offline use</button><button id=caErase>Remove offline course files</button></div><small id=caCache>Checking offline availability…</small></section>
 <section class=panel><h2>Reading preferences</h2><label><input type=checkbox id=caDay> Light paper for full lesson readings</label><label><input type=checkbox id=caLarge> Larger text in full readings</label><p>Use Study tools in a lesson to listen or print a PDF.</p><div class=caTools><button data-voice8>Reading voice</button></div></section><div id=caMsg role=status></div></article>`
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
  try{if(f.size>18*1024*1024)throw Error('Backup is too large.');const d=JSON.parse(await f.text());await reconcile(d.values||d,false)}catch(err){say(err.message)}
  e.target.value=''
 }
 on('caSync',async()=>{if(!canSync103())throw Error('Switch to the primary profile to sync.');say('Connecting to your PC…');const o=await api('sync');say('Review the changes below.');await reconcile(o.values,o)})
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
  const meta=localSync103(localStorage.getItem(stateKey103))
  $('caPending').textContent=meta.pending.length?'Resets waiting for confirmation · '+meta.pending.length:meta.local.length?'This device has local resets. A sync can bring back records from the PC.':!copy?'No sync baseline on this device.':dirty.length?'Local changes awaiting sync. Preview to compare with the PC.':'No new local edits since the last sync.'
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
 const r=await navigator.serviceWorker.register('./service9.js',{updateViaCache:'none'})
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
if(navigator.serviceWorker)navigator.serviceWorker.register('./service9.js',{updateViaCache:'none'}).catch(()=>{})
window.CurioDesk={route,show,resumeAt,async snapshot(){await vault('beforeUpdate',{format:'curio-v1',at:Date.now(),values:stored(true)})},async recovery(){const copy=await vault('beforeUpdate');if(!copy)throw Error('No pre-update copy in this browser yet.');exportFile(copy,'Curio-before-update')}}
})()

// Pure transform shared by reset previews, commits and sync. The input contains
// decoded storage values. No reader, renderer or learner-provided code is run.
;window.reset103=function reset103(data,spec){
 'use strict'
 spec=spec||{}
 const out=JSON.parse(JSON.stringify(data))
 const all=spec.all===true,cs=new Set(spec.courses||[]),ls=new Set(spec.lessons||[]),cats=new Set(spec.cats||[])
 if(!cats.size||!(all||cs.size||ls.size))return out
 const [progress,exams,notes,cards,projects,chats,custom,stats,settings]=
  ['progress','exams','notes','cards','projects','chats','custom','stats','settings'].map(x=>cats.has(x))
 const cat=window.resetCatalog103||{}
 const base=54,short=167
 const index=k=>(typeof k==='number'||typeof k==='string')&&/^(0|[1-9]\d*)$/.test(k)
 const course=i=>all||index(i)&&cs.has(+i)
 const code=(i,j)=>+i===short?'s'+j:(+i>=base?'n'+(+i-base):'l'+i)+'-'+j
 const pair=(i,j)=>course(i)||index(i)&&index(j)&&ls.has(code(i,j))
 function unit(k){
  if(all)return true
  if(typeof k!=='string')return false
  const m=/^([ln])(\d+)-(\d+)$/.exec(k)
  if(m)return ls.has(k)||course(+m[2]+(m[1]==='n'?base:0))
  return /^s\d+$/.test(k)&&(ls.has(k)||course(short))
 }
 const old=k=>all||/^\d+-\d+$/.test(k)&&unit('l'+k)
 const examKey=k=>course(k)||unit(k)
 const object=x=>x&&typeof x==='object'&&!Array.isArray(x)
 const entries=x=>object(x)?Object.entries(x):[]
 const empty=x=>object(x)&&!Object.keys(x).length
 const fields=(x,keys)=>{if(object(x))for(const key of keys.split(' '))delete x[key]}
 const drop=(x,test)=>{for(const [k,v] of entries(x))if(test(k,v))delete x[k]}
 const matching=(x,test,edit)=>{
  for(const [k,v] of entries(x))if(object(v)&&test(k,v)){
   const wasEmpty=empty(v)
   edit(v,k)
   if(!wasEmpty&&empty(v))delete x[k]
  }
 }
 const prune=(x,key,test)=>{if(Array.isArray(x?.[key]))x[key]=x[key].filter(v=>!test(v))}
 const where=v=>all||pair(v?.i,v?.j)
 function route(path){
  if(all)return true
  if(typeof path!=='string')return false
  const [page,i,j]=path.replace(/^#/,'').split('/')
  if(page==='elective80'||page==='short61')return pair(short,j)
  if(page==='electives')return pair(short,i)
  if(/^(?:lesson|reading|proof30|coach31|oral40|room60|practice60|lab60|research60|study60|pair61|class80|workshop80|paper80|review80|rules80|lesson90|sources90|study90|project90|map90|workshop91|investigate91|class10|transfer10|bench10|studio10|mentor10)$/.test(page))return pair(i,j)
  return /^(?:chapter|course|unit|project|study30|show30|session30|path40|desk40|degree40|studio40|trial40|major60|work61|brief61|term80|test80|studio80|course90|test90|degree10)$/.test(page)&&course(i)
 }
 function chatScope(item){
  const v=item?.scope
  if(all)return true
  if(v?.nine)return unit(v.nine)
  if(index(v?.elective))return pair(short,v.elective)
  if(typeof v?.key==='string'&&v.key.startsWith('library.'))return unit(v.key.slice(8))
  return where(v)
 }
 // A workshop is a case assessment. Laboratory runs and workbenches are projects.
 const labCourse={biology:15,binding:4,chemistry:16,physics:18,math:17,code:36,game:0,dice:1,art:2,story:14,music:8,history:27,orbit:33,circuits:26,spanish:35,food:19,movement:20,data:21}
 for(const [key,v] of Object.entries(out)){
  const remove=()=>{delete out[key]}
  let m
  if(key==='curio-learning-pilot-v1'&&all&&exams)remove()
  else if(key==='curio-unclear-101'&&notes){
   if(all)remove()
   else prune(out,key,r=>unit(r?.k))
  }else if(key==='v50StudyVisits'){
   if(stats)drop(v,old)
   // Presence of this key is also the opt-in for recording visits.
   if(all&&settings&&(stats||empty(v)))remove()
  }else if(key==='ca.prof.chats'||key==='ca.prof.queue'){
   if(chats){if(all)remove();else prune(out,key,chatScope)}
  }else if(all&&settings&&['curioDay','curio-narrator-v8','ca.learn.settings','ca.prof.prefs'].includes(key)){
   remove()
  }else if(key==='ca.study.lastPos'||/^ca\.study\.resume\.\d+$/.test(key)){
   if(progress&&(route(v?.hash)||course(key.split('.')[3])))remove()
  }else if((m=/^ca\.study\.pin\.(\d+)$/.exec(key))){
   if(progress&&course(m[1]))remove()
  }else if((m=/^ca\.study\.teach-(\d+-\d+)$/.exec(key))){
   if(notes&&old(m[1]))remove()
  }else if(/^ca\.study\.(?:custom|edit)-/.test(key)){
   if(all&&custom)remove()
   else if(all&&progress&&key.startsWith('ca.study.custom-')&&object(v?.done))v.done={}
  }else if((m=/^ca\.study\.elective-(\d+)$/.exec(key))){
   if(!pair(short,m[1]))continue
   if(exams)fields(v,'attempt')
   if(projects)drop(v,k=>k==='work'||index(k))
   if((exams||projects)&&empty(v))remove()
  }else if(all&&/^ca\.study\.path-\d+$/.test(key)){
   matching(v,index,r=>{if(progress)delete r.done;if(projects)delete r.work})
   if(settings)fields(v,'weekly')
   if((progress||projects||settings)&&empty(v))remove()
  }else if(projects&&key.startsWith('ca.lab.')&&course(labCourse[key.slice(7)])){
   remove()
  }else if((m=/^ca\.learn\.(card|attempt|version|clip)\.(.+)$/.exec(key))){
   const [,kind,id]=m
   if(kind==='card'&&cards){
    const e=/^elective-(\d+)$/.exec(id)
    if(e?pair(short,e[1]):where(v))remove()
   }
   if(kind==='attempt'&&exams&&where(v)||kind==='version'&&projects&&course(v?.i)||kind==='clip'&&notes&&where(v))remove()
  }else if((m=/^ca\.learn\.(fig|links|mark|rubric|log)\.(.+)$/.exec(key))){
   const [,kind,id]=m
   if(kind==='rubric'){if(projects&&course(id.split('-')[0]))remove()}
   else if(kind==='log'){if(notes&&course(id))remove()}
   else if(kind==='mark'){if(progress&&old(id))remove()}
   else if(notes&&old(id))remove()
  }
 }

 const s=out.curio
 if(!object(s))return out
 const a=s.academy9||{},ten=a.ten||{}
 // Document completion is global. Respect a second lesson's explicit read mark.
 if(progress){
  const selected=new Set(),other=new Set()
  for(const [k,v] of entries(a.learn)){
   for(const [id,done] of entries(v?.finished))if(done)(unit(k)?selected:other).add(String(id))
  }
  if(!all)for(const [k,ids] of entries(cat.units))if(unit(k)&&Array.isArray(ids))for(const id of ids)selected.add(String(id))
  drop(a.completed,id=>all||selected.has(id)&&!other.has(id))
  if(where(a.last))delete a.last
  matching(a.terms,()=>true,(v,i)=>{
   if(pair(i,v.j))delete v.j
   if(course(i))delete v.pinned
  })
  if(unit(ten.focus))delete ten.focus
 }
 const clearAdvice=r=>fields(r,'advice')
 const clearFeedback=list=>{if(Array.isArray(list))list.forEach(clearAdvice)}
 matching(a.learn,unit,r=>{
  if(progress)fields(r,'open positions finished readId page9 bookAt bookEd91 book10 book101 book102 topics')
  if(exams)fields(r,'results draft hint next partial entry assisted start')
  if(notes)fields(r,'note notes bookNotes')
  if(cards)delete r.cards
  if(projects)fields(r,'graph pixels')
  if(chats){fields(r,'advice confusion focus');clearFeedback(r.results)}
  if(cats.has('readings'))fields(r,'readings91 tMode tTopic')
 })
 matching(ten.notes,unit,r=>{
  if(progress)fields(r,'mode frame setting')
  if(notes)drop(r,k=>/^(?:scratch\d+|sq\d+|limit)$/.test(k))
  if(exams)fields(r,'attempts variant draft why help hinted retry results sample reason')
  if(projects)fields(r,'bench portfolio final compare topic')
  if(chats)delete r.mentor
 })
 if(settings&&all)fields(ten,'minutes favorite')
 if(projects){
  drop(a.projects,unit)
  drop(a.lab91,k=>where(cat.labs?.[k]))
  drop(ten.portfolio,k=>course(cat.collective?.[k]?.[0]))
 }
 matching(ten.paths,k=>/^s\d+$/.test(k)?unit(k):all||/^f\d+$/.test(k)&&course(k.slice(1)),p=>{
  if(progress)delete p.view
  if(progress||projects)matching(p.stages,()=>true,v=>{
   if(progress)delete v.closed
   if(projects)fields(v,'work comment')
  })
  if(settings&&all)delete p.elective
  if(empty(p.stages)&&Object.keys(p).length===1&&(projects||progress))delete p.stages
 })
 function workshop(k){
  return all||index(k)&&(+k>=short?pair(short,+k-short):course(k)||unit(cat.cases?.[k]?.[1]))
 }
 if(exams){
  drop(a.papers,examKey)
  drop(a.mixed,examKey)
  drop(a.workshop91,workshop)
 }
 if(chats){
  matching(a.projects,unit,clearAdvice)
  matching(a.workshop91,workshop,r=>clearFeedback(r.history))
  matching(a.papers,examKey,r=>{for(const [,page] of entries(r))clearFeedback(page?.past)})
 }

 // Classroom 8, open cases and course-level semesters.
 const room=s.classroom8||{}
 if(progress&&route(room.last?.route))delete room.last
 matching(room.units,unit,r=>{
  if(exams)fields(r,'first pre rechecking hint help response retry repair score reviews recall aided fiction mini exercise exam8')
  if(projects)delete r.lab
  if(notes)delete r.journal
  if(chats)fields(r.journal,'ask')
 })
 matching(room.plans,course,r=>{
  if(exams)fields(r,'exam papers')
  if(projects)fields(r,'chosen byProject')
  if(progress)for(const [,v] of entries(r.byProject))if(object(v?.done)){v.done={};delete v.active}
  if(settings&&all)delete r.remember
 })
 if(all&&projects)fields(room.program,'capstones')
 if(all&&settings)fields(room.program,'major minor short')
 const openKey=k=>unit(k)||/^c\d+$/.test(k)&&course(k.slice(1))
 if(progress&&openKey(s.openLast61?.key))delete s.openLast61
 if(exams){
  drop(s.open61,openKey)
  drop(s.electiveStudy60,k=>pair(short,k))
 }
 // Campus 3–6. Keep compulsory collections intact, especially route40
 // (answers, mistakes, faculty, topics) and study40 (saved, history, settings).
 const db=s.campus30||{},study=db.study40||{}
 if(progress){
  if(pair(db.last?.[0],db.last?.[2]))delete db.last
  if(study.last?.route?route(study.last.route):course(study.last?.i))delete study.last
  if(course(study.course))delete study.course
  if(where(db.session))delete db.session
  prune(study,'saved',old)
  matching(db.plans,()=>all,r=>{delete r.enrolled})
 }
 if(notes){
  prune(db,'papers',where)
  drop(db.teacher,k=>all||/^(?:review|replace)\d+$/.test(k)&&course(k.replace(/^\D+/,'')))
  if(all)delete study.ideas40
  if(Array.isArray(db.history))for(const r of db.history)if(where(r))fields(r,'reflect')
 }
 if(stats){
  prune(db,'history',where)
  prune(study,'history',where)
 }
 if(settings&&all){
  fields(db,'interests languageSide31')
  if(object(study.settings))study.settings={}
 }
 if(projects&&all){
  matching(db.plans,()=>true,r=>drop(r,k=>k!=='enrolled'))
 }
 for(const [,plan] of entries(study.university60?.programs)){
  if(projects&&all)fields(plan,'proposal')
  for(const [n,r] of entries(plan?.notes)){
   const clear=t=>{if(progress)fields(t,'checked');if(projects)fields(t,'note')}
   if(course(plan?.terms?.[n]))clear(r)
   matching(r?.archive,course,clear)
  }
 }
 matching(db.courses,()=>true,(v,i)=>{
  const full=course(i),selected=j=>pair(i,j),r=v.route40||{}
  if(full){
   if(progress)fields(v,'opened enrolled')
   if(exams){
    fields(v,'attempts transfer test hint draft rating fix case31')
    if(Array.isArray(r.answers))r.answers=[]
    fields(r,'history start order puzzle return40')
   }
   if(notes)fields(v,'reflect prior')
   if(projects){
    fields(v,'work controls outcomes caseIndex pred artifact stretch verify limitation html file index head v1 v2 takeaway speech0 speech2 speech4')
    drop(v,k=>/^note\d+$/.test(k))
    delete r.lab
   }
   if(settings&&all)delete r.tutor60
  }
  matching(v.evidence,selected,e=>{
   if(exams)fields(e,'redo guess rating revision first help retry memoryDraft memory previous recalled')
   if(projects)fields(e,'build demonstration review application defense witness reviewed sealed')
  })
  matching(v.walk31,selected,w=>{
   if(progress)fields(w,'part begun viewed openedStep')
   if(exams)fields(w,'practice help hint rating fix draft tell reviewed lesson')
  })
  if(exams)for(const key of ['mistakes','faculty','checks50','examples51'])drop(r[key],selected)
  if(settings&&all)drop(r.topics,selected)
  matching(r.lab60,selected,t=>{
   if(exams)fields(t,'test guess reason pick firstThought log assisted conf shown help insight recovered')
   if(chats)delete t.question
   if(projects)fields(t,'instrument editor firstCode settings undo runs snapshots forecast matched sketch obs limit claim source other method finding paper defense verdict')
  })
 })

 // The original academy uses i-j for lesson keys, but i-project for
 // portfolios and workshops. Never treat an identically numbered project as
 // a lesson, or #chapter and #project as lesson addresses.
 if(progress){
  drop(s.done,old)
  drop(s.started,course)
  drop(s.branch,course)
  if(pair(s.last?.[0],s.last?.[1]))delete s.last
  if(course(s.lastCollege?.i))delete s.lastCollege
  if(course(s.route15?.i)||['lesson','reading'].includes(s.route15?.page)&&where(s.route15))delete s.route15
  if(route(s.currentDeep))delete s.currentDeep
  if(all)delete s.lastPage
 }
 if(exams){
  for(const k of ['recall','reviewAnswers','transfer16'])drop(s[k],old)
  drop(s.tests,k=>course(k)||old(k))
  matching(s.tests,()=>true,(v,i)=>drop(v,j=>pair(i,j)))
  drop(s.cases14,course)
 }
 if(notes){
  for(const k of ['notes','predictions','responses','caseNotes','review15'])drop(s[k],old)
  if(all)delete s.sourceLogs
 }
 if(projects){
  drop(s.code,old)
  drop(s.portfolio,k=>all||/^\d+-\d+$/.test(k)&&course(k.split('-')[0]))
  drop(s.defenses,course)
  drop(s.paths14,course)
  if(course(2))fields(s,'pictures layers30 pic')
  if(all)delete s.cap18
 }
 if(all&&settings)fields(s,'largePrint showCases')
 matching(s.deep,k=>route(k),v=>{
  if(progress)delete v.done
  if(notes)delete v.notes
  if(exams)fields(v,'attempt revision')
  if(projects)delete v.work
 })
 matching(s.workshops,k=>index(k)&&course(27+Number(k)),v=>{
  matching(v,()=>true,w=>{
   if(progress)delete w.done
   if(notes)delete w.source
   if(projects)fields(w,'draft change')
  })
 })
 matching(s.studio14,k=>course(k.split('-')[0]),v=>{
  if(progress)fields(v,'done seen')
  if(exams)fields(v,'first choice')
  if(projects)fields(v,'try change')
 })
 matching(s.books17,course,v=>{
  if(progress)delete v.last
  if(notes)drop(v,k=>/^notes\d+$/.test(k))
  if(exams)drop(v,k=>/^(?:draft|first|rev)\d+$/.test(k))
  if(projects)drop(v,k=>/^(?:(?:proof|check)\d+|review)$/.test(k))
 })
 matching(s.peer18,course,v=>{
  if(progress)delete v.last
  if(exams)drop(v,k=>/^(?:first|score|draft|time19|confidence19|assisted19)\w*$/.test(k)||['guided','saw','revision','extend','practice'].includes(k))
  if(projects)fields(v,'artifact peer fix')
 })
 matching(s.lab19,course,v=>{
  if(exams)drop(v,k=>/^(?:work|mark)\d+$/.test(k)||['baseMark','transferMark','start','clarityMark','navMark'].includes(k))
  if(projects)fields(v,'p0 p1 p2 source artifact oral feedback revised cap sign reviewed projectMark')
  if(notes)fields(v,'issues draft standard mapping clarity navigation')
  if(projects)fields(v,'cohorts plan')
 })
 return out
};

;(()=>{
"use strict"
// Profile databases are independent. Never drop a database or rewrite unrelated rows.
const extras103=(()=>{
 const schema={
  documents:['curio.prof','books','id'],
  readings:['curio.extra','readings'],
  comparisons:['curio-comparisons-50','runs','key'],
  safety:['curio.safety','snapshots']
 }
 const names=Object.keys(schema)
 const stale=()=>Error('Stored work changed since the preview. Preview the changes again.')
 const invalid=()=>Error('The stored records do not match the expected format.')
 function open(id,name,create){
  return new Promise((resolve,reject)=>{
   const [base,table,keyPath]=schema[name]
   const req=indexedDB.open(window.profile103.db(base,id),1)
   let missing=false,blocked=false
   req.onblocked=()=>{blocked=true;reject(Error('Close other Curio windows and try again.'))}
   req.onupgradeneeded=()=>{
    // Aborting a first open leaves no schema-less v1 database behind.
    if(blocked||!create){missing=true;req.transaction.abort();return}
    req.result.createObjectStore(table,keyPath?{keyPath}:{})
   }
   req.onerror=e=>{
    e.preventDefault()
    if(missing&&req.error?.name==='AbortError')resolve(null)
    else reject(req.error||Error('Could not open local storage.'))
   }
   req.onsuccess=()=>{if(blocked)req.result.close();else resolve(req.result)}
  })
 }
 function index(name,rows){
  if(!Array.isArray(rows))throw invalid()
  const keyPath=schema[name][2],map=new Map()
  for(const pair of rows){
   if(!Array.isArray(pair)||pair.length!==2)throw invalid()
   const [k,v]=pair
   if(typeof k!=='string'||map.has(k)||v===undefined||(keyPath&&v?.[keyPath]!==k))throw invalid()
   map.set(k,v)
  }
  return map
 }
 // All four stores hold JSON records. An absent key is distinct from a stored null.
 const same=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b)
 function diff(before,after){
  const edits=[]
  for(const name of names){
   const from=index(name,before[name]),to=index(name,after[name])
   const keys=[...new Set([...from.keys(),...to.keys()])].filter(k=>!same(from.get(k),to.get(k)))
   if(keys.length)edits.push({name,from,to,keys})
  }
  return edits
 }
 async function transact(id,name,patch){
  const db=await open(id,name,patch&&patch.from.size===0)
  if(!db){
   if(patch)throw stale()
   return []
  }
  try{
   return await new Promise((resolve,reject)=>{
    const [,table,keyPath]=schema[name]
    const tx=db.transaction(table,patch?'readwrite':'readonly'),store=tx.objectStore(table)
    let result,failure
    tx.oncomplete=()=>resolve(result)
    tx.onabort=()=>reject(failure||tx.error||Error('Could not update local storage.'))
    if(store.keyPath!==(keyPath||null)){failure=invalid();tx.abort();return}
    const keys=store.getAllKeys(),values=store.getAll()
    values.onsuccess=()=>{
     try{
      const rows=keys.result.map((k,i)=>[k,values.result[i]])
      if(!patch){result=rows;return}
      // Compare and write within the same readwrite transaction.
      const {from,to,keys:affected,rollback}=patch,current=index(name,rows)
      if(!rollback&&current.size!==from.size)throw stale()
      for(const k of rollback?affected:from.keys())if(!same(from.get(k),current.get(k)))throw stale()
      for(const k of affected){
       if(!to.has(k))store.delete(k)
       else if(keyPath)store.put(to.get(k))
       else store.put(to.get(k),k)
      }
     }catch(e){failure=e;tx.abort()}
    }
   })
  }finally{db.close()}
 }
 async function snapshot(id){
  return Object.fromEntries(await Promise.all(names.map(async name=>[name,await transact(id,name)])))
 }
 async function apply(id,before,after){
  const committed=[]
  try{
   for(const edit of diff(before,after)){
    await transact(id,edit.name,edit)
    committed.push(edit)
   }
  }catch(error){
   let incomplete=false
   for(const {name,from,to,keys} of committed.reverse()){
    try{await transact(id,name,{from:to,to:from,keys,rollback:true})}
    catch{incomplete=true}
   }
   if(incomplete)throw Error('Some records could not be restored. Keep your backup and check this profile before continuing.')
   throw error
  }
 }
 function locationFor(name,key,row){
  if(name==='readings'){
   const match=/^(\d+)-(\d+)-(start|extend)$/.exec(key)
   if(match)return [+match[1],+match[2],match[3]]
  }
  if(name==='comparisons'&&Number.isInteger(row?.i)&&Number.isInteger(row?.j))return [row.i,row.j]
  return []
 }
 function filter(before,spec){
  const {factory=false,all=false,cats=[],courses=[],lessons=[]}=spec
  return Object.fromEntries(names.map(name=>[name,before[name].filter(([key,row])=>{
   if(factory)return false
   if(name==='safety'||!cats.includes(name))return true
   if(all)return false
   const [i,j]=locationFor(name,key,row)
   return i===undefined||!(courses.includes(i)||lessons.includes('l'+i+'-'+j))
  })]))
 }
 function caption(name,key,row){
  const short=s=>typeof s==='string'?s.replace(/&amp;/g,'&').replace(/[<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,90):''
  if(name==='documents')return ['Imported document',short(row?.title)].filter(Boolean).join(' · ')
  if(name==='safety')return ({__proto__:null,baseline:'Sync baseline',safety:'Import or sync recovery copy',beforeUpdate:'Pre-update recovery copy'})[key]||'Recovery record'
  const [i,j,level]=locationFor(name,key,row)
  const course=i!==undefined&&(typeof courses!=='undefined'&&short(courses[i]?.title)||'Course '+(i+1))
  const kind=name==='comparisons'?'Model comparison':'Generated reading'
  const approach=level==='start'?'From the beginning':level==='extend'?'Advanced application':''
  return [kind,course,j!==undefined&&'Lesson '+(j+1),approach,short(row?.model)].filter(Boolean).join(' · ')
 }
 function changes(before,after){
  return diff(before,after).flatMap(({name,from,to,keys})=>keys.map(k=>{
   const verb=to.has(k)?from.has(k)?'Change':'Restore':'Remove'
   return verb+' · '+caption(name,k,to.get(k)??from.get(k))
  }))
 }
 return {snapshot,filter,apply,changes}
})();

const P=window.profile103
const current=P.current.people.find(p=>p.id===P.id)
const el=id=>document.getElementById('dm'+id)
const H=t=>String(t??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const catalog=window.resetCatalog103
const decode=t=>{try{return JSON.parse(t)}catch{return t}}
const parse=raw=>Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,decode(v)]))
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const list=(a,b)=>new Set([...Object.keys(a),...Object.keys(b)])
const localChanged=(before,after)=>Array.from(list(before,after)).filter(k=>before[k]!==after[k])
const evtKey='curio.sync103'
const dbName='curio.backups103'
const error=t=>{throw new Error(t)}
const stale=()=>error('Your records changed. Close any other Curio windows and preview again.')
const capture=async id=>({raw:P.snapshot(id),tables:await extras103.snapshot(id)})
function saved(op='list',item){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open(dbName,1)
  open.onerror=open.onblocked=()=>reject(Error('Cannot access local backups. Check device storage.'))
  open.onupgradeneeded=()=>open.result.createObjectStore('copies',{keyPath:'key'})
  open.onsuccess=()=>{
   const db=open.result,t=db.transaction('copies',op==='list'||op==='get'?'readonly':'readwrite'),b=t.objectStore('copies')
   let r
   if(op==='list')r=b.getAll()
   if(op==='get')r=b.get(item)
   if(op==='save')r=b.add(item)
   if(op==='drop')for(const id of item)r=b.delete(id)
   t.oncomplete=()=>{db.close();resolve(r?.result)}
   t.onabort=()=>{db.close();reject(Error('Unable to save backup changes. Check free space.'))}
  }
 })
}
const backup=(id,snap,title)=>{
 const raw={...snap.raw}
 delete raw['curio.device']
 delete raw['curio.lastSync']
 return saved('save',{key:P.token(),id,at:Date.now(),title,snap:{raw,tables:snap.tables}})
}
function nextState(before,spec,restored){
 const prior=before.raw
 let after={}
 if(restored){
  after={...restored.raw}
  for(const k of ['curio.device','curio.lastSync']){
   delete after[k]
   if(Object.hasOwn(prior,k))after[k]=prior[k]
  }
 }else if(!spec.factory){
  const data=parse(prior),edited=window.reset103(data,spec)
  for(const [k,v]of Object.entries(edited)){
   const raw=eq(data[k],v)?prior[k]:typeof v==='string'&&typeof prior[k]==='string'&&prior[k]===data[k]?v:JSON.stringify(v)
   if(typeof raw==='string')after[k]=raw
  }
  for(const k of ['curio.device','curio.lastSync'])if(Object.hasOwn(prior,k))after[k]=prior[k]
 }
 const state=decode(after.curio)
 if(!spec.factory&&(!state||!['notes','done','code','started'].every(k=>typeof state[k]==='object'&&state[k])))error('The study record is incomplete. No records were changed.')
 if(P.id==='main'&&!spec.removeProfile)after=window.sync103.change(prior,restored?null:spec,after)
 return {raw:after,tables:restored?{...restored.tables,safety:before.tables.safety}:extras103.filter(before.tables,spec)}
}
const topic=k=>catalog.byKey[k]?.[3]
function recordNames(a,b){
 const edits=[]
 function walk(x,y,path){
  if(eq(x,y))return
  const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
  if((obj(x)||obj(y))&&path.length<9){
   const old=obj(x)?x:{},now=obj(y)?y:{},ks=list(old,now)
   if(ks.size){for(const k of ks)walk(old[k],now[k],[...path,k]);return}
  }
  const name=path.map(k=>topic(k)?topic(k)+' ('+k+')':k).join(' › ')
  const detail=Array.isArray(x)||Array.isArray(y)?' · '+(x?.length||0)+' → '+(y?.length||0)+' entries':''
  edits.push((y===undefined?'Remove':x===undefined?'Restore':'Change')+' · '+name+detail)
 }
 for(const k of localChanged(a.raw,b.raw))if(k!==evtKey)walk(decode(a.raw[k]),decode(b.raw[k]),[k])
 return edits.concat(extras103.changes(a.tables,b.tables))
}
function putRaw(id,raw){
 const old=P.snapshot(id),prefix=P.prefix(id)
 for(const k of Object.keys(raw))if(!P.owned(k)||typeof raw[k]!=='string')error('Unexpected data format. No changes were saved.')
 const keys=localChanged(old,raw).sort((a,b)=>(raw[a]?.length||0)-(old[a]?.length||0)-((raw[b]?.length||0)-(old[b]?.length||0)))
 for(const k of keys)if(raw[k]===undefined)P.native.removeItem(prefix+k);else P.native.setItem(prefix+k,raw[k])
}
function exclusive(run){
 if(!navigator.locks)return run()
 return navigator.locks.request('curio103:write',{ifAvailable:true},lock=>lock?run():error('Another change is in progress. Try again in a moment.'))
}
function restart(message,route='data103'){
 for(const k of ['resume','cs.tour','curio.focus.session','campusNotice'])sessionStorage.removeItem(k)
 sessionStorage.setItem('dm103Notice',message)
 history.replaceState({},'','#'+route)
 location.reload()
}
async function commit(plan){
 return exclusive(async()=>{
  P.currentOnly()
  const {rows,erase,registry,spec,makeCopy,description}=plan
  const dropIds=erase.map(x=>x.key)
  if(spec.factory&&!eq((await saved()).filter(x=>!spec.removeProfile||x.id===P.id).map(x=>x.key),dropIds))stale()
  for(const r of rows){
   const fresh=await capture(r.id)
   if(localChanged(r.from.raw,fresh.raw).length||extras103.changes(r.from.tables,fresh.tables).length)stale()
  }
  if(makeCopy)await backup(P.id,rows[0].from,description)
  P.currentOnly()
  const log=[],oldEpoch=P.native.getItem(P.epoch),newEpoch=P.token()
  const raw=(k,v)=>v==null?P.native.removeItem(k):P.native.setItem(k,v)
  try{
   for(const r of rows){
    await extras103.apply(r.id,r.from.tables,r.to.tables)
    log.push(r)
   }
   P.currentOnly()
   for(const r of rows)if(localChanged(P.snapshot(r.id),r.from.raw).length)stale()
   for(const r of rows){r.writing=true;putRaw(r.id,r.to.raw)}
   if(registry!==undefined)raw(P.registry,registry)
   raw(P.epoch,newEpoch)
   if(dropIds.length)await saved('drop',dropIds)
  }catch(e){
   let failed=false
   for(const r of log.reverse()){
    try{if(r.writing)putRaw(r.id,r.from.raw)}catch{failed=true}
    try{await extras103.apply(r.id,r.to.tables,r.from.tables)}catch{failed=true}
   }
   raw(P.registry,P.first);raw(P.epoch,oldEpoch)
   if(failed)error('Recovery was interrupted. Keep your backup and review the affected records before continuing.')
   throw e
  }
  restart(plan.success)
 })
}

const categories=[
 ['progress','Lesson progress','Reading positions, completion marks, pins and bookmarks'],
 ['exams','Exams & practice','Answers, self-ratings, attempts and review timers'],
 ['stats','Statistics & streaks','Study history and activity records'],
 ['notes','Notes & highlights','Notebook entries, annotations and unclear passages'],
 ['cards','Flashcards','Cards and their review schedules'],
 ['projects','Projects & drafts','Saved code, labs, portfolio and workbench'],
 ['chats','Professor conversations','Chats, feedback and local questions'],
 ['readings','Generated readings','Additional readings made on this device'],
 ['comparisons','Model comparisons','Saved comparisons of professor responses'],
 ['documents','Imported documents','Originals saved in this profile’s library',true],
 ['custom','Personal courses','Custom courses and edited lesson copies',true],
 ['settings','Personal settings','Voice, reading and study preferences',true]
]
const syncing=P.id==='main'&&!!window.isCurioDesktop
let courseList
const options=rows=>rows.map(([k,s])=>`<option value="${H(k)}">${H(s)}</option>`).join('')
const btn=(id,text,style='')=>`<button type="button" class="${style}" id="dm${id}">${H(text)}</button>`
const check=(id,title,sub,on=false)=>`<label class=dmChoice><input id="dm${id}" type=checkbox ${on?'checked':''}><span><b>${H(title)}</b><small>${H(sub)}</small></span></label>`
const showMsg=(t,bad=false)=>{
 const x=el('Notice')
 if(x){x.className=bad?'dmAlert':'dmOK';x.textContent=t;x.hidden=!t;if(t)x.scrollIntoView({block:'nearest'})}
}
const run=fn=>async e=>{
 if(busy)return
 busy=true
 const b=e?.currentTarget
 if(b)b.disabled=true
 try{await fn(e)}catch(err){if(el('Dialog')?.open){el('Problem').textContent=err.message;el('Problem').scrollIntoView({block:'nearest'})}else showMsg(err.message,true)}
 finally{busy=false;if(b?.isConnected)b.disabled=false}
}
const on=(id,fn)=>{if(el(id))el(id).onclick=run(fn)}
let busy=false
const time=d=>new Date(d).toLocaleString()
function modal(title,html,word,commitText,fn,tone='dmDanger'){
 const d=el('Dialog')
 d.innerHTML=`<div class=dmTop><strong>REVIEW CHANGES</strong>${btn('Cancel','Cancel')}</div><h2 id=dmTitle>${H(title)}</h2>${html}
 <div id=dmProblem role=alert></div>
 <label class=dmPrompt>Type <b>${H(word)}</b> to confirm<input id=dmType type=text autocomplete=off autocapitalize=characters spellcheck=false></label>
 <div class=dmActions>${btn('Apply',commitText,tone)}${btn('Back','Go back')}</div>`
 el('Type').oninput=()=>{el('Apply').disabled=el('Type').value.trim()!==word}
 el('Type').oninput()
 el('Back').onclick=el('Cancel').onclick=()=>{if(!busy)d.close()}
 d.oncancel=e=>{if(busy)e.preventDefault()}
 on('Apply',async()=>{
  if(el('Type').value.trim()!==word)return
  el('Problem').textContent='Saving changes…'
  el('Type').readOnly=true
  try{await fn()}finally{el('Type').readOnly=false}
 })
 d.showModal();d.scrollTop=0
}
function profiles(){
 return `<section class="dmPane dmProfile"><div class=dmTop><h2>Learning profiles</h2><span class=dmLabel>${P.id==='main'?'Primary':'On this device'}</span></div>
 <p>${P.id==='main'?'My learning is your original profile. Only the primary profile can sync with the PC.':'Your work here is separate from the primary profile. Export this profile from Settings &amp; sync.'}</p>
 <label>Current profile<select id=dmProfile>${options(P.current.people.map(x=>[x.id,x.name]))}</select></label>
 <div class=dmActions>${btn('Switch','Switch profile')}${btn('ShowNew','New profile','dmMain')}</div>
 <div id=dmNewPanel hidden><label>Profile name<input id=dmName maxlength=45 placeholder="Practice"></label>
 <p>Creating a profile opens an empty workspace. Your current work stays here. Profiles share device storage and do not have passwords.</p>${btn('Create','Create & switch','dmMain')}</div>
 ${P.id==='main'?'':btn('Remove','Delete this profile','dmOutlineDanger')}</section>`
}
function switchTo(active,people){
 return exclusive(()=>{
  P.currentOnly()
  const who=people.find(p=>p.id===active)
  if(!who)stale()
  P.native.setItem(P.registry,JSON.stringify({active,people}))
  restart('Active profile · '+who.name)
 })
}
function setupProfiles(){
 const people=P.current.people,select=el('Profile')
 select.value=P.id
 select.onchange=()=>el('Switch').disabled=select.value===P.id
 select.onchange()
 on('Switch',()=>switchTo(select.value,people))
 on('ShowNew',()=>{el('NewPanel').hidden=!el('NewPanel').hidden;if(!el('NewPanel').hidden)el('Name').focus()})
 on('Create',()=>{
  const name=el('Name').value.trim()
  if(!name||people.some(p=>p.name.toLowerCase()===name.toLowerCase()))return error('Choose a unique profile name.')
  const id=P.token()
  return switchTo(id,[...people,{id,name}])
 })
 on('Remove',()=>preview({all:true,lessons:[],courses:[],cats:[],factory:true,removeProfile:true},current.name))
}
async function copies(){
 const area=el('Copies')
 const data=(await saved()).filter(x=>x.id===P.id).sort((a,b)=>b.at-a.at)
 if(!area.isConnected)return
 area.innerHTML=data.length?data.map((r,n)=>`<div class=dmCopy><b>${H(r.title)}</b><small>${time(r.at)}</small><div class=dmActions>${btn('Recover'+n,'Preview restore')}${btn('Drop'+n,'Delete','dmOutlineDanger')}</div></div>`).join(''):'<small>No backups yet for this profile.</small>'
 data.forEach((r,n)=>{
  on('Recover'+n,()=>preview({all:true,lessons:[],courses:[],cats:[]},'Backup from '+time(r.at),r))
  on('Drop'+n,()=>modal('Delete one backup?',`<p>${H(r.title)} · ${time(r.at)}</p><p>This permanently deletes this copy. Your current study records stay as they are.</p>`,'DELETE','Delete backup',async()=>{
   await exclusive(async()=>{P.currentOnly();await saved('drop',[r.key])})
   el('Dialog').close();await copies();showMsg('Backup deleted.')
  }))
 })
}
function picker(){
 return `<section class="dmPane dmEditor">
 <div class=dmTop><h2>Reset progress</h2><span class=dmLabel>${H(current.name)}</span></div>
 <p>Choose where to start over. You’ll see a preview before anything changes.</p>
 <div class=dmPair>
 <label>Reset scope<select id=dmScope>${options([['lesson','One lesson'],['course','One course'],['multi','Selected courses'],['subject','An entire subject'],['all','All courses & electives']])}</select></label>
 <label id=dmCourseRow>Course<select id=dmCourse><option value="">Select a course</option>${options(courseList)}</select></label>
 <label id=dmGroupRow hidden>Subject<select id=dmGroup><option value="">Select a subject</option>${options(catalog.groups.map((s,i)=>[i,s]))}</select></label></div>
 <label id=dmUnitRow>Lesson<select id=dmUnit disabled><option>Select a course first</option></select></label>
 <div id=dmMany hidden><label>Find courses<input type=search id=dmFind placeholder="Search by name"></label>
 <div id=dmMatches>${courseList.map(([i,name])=>`<label><input type=checkbox value="${i}">${H(name)}</label>`).join('')}</div></div>
 <div id=dmSelection aria-live=polite></div>
 <h3>What should be cleared?</h3>
 <p>Unchecked items stay. Keep your own work by leaving notes, projects and flashcards unchecked. Progress totals can still reflect attempts you keep.</p>
 <div class=dmChoices>${categories.map(([k,t,s],i)=>check('cat'+k,t,s,i<3)).join('')}</div>
 <p id=dmScoped>Shared work and profile-wide preferences stay in place. A single lesson reset leaves course-wide exams alone.</p>
 <div class=dmChecks>${check('Copy','Back up before resetting','Keep a local copy of this profile, including notes and documents.',true)}
 ${syncing?check('Sync','Include in next sync','Update both devices first. Preview and confirm sync on each device to apply the reset.',true):''}</div>
 <div class=dmActions>${btn('Preview','Preview reset →','dmMain')}${btn('Default','Reset choices')}</div>
 </section>`
}
function selected(){
 const scope=el('Scope').value,cs=[],ls=[]
 let title=''
 const rows=catalog.rows
 if(scope==='all')title='All courses and electives'
 if(scope==='course'&&el('Course').value!=='')cs.push(+el('Course').value)
 if(scope==='lesson'&&el('Unit').value&&catalog.byKey[el('Unit').value])ls.push(el('Unit').value)
 if(scope==='multi')for(const x of el('Matches').querySelectorAll('input:checked'))cs.push(+x.value)
 if(scope==='subject'&&el('Group').value!==''){
  const g=+el('Group').value
  title=catalog.groups[g]
  for(const [k,i,,,name,group]of rows)if(g===group){if(i===167)ls.push(k);else if(!cs.includes(i))cs.push(i)}
 }
 const names=courseList.filter(([i])=>cs.includes(i)).map(r=>r[1])
 if(!title)title=names.length?names.join(' · '):ls.length?catalog.byKey[ls[0]][4]+' · '+topic(ls[0]):''
 const included=rows.filter(r=>scope==='all'||cs.includes(r[1])||ls.includes(r[0]))
 const cats=categories.filter(([k,,,full])=>(!full||scope==='all')&&el('cat'+k).checked).map(c=>c[0])
 return {included,title,spec:{all:scope==='all',courses:cs,lessons:ls,cats,sync:syncing&&el('Sync').checked}}
}
function setupPicker(){
 const scope=el('Scope'),course=el('Course'),unit=el('Unit')
 const details=()=>{
  const {included,title}=selected()
  el('Selection').textContent=included.length?title+' · '+included.length.toLocaleString()+' '+(included.length===1?'lesson':'lessons'):''
 }
 const visibility=()=>{
  const v=scope.value
  el('CourseRow').hidden=!['lesson','course'].includes(v)
  el('GroupRow').hidden=v!=='subject'
  el('UnitRow').hidden=v!=='lesson'
  el('Many').hidden=v!=='multi'
  el('Scoped').hidden=v==='all'
  for(const [k,,,full]of categories)if(full)el('cat'+k).closest('label').hidden=v!=='all'
  details()
 }
 scope.onchange=visibility
 course.onchange=()=>{
  const rows=course.value===''?[]:catalog.rows.filter(r=>r[1]===+course.value)
  unit.disabled=!rows.length
  unit.innerHTML=options([['',rows.length?'Choose a lesson':'Select a course first'],...rows.map(([k,,j,t])=>[k,(j+1)+'. '+t])])
  details()
 }
 unit.onchange=el('Group').onchange=el('Matches').onchange=details
 el('Find').oninput=()=>{for(const label of el('Matches').children)label.hidden=!label.textContent.toLowerCase().includes(el('Find').value.trim().toLowerCase())}
 on('Default',()=>window.data103())
 on('Preview',()=>{
  const {included,title,spec}=selected()
  if(!included.length)return error('Select the lesson, course or subject you want to reset.')
  if(!spec.cats.length)return error('Select at least one type of data to clear.')
  return preview(spec,title)
 })
 visibility()
}
async function preview(spec,title,restore){
 P.currentOnly()
 const {factory,removeProfile}=spec
 const scope=factory&&!removeProfile?P.current.people:[current]
 const makeCopy=!!restore||!factory&&el('Copy').checked
 const erase=factory?(await saved()).filter(r=>!removeProfile||r.id===P.id):[]
 const rows=[]
 for(const p of scope){
  const from=await capture(p.id)
  const to=p.id!==P.id?{raw:{},tables:extras103.filter(from.tables,spec)}:nextState(from,spec,restore?.snap)
  const edits=recordNames(from,to)
  for(const r of erase.filter(x=>x.id===p.id))edits.push('Delete backup · '+time(r.at)+' · '+r.title)
  if(factory&&p.id!=='main')edits.push('Delete profile · '+p.name)
  rows.push({id:p.id,name:p.name,from,to,edits})
 }
 const count=rows.reduce((n,r)=>n+r.edits.length,0)
 const shared=!!(spec.sync&&spec.cats.some(k=>!['chats','documents','readings','comparisons'].includes(k)))
 if(!count&&!shared&&!factory&&!restore)return showMsg('No matching records in this profile. Nothing was changed.')
 const registry=!factory?undefined:removeProfile?JSON.stringify({active:'main',people:P.current.people.filter(p=>p.id!==P.id)}):null
 const word=restore?'RESTORE':removeProfile?'DELETE':factory?'ERASE ALL':'RESET'
 const name=restore?'Restore profile':removeProfile?'Delete profile':factory?'Factory reset':'Reset selection'
 const labels=categories.filter(([k])=>spec.cats.includes(k)).map(row=>row[1])
 const instructions=restore?'Your current profile will be backed up before it is replaced. This does not undo a reset on another device. A previous shared reset may apply again during sync.':makeCopy?'You can restore this profile from Local backups.':factory?'This is permanent on this device. Local backups and recovery copies for the affected profiles will also be erased. Downloaded exports, app updates and PC sync archives stay separate.':'No new backup will be created. Existing backups and downloads stay separate.'
 const syncText=shared?'You are also queuing a reset of the selected shared records, including matching work on the PC and paired devices. Local-only files and conversations on other devices stay there. Update all devices to 10.3 first, then preview and confirm sync on each device.':syncing&&!restore?'This action stays local. A future sync may bring back shared records.':''
 const subject=spec.lessons.length||spec.courses.length?catalog.rows.filter(r=>spec.courses.includes(r[1])||spec.lessons.includes(r[0])):[]
 const scopeList=subject.length>1?`<details><summary>Included lessons · ${subject.length}</summary><ol>${subject.map(r=>'<li>'+H(r[4])+' · '+H(r[3])+'</li>').join('')}</ol></details>`:''
 const content=`<div class=dmReview><strong>${H(title)}</strong><p>${factory?scope.map(p=>H(p.name)).join(' · '):H(current.name)}</p>
 ${labels.length&&!factory?'<p>'+H(labels.join(' · '))+'</p>':''}${scopeList}
 ${rows.map(r=>`<details><summary>${H(r.name)} · ${r.edits.length} record changes</summary><ul>${r.edits.map(t=>'<li>'+H(t)+'</li>').join('')}</ul></details>`).join('')}</div>
 ${count?'':'<p>No saved records match here. A queued sync reset can still affect other devices.</p>'}
 <p class="${makeCopy?'':'dmAlert'}">${H(instructions)}</p>${syncText?'<p class=dmNote>'+H(syncText)+'</p>':''}`
 const success=(restore?'Backup restored.':removeProfile?'Profile deleted.':factory?'Local profiles and backups erased.':'Selected records reset.')+(makeCopy?' A backup was saved.':'')+(shared?' Go to Settings & sync to review this reset with the PC.':'')
 const plan={rows,erase,registry,spec,makeCopy,description:(restore?'Before restore · ':'Before reset · ')+title,success}
 modal(name+'?',content,word,name,()=>commit(plan),restore?'dmMain':'dmDanger')
}
window.data103=()=>{
 courseList??=Array.from(new Map(catalog.prepare().rows.map(([,i,,,name])=>[i,name]))).sort((a,b)=>a[1].localeCompare(b[1]))
 const host=document.getElementById('app')
 const notice=sessionStorage.getItem('dm103Notice')||''
 sessionStorage.removeItem('dm103Notice')
 host.innerHTML=`<article class=dm103>
 <a class=dmBack href="#settings">‹ Settings &amp; sync</a>
 <h1>Data &amp; progress</h1><p class=dmIntro>Start a new profile, keep a backup or revisit a course from the beginning.</p>
 <div id=dmNotice role=status hidden></div>
 <div class=dmGrid>${picker()}<div class=dmSide>${profiles()}
 <section class=dmPane><h2>Local backups</h2><p>Restore this profile’s study records, settings and library. These copies stay on this device. For a portable progress file, use <a href="#settings">Export progress</a>.</p>
 ${btn('Backup','Back up now')}<div id=dmCopies><small>Loading backups…</small></div></section>
 ${P.id==='main'?`<details class="dmPane dmRisk"><summary>Factory reset</summary>
 <p>Permanently erase <b>all profiles</b> on this device, including personal courses, conversations, documents and local backups. This keeps the installed app and its curriculum. Export anything you need before continuing.</p>
 <p>Separate downloads and historical PC sync archives stay outside this action. To reset another device’s private data, repeat the factory reset there.</p>
 ${syncing?check('FactorySync','Queue a shared reset too','Clears shared progress at the next confirmed sync. A phone may need pairing again.'):''}
 ${btn('Factory','Preview factory reset','dmOutlineDanger')}</details>`:'<p>Switch to the primary profile to manage data for the whole device.</p>'}
 </div></div>
 <dialog id=dmDialog aria-labelledby=dmTitle></dialog></article>`
 setupProfiles();setupPicker()
 on('Backup',async()=>{
  await exclusive(async()=>{P.currentOnly();await backup(P.id,await capture(P.id),'Manual backup')})
  await copies();showMsg('Saved a local backup for '+current.name+'.')
 })
 on('Factory',()=>preview({factory:true,all:true,courses:[],lessons:[],cats:categories.map(row=>row[0]),sync:syncing&&el('FactorySync').checked},'All profiles on this device'))
 copies().catch(e=>{if(el('Copies'))el('Copies').textContent=e.message})
 if(notice)showMsg(notice)
 scrollTo(0,0)
}
const entry=document.createElement('a')
entry.href='#data103';entry.textContent='Data & progress'
document.querySelector('#caMenu a[href="#settings"]')?.after(entry)
if(P.id!=='main'){
 const badge=document.createElement('a');badge.className='dmNow';badge.href='#data103';badge.textContent='Profile · '+current.name
 document.querySelector('header')?.appendChild(badge)
}

})();
