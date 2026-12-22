function lessonBody(i,j,n,k){
 const c=courses[i],p=c.projects[n],key=i+'-'+j,prev=c.lessons[j-1],base='#lesson/'+i+'/',proj='#project/'+i+'/'+n
 const [title,why,task,question,answer,sample]=c.lessons[j]
 const [intro,warm,solution]=beginnings[i]
 const first=j===0
 const basics=clean(intro)+'</p>'+citation(introSources[i],'Foundations')
 const prior=first?null:c.projects.findIndex(v=>j-1>=v.start&&j-1<v.start+v.len)
 const recap=first?CurioSchool.start(i):CurioSchool.bridge(i,n,k,true)+
 '<details><summary>New to '+c.title+'? Start with the basics</summary><p>'+basics+'<a class=line href="'+base+'0">Start at lesson one · '+c.lessons[0][0]+' →</a></details>'+
 '<details><summary>Previously · '+prev[0]+'</summary><p>'+prev[3]+'</p><p>'+prev[4]+'</p>'+citeTopic(i,prior,j-1-c.projects[prior].start)+'<a class=back href="'+base+(j-1)+'">Review this lesson →</a></details>'
 const end=k===p.len-1,example=examples[i][n][k],reading=readingFor(i,n,k)
 const jump=['Learn','Figure','Example','Case','Check','Practice','Sources'].map((x,q)=>'<button data-jump="part'+[0,5,1,6,2,3,4][q]+'">'+(q+1)+' · '+x+'</button>').join('')
 const guide=walkthrough(key)
 return '<article class="lesson reader">'+trail(i,n,true)+'<div class=storyHead>'+courseScene(i)+'<div><div class=tag>'+p.field+' · Lesson '+(k+1)+' of '+p.len+'</div><h1>'+title+'</h1></div></div>'+studyLinks(i,n,j)+'<div class=jump>'+jump+'</div>'+
 '<section class="panel foundation" id=part0>'+lessonVocabulary(i,j)+recap+'<h3>How it works</h3><p>'+why+'</p>'+newReading(i,j,n,k)+(first?teachingPlate(i):'')+visualLesson(i,j)+'</section>'+
 '<section class="panel closer"><h3>A closer look</h3><p>'+clean(reading.why)+'</p>'+chainView(reading.chain)+citeTopic(i,n,k,'Read further')+'</section>'+
 figureChapter(i,j,n,k)+
 (guide?guide.replace('</section>',citeTopic(i,n,k,'Method')+'</section>'):'')+
 '<section class="panel worked" id=part1><div class=tag>Worked example</div><h3>'+title+'</h3><p>'+clean(example)+'</p>'+(sample&&(i>=36||i===0||i===3)?'<details open><summary>Read the example code</summary><pre>'+clean(i<36?sample.replaceAll('~','\n'):sample)+'</pre></details>':'')+CurioSchool.demo(i,j)+citeTopic(i,n,k,'Underlying idea')+'</section>'+
 guidedCase(i,n,k)+integrativeCase(i,n,'lesson')+
 '<section class=panel id=part2><h3>Check your understanding</h3><p>'+question+'</p><div id=answerPad></div><details><summary>Compare your reasoning</summary><p>'+answer+'</p>'+citeTopic(i,n,k,'Review')+'</details></section>'+
 '<section id=part3 class=panel><div class=tag>Independent practice</div><h3>'+p.name+'</h3><p>'+task+'</p><div id=lab></div><label for=notes>My work and notes</label><textarea id=notes placeholder="Record what you tried and what happened."></textarea><small>Saved on this device</small><details><summary>Open course tools</summary>'+links(i)+'</details></section>'+
 '<section class=panel><h3>'+(end?'Review your project':'Before moving on')+'</h3><p>'+(end?standards[n]||standards[1]:'Keep a copy for “'+c.lessons[j+1][0]+'”. '+critique[i])+'</p><div class=tools><a href="'+proj+'">Project notebook</a>'+(end?'<a class=action href="#exam/'+i+'/'+n+'">Try the graded challenge</a>':'')+'</div></section><div class=row><button id=toggle></button><button id=next class=primary>'+(end?'Complete & review':'Complete & continue')+'</button></div><div class=row>'+(j?'<a href="'+base+(j-1)+'">‹ '+prev[0]+'</a>':'<span></span>')+'<a class=back href="'+routeTo(atlasRoute(i,n))+'">All lessons in '+p.field+'</a></div>'+evidence(i,n,k)+'</article>'
}
function mountReader(){
 mountCases()
 $('enlargeFig').onclick=()=>$('figDialog').showModal()
 let last=$('lastStep'),toggle=$('maskStep'),answer=last.textContent
 toggle.onclick=()=>{let hide=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!hide));last.textContent=hide?'What comes next?':answer;toggle.textContent=hide?'Reveal the last step':'Hide the last step'}

 document.querySelectorAll('[data-jump]').forEach(btn=>btn.onclick=()=>$(btn.dataset.jump).scrollIntoView({block:'start'}))
 if($('modelSlider')){let slider=$('modelSlider');slider.oninput=()=>{$('modelText').innerHTML=modelOutput(slider.dataset.model,+slider.value)};slider.oninput()}
}
const models={
 '0-0':['Button clicks',0,5,0,'When every click sets the same message, can you tell one click from five?'],
 '1-0':['Oil boxes spent',0,3,1,'Compare the route you can see now with the fuel you will still have at the beacon.'],
 '2-0':['Pixels across for each rise',1,5,2,'Each filled square has a single color. Compare the slope as each step gets wider.'],
 '4-0':['Occupied sites',0,10,4,'Each box represents one pocket. Count the filled boxes before reading the percentage.'],
 '4-1':['Free concentration',0,18,2,'Keep Kd fixed at 2. Try 2, 6 and 18 and compare how much the occupancy changes.'],
 '15-0':['Cell type · animal to plant',0,1,0,'Switch between the two simplified cross sections. Follow the thin green membrane in each.'],
 '15-2':['Side length of a cube',1,8,2,'A cube is a simplified model of cell shape. Double its width and compare the surface available per unit of volume.'],
 '16-0':['Protons in a neutral atom',1,10,6,'Change the number of protons. Electrons adjust here to keep the atom neutral.'],
 '16-1':['Neutrons in carbon',6,8,6,'Keep six protons fixed. What changes when you add one neutron?'],
 '17-0':['Quarters shaded',0,4,3,'Compare equal lengths. Each quarter covers exactly two eighths.'],
 '27-0':['Years after manufacture',0,500,200,'A fictional tablet was made in 3000 BCE and buried in 2500 BCE. Move through its history.'],
 '36-0':['Number of travelers',1,10,4,'Read the calculation from the top down. Change the first value and trace the output.']
}
function visualLesson(i,j){
 let key=i+'-'+j,m=models[key]
 if(!m)return ''
 return '<div class=labModel><p>'+m[4]+'</p><label>'+m[0]+'<input type=range id=modelSlider data-model="'+key+'" min="'+m[1]+'" max="'+m[2]+'" value="'+m[3]+'" step="'+(key==='27-0'?10:1)+'"></label><div id=modelText aria-live=polite></div></div>'
}
function modelOutput(id,x){
 const blocks=(m,n)=>'<div class=modelCells>'+Array.from({length:n},(_,k)=>'<span class="'+(k<m?'filled':'')+'"></span>').join('')+'</div>'
 switch(id){
 case '0-0':return '<p>Clicks received · '+x+'</p><b>Button reads “'+(x?'Found it!':'Dig')+'”</b><p>'+(x>1?'The event happened again. The words stayed the same.':'A label can display a message without recording a count.')+'</p>'
 case '1-0':return blocks(3-x,3)+'<p>'+x+' spent · '+(3-x)+' left. '+(x===3?'You can light the entire route, but the beacon will be dark.':x===0?'You save every drop and cross in darkness.':'Part of your journey will be dark.')+'</p>'
 case '2-0':return '<svg viewBox="0 0 240 100" role=img aria-label="Pixel slope">'+Array.from({length:8},(_,k)=>'<rect x="0" y="'+(90-k*11)+'" width="'+((8-k)*x*5)+'" height="10" fill="#92e3cf"/>').join('')+'</svg><p>Rise 1 · run '+x+' · slope 1/'+x+'</p>'
 case '4-0':return blocks(x,10)+'<p>'+x+' occupied ÷ 10 total = '+x*10+'% occupancy</p>'
 case '4-1':return '<progress max=1 value="'+x/(x+2)+'"></progress><p>'+x+' ÷ ('+x+' + 2) = '+(100*x/(x+2)).toFixed(1)+'% occupancy</p>'
 case '15-0':return '<div class="cellSketch '+(x?'leaf':'')+'"><span>Cytoplasm</span></div><p><b style="color:#88e5c4">Green · cell membrane</b> controls exchange. '+(x?'<b style="color:#ffd68f">Gold · cell wall</b> supports the plant cell from outside its membrane.':'The animal cell has no cell wall.')+'</p>'
 case '15-2':return '<p>Surface · 6 × '+x+'² = '+6*x*x+' square units<br>Volume · '+x+'³ = '+x**3+' cubic units<br>Surface per unit volume · '+(6/x).toFixed(2)+'</p>'
 case '16-0':return blocks(x,10)+'<b>'+['','Hydrogen','Helium','Lithium','Beryllium','Boron','Carbon','Nitrogen','Oxygen','Fluorine','Neon'][x]+'</b><p>'+x+' protons and '+x+' electrons · net charge zero</p>'
 case '16-1':return '<b>Carbon-'+(6+x)+'</b><p>6 protons + '+x+' neutrons = mass number '+(6+x)+'. The element stays carbon.</p>'
 case '17-0':return blocks(x,4)+blocks(2*x,8)+'<p>'+x+'/4 = '+2*x+'/8 = '+x*25+'%</p>'
 case '27-0':return '<b>'+(3000-x)+' BCE</b><progress value="'+x+'" max=500></progress><p>3000 − '+x+' = '+(3000-x)+'. '+(500-x)+' years remain until burial.</p>'
 case '36-0':return '<pre>people = '+x+'\ndays = 3\ntotal = people * days\nprint(total)</pre><p>Output · '+x*3+' traveler-days. The * symbol means multiply.</p>'
 }
}
