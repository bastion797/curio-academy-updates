function caseLink(i,n){
 const [title,,rows]=casebooks[i][n]
 return '<a class=bookLink href="#chapter/'+i+'/'+n+'">'+book+'<span><small>Read the chapter · '+rows.length+' parts</small><strong>'+clean(title)+'</strong></span><b aria-hidden=true>›</b></a>'
}
function guidedCase(i,n,k,full=false){
 const [title,opening,rows]=casebooks[i][n],p=courses[i].projects[n],j=p.start+k,id=i+'-'+j
 const [problem,hint,solution,wrong,diagnosis]=rows[k]
 const show=(label,content,cl='')=>'<details class="coach '+cl+'"><summary>'+label+'</summary>'+content+'</details>'
 const answer='<p>'+clean(solution)+'</p>'+citeTopic(i,n,k,'Method')
 const nav=full?'':'<a class=back href="#chapter/'+i+'/'+n+'/'+k+'">Read the connected chapter →</a>'
 return '<section class="'+(full?'chapterExercise':'panel lessonCase')+'" '+(full?'':'id=part6')+'>'+
 (full?'<div class=tag>Apply the idea</div>':'<div class=tag>Case study · '+(k+1)+' of '+rows.length+'</div><h3>'+clean(title)+'</h3><p>'+clean(opening)+'</p>')+
 '<div class=challenge><p>'+clean(problem)+'</p>'+show('Give me a starting point','<p>'+clean(hint)+'</p>')+
 '<label for="attempt'+id+'">My reasoning</label><textarea id="attempt'+id+'" data-attempt="'+id+'" placeholder="Explain your first step or try a solution." rows=3></textarea><small>Saved in this browser</small></div>'+
 show('Work through the solution',answer,'solution')+
 '<div class=repair><div class=tag>Find the mistake</div><blockquote>'+clean(wrong)+'</blockquote>'+show('Where does this go wrong?','<p>'+clean(diagnosis)+'</p>')+'</div>'+nav+'</section>'
}
function mountCases(){
 s.caseNotes??={}
 document.querySelectorAll('[data-attempt]').forEach(el=>{
  const id=el.dataset.attempt
  el.value=s.caseNotes[id]||''
  el.oninput=()=>{s.caseNotes[id]=el.value;save()}
 })
}
function chapter(i,n){
 const c=courses[i],p=c.projects[n],[title,opening,rows]=casebooks[i][n],base='#chapter/'+i+'/'+n
 const jump=location.hash.split('/')[3]
 const unit=k=>c.lessons[p.start+k]
 const body=rows.map((row,k)=>{
  const j=p.start+k,[name,idea]=unit(k),r=readingFor(i,n,k),[fig,spec,guide]=figures[i][j]
  return '<section class="panel bookPage" id="chapterPart'+k+'"><div class=tag>Part '+(k+1)+' / '+rows.length+'</div><h2>'+clean(name)+'</h2>'+studyLinks(i,n,j)+(j===0?CurioSchool.start(i):CurioSchool.bridge(i,n,k,false))+newReading(i,j,n,k)+'<p>'+idea+'</p><p>'+clean(r.why)+'</p>'+citeTopic(i,n,k,'Reading')+
   '<details class=bookAside><summary>Illustration · '+clean(fig)+'</summary><figure class=studyPic>'+textbookFigure(spec)+'</figure><p>'+clean(guide)+'</p></details>'+
   CurioSchool.demo(i,j)+guidedCase(i,n,k,true)+'<div class=bookNav><a href="#lesson/'+i+'/'+j+'">Full lesson & practice</a>'+(k+1<rows.length?'<a href="'+base+'/'+(k+1)+'">Next part →</a>':'<a href="#project/'+i+'/'+n+'">Project notebook →</a>')+'</div></section>'
 }).join('')
 $('app').innerHTML='<article class="lesson reader chapter">'+trail(i,n,true)+'<div class=storyHead>'+courseScene(i)+'<div><div class=tag>'+clean(c.title)+' · Chapter '+(n+1)+'</div><h1>'+clean(title)+'</h1></div></div><p>'+clean(opening)+'</p><div class=contents>'+rows.map((_,k)=>'<a href="'+base+'/'+k+'"><b>0'+(k+1)+'</b> '+clean(unit(k)[0])+'</a>').join('')+'</div><div class=bookNav><button type=button id=readMode>Show all solutions</button><small>Original case study · '+rows.length+' parts</small></div>'+body+integrativeCase(i,n,'chapter')+
 '<section class=panel><h3>Apply it to your project</h3><p>'+clean(p.brief)+'</p><a class=primary href="#project/'+i+'/'+n+'">'+clean(p.name)+' →</a>'+chapterReadings(i,n)+'</section>'+(c.projects[n+1]?caseLink(i,n+1):'<a class=back href="#course/'+i+'">Return to course →</a>')+'</article>'
 mountCases()
 const mode=$('readMode')
 function change(open){
  document.querySelectorAll('.chapter .solution,.chapter .repair details').forEach(el=>el.open=open)
  mode.textContent=open?'Hide all solutions':'Show all solutions'
  mode.setAttribute('aria-pressed',String(open))
 }
 if(s.showCases)change(true)
 mode.onclick=()=>{s.showCases=!s.showCases;save();change(s.showCases)}
 if(jump!==undefined&&rows[jump])$('chapterPart'+jump).scrollIntoView({block:'start'})
}
