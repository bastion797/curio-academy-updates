const atlas=[
 ['Humanities','History, languages, literature & the arts','#ffca88',[
 ['History',[27,28]],['Visual arts & animation',[2,5,53]],['Performing arts & music',[8,24]],['Languages & literature',[35,32,14]],['Philosophy',[29]],['Storytelling & games',[1,0,14]]]],
 ['Social Sciences','Psychology, economics, politics & society','#f4a7c7',[
 ['Psychology & learning',[6,13]],['Economics',[30]],['Sociology & political science',[31,9]],['Geography & culture',[10,50]],['Business & organizations',[12,48,49]]]],
 ['Natural Sciences','Biology, chemistry, physics & Earth science','#80e0c2',[
 ['Life sciences',[15,4,11]],['Chemistry',[16,4]],['Physics & astronomy',[18,33]],['Earth & environmental science',[34,11]],['Human biology',[20,19]]]],
 ['Formal Sciences','Mathematics, logic & computer science','#9dcbff',[
 ['Mathematics & logic',[17,29]],['Computer science & AI',[3,36,37,38]],['Programming languages',[36,37,38,45,46,47,39,40,41]],['Statistics & scientific computing',[42,43,17]],['Data analysis & databases',[21,44,22]]]],
 ['Applied Sciences','Engineering, design, health & technology','#c9a6ff',[
 ['Game design & development',[0,1,41,39,40]],['Engineering & fabrication',[26,52]],['Design & user experience',[23,2]],['Software development',[3,51,37,38,46,47]],['Food, nutrition & movement',[19,20,7]],['Education & communication',[13,25,24,53]],['Business tools & mapping',[22,48,49,50]]]]
]
// Entries reference the fixed elective IDs. A topic can appear in more than one branch.
const atlasElectives=[
 [[52,56,57],[0,1,2,3,4,5,6,7,8,9,10,16,18,56],[14,15,17],[53,55,62,63,64,65,66,67],[53,54,60],[11,12,13,16]],
 [[37,61],[49,61],[58,59,60],[52,57,58],[49,69]],
 [[36,37,38,39,40,70],[41,42,43,44],[42,43],[70],[36,37,38,39]],
 [[45,46,47,48],[19,20,21,22,23],[24,25,26,27,28,29],[22,45,47],[19,22,35]],
 [[10,11,12,26],[30,31,32,33,34,50,51,68,71],[3,5,8,9,34,71],[19,20,24,25,26,27,28,29,35],[38,39,70],[13,14,15,18,55],[49,69]]
]
const disciplineIcons=[
 '<path d="M3 9 16 3l13 6v2H3zM5 25h22M3 29h26M8 14v8m8-8v8m8-8v8"/>',
 '<circle cx="16" cy="9" r="4"/><path d="M8 26v-3a8 8 0 0 1 16 0v3H8ZM6 9a3 3 0 0 0 0 6m20-6a3 3 0 0 1 0 6M6 18q-5 0-4 7h3m21-7q5 0 4 7h-3"/>',
 '<path d="M5 27 21 11M10 22C-1 6 22 7 27 3c0 9 1 26-17 19ZM14 18v-5m3 2h6"/>',
 '<path d="M10 8 2 16l8 8m12-16 8 8-8 8M19 4l-6 24"/>',
 '<path d="m16 2 13 7v14l-13 7-13-7V9zM3 9l13 7 13-7M16 16v14M10 6l13 7v6"/>'
]
function atlasRoute(i,n){
 const cached=s.branch?.[i]
 let a=atlas.findIndex(d=>d[3].some(b=>b[1].includes(i))),b=atlas[a][3].findIndex(b=>b[1].includes(i))
 if(cached&&atlas[cached[0]]?.[3][cached[1]]?.[1].includes(i))[a,b]=cached
 return [a,b,i,...(n===undefined?[]:[n])]
}
function routeTo(parts){return '#home'+(parts.length?'/'+parts.join('/'):'')}
function crumbs(i,n,lesson){
 const [a,b]=atlasRoute(i,n),c=courses[i],d=atlas[a]
 return '<div class=trail><a href="#home">Subjects</a> / <a href="#home/'+a+'">'+d[0]+'</a> / <a href="#home/'+a+'/'+b+'">'+d[3][b][0]+'</a>'+(c.projects[n]?' / <a href="#course/'+i+'">'+c.title+'</a>':'')+(lesson?' / <a href="#project/'+i+'/'+n+'">'+c.projects[n].field+'</a>':'')+'</div>'
}
const catalogItems=atlas.map(d=>[...new Set(d[3].flatMap(x=>x[1]))])
let previousBranch=-1
function directory(){
 const mobile=matchMedia('(max-width: 760px)').matches
 const parts=location.hash.split('/').slice(1).map(Number)
 let [a,b,i,n]=parts
 const lastBranch=previousBranch
 previousBranch=Number.isInteger(a)?a:-1
 if(!atlas[a])a=mobile?-1:2
 const d=atlas[a],branch=d?.[3][b],c=branch?.[1].includes(i)?courses[i]:null,p=c?.projects[n]
 if(c){(s.branch??={})[i]=[a,b];save()}
 const link=(path,t,desc,kind='')=>'<a class="treeLine '+kind+'" href="'+routeTo(path)+'"><span><b>'+t+'</b><small>'+desc+'</small></span><strong aria-hidden=true>›</strong></a>'
 let view=''
 if(d){
 const path=p?[a,b,i]:c?[a,b]:branch?[a]:[]
 let title=p?.field||c?.title||branch?.[0]||d[0]
 let above=p?c.title:c?branch[0]:branch?d[0]:'All disciplines'
 let back=branch||mobile?'<a class="upLink" href="'+routeTo(path)+'">‹ &nbsp;'+above+'</a>':'<span class=tag>'+catalogItems[a].length+' courses</span>'
 let inner=''
 if(p){
 inner='<p>'+p.name+' · '+p.brief+'</p>'+caseLink(i,n)+c.lessons.slice(p.start,p.start+p.len).map(([t],k)=>'<a class=treeLine href="#lesson/'+i+'/'+(p.start+k)+'"><span><small>Lesson '+(k+1)+(s.done[i+'-'+(p.start+k)]?' · Complete':'')+'</small><b>'+t+'</b></span><strong>›</strong></a>').join('')+'<a class=back href="#project/'+i+'/'+n+'">Project notebook and practice →</a>'
 }else if(c){
 inner='<p>'+c.goal+'</p>'+c.projects.map((pr,k)=>link([a,b,i,k],pr.field,pr.name+' · '+pr.len+' lessons')).join('')+'<a class=back href="#course/'+i+'">Full course, assessments and sources →</a>'
 }else if(branch){
 inner=branch[1].map(k=>link([a,b,k],courses[k].title,courses[k].projects.map(x=>x.field).join(' · '))).join('')
 const choices=atlasElectives[a][b]
 if(choices.length)inner+='<h3 class=electiveTitle>Short electives</h3>'+choices.map(z=>'<a class=treeLine href="#electives/'+z+'"><span><b>'+clean(electives[z][0])+'</b><small>'+clean(electives[z][1])+'</small></span><strong>›</strong></a>').join('')
 }else{
 inner=d[3].map(([t,ids],j)=>link([a,j],t,ids.map(k=>courses[k].title).join(' · ')+' · '+atlasElectives[a][j].length+(atlasElectives[a][j].length===1?' elective':' electives'))).join('')
 }
 const scope=c?lexScope(i,p?n:undefined):'subject/'+a+(branch?'/'+b:'')
 view='<section aria-labelledby=branchTitle id=branchView style="--ink:'+d[2]+'"><div class=branchHead><div>'+(branch||mobile?back:'')+'<h2 id=branchTitle tabindex=-1>'+title+'</h2></div>'+lexLink(scope,'Glossary')+'</div><div class="branchItems '+(branch?'':'branchGrid')+'">'+inner+'</div></section>'
 }
 const illustrations=[27,31,11,17,26]
 const rows=atlas.map(([t,desc,col],j)=>'<div class=discipline style="--ink:'+col+'"><a id="root'+j+'" class="rootLink '+(a===j?'selected':'')+'" href="'+(a===j&&mobile?'#home':'#home/'+j)+'" title="'+desc+'" '+(a===j?'aria-current="true" aria-controls="branchView"':'')+(mobile?' aria-expanded="'+(a===j)+'"':'')+'>'+courseScene(illustrations[j])+'<span class=disciplineIcon><svg aria-hidden=true viewBox="0 0 32 32" fill=none stroke=currentColor stroke-width=1.9 stroke-linecap=round stroke-linejoin=round>'+disciplineIcons[j]+'</svg></span><span class=disciplineText><b>'+t+'</b><small><span class=subCount>'+atlas[j][3].length+' branches · </span>'+catalogItems[j].length+' courses</small></span><strong aria-hidden=true>'+(a===j&&mobile?'−':'›')+'</strong></a>'+(mobile&&a===j?view:'')+'</div>').join('')
 $('app').innerHTML='<div class=atlas><div class=atlasHead><div><h1>Explore subjects</h1></div><label class=lookup><svg viewBox="0 0 24 24" stroke=currentColor fill=none stroke-width=2><circle cx=10 cy=10 r=7 /><path d="m15 15 7 7"/></svg><input id=query type=search aria-label="Search all subjects" placeholder="Search courses, topics and terms"></label></div><div id=atlasResults hidden></div><div id=atlasBody><div class=disciplineList>'+rows+'</div>'+(mobile?'':view)+'</div><div class=atlasFoot>'+resumeDeep()+'<div class=quickLinks><a href="#electives">All electives</a><a href="#plans">Study programs</a><a href="#tools">Practice tools</a><a href="#resources">Resources</a><a href="#paths">Study paths</a><a href="#mine">My learning</a></div><footer>'+courses.length+' courses · '+total()+' lessons · '+electives.length+' short electives · Subjects can appear in more than one discipline. Organization adapted from the <a class=back target=_blank rel=noopener href="https://en.wikipedia.org/wiki/Outline_of_academic_disciplines">Outline of academic disciplines</a>.</footer></div></div>'
 $('query').oninput=atlasSearch
 $('atlasResults').onclick=e=>{
  const hit=e.target.closest('a')
  if(hit?.hash===location.hash){
   e.preventDefault();$('query').value='';atlasSearch()
   $('branchTitle')?.focus()
  }
 }
 if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{
  if(!$('atlasBody')||$('query').value)return
  const header=$('branchTitle')
  if(parts.length&&header){
   header.focus({preventScroll:true})
   const target=mobile?$('root'+a):$('atlasBody')
   if(mobile||header.getBoundingClientRect().top>innerHeight*.57)target?.scrollIntoView({block:'start'})
  }else if(mobile&&a===-1&&lastBranch>=0){
   const was=$('root'+lastBranch);was?.focus({preventScroll:true});was?.scrollIntoView({block:'nearest'})
  }
 })
}
function atlasSearch(){window.CurioHome.atlasResults()}
matchMedia('(max-width: 760px)').addEventListener('change',()=>{if($('atlasBody')){
 const q=$('query').value,focused=document.activeElement===$('query')
 render()
 if(q){$('query').value=q;atlasSearch()}
 if(focused)$('query').focus({preventScroll:true})
}})
