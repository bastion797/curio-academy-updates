;(()=>{
'use strict'
const read=(k,d=null)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
const pinned=i=>read('ca.study.pin.'+i)===true
const svg=path=>'<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+path+'</svg>'
const arrow=svg('<path d="M4 12h16m-7-7 7 7-7 7"/>')
const focus=svg('<path d="M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4"/><circle cx="12" cy="12" r="3"/>')
const pin=svg('<path d="m5 19 5-5m0-9 9 9m-7-7-6 3-2 2 8 8 2-2 3-6m-5-5 4-4 5 5-4 4"/>')
const searchIcon=svg('<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>')
const cardsIcon=svg('<rect x="3" y="8" width="15" height="12" rx="2"/><path d="M7 4h12q2 0 2 2v10m-14-2h7"/>')
const quizIcon=svg('<path d="M15 4h4v17H5V4h4m0-2h6v5H9ZM8 13l3 3 5-6"/>')
const folio=svg('<path d="M2 8V6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2Z"/><path d="M2 10h20"/>')
const plain=v=>String(v??'').replace(/<[^>]*>/g,'').replaceAll('&amp;','&').replaceAll('&#39;',"'").replaceAll('&quot;','"')
const esc=v=>clean(plain(v))
const ids=courses.map((_,i)=>i)
const coursesByName=[...ids].sort((a,b)=>plain(courses[a].title).localeCompare(plain(courses[b].title)))
function state(i){
 const c=courses[i],pos=CurioDesk.resumeAt(i),[kind,,index]=pos?.hash?.split('/')||[]
 const chapter=kind==='#chapter',saved=chapter?c.projects[+index]?.start:+index
 const previous=Number.isInteger(saved)?saved:s.last?.[0]===i?s.last[1]:null
 const done=count(i),total=c.lessons.length,finished=total===done
 let j=previous,advance=false
 if(!c.lessons[j]||(!chapter&&s.done[i+'-'+j]&&!finished)){
  j=c.lessons.findIndex((l,k)=>k>previous&&previous!==null&&!s.done[i+'-'+k])
  if(j<0)j=Math.max(0,c.lessons.findIndex((l,k)=>!s.done[i+'-'+k]))
  advance=previous!==null||done>0
 }
 const active=!!(pos||s.started[i]||done||previous!==null)
 const resume=!!pos&&!advance
 const dest=resume?pos.hash:finished?'#hub/test/'+i:(active?'#lesson/':'#reading/')+i+'/'+j
 const title=resume&&chapter?casebooks[i][+index][0]:c.lessons[j][0]
 return {i,c,j,pos,done,total,finished,advance,active,resume,dest,title,chapter,at:pos?.at||0,pin:pinned(i)}
}
function allCourses(){
 return ids.map(state).filter(t=>t.pin||t.active).sort((a,b)=>Number(b.pin)-Number(a.pin)||b.at-a.at||a.i-b.i)
}
function primary(){
 const last=s.campus30?.last
 if(last&&courses[last[0]]){
  const t=state(last[0])
  if(last[2]!=null&&t.c.lessons[last[2]]){t.j=last[2];t.title=t.c.lessons[t.j][0]}
  return t
 }
 const history=allCourses()
 const recent=history.filter(x=>x.pos).sort((a,b)=>b.at-a.at)[0]
 const pref=read('ca.learn.settings',{}).course
 return recent||history.find(t=>s.last?.[0]===t.i)||history[0]||state(Number.isInteger(pref)&&courses[pref]?pref:4)
}
function pinButton(i,compact=false){
 const on=pinned(i),label=on?'Unpin':'Pin course'
 return '<button type=button data-ca-pin="'+i+'" class="caPin'+(compact?' caIconOnly':'')+'" aria-pressed="'+on+'" title="'+label+'" aria-label="'+label+' · '+esc(courses[i].title)+'">'+pin+(compact?'':'<span>'+label+'</span>')+'</button>'
}
const progress=t=>'<progress class="caCourseProgress" value="'+t.done+'" max="'+t.total+'" aria-label="'+esc(t.c.title)+' · '+t.done+' of '+t.total+' lessons complete"></progress>'
function card(t){
 const {i,c,j,dest,pos,done,total}=t
 const sub=t.resume&&pos.section&&pos.position>50?pos.section:t.finished&&!t.resume?'Review your work':t.title
 return '<div class="caSubject"><a href="'+dest+'" '+(t.resume?'data-resume':'')+'>'+courseScene(i)+'<div><b>'+esc(c.title)+'</b><small>'+(t.chapter?'Chapter':t.active?'Lesson '+(j+1):'Start')+' · '+esc(sub)+'</small>'+progress(t)+'</div></a>'+pinButton(i,true)+'</div>'
}
function lead(box){
 const t=primary(),{i,j,c,active,resume,pos,chapter,finished}=t
 const panel=box.querySelector('.atlasHead')
 if(!panel)return
 const row=document.createElement('section');row.id='caContinue'
 const status=resume?'Continue learning':finished?'Ready for review':t.advance?'Next lesson':active?'Continue learning':'Featured lesson'
 const heading=finished&&!resume?c.title:t.title
 const action=resume?(chapter?'Resume chapter':pos.hash.startsWith('#reading/')?'Resume reading':'Resume lesson'):finished?'Check your skills':active?'Start lesson':'Start reading'
 const detail=chapter?'Chapter reading':finished&&!resume?'Course review':'Lesson '+(j+1)+' of '+t.total
 const section=resume&&pos.position>50&&pos.section&&plain(pos.section)!==plain(t.title)?'<div class=caHere>'+esc(pos.section)+'</div>':''
 const attrs='href="'+t.dest+'"'+(resume?' data-resume':'')
 row.innerHTML='<div class=caLeadText><div class=caEyebrow>'+book+status+'</div><h2>'+esc(heading)+'</h2><div class=caTopic><a href="#course/'+i+'">'+esc(c.title)+'</a> <span>·</span> '+detail+'</div>'+section+'<div class=caHeroLinks><a class=caLaunch '+attrs+'>'+action+arrow+'</a>'+(t.dest.startsWith('#hub')?'':'<a class=caGoFocus data-go-focus '+attrs+'>'+focus+'Focus</a>')+'</div></div>'
 const aside=document.createElement('aside');aside.id='caShortcuts'
 const quiet=read('ca.learn.settings',{}).quiet
 const cards=Object.keys(localStorage).filter(k=>k.startsWith('ca.learn.card.')).map(k=>read(k)).filter(x=>x&&x.due<=Date.now()&&courses[x.i]).sort((x,y)=>x.due-y.due)
 const missed=window.CurioLearn.retryFor(i)
 const n=c.projects.findIndex(p=>p.start<=j&&j<p.start+p.len)
 const link=(ic,h,txt,sub)=>'<a href="#'+h+'">'+ic+'<div><b>'+txt+'</b><small>'+esc(sub)+'</small></div><span aria-hidden=true>›</span></a>'
 const first=missed!=null?link(quizIcon,'hub/test/'+i+'/retry','Revisit a question',c.lessons[missed][0]):link(quizIcon,'hub/test/'+i+'/lesson/'+j,'Quick quiz',t.title)
 aside.innerHTML='<h2><a href="#hub/today/'+i+'">Today '+arrow+'</a></h2>'+first+
 link(cardsIcon,'hub/reviewcards/'+(cards[0]?.i??i),'Review cards',cards.length&&!quiet?cards.length+' due across your courses':'Flashcards & recall')+
 link(folio,'hub/portfolio/'+i+'/'+n,'Current project',c.projects[n].name)
 panel.before(row,aside)
 const bar=document.createElement('section');bar.id='caShelf';bar.setAttribute('aria-label','My courses')
 panel.before(bar)
 const tools=document.createElement('div');tools.className='caExploreTools'
 tools.append(panel.querySelector('.lookup'));panel.append(tools)
 tools.insertAdjacentHTML('beforeend','<button class=caChoose data-pick-courses title="Pin courses" aria-label="Pin courses">'+pin+'Pin courses</button>')
 shelf()
 const [,,branch,cid]=location.hash.split('/')
 if(branch!==undefined&&courses[+cid]&&$('branchTitle'))$('branchTitle').parentElement.insertAdjacentHTML('afterend',pinButton(+cid))
}
function shelf(){
 const el=$('caShelf')
 if(!el)return
 const list=allCourses()
 const show=list.slice(0,3)
 el.hidden=!show.length||location.hash.startsWith('#home/')
 el.innerHTML=el.hidden?'':'<div class=caStrip><h2>My courses</h2><a href="#mine">View all '+arrow+'</a></div><div class=caCourseRow>'+show.map(card).join('')+'</div>'
}
function addMine(){
 const row=$('cards')
 if(!row)return
 const panel=document.createElement('section');panel.id='caSaved'
 const list=allCourses()
 panel.innerHTML='<div class=caStrip><h2>Pick up a course</h2><button class=caChoose data-pick-courses title="Pin courses" aria-label="Pin courses">'+pin+'Pin courses</button></div>'+(list.length?'<div class=caCourseRow>'+list.map(card).join('')+'</div>':'<p>Open a reading or pin a course to keep it here.</p>')+(Object.keys(s.started).length?'<h3>Course outlines</h3>':'')
 row.before(panel)
 const filter=()=>{
  const term=$('query').value.toLowerCase().trim()
  panel.hidden=!!term
  if(term){
   const matches=list.filter(t=>!s.started[t.i]&&plain(t.c.title+' '+t.title).toLowerCase().includes(term))
   if(matches.length){
    if(!row.querySelector('section'))row.innerHTML=''
    row.insertAdjacentHTML('afterbegin','<div class=caCourseRow>'+matches.map(card).join('')+'</div>')
   }
  }else if(!Object.keys(s.started).length)row.innerHTML=''
 }
 if($('query').caFilter)$('query').removeEventListener('input',$('query').caFilter)
 $('query').caFilter=filter;$('query').addEventListener('input',filter);filter()
}
function courseTools(i){
 const story=document.querySelector('#app .storyHead')
 if(!story)return
 const t=state(i)
 story.insertAdjacentHTML('afterend','<div class=caCourseTools>'+pinButton(i)+(t.resume?'<a data-resume href="'+t.dest+'">Resume · '+esc(t.title)+arrow+'</a>':'')+'</div>')
}
const searchSettings=[
 ['Home','#home'],['Today','#hub/today'],['My learning','#mine'],['Study desk','#desk'],['Study paths','#paths'],['Programs','#plans'],['Interactive labs','#labs'],['Notebook','#hub/journal'],['Flashcards','#hub/reviewcards'],['Portfolio','#hub/portfolio'],['Updates','#updates'],['Settings & sync','#settings'],['Glossary','#glossary'],['Lesson editor','#editor'],['Degree paths','#majors'],['Practice tools','#tools'],['Resources','#resources'],['Assessments','#hub/test']
]
const popup=document.createElement('dialog')
popup.id='caFinder'
popup.setAttribute('aria-labelledby','caFindLabel')
document.body.append(popup)
const norm=t=>plain(t).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
let index
function studyIndex(){
 if(index)return index
 const entries=[]
 function put(kind,title,desc,href,extra=''){
  entries.push({kind,title,desc,href,key:norm(title),text:norm(extra)})
 }
 const aliases={0:'game dev gamedev',1:'dnd d&d ttrpg tabletop',2:'drawing painting illustration',3:'programming coding artificial intelligence html css',4:'assay diagnostics',15:'cell biology',16:'physical chemistry',27:'ancient medieval world history',28:'us history american history',37:'js',38:'ts',39:'c sharp',40:'cpp c plus plus',41:'godot'}
 searchSettings.forEach(([t,h])=>put('Tools',t,'Shortcut',h))
 atlas.forEach(([name,d,,branches],a)=>{
  put('Subjects',name,d,'#home/'+a)
  branches.forEach(([t],b)=>put('Subjects',t,name,'#home/'+a+'/'+b))
 })
 courses.forEach((c,i)=>{
  put('Courses',c.title,c.lessons.length+' lessons · '+c.projects.length+' projects','#course/'+i,aliases[i])
  c.projects.forEach((p,n)=>{
   put('Projects',p.field+' · '+p.name,c.title,'#project/'+i+'/'+n)
   put('Lessons',casebooks[i][n][0],c.title+' · Chapter','#chapter/'+i+'/'+n)
  })
  CurioCollege.items(i).forEach(([t,why],j)=>put('Lessons',t,c.title+' · Workshop '+(j+1),'#workshop/'+i+'/'+j,why))
  put('Courses',c.title+' · Extended study','Eight stages and a portfolio','#program/'+i,'university independent study')
  c.lessons.forEach(([t,why],j)=>put('Lessons',t,c.title+' · Lesson '+(j+1),'#lesson/'+i+'/'+j,why))
  modules[i].forEach(([t],j)=>put('Lessons',t,c.title+' · Applied module','#unit/'+i+'/'+j))
 })
 window.CurioNine?.index9(put)
 electives.forEach(([t,d,,,,,,,,,word],i)=>put('Electives',t,d,'#electives/'+i,word))
 lexicon.forEach(t=>put('Glossary',t.name,courses[t.i].title+' · Definition','#term/'+t.id))
 index=entries
 return entries
}
function notebook(){
 const entries=[]
 const note=(i,j,v)=>{
  const t=Number.isInteger(j)?courses[i]?.lessons[j]?.[0]:courses[i]?.title
  if(!t||!v||typeof v!=='string'||!v.trim())return
  entries.push({kind:'Notes',title:t,key:norm(t),text:norm(v),desc:courses[i].title+' · '+v.slice(0,80),href:'#hub/journal/'+i+(j==null?'':'/'+j)})
 }
 for(const [key,v] of Object.entries(s.notes)){
  if(/^\d+-\d+$/.test(key)){const [i,j]=key.split('-').map(Number);note(i,j,v)}
 }
 for(const key of Object.keys(localStorage)){
  let m=key.match(/^ca\.learn\.log\.(\d+)$/)
  if(m)note(+m[1],null,read(key))
  m=key.match(/^ca\.learn\.fig\.(\d+)-(\d+)$/)
  if(m)note(+m[1],+m[2],read(key))
  if(key.startsWith('ca.learn.clip.')){
   const v=read(key)
   if(Number.isInteger(v?.i))note(v.i,v.j,v.text)
  }
 }
 for(const [title,name,body,href]of window.CurioNine?.notes9()||[])entries.push({kind:'Notes',title,key:norm(title),text:norm(body),desc:name+' · '+body.slice(0,80),href})
 return entries
}
function showHits(input,host,modal=false){
 const term=norm(input.value).trim()
 if(!term&&!modal){host.replaceChildren();return}
 const words=term.split(/\s+/)
 const matches=term?[...studyIndex(),...notebook()].filter(r=>words.every(w=>r.key.includes(w)||r.text.includes(w))).sort((a,b)=>rank(a)-rank(b)):studyIndex().slice(0,9)
 function rank(r){return r.key===term?0:r.key.startsWith(term)?1:r.key.includes(term)?2:3}
 let filter='All',limit=18
 function draw(){
  const list=filter==='All'?matches:matches.filter(r=>r.kind===filter)
  const groups=['All',...new Set(matches.map(r=>r.kind))]
  host.innerHTML=(term&&groups.length>2?'<div class=caFilters>'+groups.map(k=>'<button data-filter="'+k+'" aria-pressed="'+(k===filter)+'">'+k+'</button>').join('')+'</div>':'')+
    '<div class=caTally role=status>'+(term?list.length+' result'+(list.length===1?'':'s')+(list.length?'':' · Try a subject, lesson title or keyword.'):'Shortcuts')+'</div>'+
    list.slice(0,limit).map(r=>'<a class=treeLine href="'+r.href+'"><span><small>'+esc(r.desc)+'</small><b>'+esc(r.title)+'</b></span>'+arrow+'</a>').join('')+
    (limit<list.length?'<button class=caChoose data-more-results>Show more</button>':'')
  host.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;limit=18;draw();host.querySelector('[aria-pressed=true]')?.focus()})
  const more=host.querySelector('[data-more-results]')
  if(more)more.onclick=()=>{const n=limit;limit+=30;draw();host.querySelectorAll('a')[n]?.focus()}
 }
 draw()
}
function atlasResults(){
 const input=$('query'),active=!!input.value.trim(),host=$('atlasResults')
 $('atlasBody').hidden=active;host.hidden=!active
 showHits(input,host)
}
function keySearch(e,input,results){
 const links=Array.from(results.querySelectorAll('a'))
 if(e.target===input&&e.key==='Enter'&&links[0]){e.preventDefault();links[0].click();return}
 if(!['ArrowDown','ArrowUp'].includes(e.key)||!(e.target===input||links.includes(e.target)))return
 e.preventDefault()
 const n=links.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)
 ;(n<0?input:links[n]||links.at(-1)||input).focus()
}
function finder(pick=false){
 if(popup.open)return
 $('caMenu').open=false
 popup.innerHTML='<div class=caDialogHead><h2 id=caFindLabel>'+(pick?'Pin courses':'Search Curio')+'</h2><button data-close aria-label="Close">×</button></div><label class=caFinderField>'+searchIcon+'<input autofocus type=search id=caFind aria-label="'+(pick?'Filter courses':'Search all subjects and notes')+'" placeholder="'+(pick?'Find a course':'Courses, terms, projects and your notes')+'"></label><div id=caHits></div>'
 const input=$('caFind'),results=$('caHits')
 function fill(){
  if(!pick){showHits(input,results,true);return}
  const list=coursesByName.filter(i=>norm(courses[i].title).includes(norm(input.value).trim()))
  results.innerHTML='<p class=caTally role=status>'+(list.length?'Pinned courses appear first in My courses.':'No matching courses.')+'</p>'+list.map(i=>'<div class=caPickRow>'+courseScene(i)+'<b>'+esc(courses[i].title)+'</b>'+pinButton(i,true)+'</div>').join('')
 }
 popup.querySelector('[data-close]').onclick=()=>popup.close()
 input.oninput=fill
 popup.onkeydown=e=>keySearch(e,input,results)
 fill()
 popup.showModal()
 input.focus()
}
function pinCourse(b){
 const i=Number(b.dataset.caPin)
 if(!courses[i])return
 try{localStorage.setItem('ca.study.pin.'+i,JSON.stringify(!pinned(i)))}catch{alert('Storage is full. Export your work before pinning more courses.');return}
 const here=popup.contains(b),wasShelf=b.closest('#caShelf'),inMine=b.closest('#caSaved')
 for(const el of document.querySelectorAll('[data-ca-pin="'+i+'"]')){
  const text=pinned(i)?'Unpin':'Pin course'
  el.setAttribute('aria-pressed',String(pinned(i)))
  el.setAttribute('aria-label',text+' · '+plain(courses[i].title))
  el.title=text
  if(el.querySelector('span'))el.querySelector('span').textContent=text
 }
 if($('caShelf'))shelf()
 if($('caSaved')){
  const v=$('query').value
  $('caSaved').remove();addMine();$('query').value=v;$('query').dispatchEvent(new Event('input'))
 }
 if((inMine||wasShelf)&&!here)($('app').querySelector('[data-ca-pin="'+i+'"]')||$('app').querySelector('[data-pick-courses]'))?.focus({preventScroll:true})
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-pick-courses]'))return finder(true)
 const b=e.target.closest('[data-ca-pin]')
 if(b)return pinCourse(b)
 if(e.target.closest('[data-go-focus]')&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)CurioFocus.start()
 if(popup.open&&e.target.closest('#caHits a'))popup.close()
})
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||e.altKey||document.querySelector('dialog[open]'))return
 const input=$('query')
 if($('atlasResults')&&(e.target===input||$('atlasResults').contains(e.target))){
  if(e.key==='Escape'){input.value='';atlasResults();input.focus();return}
  keySearch(e,input,$('atlasResults'))
 }
 if(e.target.closest?.('input,textarea,select,[contenteditable=true]'))return
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'||e.key==='/'&&!e.metaKey&&!e.ctrlKey){
  e.preventDefault();finder()
 }
})
const open=document.createElement('button')
open.id='caLaunchSearch';open.innerHTML=searchIcon;open.setAttribute('aria-label','Search Curio');open.title='Search Curio (Ctrl+K or /)'
$('caMenu').before(open)
open.onclick=()=>finder()
// A small tracing lab for Game Development, lesson 3. It keeps the learner's editor untouched.
function boardTrace(){
 const guide=document.createElement('section')
 guide.id='caBoard'
 guide.className='panel skipLex'
 const mdn='https://developer.mozilla.org/en-US/docs/'
 const refs=[['Arrays','Learn_web_development/Core/Scripting/Arrays'],['For loops','Web/JavaScript/Reference/Statements/for'],['Creating buttons','Web/API/Document/createElement'],['Click events','Web/API/Element/click_event']]
 guide.innerHTML=`<div class=tag>Follow along</div><h3>Build the board one line at a time</h3>
 <p>The example below this walkthrough checks whether a tile’s number equals 3. That works for one hidden prize. What if you wanted a different reward under each tile? Store the rewards in an array, an ordered list, and let the click look up the reward.</p>
 <p>Start with an empty <code>&lt;main&gt;&lt;/main&gt;</code> on the page. The list holds six rewards. Which button will reveal the star in <code>tiles[3]</code>?</p>
 <div class=caPrediction><button data-guess="3">Third</button><button data-guess="4">Fourth</button><button data-guess="5">Fifth</button></div>
 <p class=caVerdict role=status></p>
 <div class=caTraceArea><div class=caTraceCode></div>
 <div class=caTraceInfo><b></b><div class=caTiles></div><p class=caTraceHint aria-live=polite></p></div></div>
 <div class=caWalkControls><button data-step class=primary>Next line</button><button data-run>Build all</button><button data-reset>Reset</button></div>
 <details><summary>Try a nine-tile challenge</summary>
 <p>Give the list nine entries. Place the star in the eighth position, then predict its index and the value of <code>i</code> when the loop stops. In the practice editor, you can replace the example with the code below. Save a copy of your own edits first.</p>
 <pre class=caNine></pre>
 <details><summary>Check your reasoning</summary><p>The star is at index 7. The last button has index 8. After that button, <code>i</code> reaches 9, so the test <code>9 &lt; 9</code> fails and the loop ends. The click still works because each pass gave its button a separate value of <code>i</code>.</p></details></details>
 <div class=caTraceLinks>MDN references ${refs.map(([t,url])=>'<a href="'+mdn+url+'" target="_blank" rel="noopener noreferrer">'+t+' ↗</a>').join('')}</div>`
 const pick=sel=>guide.querySelector(sel)
 const tiles=['–','–','–','★','–','–']
 const lines=['const tiles = ["–","–","–","★","–","–"]','for (let i = 0; i < tiles.length; i++) {','  const b = document.createElement("button")','  b.textContent = "?"','  b.onclick = () => { b.textContent = tiles[i] }','  document.querySelector("main").append(b)','}']
 pick('.caTraceCode').innerHTML=lines.map(l=>'<code>'+clean(l)+'</code>').join('')
 pick('.caNine').textContent=['<main></main>','<script>','const tiles = ["–","–","–","–","–","–","–","★","–"]',...lines.slice(1),'</script>'].join('\n')
 for(const b of guide.querySelectorAll('[data-guess]'))b.onclick=()=>{
  for(const x of guide.querySelectorAll('[data-guess]'))x.setAttribute('aria-pressed',x===b)
  pick('.caVerdict').textContent=(b.dataset.guess==='4'?'Exactly. ':'Count from zero. ')+'The first button has index 0. Move three places to the right to reach index 3, the fourth button.'
 }
 const hint=pick('.caTraceHint'),board=pick('.caTiles'),step=pick('[data-step]'),run=pick('[data-run]')
 let line=0,i=0
 function draw(){
  const done=i===tiles.length
  guide.querySelectorAll('.caTraceCode code').forEach((v,n)=>v.classList.toggle('current',n===line))
  pick('.caTraceInfo b').textContent=(line?'i = '+i+'   ·   ':'')+board.childElementCount+' of 6 buttons on the page'
  hint.textContent=done?'6 is not less than 6. The loop has stopped. Click a button to see which entry it remembers.':[
   'Square brackets group the six rewards. Only the fourth entry holds a star. Select Next line to start the loop.',
   'Is '+i+' less than the length of the list, 6? Yes. Start the next button.',
   'Create a new button and call it b. It exists in memory but has no place on the page yet.',
   'Put a question mark on the button so its reward stays hidden.',
   'Save a function for a future click. This button will look up tiles['+i+'] when you press it.',
   'Attach the button to the page. Try pressing it now.',
   'At the end of this pass, i++ adds one to the index. The next line tests whether to keep going.'
  ][line]
  step.disabled=run.disabled=done
 }
 function advance(){
  if(i>=6)return
  if(line===6){i++;line=1}else line++
  if(line===5){
   const index=i,b=document.createElement('button')
   b.textContent='?'
   b.setAttribute('aria-label','Reveal button '+(index+1))
   b.onclick=()=>{
    b.textContent=tiles[index];b.classList.toggle('caFound',index===3)
    b.setAttribute('aria-label','Button '+(index+1)+(index===3?' · star':' · empty'))
    hint.textContent='Button '+(index+1)+' reads tiles['+index+']. '+(index===3?'You found the star.':'This entry is empty.')+' The click uses the index saved when this button was made.'
   }
   board.append(b)
  }
  draw()
 }
 step.onclick=advance
 run.onclick=()=>{while(i<6)advance()}
 pick('[data-reset]').onclick=()=>{
  board.replaceChildren();i=0;line=0;pick('.caVerdict').textContent=''
  for(const b of guide.querySelectorAll('[data-guess]'))b.removeAttribute('aria-pressed')
  draw()
 }
 draw()
 const target=$('part1')
 if(target)target.before(guide)
}

function route(page,i){
 if(page==='lesson'&&i===0&&location.hash.split('/')[2]==='2'&&$('part1'))boardTrace()
 if(!page||page==='home'){
  if($('query'))$('query').placeholder='Courses, lessons, terms and notes'
 }
 if(page==='mine')addMine()
 if(page==='course'&&courses[i])courseTools(i)
 if(popup.open)popup.close()
}
window.CurioHome={lead,route,atlasResults,state,primary}
})()


;(()=>{
// Reading and practice share a quiet view. Keep the original article mounted so
// that moving in and out also preserves unsaved input and running exercises.
const key='curio.focus.session'
let armed=false,bar,entry,article,observer,tick=0
try{armed=sessionStorage.getItem(key)==='on'}catch{}
function remember(active){
 armed=active
 try{if(active)sessionStorage.setItem(key,'on');else sessionStorage.removeItem(key)}catch{}
}
const icon=d=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>'
const enterIcon=icon('M3 9V4a1 1 0 0 1 1-1h5m6 0h5a1 1 0 0 1 1 1v5m0 6v5a1 1 0 0 1-1 1h-5m-6 0H4a1 1 0 0 1-1-1v-5M9 12h6')
const exitIcon=icon('M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3')
const askIcon=icon('M10 4c0 5-3 9-8 9 5 0 8 3 8 9 0-6 3-9 8-9-5 0-8-4-8-9ZM19 2v7m-3.5-3.5h7')
function progress(){
 tick=0
 if(!bar||!article?.isConnected)return
 const height=bar.offsetHeight
 const y=article.getBoundingClientRect()
 const span=y.height-Math.max(1,innerHeight-height)
 const fraction=span<=0?1:Math.max(0,Math.min(1,(height-y.top)/span))
 const percent=Math.round(fraction*100)
 bar.style.setProperty('--cf-fill',percent+'%')
 const meter=bar.querySelector('.cfMeter')
 meter.setAttribute('aria-valuenow',percent)
 bar.querySelector('.cfPercent').textContent=percent+'%'
}
function schedule(){
 if(bar&&!tick)tick=requestAnimationFrame(progress)
}
function sections(){
 const items=[]
 function add(node,text){if(node)items.push({node,text})}
 add(article.querySelector('.storyHead'),'Beginning')
 for(const el of article.querySelectorAll('.readBar [data-scroll],.jump [data-jump]')){
  const target=document.getElementById(el.dataset.jump||'r'+el.dataset.scroll)
  if(target?.id==='part1')add(article.querySelector('#caBoard'),'Follow along')
  add(target,el.textContent.trim().replace(/^\d+\s*·\s*/,''))
 }
 if(article.classList.contains('chapter')){
  for(const el of article.querySelectorAll('.bookPage'))add(el,el.querySelector('h2')?.textContent||'Chapter case')
  add(article.querySelector('section:last-of-type.panel:not(.bookPage):not(.chapterExercise)'),'Project')
 }
 add(article.querySelector('.caTeach'),'Teach it back')
 return items
}
function jumpTo(el){
 if(!el?.isConnected)return
 if(!el.hasAttribute('tabindex'))el.tabIndex=-1
 el.focus({preventScroll:true})
 const offset=(bar?.offsetHeight||0)+18
 scrollTo(0,Math.max(0,scrollY+el.getBoundingClientRect().top-offset))
}
function landmarks(){
 // Keep the nearest visible exercise or line of prose fixed when the header changes.
 if(scrollY<32||!article?.isConnected)return null
 const y=(bar?.offsetHeight||0)+10
 const node=Array.from(article.querySelectorAll('h1,h2,h3,p,figure,pre,blockquote,textarea,canvas,iframe,summary,section > .tag'))
  .find(n=>n.getBoundingClientRect().bottom>=y)
 return node?{node,top:node.getBoundingClientRect().top-y}:null
}
function restore(mark){
 if(!mark?.node.isConnected)return
 const delta=mark.node.getBoundingClientRect().top-((bar?.offsetHeight||0)+10+mark.top)
 if(Math.abs(delta)>1)scrollTo(0,Math.max(0,scrollY+delta))
}
function closeBar(){
 observer?.disconnect()
 if(tick)cancelAnimationFrame(tick)
 tick=0
 bar?.remove()
 bar=null
 document.body.classList.remove('cf-active')
}
function exit(){
 const mark=landmarks()
 remember(false)
 closeBar()
 restore(mark)
 if(!entry?.isConnected)return
 if(entry.getBoundingClientRect().bottom>0)entry.focus({preventScroll:true})
 else if(mark?.node){
  const node=mark.node
  if(!node.hasAttribute('tabindex')&&node.tabIndex<0)node.tabIndex=-1
  node.focus({preventScroll:true})
 }
}
function start(){
 remember(true)
 if(bar||!entry?.isConnected||!article?.isConnected)return
 const mark=landmarks()
 openBar()
 restore(mark)
 bar.querySelector('.cfExit').focus({preventScroll:true})
}
function openBar(){
 bar=document.createElement('div')
 bar.id='cfBar'
 bar.setAttribute('role','region')
 bar.setAttribute('aria-label','Focus mode')
 bar.innerHTML='<div class="cfInner"><span class="cfTitle"></span><span class="cfPercent" aria-hidden="true"></span><select aria-label="Jump to section" class="cfSections"><option value="">Sections</option></select><button type="button" data-cact="ask" class="cfAsk" aria-label="Ask Professor" title="Ask Professor">'+askIcon+'<span>Ask Professor</span></button><button type="button" class="cfExit" title="Exit focus mode (Esc)" aria-label="Exit focus mode" aria-keyshortcuts="Escape">'+exitIcon+'<span>Exit focus</span></button></div><div class="cfMeter" role="progressbar" aria-label="Page position" aria-valuemin="0" aria-valuemax="100"></div>'
 bar.querySelector('.cfTitle').textContent=article.querySelector('h1')?.textContent||'Focus mode'
 bar.querySelector('.cfExit').onclick=exit
 const select=bar.querySelector('select')
 const list=sections()
 list.forEach(({text},i)=>select.add(new Option(text,String(i))))
 function refresh(){
  list.forEach(({node},i)=>select.options[i+1].disabled=!node.getClientRects().length)
 }
 select.onfocus=refresh
 select.onchange=()=>{
  if(!select.value)return
  const el=list[Number(select.value)]?.node
  select.value=''
  if(el?.getClientRects().length)jumpTo(el)
 }
 document.getElementById('app').before(bar)
 document.body.classList.add('cf-active')
 if(typeof ResizeObserver!=='undefined'){
  observer=new ResizeObserver(schedule)
  observer.observe(article)
 }
 schedule()
}
function route(page){
 const target=['reading','lesson','chapter'].includes(page)&&document.querySelector('#app article.reader')
 if(!target){
  if(bar)closeBar()
  if(armed)remember(false)
  entry=article=null
  return
 }
 if(target===article&&entry?.isConnected)return
 if(bar)closeBar()
 article=target
 entry=document.createElement('button')
 entry.type='button'
 entry.className='cfStart'
 entry.innerHTML=enterIcon+'Focus'
 entry.setAttribute('aria-label','Enter focus mode')
 entry.title='Focus on this page'
 entry.onclick=start
 const tools=article.querySelector('details.caAdded')
 if(tools){
  const row=document.createElement('div')
  row.className='cfTools'
  tools.before(row)
  row.append(tools,entry)
 }else article.querySelector('.storyHead')?.after(entry)
 if(armed){
  const mark=landmarks()
  openBar()
  restore(mark)
 }
}
window.addEventListener('scroll',schedule,{passive:true})
window.addEventListener('resize',schedule)
window.addEventListener('keydown',e=>{
 if(!bar||e.key!=='Escape'||e.defaultPrevented||e.isComposing||e.repeat)return
 if(document.querySelector('dialog[open],#curio-prof:not([hidden]),#curio-ask:not([hidden]),#wordCard:not([hidden])'))return
 if(e.target?.closest?.('select,[role="combobox"],[aria-expanded="true"][aria-haspopup]'))return
 exit()
},true)
window.CurioFocus={route,start}
})()

render()
