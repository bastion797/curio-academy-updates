const $=x=>document.getElementById(x),s=JSON.parse(localStorage.curio||'{"done":{},"notes":{},"code":{},"started":{}}'),save=()=>localStorage.curio=JSON.stringify(s),count=i=>courses[i].lessons.filter((_,j)=>s.done[i+'-'+j]).length
s.portfolio??={};s.pictures??={}
const book='<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none"><path d="M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20"/></svg>'
let filter='All',q=''
function links(i){return courses[i].refs.map((r,k)=>'<a class=line target=_blank rel=noopener href="https://'+urls[i][k]+'">'+((['Source · ','Tool · ','Reference · '][k]||'Further reading · '))+r+' ↗</a>').join('')}
function render(){
 const [page,a,b]=location.hash.slice(1).split('/'),i=+a,j=+b
 $('app').className=''
 renderPage()
 CurioDesk.route(page,i,j)
 CurioPackets.route(page,i,j)
 CurioManage.attach(page,i,j)
 if(['lesson','reading','course','project','unit','chapter','defense'].includes(page)&&courses[i])annotateVocabulary($('app'),i,['lesson','reading'].includes(page)?j:0)
 if(page==='seminar'&&workshops[i])annotateVocabulary($('app'),27+i,0)
 window.CurioHome?.route(page,i)
 CurioSchool.ready(page,i,j)
 window.CurioFocus?.route(page,i,j)
}
function renderPage(){
halt?.()
let [page,a,b]=(location.hash.slice(1)||'home').split('/'),i=+a,j=+b,c=courses[i],key=i+'-'+j,mine=page==='mine',res=page==='resources'
document.querySelectorAll('nav a').forEach(x=>x.classList.toggle('sel',x.id!=='brand'&&(x.hash==='#'+(location.hash.slice(1).split('/').slice(0,page==='hub'?2:1).join('/')||'home'))))
scrollTo(0,0)
if(page==='start')return CurioSchool.chooser(i,j===1)
if(page==='defense'&&c)return CurioSchool.defense(i)
if(page==='updates'||page==='editor')return CurioManage.show(page,a,b)
if(page==='settings'||page==='desk')return CurioDesk.show(page)
if(page==='majors'||page==='electives')return Degrees.show(page)
if(page==='hub')return CurioLearn.show(a||'today')
if(page==='labs')return CurioLabs.show()
if(page==='glossary')return showGlossary()
if(page==='term'&&lexById.has(a))return termPage(lexById.get(a))
if(page==='reading'&&c?.lessons[j])return articleView(i,j)
if(page==='chapter'&&c?.projects[j])return chapter(i,j)
if(page==='home')return directory()
if(page==='final'&&exams[i])return assignment(i,j,null,true)
if(page==='tools')return shelf(i)
if(page==='plans')return plans()
if(page==='plan'&&sequences[i])return plan(i)
if(page==='unit'&&modules[i]?.[j])return assignment(i,j)
if(page==='read'&&sequences[i]?.flat().includes(b))return assignment(i,j,b)
if(page==='seminar'&&workshops[i])return seminar(i,j)
if((page==='exam'||page==='missed')&&c)return exam(i,j,page==='missed')
if(page==='path'&&departments[i])return track(i)
if(page==='review'&&c)return review(i,j===1)
if(page==='paths'){$('app').innerHTML='<div class=lesson><h1>Study paths</h1><p>Choose a field for a suggested course sequence, independent reading, a capstone and a self-assessment rubric.</p>'+displayOrder.map(g=>'<a class="panel project" href="#path/'+g+'"><h3>'+departments[g][0]+'</h3><p>'+programs[g][0]+'</p></a>').join('')+'</div>';return}
if(page==='subject'||!c)return browse(page,i)
let base='#lesson/'+i+'/', first=c.lessons.findIndex((_,k)=>!s.done[i+'-'+k])
if(page==='project'&&c.projects[j])return project(i,j)
if(!c.lessons[j]){$('app').innerHTML=outline(i,c);return}
let n=c.projects.findIndex(x=>x.start<=j&&x.start+x.len>j),p=c.projects[n],step=j-p.start,proj='#project/'+i+'/'+n
s.started[i]=true;s.last=[i,j];save()
let [title,why,task,test,answer,sample]=c.lessons[j]

$('app').innerHTML=lessonBody(i,j,n,step)
mountReader()
if(location.hash.endsWith('/practice'))$('part3').scrollIntoView({block:'start'})
if(location.hash.endsWith('/case'))$('part6').scrollIntoView({block:'start'})
s.predictions??={}
$('forecast').value=s.predictions[key]||''
$('forecast').oninput=e=>{s.predictions[key]=e.target.value;save()}
if(location.hash.endsWith('/figure'))$('part5').scrollIntoView({block:'start'})
$('notes').value=s.notes[key]||'';$('notes').oninput=e=>{s.notes[key]=e.target.value;save()}
function mark(v){s.done[key]=v;save();$('toggle').textContent=v?'✓ Completed · Undo':'Mark complete'}
mark(!!s.done[key]);$('toggle').onclick=()=>mark(!s.done[key]);$('next').onclick=()=>{mark(true);location.hash=step+1<p.len?base+(j+1):proj}
practicePad(key);interactive(i,n)
if(i>=36&&i<=47)editor(i,key,sample,$('lab'))
if(i===0||i===3){
let orig=((n&&step?s.code[i+'-'+(j-1)]:null)||sample||s.code['0-4']||c.lessons[4][5]).replaceAll('~','\n')
$('lab').innerHTML='<textarea id=code aria-label="HTML editor" spellcheck=false></textarea><div class=tools><button id=run class=primary>Run</button><button id=reset>Restore example</button><button id=down>Save HTML</button></div><iframe title="Practice result" sandbox="allow-scripts"></iframe>'
$('code').value=s.code[key]??orig;$('code').oninput=()=>{s.code[key]=$('code').value;save()}
$('run').onclick=()=>$('lab').querySelector('iframe').srcdoc='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data: blob:"><script>onerror=m=>document.body.append(m)</script>'+$('code').value
$('reset').onclick=()=>{if(confirm('Replace your edits with the example?')){$('code').value=orig;$('code').oninput();$('run').click()}}
$('down').onclick=()=>download('practice.html',URL.createObjectURL(new Blob([$('code').value],{type:'text/html'})))
if(!s.code[key])$('run').click()}
if(i===1){$('lab').innerHTML='<small>Last Light rules demo · 1d6</small><br><label><input id=bonus type=checkbox> Relevant specialty (+1)</label> <button id=roll>Roll d6</button><p id=result></p>';$('roll').onclick=()=>{let d=1+Math.floor(Math.random()*6),n=d+Number($('bonus').checked);$('result').textContent='Rolled '+d+' · Total '+n+' · '+(n>=5?'Clean success':n>=3?'Success with cost':'Setback')}}
if(i===2&&n<5)paint(n)
}
function download(name,url){let a=document.createElement('a');a.download=name;a.href=url;a.click()}
function paint(n){
let colors=['#b7dcff','#a999da','#63459a','#261c4b','#ffad78','#fff2ad','#448376','#a05553'],color=3,stack=[],drag=false
$('lab').innerHTML='<div class=tools>'+colors.map((x,i)=>'<button class="sw '+(i===3?'picked':'')+'" aria-label="'+['Sky','Lavender','Purple','Deep violet','Peach','Yellow','Green','Brown'][i]+'" style="background:'+x+'"></button>').join('')+'</div><canvas width=32 height=18 id=pad></canvas><div class=tools><button id=undo>Undo</button><button id=clear>Clear</button><button id=png>Save PNG</button></div><p><small>Saved for this project · Use Krita for full-size work</small></p>'
let el=$('pad'),ctx=el.getContext('2d');s.pictures[n]??=(n===0&&s.pic?s.pic:Array(576).fill(0))
function draw(){s.pictures[n].forEach((v,k)=>{ctx.fillStyle=colors[v];ctx.fillRect(k%32,Math.floor(k/32),1,1)});save()}draw()
document.querySelectorAll('.sw').forEach((x,k)=>x.onclick=()=>{document.querySelector('.picked').classList.remove('picked');x.classList.add('picked');color=k})
let prev
el.onpointerdown=e=>{stack.push([...s.pictures[n]]);drag=true;prev=null;el.setPointerCapture(e.pointerId);el.onpointermove(e)}
el.onpointermove=e=>{if(!drag)return;let r=el.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*32/r.width),y=Math.floor((e.clientY-r.top)*18/r.height);if(x<0||x>=32||y<0||y>=18)return;let [u,v]=prev||[x,y],steps=Math.max(1,Math.abs(x-u),Math.abs(y-v));for(let k=1;k<=steps;k++)s.pictures[n][Math.round(v+(y-v)*k/steps)*32+Math.round(u+(x-u)*k/steps)]=color;prev=[x,y];draw()}
el.onlostpointercapture=()=>drag=false;$('undo').onclick=()=>{if(stack.length){s.pictures[n]=stack.pop();draw()}};$('clear').onclick=()=>{stack.push([...s.pictures[n]]);s.pictures[n].fill(0);draw()};$('png').onclick=()=>download('artwork.png',el.toDataURL())
}
onresize=size;onhashchange=()=>{filter='All';q='';render()}
if(!localStorage.curio)save()
