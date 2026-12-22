;(()=>{
"use strict"

const prefix='ca.learn.',DAY=86400000,now=()=>Date.now(),k=(i,n)=>i+'-'+n,unique=()=>now().toString(36)+Math.random().toString(36).slice(2,8)
const get=(id,fallback=null)=>{try{return JSON.parse(localStorage.getItem(prefix+id))??fallback}catch{return fallback}}
function put(id,v){try{localStorage.setItem(prefix+id,JSON.stringify(v));return true}catch{alert('Storage is full. Export your work before continuing.');return false}}
const drop=id=>localStorage.removeItem(prefix+id)
const list=(kind,i=null)=>Object.keys(localStorage).filter(key=>key.startsWith(prefix+kind+'.')).map(key=>get(key.slice(prefix.length))).filter(r=>r&&(i===null||r.i===i)).sort((a,b)=>b.at-a.at)
const plain=t=>String(t??'').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&amp;','&')
const txt=s=>clean(plain(s)),stamp=d=>new Date(d).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}),yy=d=>new Date(d).toLocaleDateString()
const course=i=>courses[i],proj=(i,n)=>course(i).projects[n],sec=(i,j)=>course(i).projects.findIndex(p=>j>=p.start&&j<p.start+p.len),unit=(i,j)=>course(i).lessons[j],courseOK=i=>Number.isInteger(i)&&!!courses[i]
const current=()=>{const last=s.last?.[0];return courseOK(last)?last:4}
const pages={today:'Today',skills:'Skill map',test:'Assessments',reviewcards:'Flashcards',journal:'Notebook',portfolio:'Portfolio'}
const pref=()=>get('settings',{}),prefs=obj=>put('settings',{...pref(),...obj})
const label=t=>`<div class="cl-label">${t}</div>`,row=(...a)=>`<div class="cl-row">${a.join('')}</div>`,panel=(html,extra='')=>`<section class="cl-box ${extra}">${html}</section>`
const btn=(t,act,style='')=>`<button type="button" class="cl-btn ${style}" data-cl-act="${clean(act)}">${t}</button>`
const a=(h,t,cl='')=>`<a class="cl-btn ${cl}" href="#${clean(h)}">${t}</a>`,link=(h,t)=>`<a class="cl-link" href="#${clean(h)}">${t}</a>`,pill=v=>`<span class=cl-pill>${v}</span>`
const hub=(route,i,tail='')=>'hub/'+route+'/'+i+(tail===''?'':'/'+tail)
const lessonURL=(i,j)=>'lesson/'+i+'/'+j,readingURL=(i,j)=>'reading/'+i+'/'+j
function file(name,text,type='text/markdown'){const url=URL.createObjectURL(new Blob([text],{type}));download(name,url);setTimeout(()=>URL.revokeObjectURL(url),20000)}
function picker(i,id='cl-course'){return `<select aria-label="Course" id="${id}">${courses.map((c,q)=>[plain(c.title),q]).sort(([a],[b])=>a.localeCompare(b)).map(([t,q])=>`<option value="${q}"${q===i?' selected':''}>${clean(t)}</option>`).join('')}</select>`}
const post=(msg)=>{let x=$('cl-toast');if(!x){x=document.createElement('aside');x.id='cl-toast';x.setAttribute('role','status');document.body.append(x)}x.textContent=msg;x.hidden=false;clearTimeout(post.timer);post.timer=setTimeout(()=>x.hidden=true,2600)}
const shuffle=items=>{const cp=[...items];for(let n=cp.length-1;n>0;n--){let x=Math.floor(Math.random()*(n+1));[cp[n],cp[x]]=[cp[x],cp[n]]}return cp}
function shell(route,i,html){
 $('app').innerHTML=`<div class="cl-hub"><div class=cl-tabs>${Object.entries(pages).map(([r,t])=>`<a ${route===r?'aria-current=page':''} href="#${hub(r,i)}">${t}</a>`).join('')}</div><div class="cl-head"><h1>${pages[route]}</h1>${picker(i)}</div><div id=cl-stage>${html}</div></div>`
 $('cl-course').onchange=e=>{prefs({course:+e.target.value});location.hash=hub(route,+e.target.value)}
}
function term(t){return `<div class=cl-tools>${btn(get('card.'+t.id)?'Added to flashcards':'Save as flashcard','add '+t.id)}${a(hub('reviewcards',t.i),'Study cards')}</div>`}
function lesson(i,j){
 const id=k(i,j),mark=get('mark.'+id),both=[0,1].every(x=>get('card.'+id+'-'+x))
 return `<div class=cl-tools>${btn(mark?'Remove bookmark':'Bookmark','mark '+i+' '+j)}${btn(both?'Saved key terms':'Save key terms','terms '+i+' '+j)}${a(hub('journal',i,j),'Notebook')}${a(hub('test',i,'lesson/'+j),'Quick quiz')}${review(i,attempts(i)).missed.some(t=>t.j===j)?a(hub('test',i,'retry/'+j),'Retry this lesson','cl-go'):''}</div>`
}
function clip(i,j,text){
 if(!String(text??'').trim())return false
 if(!courseOK(i)){i=current();j=null}
 const id=unique(),ok=put('clip.'+id,{i,j:course(i).lessons[j]?j:null,id,text:String(text),at:now()})
 if(ok)post('Saved to '+plain(course(i).title)+' notes')
 return ok
}
function card(id,i,j,front,back,more={}){
 if(get('card.'+id))return true
 return put('card.'+id,{id,i,j,front,back,at:now(),due:now(),stage:0,reviews:0,lapses:0,...more})
}
function addTerm(id){
 const t=lexById.get(id)
 return t&&card(id,t.i,t.j,t.name,t.short,{term:id})
}
function addLesson(i,j){
 const [,,,question,answer]=unit(i,j)
 return card('recall-'+k(i,j),i,j,plain(question),plain(answer))
}
const cardDue=cards=>cards.filter(c=>c.due<=now()).sort((a,b)=>a.due-b.due)
let actions={}
const roadmap=[
 [3,18,2],[14,17,29],[23,5],[36,29],[15,16,17],[2,32],[17,13],[16,19],[24,17],[27,30,31],[27,35],[15,34],[30,49,48],[6],[32,27],[16,11],[17,18],[],[17],[15,16,17],[15,18],[17,22],[17],[6,2],[8],[13,21],[17,18],[10],[27],[32],[17,9],[27,6],[14],[18,17],[16,18],[10],[3,17],[3],[37],[3],[17,3],[0,3],[17,21],[17,36],[21],[3],[3,40],[3],[12],[17],[10,21],[3],[17,26],[24,5]
]
const grades=['Unfamiliar','Introduced','Understood','Applied','Proficient','Mastered']
const attempts=i=>list('attempt',i)
// Attempts are newest first. Older records saved the prompt and solution but no term ID.
function termOf(i,t){
 if(t.type!=='term')return
 const exact=lexById.get(t.term)
 if(exact?.i===i&&exact.j===t.j)return exact
 const matches=lexCourses[i].filter(x=>x.j===t.j&&x.short===t.question)
 return matches.find(x=>x.name===t.solution?.split('\n')[0])||matches[0]
}
function review(i,log=attempts(i)){
 const latest=new Map(),wins=new Map(),delayed=new Set(),seen=new Set()
 for(const t of log){
  if(!['scenario','term','written','figure'].includes(t.type)||!Number.isInteger(t.j)||!unit(i,t.j)||sec(i,t.j)!==t.n)continue
  const term=termOf(i,t)
  if(t.type==='term'&&!term)continue
  const key=[t.n,t.j,t.type,term?.id||t.question].join('/')
  if(!latest.has(key))latest.set(key,t)
  if(t.ok&&!t.hint){
   if(!wins.has(key))wins.set(key,t.at)
   if(wins.get(key)-t.at>=7*DAY)delayed.add(t.n)
  }
 }
 const missed=[],due=[]
 for(const t of latest.values()){
  if(t.type==='scenario'){
   // Legacy project challenges count attempts separately, without a timestamp.
   const score=s.tests?.[i]?.[t.j]
   seen.add(t.n)
   if(score&&(score.attempts>t.challengeCount||(t.challengeCount===undefined&&!score.correct))){
    if(!score.correct)missed.push({n:t.n,j:t.j,type:'scenario'})
    continue
   }
  }
  if(!t.ok||t.hint)missed.push(t)
  else if(t.at<=now()-7*DAY)due.push(t)
 }
 course(i).projects.forEach((p,n)=>{
  if(!seen.has(n)&&s.tests?.[i]?.[p.start]?.correct===false)missed.push({n,j:p.start,type:'scenario'})
 })
 return {missed,due,delayed}
}
function retryFor(i){return courseOK(i)?review(i).missed[0]?.j??null:null}
function evidence(i,n,log=attempts(i),reviews=review(i,log)){
 const p=proj(i,n),tries=log.filter(l=>l.n===n),score=s.tests?.[i]?.[p.start],done=projectCount(i,p)
 const papers=list('version',i).filter(w=>w.n===n),latest=papers[0]
 let level=done||score||tries.length||papers.length?1:0
 if(score?.correct||tries.some(t=>t.ok&& !t.hint))level=2
 if(level===2&&latest?.rubric?.slice(0,2).every(Boolean)&&latest.draft?.trim())level=3
 if(level===3&&latest.review?.trim()&&latest.rubric[2]&&papers.length>=2)level=4
 const delayed=reviews.delayed.has(n)
 if(level===4&&delayed&&latest.rubric[3])level=5
 const retry=reviews.missed.find(t=>t.n===n)
 return {level,done,tries,papers,retry,delayed,score}
}
function nextStep(i){
 const cs=course(i),retry=retryFor(i)
 if(retry!==null)return [retry,'Review a missed concept',`Revisit ${cs.projects[sec(i,retry)].field} and try the question again without a hint.`,true]
 const position=window.CurioHome?.state(i)
 if(position&&!position.finished)return [position.j,position.resume?'Pick up here':position.active?'Next lesson':'Start here',cs.projects[sec(i,position.j)].field,false]
 const j=s.last?.[0]===i&&!s.done[k(...s.last)]?s.last[1]:cs.lessons.findIndex((l,j)=>!s.done[k(i,j)])
 return j<0?[0,'Revisit the course','All lessons are marked complete. Check what you can do without notes.',false,true]:[j,j===0?'Start here':'Continue studying',cs.projects[sec(i,j)].field,false]
}
function today(i){
 const [j,heading,why,retry,finished]=nextStep(i),cs=course(i),{quiet,goal=3,badges=false}=pref(),cards=list('card',i),all=cardDue(list('card')),d=all.length,log=attempts(i)
 const place=window.CurioHome?.state(i),resume=place?.resume&&!retry&&!finished
 const openHere=resume?'<a data-resume class="cl-btn cl-go" href="'+clean(place.dest)+'">Resume →</a>':a(finished?hub('test',i):lessonURL(i,j),finished?'Assess my skills':'Open lesson →','cl-go')
 let hero=`<div class=cl-focus>${courseScene(i)}<div>${label(heading+' · '+cs.title)}<h2>${resume?txt(place.title):unit(i,j)[0]}</h2><p>${why}</p>${row(openHere,resume&&place.dest.startsWith('#reading/')?a(lessonURL(i,j),'Lesson & practice'):a(readingURL(i,j),'Read in depth'),retry?a(hub('test',i,'retry'),'Retry mistakes'):'')}</div></div>`
 const active=new Set([...attempts(null),...list('card'),...list('version')].filter(t=>t.at>now()-7*DAY&&(t.reviews===undefined||t.reviews>0)).map(t=>yy(t.at)))
 let prompt=lexCourses[i].find(t=>t.j===j)
 const daily=panel(label('Recall')+`<h3>${d?'Review '+(quiet?'your cards':d+' due card'+(d===1?'':'s')):cards.length?'Reviews up to date':'Make a first card'}</h3><p>${d?'Start with the oldest due card across all courses.':cards.length?'Practice before the next review or take a break.':'Learn the meaning of “'+clean(prompt.name)+'” and test yourself tomorrow.'}</p>`+row(d?a(hub('reviewcards',all[0].i),'Start review','cl-go'):!cards.length?btn('Add “'+clean(prompt.name)+'”','add '+prompt.id):'',a(hub('reviewcards',i),'My cards')))
 const ch=panel(label('One challenge')+`<h3>Explain it from memory</h3><p>${unit(i,j)[3]}</p>`+a(hub('test',i,'lesson/'+j),'Try without notes'))
 let track=quiet?'':panel(label('Study rhythm')+`<h3>${active.size} active days in the last week</h3><p>Count a review, a quiz attempt or a saved project version. Your goal is ${goal} days. No streaks or penalties.</p><progress aria-label="Weekly goal" max="${goal}" value="${Math.min(active.size,goal)}"></progress>`+row(pill(count(i)+' lessons marked done'),pill(log.filter(x=>x.ok&&!x.hint).length+' unaided answers'),pill(cards.length+' cards'))+(badges?`<p>${log.filter(x=>x.ok&&!x.hint).length*10+list('version',i).length*20} XP in this course · 10 per unaided correct answer and 20 per project version.</p>`+row(log.some(x=>x.ok&&!x.hint)?pill('First recall'):'',cards.some(x=>x.stage>=3)?pill('Long memory'):'',list('version',i).length?pill('First edition'):''):''))
 const linked=roadmap[i]||[]
 const finishedChapters=cs.projects.findIndex(p=>projectCount(i,p)<p.len),n=finishedChapters===-1?cs.projects.length-1:finishedChapters
 return hero+`<div class="cl-grid">${quiet?'':daily+ch}${track}${quiet?'':panel(label('Project in focus')+`<h3>${proj(i,n).name}</h3><p>${proj(i,n).brief}</p>`+row(a(hub('portfolio',i,n),'Open portfolio'),a('project/'+i+'/'+n,'Project brief')))}</div>`+
 `<details class=cl-box><summary>Study preferences</summary><p>Quiet mode keeps only the suggested lesson on this page.</p>${row(btn(quiet?'Turn off quiet mode':'Turn on quiet mode','quiet'),btn(badges?'Hide XP':'Enable XP','badges'),`<label>Days per week <select id=cl-goal>${Array.from({length:7},(_,z)=>`<option${z+1===goal?' selected':''}>${z+1}</option>`).join('')}</select></label>`)}</details>`+
 (quiet?'':row(a('course/'+i,'Course outline'),a('plan/'+groupFor(i),'Study program'),...linked.map(x=>a(hub('skills',x),course(x).title))))
}
function skills(i){
 let log=attempts(i),reviews=review(i,log)
 return panel(label('Recommended connections')+`<h3>${course(i).title}</h3><p>Explore related foundations or start here. All branches are open.</p>`+row(...(roadmap[i]||[]).map(z=>a(hub('skills',z),course(z).title)),a(hub('test',i,'placement'),'Take placement check','cl-go')))+
 `<details class=cl-box><summary>How the six levels work</summary><p>These are self-study milestones. A checkmark alone can only reach Introduced.</p><ol start="0">${['No evidence yet.','Complete a lesson or try a question.','Answer correctly without a hint or pass a project challenge.','Save a draft meeting the first two rubric criteria.','Save a revised version and explain your changes.','Defend a transfer to a new setting and answer the same question unaided at least seven days apart.'].map((s,j)=>`<li><strong>${grades[j]}</strong> · ${s}</li>`).join('')}</ol><p>Project criteria and written responses are self-rated. Mastery is a personal estimate.</p></details>`+
 `<div class=cl-tree>${course(i).projects.map((p,n)=>{
 const {level,done,tries,papers,retry,delayed,score}=evidence(i,n,log,reviews),j=retry?.j??tries[0]?.j??p.start
 return `<section class="cl-node ${retry?'cl-retry':''}">${label(p.level+' · '+grades[level])}<h3>${p.field}</h3><div class=cl-gauge aria-label="Stage ${level} of 5">${Array.from({length:5},(_,z)=>`<i class="${z<level?'cl-lit':''}"></i>`).join('')}</div><p>${p.name}</p>`+
 (retry?`<p>Recommended refresher · ${link(readingURL(i,j),unit(i,j)[0])}${j>0?' or '+link(lessonURL(i,j-1),'previous lesson'):''}</p>`:'')+
 row(a('project/'+i+'/'+n,'Explore'),a(hub('test',i,'field/'+n),'Check skill'),a(hub('portfolio',i,n),'Show work'))+`<details><summary>Evidence and lessons</summary><p>${done} lessons done · ${tries.filter(x=>x.ok&&!x.hint).length} unaided correct · ${papers.length} portfolio versions · ${delayed?'Delayed recall recorded':'Delayed recall pending'}</p>${score?`<p>Project challenge · ${score.correct?'Correct':'Revisit'}</p>`:''}${course(i).lessons.slice(p.start,p.start+p.len).map((l,x)=>`<div>${link(lessonURL(i,p.start+x),l[0])}</div>`).join('')}</details></section>`
 }).join('')}</div>`+row(a(hub('test',i),'Assessments'),btn('Export study record','record '+i))
}


const modeNames={placement:'Placement check',mid:'Midterm',final:'Course final',written:'Short answers',open:'Open book',retry:'Review mistakes',retention:'Delayed check',lesson:'Lesson check',field:'Skill check'}
let run=null
function test(i,mode,z){
 const c=course(i),log=attempts(i),keys=c.projects.map((p,n)=>n),{missed,due}=review(i,log)
 if(!Object.hasOwn(modeNames,mode)){
 const pick=(m,d)=>panel(label(m==='written'||m==='open'?'Self-assessment':'Mixed questions')+`<h3>${modeNames[m]}</h3><p>${d}</p>`+a(hub('test',i,m),'Start →'))
 return `<p>Try a scenario, recall a definition or explain your reasoning. Review cards are automatically created for missed answers.</p>`+row(missed.length?a(hub('test',i,'retry'),'Retry '+missed.length+(missed.length===1?' question':' questions'),'cl-go'):'',due.length?a(hub('test',i,'retention'),'Review older topics','cl-go'):'',a('exam/'+i,'Project challenges'),a('plan/'+groupFor(i),'Program exams'))+
 `<div class=cl-grid>${pick('placement','One sampled question per area. Find your starting point.')}${pick('mid','Review concepts and applications in the first half of the course.')}${pick('final','Two questions per field, then a separate practical defense.')}${pick('written','Explain a concept before comparing it with a model answer.')}${pick('open','Interpret one figure per field. Use the cited reading if necessary.')}</div>`+
 (missed.length?panel(label('Review before retrying')+missed.slice(0,5).map(t=>`<p>${clean(t.question||plain(proj(i,t.n).case[0]))}<br>${link(readingURL(i,t.j),unit(i,t.j)[0])} · ${link(hub('test',i,'retry/'+t.j),'Retry this lesson')}</p>`).join('')):'')+
 panel(label('Recent answers')+(!log.length?'<p>Your first attempt will appear here.</p>':log.slice(0,20).map(t=>`<details><summary>${stamp(t.at)} · ${t.ok?'Correct':'Retry'}${t.hint?' · Supported':''} · ${proj(i,t.n).field}</summary><p>${clean(t.question)}</p><p>Your answer · ${clean(t.response)}</p><p>${clean(t.solution)}</p>${link(readingURL(i,t.j),'Review explanation')}</details>`).join('')))
 }
 const questions=[],targeted=mode==='retry'||mode==='retention'
 const queue=mode==='retry'?missed.filter(t=>!Number.isInteger(z)||t.j===z):mode==='retention'?due:keys.map(n=>({n}))
 for(const target of queue){
  const n=target.n,p=proj(i,n)
  if(mode==='field'&&n!==z||mode==='lesson'&&n!==sec(i,z)||mode==='mid'&&n>=Math.ceil(keys.length/2))continue
  const j=targeted?target.j:mode==='lesson'?z:p.start+Math.floor(Math.random()*p.len)
  const [,,,q,ans]=unit(i,j),[problem,right,b,d,why]=p.case
  const t=termOf(i,target)||shuffle(lexCourses[i].filter(x=>x.j===j))[0],opts=shuffle(lexCourses[i].filter(x=>x.name!==t.name)).slice(0,3)
  const termQ={n,j,type:'term',question:t.short,choices:shuffle([t,...opts].map(v=>v.name)),right:t.name,why:texts[i][j][t.side===1?5:4],term:t.id}
  const projectQ={n,j:p.start,type:'scenario',question:plain(problem),right:plain(right),choices:shuffle([right,b,d].map(plain)),why:plain(why)}
  const written={n,j,type:'written',question:plain(q),right:plain(ans)}
  const figure={n,j,type:'figure',question:figures[i][j][3],right:figures[i][j][4]}
  if(mode==='placement')questions.push(projectQ)
  else if(mode==='lesson')questions.push(written,termQ)
  else if(mode==='written')questions.push(written)
  else if(mode==='open')questions.push(figure)
  else if(targeted)questions.push(({scenario:projectQ,term:termQ,written,figure})[target.type])
  else questions.push(projectQ,termQ)
 }
 if(!questions.length)return test(i)
 run={i,mode,qs:mode==='lesson'||targeted?questions:shuffle(questions),at:0,results:[]}
 return question()
}
function question(){
 const {i,mode,qs,at}=run,q=qs[at],figure=q.type==='figure'
 return panel(label(modeNames[mode]+' · '+(at+1)+' / '+qs.length)+`<progress aria-label="Questions answered" value="${at}" max="${qs.length}"></progress>`+
 (figure?`<figure class=studyPic>${textbookFigure(figures[i][q.j][1])}</figure>`:'')+(q.type==='term'?'<p>Which term fits this definition?</p>':'')+`<h3>${clean(q.question)}</h3><div id=cl-answer>`+(q.choices?`<div class=cl-options>${q.choices.map((v,j)=>btn(clean(v),'answer '+j)).join('')}</div>`:`<textarea aria-label="Answer" id=cl-response placeholder="Write your reasoning here."></textarea>${btn('Compare with model answer','reveal','cl-go')}`)+`<details id=cl-hint><summary>${figure?'Reading and source':'Show a hint'}</summary><p>${clean(readingFor(i,q.n,q.j-proj(i,q.n).start).why)}</p>${citeTopic(i,q.n,q.j-proj(i,q.n).start,'Read more')}</details><small>Opening the hint or using the open-book mode counts as supported practice.</small></div>`)+row(a(hub('test',i),'End session'))
}
function finish(){
 const {i,mode,results}=run,correct=results.filter(t=>t.ok&&!t.hint),missed=results.filter(t=>!t.ok||t.hint).sort((a,b)=>a.j-b.j),first=missed[0]
 return panel(label(modeNames[mode]+' · Results')+`<h2>${correct.length} of ${results.length} unaided</h2><p>${results.filter(t=>t.ok&&t.hint).length} supported successes. Written and visual answers are self-rated. A single sample per area cannot certify mastery.</p>`+
 (first?`<h3>Begin with ${proj(i,first.n).field}</h3><p>${link(readingURL(i,first.j),unit(i,first.j)[0])}</p>`:'<p>Try applying one idea in your own project.</p>')+row(a(hub('skills',i),'See skill map','cl-go'),first?a(hub('reviewcards',i),'Review cards'):'',a(hub('test',i),'Other checks')))+
 (mode==='final'?panel(label('Practical defense')+`<p>${critique[i]}</p>`+a(hub('portfolio',i),'Defend a project')):'')+
 results.map(t=>`<details class=cl-box><summary>${t.ok?'Correct':'Review'} · ${proj(i,t.n).field}${t.hint?' · Supported':''}</summary><p>${clean(t.question)}</p><p>${clean(t.solution)}</p></details>`).join('')
}
function answer(which){
 if(!run||!$('cl-answer'))return
 const {qs,i,mode,at}=run,q=qs[at],text=q.choices?q.choices[which]:$('cl-response').value.trim()
 if(!text){post('Write an answer before comparing.');return}
 const ok=q.choices?text===q.right:which===1,hint=mode==='open'||!!q.hint,id=unique()
 const solution=q.right+(q.why?'\n'+q.why:'')
 const item={id,i,n:q.n,j:q.j,type:q.type,at:now(),mode,question:q.question,solution,response:text,ok,hint}
 if(q.term)item.term=q.term
 if(q.type==='scenario')item.challengeCount=s.tests?.[i]?.[q.j]?.attempts||0
 if(!put('attempt.'+id,item))return
 run.results.push(item)
 if(!ok||hint){
  if(q.term)addTerm(q.term)
  else card('miss-'+i+'-'+q.j+'-'+q.type,i,q.j,q.question,solution,{figure:q.type==='figure'})
 }
 $('cl-answer').innerHTML=`<div role=status><p>${ok?'Correct':'Review this idea'}${hint?' · Supported':''}</p><p>${clean(q.right)}</p>${q.why?`<p>${clean(q.why)}</p>`:''}${q.term&&!ok?`<p>${clean(text)} · ${clean(lexCourses[i].find(t=>t.name===text)?.short)}</p>`:''}${citeTopic(i,q.n,q.j-proj(i,q.n).start,'Check the source')}</div>`+row(btn(at===qs.length-1?'See results':'Continue','advance','cl-go'),(!ok||hint)?pill('In your flashcards'):'')
}
document.addEventListener('toggle',e=>{if(run&&e.target.id==='cl-hint'&&e.target.open)run.qs[run.at].hint=true},true)
function cardEditor(c){
 return `<label>Front<textarea data-front rows=2>${clean(c.front)}</textarea></label><label>Back<textarea data-back rows=3>${clean(c.back)}</textarea></label>`+row(btn('Save card','editcard '+c.id),btn('Delete','deletecard '+c.id))
}
function cardsPage(i,practice=''){
 const cards=list('card',i),due=cardDue(cards),today=cards.filter(c=>c.reviews&&yy(c.at)===yy(now())).length
 let c=due[0]||(practice==='extra'?shuffle(cards)[0]:null)
 let result=row(pill(due.length+' due'),pill(today+' reviewed today'),pill(cards.length+' in this course'))
 if(c){
 result+=panel(label(due.length?'Active recall':'Extra practice · Schedule unchanged')+(c.figure?`<figure class=studyPic>${textbookFigure(figures[i][c.j][1])}</figure>`:'')+`<h2>${clean(c.front)}</h2>`+btn('Reveal answer','flip','cl-go')+`<div id=cl-back hidden><p class=cl-pre>${clean(c.back)}</p>`+row(c.term?a('term/'+c.term,'Full explanation'):'',Number.isInteger(c.j)?a(readingURL(i,c.j),'Review lesson'):'')+
 (due.length?`<p>When should this come back?</p>`+row(btn('Again · 10 min','rate '+c.id+' 0'),btn('Hard · 1 day','rate '+c.id+' 1'),btn('Good · '+interval(c,2)+' d','rate '+c.id+' 2','cl-go'),btn('Easy · '+interval(c,3)+' d','rate '+c.id+' 3')):btn('Another card','extra'))+'</div>','cl-card')
 }else if(cards.length){
 const next=cards.slice().sort((a,b)=>a.due-b.due)[0]
 result+=panel(label('Up to date')+`<h3>Next review · ${new Date(next.due).toLocaleString()}</h3>`+row(a(hub('reviewcards',i,'extra'),'Practice early'),btn('Refresh queue','refresh')))
 }else result+=panel(label('Your first deck')+`<h3>${proj(i,0).field}</h3><p>Add a set of terms or build a card from your own question below. Missed quiz answers are added automatically.</p>`+btn('Add first topic','deck '+i+' 0','cl-go'))
 return result+`<details class=cl-box><summary>Add a custom card</summary><label>Front<textarea id=cl-front rows=2></textarea></label><label>Back<textarea id=cl-ownback rows=3></textarea></label>${btn('Create card','custom','cl-go')}</details><details class=cl-box><summary>Import terms and lesson questions</summary>`+course(i).projects.map((p,n)=>`<h3>${p.field}</h3>`+row(btn('Vocabulary','deck '+i+' '+n),btn('Recall questions','recall '+i+' '+n))).join('')+`</details>`+
 (cards.length?`<section class=cl-box><h3>Manage cards</h3>${row(btn('Export TSV','cardsfile'))}${cards.map(c=>`<details><summary>${clean(c.front.slice(0,115))} · ${stamp(c.due)}</summary><p>${c.reviews} reviews · ${c.lapses} misses</p>${cardEditor(c)}</details>`).join('')}</section>`:'')+
 panel(label('Review schedule')+'<p>Recall before revealing. Good answers progress through 1, 3, 7, 14, 30, 60 and 120 days. Easy skips one interval. Hard returns tomorrow. Again resets the sequence and returns in ten minutes.</p>')
}
function interval(c,x){return [1,3,7,14,30,60,120][Math.min(6,c.stage+(x===3?1:0))]}


function noteRecords(i){
 return course(i).lessons.map((l,j)=>{
  const id=k(i,j),n=sec(i,j),r=readingFor(i,n,j-proj(i,n).start)
  return {i,j,id,title:plain(l[0]),source:r.source.join(' · '),detail:r.section,body:s.notes[id]||'',mark:get('mark.'+id),fig:get('fig.'+id,''),attempt:s.caseNotes?.[id]||'',prediction:s.predictions?.[id]||'',response:s.responses?.[id]||'',links:get('links.'+id,[])}
 })
}
function noteMenu(id){
 return `<select aria-label="Link another lesson" id="cl-link-${id}"><option value="">Connect to…</option>${courses.map((c,q)=>`<optgroup label="${txt(c.title)}">${c.lessons.map((l,j)=>id===k(q,j)?'':`<option value="${k(q,j)}">${txt(l[0])}</option>`).join('')}</optgroup>`).join('')}</select>`
}
function noteEditor(v){
 const {id,i,j,body,fig,attempt,prediction,response,source,detail,links}=v,vis=figures[i][j]
 return `<p>${clean(source)} · ${clean(detail)}</p><label>Lesson notes<textarea data-cl-note="${id}" placeholder="Describe the main idea, an example and something you still wonder about.">${clean(body)}</textarea></label><small>Saved as you type. Also available under Independent practice.</small>`+
 row(a(lessonURL(i,j),'Return to lesson'),btn('Card from notes','notecard '+id),btn('Add recall card','addrecall '+i+' '+j),btn(v.mark?'Remove bookmark':'Bookmark','mark '+i+' '+j))+
 `<details><summary>Annotate figure · ${clean(vis[0])}</summary><figure class=studyPic>${textbookFigure(vis[1])}</figure><label>Figure annotations<textarea data-cl-fig="${id}" placeholder="Locate the evidence in this image. What does it show?">${clean(fig)}</textarea></label></details>`+
 ([attempt,prediction,response].some(Boolean)?`<details><summary>My earlier reasoning</summary>${[['Case study',attempt],['Figure prediction',prediction],['Response',response]].map(([h,p])=>p?`<h3>${h}</h3><p class=cl-pre>${clean(p)}</p>`:'').join('')}</details>`:'')+
 `<details${links.length?' open':''}><summary>Connected notes</summary>`+links.map(x=>{
  const [a,b]=x.split('-').map(Number)
  return row(link(hub('journal',a,b),course(a).title+' / '+unit(a,b)[0]),btn('Unlink','unlink '+id+' '+x))
 }).join('')+row(noteMenu(id),btn('Connect','connect '+id))+'</details>'
}
function journal(i,z){
 const data=noteRecords(i),clips=list('clip',i),locked=Number.isInteger(z)&&!!data[z]
 const active=data.filter(v=>v.body||v.fig||v.attempt||v.response||v.mark||v.prediction||v.links.length||clips.some(t=>t.j===v.j))
 const ready=locked?[data[z]]:active
 const picked=locked?clips.filter(t=>t.j===z):clips
 const linksMap=active.filter(t=>t.links.length)
 return row(a(hub('journal',i),'All entries'),btn('Export Markdown','notesfile'),btn('Print or save PDF','print'))+
 panel(label('Write')+row(`<select id=cl-notepick aria-label="Choose lesson to write about">${data.map(v=>`<option value=${v.j}${z===v.j?' selected':''}>${clean(v.title)}</option>`).join('')}</select>`,btn('Open notes','notepick'))+
 `<label>Course notebook<textarea rows=3 data-cl-log="${i}" placeholder="Capture an idea or connect two chapters.">${clean(get('log.'+i,''))}</textarea></label><small>Use Markdown for headings and lists in your exported notes. Saved as you type.</small>`)+
 (linksMap.length?`<details class="cl-box"><summary>Connection map</summary>${linksMap.map(v=>`<div class=cl-branch>${link(hub('journal',i,v.j),clean(v.title))}<div>${v.links.map(x=>{const [a,b]=x.split('-').map(Number);return `<div>${link(hub('journal',a,b),course(a).title+' · '+unit(a,b)[0])}</div>`}).join('')}</div></div>`).join('')}</details>`:'')+
 (locked?'':'<input type=search id=cl-search aria-label="Search this notebook" placeholder="Search notes, titles, highlights, sources or annotations">')+
 (ready.length?ready.map(v=>`<details class="cl-box cl-filter" ${locked?'open':''}><summary>${v.mark?'Bookmarked · ':''}${clean(v.title)}</summary>${locked?noteEditor(v):`<p class=cl-pre>${clean(v.body||v.fig||v.attempt||v.prediction||v.response||v.source)}</p>${a(hub('journal',i,v.j),'Open entry →')}<span hidden>${clean([v.fig,v.source,v.attempt,v.prediction,v.response].join(' '))}</span>`}</details>`).join(''):'<p>Choose a lesson above to add notes. Your saved passages and bookmarked lessons appear here.</p>')+
 picked.map(x=>`<section class="cl-box cl-filter">${label('Saved passage · '+stamp(x.at))}<h3>${x.j===null?course(i).title:unit(i,x.j)[0]}</h3><blockquote class=cl-pre>${clean(x.text)}</blockquote><label>My annotation<textarea rows=2 data-cl-clip="${x.id}">${clean(x.annotation||'')}</textarea></label>`+row(x.j===null?'':link(readingURL(i,x.j),'Read in context'),btn('Make card','clipcard '+x.id),btn('Delete','dropclip '+x.id))+'</section>').join('')+`<p id=cl-missing hidden>No entries match your search.</p>`
}
function notesMarkdown(i){
 const rows=noteRecords(i)
 return ['# '+plain(course(i).title),get('log.'+i,''),...rows.filter(v=>v.body||v.mark||v.prediction||v.response||v.fig||v.links.length||v.attempt).map(v=>['## '+v.title+(v.mark?' (bookmarked)':''),v.source+' · '+v.detail,v.body,v.fig?'Figure · '+figures[i][v.j][0]+'\n\n'+v.fig:'',v.attempt,v.prediction,v.response,...v.links.map(x=>{const [a,b]=x.split('-');return 'Related · '+plain(course(a).title)+' / '+plain(unit(a,b)[0])})].filter(Boolean).join('\n\n')),...list('clip',i).map(c=>['## '+(c.j===null?'Saved passage':plain(unit(i,c.j)[0]))+' · '+stamp(c.at),'> '+c.text.split('\n').join('\n> '),c.annotation||''].join('\n\n'))].join('\n\n')
}
const criteria=['I made the work independently and can show the result.','I checked the result against a reference and recorded the source.','I revised the work after feedback and explained the change.','I applied the idea to an unfamiliar case and defended its limits.']
function portfolio(i,z){
 const cs=course(i),versions=list('version',i)
 if(!Number.isInteger(z)||!cs.projects[z])return row(a('plan/'+groupFor(i),'Capstone and program'),btn('Export portfolio','projectfile'))+
 `<div class=cl-grid>${cs.projects.map((p,n)=>{
 const id=k(i,n),items=versions.filter(v=>v.n===n),working=s.portfolio[id]
 return panel(label(p.field)+`<h3>${p.name}</h3><p>${p.brief}</p>`+row(pill(items.length+' versions'),pill(working?.draft?'Draft saved':'Start a draft'))+row(a(hub('portfolio',i,n),'Open studio →','cl-go'),a('project/'+i+'/'+n,'Brief')))
 }).join('')}</div>`
 const n=z,p=proj(i,n),id=k(i,n),w=s.portfolio[id]??={},rubric=get('rubric.'+id,[]),prev=versions.filter(v=>v.n===n)
 return row(a(hub('portfolio',i),'All projects'),a('project/'+i+'/'+n,'Project & readings'),a(hub('skills',i),'Evidence'))+
 panel(label(p.field+' · '+p.level)+`<h2>${p.name}</h2><p>${p.brief}</p><details><summary>Project milestones</summary><ol>${cs.lessons.slice(p.start,p.start+p.len).map((l,j)=>`<li>${link(lessonURL(i,p.start+j),l[0])}<br>${l[2]}</li>`).join('')}</ol></details>`)+
 panel(label('Working copy')+`<label>Draft or reference to your project<textarea id=cl-draft rows=6>${clean(w.draft||'')}</textarea></label><p>${critique[i]}</p><p>${standards[n]||standards[1]}</p><label>Evidence, sources, feedback and revisions<textarea id=cl-review rows=5>${clean(w.review||'')}</textarea></label><small>Your working copy is shared with the project notebook. Include references to files you keep separately.</small>`+
 `<h3>Self-review</h3>${criteria.map((criterion,x)=>`<label class=cl-check><input type=checkbox data-cl-rubric="${x}"${rubric[x]?' checked':''}>${criterion}</label>`).join('')}`+row(btn('Save version','version '+n,'cl-go'),btn('Export project','projectfile '+n)))+
 panel(label('Revision history')+(prev.map((v,x)=>`<details><summary>Version ${prev.length-x} · ${new Date(v.at).toLocaleString()}</summary><p class=cl-pre>${clean(v.draft)}</p><p class=cl-pre>${clean(v.review)}</p>${v.rubric.map((r,n)=>r?`<p>${criteria[n]}</p>`:'').join('')}${btn('Restore to working copy','restore '+v.id)}</details>`).join('')||'<p>Save your first version to keep a dated copy. Further edits only affect the working copy.</p>'))
}
function projectFile(i,z){
 const versions=list('version',i)
 const md=course(i).projects.map((p,n)=>{
  if(Number.isInteger(z)&&n!==z)return ''
  const id=k(i,n),w=s.portfolio[id]||{}
  return ['## '+plain(p.name),plain(p.brief),'### Working copy',w.draft,w.review,...versions.filter(v=>v.n===n).map((v,x)=>['### Snapshot · '+new Date(v.at).toLocaleString(),v.draft,v.review,...v.rubric.map((y,x)=>y?'- '+criteria[x]:'')].filter(Boolean).join('\n\n'))].filter(Boolean).join('\n\n')
 }).filter(Boolean).join('\n\n')
 file('Portfolio-'+i+'.md','# '+plain(course(i).title)+'\n\n'+md)
}
function record(i){
 const log=attempts(i)
 file('Study-record-'+i+'.md',['# '+plain(course(i).title),'Personal study record · '+stamp(now())+'\n\nSelf-ratings, course completion and objective scores are separate. This record does not confer academic credit.',...course(i).projects.map((p,n)=>{
 const v=evidence(i,n,log)
 return ['## '+plain(p.field)+' · '+grades[v.level],v.done+'/'+p.len+' lessons · '+v.papers.length+' saved versions · '+(v.delayed?'delayed check recorded':'awaiting delayed check'),...v.tries.map(t=>[stamp(t.at),t.type,t.type==='written'||t.type==='figure'?'self-rated':'automatic',t.ok?'correct':'review',t.hint?'supported':'unaided',t.question,t.response].join(' · '))].join('\n\n')
 })].join('\n\n'))
}


let state={i:4}
function show(route){
 const [,,id,tail,z]=location.hash.split('/')
 const i=courseOK(+id)?+id:window.CurioHome?.primary().i??(courseOK(s.last?.[0])?current():courseOK(pref().course)?pref().course:current())
 if(!Object.hasOwn(pages,route))route='today'
 state={i,route,tail,z:+z}
 run=null
 const view=({today,skills,test,reviewcards:cardsPage,journal,portfolio})[route]
 const html=route==='test'?view(i,tail,+z):route==='reviewcards'?view(i,tail):view(i,+tail)
 shell(route,i,html)
}
function re(){const pos=window.scrollY;show(state.route);scrollTo(0,pos)}
const replaceStage=html=>{$('cl-stage').innerHTML=html;$('cl-stage').scrollIntoView({block:'start'})}
function handle(el){
 const [action,x,y]=el.dataset.clAct.split(' '),{i,tail,route}=state
 const n=+tail,id=k(i,n)
 switch(action){
 case 'quiet':case 'badges':prefs({[action]:!pref()[action]});re();break
 case 'add':case 'terms':{
  let ok=action==='add'?addTerm(x):addTerm(k(x,y)+'-0')&&addTerm(k(x,y)+'-1')
  if(ok){el.textContent='Saved to flashcards';post('Open Flashcards to review.')}
  break
 }
 case 'mark':{
  const key='mark.'+k(x,y)
  if(get(key)){drop(key);el.textContent='Bookmark'}
  else if(put(key,true)){el.textContent='Remove bookmark';post('Bookmarked in Notebook')}
  break
 }
 case 'reveal':{
  if(!$('cl-response').value.trim()){post('Write an answer first.');return}
  $('cl-response').readOnly=true
  run.qs[run.at].hint=!!$('cl-hint').open||!!run.qs[run.at].hint
  $('cl-hint').remove()
  el.outerHTML=`<p class=cl-pre>${clean(run.qs[run.at].right)}</p><small>Does your response cover the key reasoning and conclusion?</small>`+row(btn('Needs work','answer 0'),btn('I explained it','answer 1','cl-go'))
  break
 }
 case 'answer':answer(+x);break
 case 'advance':replaceStage(++run.at===run.qs.length?finish():question());break
 case 'flip':$('cl-back').hidden=false;el.hidden=true;break
 case 'rate':{
  let c=get('card.'+x)
  if(!c||c.due>now()){re();break}
  const grade=+y,next=grade===0?600000:grade===1?DAY:interval(c,grade)*DAY
  c.stage=grade===0?0:grade===1?Math.min(1,c.stage):Math.min(6,c.stage+grade-1)
  c.at=now();c.due=c.at+next;c.reviews++;if(!grade)c.lapses++
  if(put('card.'+x,c))replaceStage(cardsPage(i,tail))
  break
 }
 case 'extra':case 'refresh':replaceStage(cardsPage(i,tail));break
 case 'custom':case 'editcard':{
  const box=el.closest('details')
  const front=(x?box.querySelector('[data-front]'):$('cl-front')).value.trim(),back=(x?box.querySelector('[data-back]'):$('cl-ownback')).value.trim()
  if(!front||!back){post('Both sides need text.');return}
  const ok=x?put('card.'+x,{...get('card.'+x),front,back}):card(unique(),i,null,front,back)
  if(ok){re();post('Card saved.')}
  break
 }
 case 'deletecard':if(confirm('Remove this card and its review schedule?')){drop('card.'+x);re()}break
 case 'deck':case 'recall':{
  const p=proj(i,+y)
  const ok=action==='deck'?lexCourses[i].filter(t=>t.n===+y).every(t=>addTerm(t.id)):Array.from({length:p.len},(_,j)=>p.start+j).every(j=>addLesson(i,j))
  if(ok){re();post('Deck updated. Existing schedules were preserved.')}
  break
 }
 case 'cardsfile':{
  const encode=t=>String(t).replace(/[\t\n\r]+/g,' ').replace(/^([=+@-])/,"'$1")
  file('Study-cards-'+i+'.tsv',list('card',i).map(c=>[c.front,c.back].map(encode).join('\t')).join('\n'),'text/tab-separated-values')
  break
 }
 case 'notepick':location.hash=hub('journal',i,$('cl-notepick').value);break
 case 'notesfile':file('Notes-'+i+'.md',notesMarkdown(i));break
 case 'notecard':{
  const text=s.notes[x]?.trim()
  if(!text){post('Write a note to use as the answer.');break}
  const j=+x.split('-')[1]
  if(card(unique(),i,j,'Explain in your own words · '+plain(unit(i,j)[0]),text))post('Note added to flashcards.')
  break
 }
 case 'addrecall':if(addLesson(+x,+y))post('Recall card in deck.');break
 case 'clipcard':{
  const c=get('clip.'+x)
  const front=prompt('What question should this passage answer?')
  if(front?.trim()&&card(unique(),c.i,c.j,front.trim(),c.text))post('Passage added to flashcards.')
  break
 }
 case 'dropclip':if(confirm('Delete the saved passage and its annotation?')){drop('clip.'+x);re()}break
 case 'connect':case 'unlink':{
  const target=y||$('cl-link-'+x).value
  if(!target){post('Choose a lesson first.');break}
  for(const [a,b] of [[x,target],[target,x]]){
   const key='links.'+a,all=get(key,[])
   put(key,y?all.filter(t=>t!==b):[...new Set([...all,b])])
  }
  re();break
 }
 case 'version':{
  const w=s.portfolio[id]
  if(!w?.draft?.trim()){post('Include a draft or reference to your work first.');break}
  const version={id:unique(),i,n,at:now(),draft:w.draft,review:w.review||'',rubric:Array.from({length:4},(_,q)=>!!get('rubric.'+id,[])[q])}
  const last=list('version',i).find(t=>t.n===n)
  if(last&&last.draft===version.draft&&last.review===version.review){post('Add revised work or feedback before saving another copy.');break}
  if(put('version.'+version.id,version)){re();post('Version saved.')}
  break
 }
 case 'restore':{
  const v=get('version.'+x)
  if(v&&confirm('Replace the current working copy? Unsaved revisions will be lost.')){
   s.portfolio[id]={...s.portfolio[id],draft:v.draft,review:v.review};save()
   put('rubric.'+id,v.rubric);re()
  }
  break
 }
 case 'projectfile':projectFile(i,+x);break
 case 'record':record(+x);break
 case 'print':window.print();break
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-cl-act]')
 if(b)handle(b)
})
document.addEventListener('input',e=>{
 const el=e.target,{i,tail}=state,id=k(i,tail),d=el.dataset
 if(!d)return
 if(d.clNote){s.notes[d.clNote]=el.value;save()}
 if(d.clFig)put('fig.'+d.clFig,el.value)
 if(d.clLog)put('log.'+d.clLog,el.value)
 if(d.clClip){const key='clip.'+d.clClip;put(key,{...get(key),annotation:el.value})}
 if(d.clRubric!==undefined){const key='rubric.'+id,arr=get(key,[]);arr[+d.clRubric]=el.checked;put(key,arr)}
 if(el.id==='cl-draft'||el.id==='cl-review'){s.portfolio[id][el.id.slice(3)]=el.value;s.started[i]=true;save()}
 if(el.id==='cl-goal')prefs({goal:+el.value})
 if(el.id==='cl-search'){
  const needle=el.value.trim().toLowerCase(),all=[...document.querySelectorAll('.cl-filter')]
  all.forEach(node=>node.hidden=!(node.textContent+' '+(node.querySelector('textarea')?.value||'')).toLowerCase().includes(needle))
  $('cl-missing').hidden=!needle||all.some(t=>!t.hidden)
 }
})
window.CurioLearn={show,lesson,term,clip,retryFor,cardFromWork:(i,j,front,back)=>card(unique(),i,j,front,back)}

})();
