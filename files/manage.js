;(()=>{
'use strict'

const pc=window.isCurioDesktop&&location.hostname==='127.0.0.1'
const key=id=>'ca.study.edit-'+id
const read=id=>{try{return JSON.parse(localStorage.getItem(key(id)))}catch{return null}}
const ids=()=>Object.keys(localStorage).filter(x=>/^ca\.study\.edit-(?:\d+-\d+|my-\d+)$/.test(x)).map(x=>x.slice(key('').length)).filter(id=>read(id))
const say=t=>{if($('managerNote'))$('managerNote').textContent=t}
const ui=(title,html)=>{$('app').innerHTML='<article class="caSheet caManager"><a class=back href="#desk">‹ Study desk</a><h1>'+title+'</h1>'+html+'<p id=managerNote role=status></p></article>'}
const esc=clean
function toggleLesson(i,j,personal){
 const id=i+'-'+j,entry=read(id)
 if(!entry)return
 const box=document.querySelector('.reader .prose')||$('part0')
 if(!box)return
 const alt=document.createElement('section')
 alt.className='panel personalCopy skipLex'
 alt.innerHTML='<div class=tag>My edition</div><h2>'+esc(entry.title)+'</h2><p>'+esc(entry.body)+'</p>'+(entry.example?'<h3>Worked example</h3><p>'+esc(entry.example)+'</p>':'')+(entry.practice?'<h3>Practice</h3><p>'+esc(entry.practice)+'</p>':'')+(entry.source?'<h3>Sources</h3><p>'+esc(entry.source)+'</p>':'')
 box.before(alt)
 const line=document.createElement('div');line.className='caTools'
 line.innerHTML='<button id=flipLesson></button><a href="#editor/'+i+'/'+j+'">Edit my copy</a>'
 alt.before(line)
 const flip=()=>{box.hidden=personal;alt.hidden=!personal;$('flipLesson').textContent=personal?'Show official reading':'Show my edition'}
 $('flipLesson').onclick=()=>{personal=!personal;flip()}
 flip()
}
function attach(page,i,j){
 if(page==='desk'||page==='settings'){
 const n=document.createElement('div');n.className='caTools';n.innerHTML='<a href="#updates">Update manager</a><a href="#editor">Lesson editor</a>'
 $('app').querySelector('h1')?.after(n)
 }
 if(['lesson','reading'].includes(page)&&courses[i]?.lessons[j]){
 const tools=document.querySelector('.caAdded .caTools')
 tools?.insertAdjacentHTML('beforeend','<a href="#editor/'+i+'/'+j+'">Edit lesson</a>')
 toggleLesson(i,j,true)
 }
 if(page==='course'){
 const list=ids().filter(id=>id.startsWith('my-')&&read(id).course===i)
 if(list.length)$('app').querySelector('h1')?.insertAdjacentHTML('afterend','<div class=caTools>'+list.map(id=>'<a href="#editor/'+id+'/view">'+esc(read(id).title)+'</a>').join('')+'</div>')
 }
}
function editor(a,b){
 const own=/^my-\d+$/.test(a),existing=/^\d+$/.test(a)&&/^\d+$/.test(b)&&courses[a]?.lessons[b]
 if(!own&&!existing&&a!=='new'){
 const rows=ids().map(id=>{
 const v=read(id),privateLesson=id.startsWith('my-')
 return '<a href="#'+(privateLesson?'editor/'+id+'/view':'reading/'+id.replace('-','/'))+'"><b>'+esc(v.title)+'</b><small>'+(courses[v.course]?.title||'Personal')+' · '+(privateLesson?'My lesson':'Edited reading')+'</small></a>'
 }).join('')
 ui('Lesson editor','<p>Create lessons or adapt an official reading. Your copy stays separate and travels with your progress backup.</p><div class=caTools><a class=on href="#editor/new">New lesson</a><a href="#electives/create">New course</a></div><section class=panel><h2>Adapt a lesson</h2><select id=edCourse aria-label="Course">'+options(s.last?.[0]??4)+'</select> <select id=edLesson aria-label="Lesson"></select><div class=caTools><a id=edOpen>Edit a copy</a></div></section><h2>My lessons</h2>'+(rows?'<div class=caGrid>'+rows+'</div>':'<p>Your saved lessons will appear here.</p>'))
 function target(){$('edOpen').href='#editor/'+$('edCourse').value+'/'+$('edLesson').value}
 function fill(){$('edLesson').innerHTML=courses[$('edCourse').value].lessons.map(([t],j)=>'<option value="'+j+'">'+t+'</option>').join('');target()}
 $('edCourse').onchange=fill;$('edLesson').onchange=target;fill();return
 }
 const id=own?a:existing?a+'-'+b:'my-'+Date.now(),record=read(id)
 const i=existing?+a:record?.course??s.last?.[0]??4
 const go=existing?'#reading/'+a+'/'+b:'#editor/'+id+'/view'
 if(own&&!record){location.hash='#editor';return}
 if(own&&b==='view'){
 ui(esc(record.title),'<div class=caTools><a href="#editor">My lessons</a><a href="#editor/'+id+'">Edit</a><a href="#course/'+i+'">'+courses[i].title+'</a></div>'+['body','example','practice','source'].map((k,n)=>record[k]?'<section class="panel personalCopy"><h2>'+['Reading','Worked example','Practice','Sources'][n]+'</h2><p>'+esc(record[k])+'</p></section>':'').join(''));return
 }
 let original={title:'',body:'',example:'',practice:'',source:''}
 if(existing){
 const j=+b,n=courses[i].projects.findIndex(p=>p.start<=j&&j<p.start+p.len)
 const raw=document.createElement('div');raw.innerHTML=articleMarkup(i,j)
 const prose=raw.querySelector('.prose')
 original={title:raw.querySelector('h1').textContent,body:Array.from(prose.querySelectorAll('h2,h3,p,pre,blockquote')).map(p=>p.textContent).join('\n\n'),example:examples[i][n][j-courses[i].projects[n].start],practice:existing[2],source:[...new Set(Array.from(prose.querySelectorAll('a.refLink'),x=>x.textContent+' '+x.href))].join('\n')}
 }
 const work=record||original
 const fields={title:'Lesson title',body:'Reading',example:'Worked example',practice:'Practice',source:'Sources and links'}
 ui(existing?'Adapt this reading':record?'Edit lesson':'New lesson','<p>Use plain text. Save your changes before leaving this page. Official diagrams, quizzes and grading stay with the original.</p><section class=panel>'+(existing?'<details><summary>Compare with the current original</summary><p style="white-space:pre-wrap">'+esc(original.body)+'</p></details>':'<label>Course<select id=edCourse>'+options(i)+'</select></label>')+Object.entries(fields).map(([k,label])=>'<label>'+label+(k==='title'?'<input id=edtitle value="'+esc(work.title)+'">':'<textarea id=ed'+k+'>'+esc(work[k])+'</textarea>')+'</label>').join('')+'<div class=caTools><button class=on id=edSave>Save and read</button><a href="#editor">Cancel</a>'+(record?'<button id=edDelete>'+(existing?'Restore official reading':'Delete lesson')+'</button>':'')+'</div></section>')
 $('edSave').onclick=()=>{
 const obj={course:existing?i:+$('edCourse').value,at:Date.now()}
 for(const k of Object.keys(fields))obj[k]=$('ed'+k).value.trim()
 if(!obj.title||!obj.body)return say('Add both a title and a reading.')
 try{localStorage.setItem(key(id),JSON.stringify(obj));location.hash=go}catch{say('Browser storage is full. Export your progress and free space first.')}
 }
 if(record)$('edDelete').onclick=()=>{if(confirm('Delete this personal copy and its changes?')){localStorage.removeItem(key(id));location.hash=existing?go:'#editor'}}
}
function options(i){return courses.map((c,q)=>[c.title,q]).sort().map(([t,q])=>'<option value="'+q+'" '+(q===i?'selected':'')+'>'+t+'</option>').join('')}
let feed=null,doing=false,checking=false,status='Choose Check again to look for releases.'
function lockUpdates(){
 for(const b of document.querySelectorAll('#checkRelease,[data-pack],[data-restore]'))b.disabled=doing||checking
}
const groups=['courses','app'],labels={courses:'Curriculum',app:'Application'}
const ahead=(v,w)=>v.localeCompare(w,undefined,{numeric:true})>0
async function server(v){
 const r=await curioFetch('./_curio/edition',v?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(v)}:{})
 const x=await r.json()
 if(!r.ok)throw Error(x.error||'Update service unavailable.')
 return x
}
async function check(){
 if(doing||checking)return
 checking=true
 lockUpdates()
 status='Checking for updates…'
 say(status)
 try{
  feed=await window.curioReleaseSource.check()
  if(feed){
   const current=await server()
   const due=groups.filter(g=>ahead(feed[g].version,current[g]))
   const now=new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})
   status='Checked at '+now+' · '+(due.length?'Updates available for '+due.map(g=>labels[g]).join(' and ')+'.':'Everything is up to date.')
   badge(current)
  }else status='No feed found. In File → Open update folder, add source.txt or a local release.'
 }catch(e){
  feed=null
  status='Could not check for updates. You can keep studying offline. Check your connection and update source, then try again.'
 }finally{checking=false;lockUpdates()}
 if(location.hash==='#updates')showUpdates()
}
function ask(f){return window.curioReleaseSource.read(f)}
function badge(state){
 const due=feed&&groups.some(g=>ahead(feed[g].version,state[g]))
 for(const el of [$('caMenu'),$('updateLink')])el?.classList.toggle('ready',!!due)
}
function encode(buf){
 const bytes=new Uint8Array(buf);let s=''
 for(let i=0;i<bytes.length;i+=24000)s+=String.fromCharCode(...bytes.subarray(i,i+24000))
 return btoa(s)
}
async function install(state,g,restore){
 if(doing||checking)return
 if(!confirm((g?'Install the '+labels[g].toLowerCase()+' update?':'Restore this app and curriculum version?')+' Your study data stays on this device.'))return
 doing=true;lockUpdates()
 try{
  const v={from:state.id,restore}
  if(g){
   const release=feed[g]
   Object.assign(v,{group:g,version:release.version,files:release.files,parts:{}})
   const different=Object.keys(v.files).filter(f=>v.files[f]!==state.files[f])
   let index=0
   for(const file of different){
    say('Downloading '+(++index)+' / '+different.length+' · '+file)
    v.parts[file]=encode(await ask(file))
   }
  }
  say('Backing up study records and verifying files…')
  await CurioDesk.snapshot()
  await server(v)
  sessionStorage.editionNotice='Edition changed. Your study records remain on this device. Refresh any saved offline copy in Settings.'
  location.reload()
 }catch(e){say(e.message)}finally{doing=false;lockUpdates()}
}
async function showUpdates(){
 if(!pc){
  ui('Updates','<p>This edition uses the curriculum included with it. Open the Windows edition on your PC to install releases or roll back. </p><div class=caTools><a href="#settings">Manage offline files</a><a href="#editor">Lesson editor</a></div>')
  return
 }
 ui('Updates','<p>Checking installed versions…</p>')
 try{
  const current=await server()
  if(location.hash!=='#updates')return
  badge(current)
  const rows=groups.map(g=>{
   const f=feed?.[g],newer=f&&ahead(f.version,current[g])
   const amount=newer?Object.keys(f.files).filter(n=>current.files[n]!==f.files[n]).length:0
   const blocked=f?.requires&&groups.some(k=>f.requires[k]&&ahead(f.requires[k],current[k]))
   return '<section><b>'+labels[g]+'</b><p>Installed · '+esc(current[g])+'</p>'+(f?'<h3>'+esc(f.version)+'</h3><p>'+esc(f.notes)+'</p>'+(newer?(blocked?'Update the other section first.':'<button class=on data-pack="'+g+'">Install · '+amount+' changed file'+(amount===1?'':'s')+'</button>'):'<small>Up to date</small>'):'<small>Release information unavailable</small>')+'</section>'
  }).join('')
  ui('Updates','<p>You can check for new releases on startup. You choose when to install them. Your study records stay on this device.</p><div class=caTools><button id=checkRelease class=on>Check again</button><label><input type=checkbox id=autoRelease> Check on startup</label></div><div class=caGrid>'+rows+'</div><section class=panel><h2>Previous versions</h2><p>Installing saves your progress and conversations on this device. Rolling back changes the app and course files only.</p>'+current.history.map((h,k)=>'<div class=caTools><button data-restore="'+k+'">Restore</button><small>App '+esc(h.app)+' · Courses '+esc(h.courses)+' · '+esc(h.time)+'</small></div>').join('')+'<div class=caTools><button id=beforeUpdate>Export pre-update backup</button><a href="#settings">Import progress</a></div></section><p>These updates cover lessons and app features. A new Windows package is needed to upgrade the desktop runtime. Use File → Restore original edition to reset installed updates.</p>')
  $('autoRelease').checked=localStorage.curioAuto!=='off'
  $('autoRelease').onchange=e=>localStorage.curioAuto=e.target.checked?'on':'off'
  $('checkRelease').onclick=()=>check(true)
  $('beforeUpdate').onclick=()=>CurioDesk.recovery().catch(e=>say(e.message))
  document.querySelectorAll('[data-pack]').forEach(x=>x.onclick=()=>install(current,x.dataset.pack))
  document.querySelectorAll('[data-restore]').forEach(x=>x.onclick=()=>install(current,null,+x.dataset.restore))
  lockUpdates()
  $('checkRelease').closest('.caTools').after($('managerNote'))
  say(sessionStorage.editionNotice||status)
  delete sessionStorage.editionNotice
 }catch(e){say(e.message)}
}
window.CurioManage={attach,show:(p,a,b)=>p==='updates'?showUpdates():editor(a,b)}
if(pc&&localStorage.curioAuto!=='off')check(false)
})()
