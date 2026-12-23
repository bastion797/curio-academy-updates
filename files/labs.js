/* Curio interactive workbenches. All models and projects stay on the device. */
;(()=>{
'use strict'
const list=[],mint='#84e4ca',rose='#faadcc',gold='#ffd087',blue='#a8b9ff',ink='#393c60'
const seq=(n,f)=>Array.from({length:n},(_,k)=>f(k)),str=v=>String(v??''),e=v=>str(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const num=(x,n=2)=>Number(x.toFixed(n)),round=Math.round,sq=x=>x*x,rad=a=>a*Math.PI/180,plus=v=>v<0?'− '+num(-v):'+ '+num(v)
const el=id=>document.getElementById('cx'+id)
const svg=(content,h=228)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 '+h+'" font-family="system-ui" font-size="13" fill="'+mint+'" aria-hidden="true">'+content+'</svg>'
const line=(x,y,a,b,c=ink,w=1.5,pattern='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+pattern+'"/>'
const txt=(x,y,v,c='#dedff2',align='middle')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="'+align+'">'+e(v)+'</text>'
const dot=(x,y,r=6,c=mint)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const box=(x,y,w,h,c=ink,r=6)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
const curve=(pts,c=mint,w=3)=>'<polyline fill="none" stroke-linejoin="round" stroke-width="'+w+'" stroke="'+c+'" points="'+pts.map(p=>p.join(',')).join(' ')+'"/>'
const act=(label,key,data='')=>'<button type="button" data-act="'+key+'" data-arg="'+e(data)+'">'+e(label)+'</button>'
const range=(label,value,min,max,step=1)=>({label,value,min,max,step,kind:'range'}),choice=(label,fields,idx=0)=>({label,value:fields[idx],fields,kind:'select'}),edit=(label,value,lines=2)=>({label,value,lines,kind:'text'}),hidden=value=>({value,kind:'hidden'})
const lab=(id,i,p,title,guide,question,challenge,fields,draw,event)=>list.push({id,i,p,title,guide,question,challenge,fields,draw,event})
const percent=f=>num(f*100,1)+'%',letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ'
function chart(f,xmax,ymax,x,y,xlabel,ylabel){
 const X=t=>42+350*t/xmax,Y=t=>182-148*t/ymax
 return svg(seq(5,n=>line(42,Y(n*ymax/4),392,Y(n*ymax/4))+txt(33,Y(n*ymax/4)+5,num(n*ymax/4,1),blue,'end')+txt(X(n*xmax/4),201,num(n*xmax/4,1))).join('')+txt(42,19,ylabel,mint,'start')+txt(217,224,xlabel)+curve(seq(121,n=>[X(n*xmax/120),Y(f(n*xmax/120))]))+line(X(x),Y(y),X(x),182,gold,1.5,'4 3')+dot(X(x),Y(y),6,gold),235)
}
lab('biology',15,2,'The inheritance garden','In this imaginary flower, one copy of P produces purple petals. Only pp gives white. Each parent contributes one of its two letters with equal probability.','Can two purple flowers have a white offspring?','Find two crosses with the same petal colors in the parents but different outcomes for their offspring.',[choice('First parent',['PP','Pp','pp'],1),choice('Second parent',['PP','Pp','pp'],1)],([a,b])=>{
 let count=0
 const grid=seq(4,n=>{
  const r=n>>1,c=n%2,x=124+120*c,y=53+79*r,g=[a[c],b[r]].sort().join('')
  const white=g==='pp';count+=+white
  return (r?'':txt(x+56,38,a[c],gold))+(c?'':txt(96,y+42,b[r],blue))+box(x,y,112,71,white?'#f6f3ee':'#b494fe',12)+txt(x+56,y+32,g,'#181634')+txt(x+56,y+53,white?'White':'Purple','#242143')
 }).join('')
 return [svg(txt(240,15,'First parent',gold)+txt(64,29,'Second',blue)+grid),percent(count/4)+' white · '+percent(1-count/4)+' purple',count+' of four equally likely pairings give pp. Repeated squares count separately. These probabilities describe each offspring under a simplified one-gene model. A group of four need not match the grid.']
})
lab('binding',4,0,'A curve with a ceiling','Each site can hold one partner. For identical independent sites at equilibrium, occupied fraction = L ÷ (L + Kd), where L is free ligand and Kd is the concentration at half occupancy. Use arbitrary matching units.','When free ligand doubles, will the occupied fraction double?','Find two settings with equal occupancy but different numbers of occupied sites. Explain what a light meter might report.',[range('Free ligand L',6,0,30,.5),range('Dissociation constant Kd',3,1,12,.5),range('Available sites',100,20,500,10)],([l,k,n])=>{
 const f=x=>x/(x+k)
 return [chart(x=>100*f(x),30,100,l,100*f(l),'Free ligand','Occupied sites (%)'),percent(f(l))+' occupied · '+num(n*f(l),1)+' sites on average',l+' ÷ ('+l+' + '+k+') = '+num(f(l),3)+'. At L = '+k+', the curve passes 50%. More available sites scale the count while the fractional curve stays unchanged.']
})
lab('chemistry',16,1,'Molecular symmetry','Represent two equal bond dipoles as arrows. An arrow points toward the negative end of a polar bond. Add their horizontal and vertical components to find the combined dipole.','At what angle do two equal arrows cancel?','Compare a straight arrangement with a bent one at 104.5°. Then change one arrow length. When does symmetry break?', [range('Bond angle (degrees)',104.5,45,180,.5),range('Upper dipole magnitude',1,.2,1.4,.1),range('Lower dipole magnitude',1,.2,1.4,.1)],([angle,a,b])=>{
 const t=rad(angle/2),u=Math.cos(t),v=Math.sin(t),dx=(a+b)*u,dy=(b-a)*v
 function arrow(x,y,c){
  const p=100+x*70,q=113+y*70,s=Math.atan2(y,x)
  if(Math.hypot(x,y)<.001)return dot(100,113,6,c)
  return line(100,113,p,q,c,3)+curve([[p-10*Math.cos(s-.5),q-10*Math.sin(s-.5)],[p,q],[p-10*Math.cos(s+.5),q-10*Math.sin(s+.5)]],c)
 }
 return [svg(line(25,113,340,113)+arrow(a*u,-a*v,blue)+arrow(b*u,b*v,rose)+arrow(dx,dy,gold)+txt(331,50,'Upper',blue)+txt(331,118,'Net',gold)+txt(331,186,'Lower',rose)),num(Math.hypot(dx,dy),3)+' net dipole units','Horizontal component '+num(dx)+', vertical component '+num(-dy)+'. Squaring each, adding and taking a square root gives the length of the gold arrow. This diagram isolates bond contributions and leaves out other charge distributions.']
})
lab('physics',18,0,'Arc of a thrown ball','Split the launch velocity into horizontal and vertical parts. With constant gravity and no drag, the first remains unchanged while the second decreases. Launch and landing heights match.','Which launch angle sends the ball farthest at fixed speed?','Compare 30°, 45° and 60°. Record where each lands and the maximum height reached.',[range('Launch speed (m/s)',15,3,32),range('Launch angle (degrees)',30,5,85),range('Gravity (m/s²)',9.8,1.6,20,.1),range('Moment in flight (%)',50,0,100)],([speed,angle,g,part])=>{
 const vx=speed*Math.cos(rad(angle)),vy=speed*Math.sin(rad(angle)),T=2*vy/g,time=T*part/100,h=t=>vy*t-g*t*t/2
 return [chart(x=>h(x/vx),T*vx,h(T/2)*1.2,vx*time,h(time),'Horizontal distance (m)','Height (m)'),num(T*vx)+' m range · '+num(h(T/2))+' m peak','At '+num(time)+' s the ball is '+num(h(time))+' m above launch. Velocity components are '+num(vx)+' and '+num(vy-g*time)+' m/s. The entire flight lasts '+num(T)+' s. Both axes rescale, so compare the numbers.']
})
lab('math',17,4,'From secant to tangent','A secant joins two points on a curve. As those points approach each other, its slope approaches the derivative at the first point. Here f(x) = x².','What happens to the measured slope as the gap h shrinks?','Try x = −2, then x = 2. Explain why the slopes have opposite signs even though the heights match.',[range('Starting x',1,-3,3,.1),range('Gap h',1,.01,2,.01)],([x,h])=>{
 const X=t=>177+t*42,Y=t=>182-6*t,m=2*x+h
 const segment=s=>[-.9,.9].map(a=>[X(x+a),Y(x*x+a*s)])
 return [svg(line(9,182,403,182)+line(177,10,177,201)+curve(seq(91,n=>[X(n/10-4),Y(sq(n/10-4))]))+curve(segment(2*x),rose)+curve([segment(m)[0],[X(x+Math.max(h,.9)),Y(x*x+m*Math.max(h,.9))]],gold)+dot(X(x),Y(x*x),4)+dot(X(x+h),Y(sq(x+h)),4,gold)+txt(107,219,'Secant '+num(m),gold)+txt(270,219,'Tangent '+num(2*x),rose)),num(m,3)+' measured · '+num(2*x)+' limit','The change in height is '+num(sq(x+h)-sq(x),4)+'. Dividing by '+num(h)+' gives '+num(m)+'. Expanding (x + h)² and canceling x² leaves 2x + h after division. The error is exactly h.']
})
lab('code',36,1,'Trace a tiny program','A loop visits values in order. Each command reads the current value x and changes a running total. This small practice language accepts add x, subtract x, add 3, multiply 2 and skip negative. Put one command per line.','What changes when you swap the order of two commands?','Build a rule that adds only the nonnegative inputs and starts with a ten-point bonus. Test it with all negatives.',[edit('Input values','4, −2, 3, 6'),range('Starting total',0,0,20),edit('Commands','skip negative\nadd x',4),range('Maximum visits',4,1,10)],([input,total,program,cap])=>{
 const arr=values(input),cmd=program.trim().split(/\n/).map(x=>x.toLowerCase().trim())
 if(!arr||arr.length>10||cmd.length>6||!cmd.every(c=>/^(skip negative|(add|subtract|multiply) (x|-?\d{1,2}))$/.test(c)))return ['','Check the program','Use 1–10 comma-separated numbers and up to six commands. Use an example command exactly, with a whole number of up to two digits or x.']
 let rows=[]
 for(const x of arr.slice(0,cap)){
 const start=total;let trace=[]
 for(const c of cmd){
 const [op,y]=c.split(' '),v=y==='x'?x:+y
 if(op==='skip'){if(x<0){trace.push('skip');break}continue}
 total=op==='add'?total+v:op==='subtract'?total-v:total*v
 if(!Number.isFinite(total)||Math.abs(total)>1e9)return ['','Total exceeds the trace range','Use smaller values or fewer multiplications.']
 trace.push(num(total,4))
 }
 rows.push([x,num(start,4),trace.join(' → ')||'unchanged',num(total,4)])
 }
 return [table(['x','Before','Steps','After'],rows),num(total,4)+' after '+rows.length+' visits','Read the “after” value into the next row. The input stays fixed during a visit. Lower the visit limit to pause the trace at an earlier step.']
})
function table(head,rows){
 const tr=(row,tag)=>'<tr>'+row.map(s=>'<'+tag+'>'+e(s)+'</'+tag+'>').join('')+'</tr>'
 return '<div class=cxTable><table><thead>'+tr(head,'th')+'</thead><tbody>'+rows.map(row=>tr(row,'td')).join('')+'</tbody></table></div>'
}
function values(s){
 const nums=s.trim().replaceAll('−','-').split(/[,\s]+/)
 return nums.every(t=>t&&Number.isFinite(+t)&&Math.abs(+t)<=1e6)?nums.map(Number):null
}
const grid=(s,w,paint)=>'<div class=cxBoard style="--w:'+w+'">'+[...s].map((v,k)=>paint(v,k)).join('')+'</div>'
function tile(key,k,label,v,color){return '<button data-act="'+key+'" data-arg="'+k+'" aria-label="'+e(label)+'" style="background:'+color+'">'+e(v)+'</button>'}
const swap=(s,k,v)=>s.slice(0,k)+v+s.slice(k+1)
const around=k=>[k>=7?k-7:-1,k<42?k+7:-1,k%7?k-1:-1,k%7<6?k+1:-1]
function route(map){
 let queue=[0],dist={0:0}
 while(queue.length){const k=queue.shift();for(const n of around(k))if(n>=0&&map[n]!=='#'&&dist[n]===undefined){queue.push(n);dist[n]=dist[k]+1}}
 return dist[48]
}
lab('game',0,1,'Lantern maze editor','Design a path from the lantern in the top left to the exit in the lower right. Edit walls by tapping tiles. Switch to Play and tap any adjacent open square to move. Only horizontal and vertical steps count.','What is the fewest steps a player needs to reach the exit?','Build a maze that requires a detour of at least four steps. Keep the exit reachable.',[choice('Mode',['Edit','Play']),hidden('..#....'+'..#.##.'+'....#..'+'.##.#..'+'..#...#'+'#...#..'+'..#.#..'),hidden(0),hidden(0)],([mode,map,pos,moves])=>{
 const dist=route(map),play=mode==='Play'
 return [grid(map,7,(v,k)=>tile('tile',k,'Row '+(1+Math.floor(k/7))+', column '+(1+k%7)+(k===pos?' player':k===48?' exit':v==='#'?' wall':' open'),k===pos?'◆':k===48?'Exit':v==='#'?'':k===0?'Start':'·',k===pos?gold:k===48?mint:v==='#'?'#535783':play&&around(pos).includes(k)?'#3d6870':'#252842'))+'<div class=cxActions>'+act('Restart','restart')+act('Clear walls','clear')+'</div>',dist===undefined?'Exit blocked':(pos===48?'Escaped in '+moves+' moves':play?moves+' moves':'Design mode')+' · Best route '+dist+' steps','The editor checks all open neighbors one step at a time, then their neighbors. The first arrival at the exit gives a shortest path. Editing the map resets your run.']
},(a,key,n)=>{
 if(key==='clear'){a[1]='.'.repeat(49);a[0]='Edit'}
 if(key==='tile'&&a[0]==='Play'){if(around(a[2]).includes(n)&&a[1][n]==='.'&&a[2]!==48){a[2]=n;a[3]++}return}
 if(key==='tile'&&n>0&&n<48)a[1]=swap(a[1],n,a[1][n]==='#'?'.':'#')
 a[2]=a[3]=0
})
lab('dice',1,2,'Design a skill check','An action succeeds when the total of fair dice plus a bonus reaches a target. This plot counts every ordered outcome. Each bar shows the chance of one raw total, with successes in green.','How much is a +1 bonus worth at this target?','Design a check with roughly 70% success. Keep the average total similar while changing the number of dice and compare the tails.',[choice('Die sides',['4','6','8','10','12','20'],1),range('Dice',2,1,4),range('Bonus',1,-5,10),range('Target',8,1,90)],([sides,n,bonus,target])=>{
 let dist=[1]
 for(let d=0;d<n;d++){let next=Array(dist.length+(+sides)).fill(0);dist.forEach((count,x)=>{for(let y=1;y<=+sides;y++)next[x+y]+=count});dist=next}
 const all=sides**n,pass=dist.reduce((sum,k,x)=>x+bonus>=target?sum+k:sum,0),extra=dist[target-bonus-1]||0,max=Math.max(...dist),w=375/(dist.length-n)
 return [svg(dist.map((v,x)=>v?box(20+(x-n)*w,177-144*v/max,w*.9,144*v/max,x+bonus>=target?mint:ink,1)+((x===n||x===n*sides||(w>22))?txt(20+(x-n+.45)*w,197,x):''):'').join('')+txt(210,18,'Tallest bar '+percent(max/all))+txt(210,220,'Raw total')),percent(pass/all)+' succeed · '+pass+' of '+all,'A further +1 turns exactly the rolls with raw total '+(target-bonus-1)+' into successes. That adds '+num(100*extra/all,2)+' percentage points. Each roll in a new check starts fresh.']
})
const palette=['#23243d','#f9eabd','#fbbb70','#ce738e','#7f63c8','#80d8ca','#38679a','#16162a']
const colors=['Dusk','Cream','Amber','Rose','Violet','Mint','Ocean','Ink']
const sprite=['000000000000','000011110000','000170071000','000177771000','000070070000','000222222000','007711117700','007122221700','007122221700','007711117700','000777777000','000000000000'].join('')
lab('art',2,0,'Two-frame pixel studio','Draw a 12 × 12 icon one square at a time. Dusk is the background. Copy your design to the other frame, change a few pixels and play the loop to see what moves.','Can a change of just three pixels make a lantern flicker?','Keep the outline fixed. Try two accent colors with similar brightness. Export each frame as SVG artwork.',[choice('Brush',colors,5),choice('Active frame',['A','B']),hidden(sprite),hidden(sprite.replace('122221','121121'))],([brush,frame,a,b])=>{
 const pixels=frame==='A'?a:b
 return [grid(pixels,12,(v,k)=>tile('paint',k,'Pixel '+(k+1)+' '+colors[v],'',palette[v]))+'<div class=cxActions>'+act('Copy to other','copy')+act('Play loop','loop')+act('Clear frame','erase')+act('Save SVG','vector')+'</div>',[...a].filter((v,k)=>b[k]!==v).length+' pixels differ · '+new Set(pixels).size+' colors','Brush '+brush+' · '+palette[colors.indexOf(brush)]+'. Look for the boundary between the warm center and cool background. A stable outline can make a small change inside feel like light.']
},(a,key,n)=>{
 const k=a[1]==='A'?2:3
 if(key==='paint')a[k]=swap(a[k],n,String(colors.indexOf(a[0])))
 if(key==='erase'&&confirm('Clear this frame?'))a[k]='0'.repeat(144)
 if(key==='copy'&&confirm('Replace the other frame with this one?'))a[5-k]=a[k]
 if(key==='vector')file('frame-'+a[1]+'.svg','image/svg+xml','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" width="480" height="480" shape-rendering="crispEdges">'+[...a[k]].map((v,i)=>box(i%12,Math.floor(i/12),1,1,palette[v],0)).join('')+'</svg>')
 if(key==='loop'){
 let tick=0
 playTimer=setInterval(()=>{tick++;const board=el('out')?.querySelector('.cxBoard');if(!board||tick>=12){stopLoop();if(board)for(let i=0;i<144;i++)board.children[i].style.background=palette[a[k][i]];return}
 for(let i=0;i<144;i++)board.children[i].style.background=palette[a[tick%2?5-k:k][i]]
 },300)
 }
})
lab('story',14,4,'Two paths through a scene','Write a situation that forces a decision. Name two actions and give each a lasting consequence. Read one route at a time to see if both choices make sense.','Which detail should change in the final scene to prove the choice mattered?','Keep the same destination for both paths. Give the hero a different ally, obligation or secret in each ending.',[edit('Opening','The last ferry is leaving as a child calls for help.'),edit('First action','Board the ferry',1),edit('First consequence','A stranger offers shelter, then asks about the cry on the pier.'),edit('Second action','Stay with the child',1),edit('Second consequence','The ferry disappears. The child produces a map of a hidden crossing.'),edit('Destination','At dawn the city gates open.'),hidden(0)],([intro,one,left,two,right,end,path])=>{
 const p=path===1?left:right
 return ['<div class=cxStory>'+e(intro)+'</div><div class=cxActions>'+act(one||'First','path',1)+act(two||'Second','path',2)+'</div>'+(path?'<div class=cxStory>'+e(p)+'<hr>'+e(end)+'</div>'+act('Play again','path',0):''),path?'Path '+path+' · '+(intro+' '+p+' '+end).trim().split(/\s+/).filter(Boolean).length+' words':'Choose a path',one.trim()===two.trim()?'The actions have identical labels. Make the risk of each action visible.':left.trim()===right.trim()?'Both branches have the same immediate consequence. Decide whether this is intentional.':'Read the final line from each character’s perspective. Does the choice change what that line means?']
},(a,k,n)=>{a[6]=n})
const tones=[523.25,440,392,329.63,293.66,261.63],names=['C5','A4','G4','E4','D4','C4']
let ac,playTimer
function stopLoop(){clearInterval(playTimer);playTimer=null}
function stopSound(){if(ac){ac.close().catch(()=>{});ac=null}}
lab('music',8,1,'Eight-step melody maker','Each column is an eighth note. Tap squares to add or remove pitches. Stacked squares sound together. Keep the volume low when you play.','Where will a pause feel most natural?','Create a question ending on G, save a take, then change the last note to C. Compare the sense of arrival.',[range('Tempo (beats/min)',100,50,170,5),choice('Waveform',['sine','triangle']),hidden('000000000000000000010000001000100100010010000001')],([tempo,type,map])=>{
 const beats=seq(8,n=>tones.map((_,k)=>map[k*8+n]==='1'?names[k]:'').filter(Boolean).join('+')||'–')
 return [grid(map,8,(v,k)=>tile('note',k,'Step '+(1+k%8)+' '+names[k>>3]+(v==='1'?' on':' off'),names[k>>3],v==='1'?mint:'#343554'))+'<div class=cxActions>'+act('Play bar','sound')+act('Stop','stop')+act('Clear','silence')+'</div>',num(240/tempo)+' seconds · '+(map.split('1').length-1)+' notes',beats.join('   /   ')+' · Each pair of columns fills one beat. Raising tempo shortens every step, leaving the written notes in place.']
},(a,key,n)=>{
 stopSound()
 if(key==='note')a[2]=swap(a[2],n,a[2][n]==='1'?'0':'1')
 if(key==='silence')a[2]='0'.repeat(48)
 if(key==='sound'){
 if(!window.AudioContext){alert('This browser lacks Web Audio. Try a current browser.');return}
 ac=new AudioContext();ac.resume().catch(()=>{})
 const dt=30/a[0],start=ac.currentTime+.06
 ;[...a[2]].forEach((v,k)=>{if(v==='0')return
 let o=ac.createOscillator(),g=ac.createGain(),t=start+(k%8)*dt
 o.type=a[1];o.frequency.value=tones[k>>3]
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.045,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+dt*.95)
 o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+dt)})
 }
})
lab('history',27,0,'An artifact in three times','An imagined museum has a coin. The minting, burial and excavation happened in different years. Enter years as positive for CE and negative for BCE. Historical chronology has no year zero.','Does the year on a coin prove the date a floor was sealed?','Insert dates and short evidence descriptions for a real object from a museum catalogue. Distinguish the earliest possible date from the actual date.',[edit('Object','Market coin',1),range('Earliest known production',-80,-1000,2026),range('Deposition',25,-1000,2026),range('Discovery',1910,-1000,2026),edit('Record A','The image on the coin appears on issues from 80 BCE onward.'),edit('Record B','A later repair may have disturbed the floor.')],([title,a,b,c,u,v])=>{
 const yr=t=>Math.abs(t)+(t<0?' BCE':' CE'),axis=t=>t>0?t:t+1
 if(!a||!b||!c)return ['','Choose 1 CE or 1 BCE','Year zero falls outside this dating system. Move the slider by one year.']
 const lo=Math.min(a,b,c),hi=Math.max(a,b,c),x=t=>60+300*(axis(t)-axis(lo))/Math.max(1,axis(hi)-axis(lo))
 return [svg(line(60,195,360,195)+[a,b,c].map((t,k)=>line(x(t),35+60*k,x(t),195,ink)+dot(x(t),35+k*60,6,[mint,gold,rose][k])+txt(x(t),20+k*60,yr(t))+txt(62,50+60*k,['Production bound','Deposition','Discovery'][k],blue,'start')).join('')+txt(210,220,'Calendar years'))+'<div class=cxStory>'+e(title)+'<br>'+e(u)+'<hr>'+e(v)+'</div>',a>b||b>c?'Order conflict':(axis(b)-axis(a))+' years between production bound and deposition',a>b?'An object cannot enter its original deposit before it was made. Recheck the date or the claim that the deposit was undisturbed.':b>c?'Discovery precedes the proposed burial. Examine whether the object was moved.':'A mint date can establish a lower bound on an undisturbed deposit. A later intrusion would undermine that argument.']
})
lab('orbit',33,1,'Two planets, one clock','Compare circular orbits around one solar mass. In Earth years and astronomical units, period squared equals orbital radius cubed. The small planets start aligned and have negligible mass.','If an orbit doubles in radius, how long will one lap take?','Set the outer radius to 4 AU. Move the clock until both planets return to their starting point. Explain why their speeds differ.',[range('Outer radius (AU)',2,1.1,5,.1),range('Elapsed Earth years',.25,0,12,.05)],([r,t])=>{
 const T=r**1.5
 function planet(R,p,c){
 const d=100*R/r,phi=2*Math.PI*t/p
 return '<circle cx="144" cy="114" r="'+d+'" stroke="'+ink+'" stroke-width="2" fill="none"/>'+dot(144+d*Math.cos(phi),114-d*Math.sin(phi),5,c)
 }
 return [svg(line(144,114,245,114,ink,1,'3 4')+planet(1,1,mint)+planet(r,T,rose)+dot(144,114,8,gold)+txt(261,75,'Inner laps',mint,'start')+txt(261,95,num(t,2),mint,'start')+txt(261,134,'Outer laps',rose,'start')+txt(261,154,num(t/T,3),rose,'start')),num(T,3)+' Earth years per outer orbit','The outer path is '+num(r)+' times longer, yet its orbital speed is '+percent(r/T)+' of the inner speed. The dots and star are enlarged symbols. The view automatically zooms to fit the outer orbit.']
})
lab('circuits',26,1,'Two resistors, two paths','In series the same current crosses both resistors. In parallel each branch has the full source voltage. Use this ideal circuit model to compare the two arrangements.','If the second resistance increases, which circuit keeps the same current through the first resistor?','Choose unequal resistors. Verify that voltage drops sum in series and branch currents sum in parallel.',[choice('Connection',['Series','Parallel']),range('Supply (V)',6,1,12,.5),range('R1 (kΩ)',2,1,20),range('R2 (kΩ)',2,1,20)],([type,V,a,b])=>{
 const series=type==='Series',R=series?a+b:a*b/(a+b),I=V/R,u=series?I:V/a,v=series?I:V/b
 const chip=(x,y,r,c)=>box(x-42,y-16,84,32,c)+txt(x,y+5,r+' kΩ','#151328')
 return [svg((series?curve([[54,96],[54,48],[380,48],[380,179],[54,179],[54,119]],blue):curve([[54,96],[54,48],[302,48],[302,179],[54,179],[54,119]],blue))+line(30,96,78,96,gold,4)+line(42,119,66,119,gold,4)+txt(104,113,V+' V',gold)+(series?chip(150,48,a,mint)+chip(283,48,b,rose):line(174,48,174,179,blue,3)+chip(174,110,a,mint)+chip(302,110,b,rose))+txt(210,207,'Total resistance '+num(R,3)+' kΩ'))+table(['Path','Drop (V)','Current (mA)'],[['R1',num(a*u,3),num(u,3)],['R2',num(b*v,3),num(v,3)]]),num(I,3)+' mA from the source',series?'Add the resistances to get '+num(R)+' kΩ. Divide supply voltage by this sum to find the shared current.':'Multiply the resistances and divide by their sum. The result is less than either branch alone. Add the branch currents to check the total.']
})
const talks=[
 ['¿Dónde está la estación?','Where is the station?','Where is the station?','Where are you going?','How much is the ticket?','Dónde asks for a place. Está locates the station.'],
 ['¿Me trae la cuenta, por favor?','Would you bring me the bill, please?','What would you like to order?','Would you bring me the bill, please?','Can I reserve a room?','In a restaurant, la cuenta is the bill. Me tells you who receives it.'],
 ['Ayer fuimos al museo.','Yesterday we went to the museum.','We go to the museum every day.','Tomorrow we will go to the museum.','Yesterday we went to the museum.','Ayer anchors the sentence in the past. Fuimos describes a completed trip here.'],
 ['Quisiera cambiar mi reserva.','I would like to change my reservation.','I would like to change my reservation.','I would like to cancel the flight.','I have a question about my seat.','Quisiera softens a request. Cambiar means to change.'],
 ['¿A qué hora sale el próximo tren?','What time does the next train leave?','Which track is the train on?','What time does the next train leave?','How late was the last train?','A qué hora asks for a time and sale indicates departure here.']
]
lab('spanish',35,1,'A day in Spanish','Listen with a Spanish voice installed on this device, or uncover the written sentence. Write what you hear, choose a meaning, then compare with the original. Audio uses local voices only.','Which words would tell you whether a speaker is asking about a place, time or price?','Choose one sentence and write your own answer in Spanish. Change one word to adapt the question to another situation.',[choice('Scene',['At the corner','At a café','After a visit','Hotel desk','Train station']),range('Listening speed (%)',85,55,110,5),edit('Your transcription','',2),hidden(-1),hidden(false),hidden('')],([name,speed,input,answer,reveal,msg])=>{
 const [phrase,right,...parts]=talks[list.find(x=>x.id==='spanish').fields[0].fields.indexOf(name)],answers=parts.slice(0,3)
 const words=s=>s.trim().toLocaleLowerCase('es').replace(/[¿?.,!¡]/g,'').replace(/\s+/g,' ')
 return ['<div class=cxActions>'+act('Listen','hear')+act(reveal?'Hide sentence':'Read sentence','reveal')+'</div>'+(msg?'<small>'+e(msg)+'</small>':'')+((reveal||answer!==-1)?'<div class=cxStory lang=es>'+e(phrase)+'</div>':'')+'<div class="cxActions cxChoices">'+answers.map((a,k)=>act(a,'choose',k)).join('')+'</div>',answer===-1?'Which meaning fits?':answers[answer]===right?'Correct · '+right:'Reconsider · '+right,answer===-1?'Listen twice. First notice the rhythm, then identify one word you recognize.':parts[3]+(input?(words(input)===words(phrase)?' Your transcription matches, ignoring listed punctuation and capitalization.':' Compare your spelling and accents with the sentence above.'):'')]
},(a,key,n)=>{
 if(key==='choose')a[3]=n
 if(key==='reveal')a[4]=!a[4]
 if(key==='hear'){
 const phrase=talks[list.find(x=>x.id==='spanish').fields[0].fields.indexOf(a[0])][0]
 CurioVoice.play([phrase],null,'es',a[1]/100);a[5]='Spanish playback · adjust your voice under Reading voice.'

 }
})
lab('food',19,0,'Compare two labels','Numbers printed on labels can have different denominators. Enter the amount of the same nutrient in one labeled serving of each food. Choose comparable forms of the same product.','Could a larger amount per serving become the smaller amount at equal weight?','Compare a fictional soup served in 200 g and 300 g portions. Explain why per-serving and per-100 g rankings can disagree.',[choice('Nutrient',['Fiber (g)','Protein (g)','Sodium (mg)']),range('Food A serving (g)',60,5,500,5),range('Food A nutrient',6,0,100,.5),range('Food B serving (g)',30,5,500,5),range('Food B nutrient',4,0,100,.5),range('Comparison portion (g)',100,10,500,5)],([type,a,x,b,y,m])=>{
 const p=x/a,q=y/b,u=type.includes('mg')?'mg':'g',max=Math.max(p,q)||1
 if(u==='g'&&(x>a||y>b))return ['','Check your units','The grams of a nutrient cannot exceed the total grams in that serving.']
 const bar=(k,v,s,c)=>txt(24,48+k*75,s,c)+box(42,26+k*75,v/max*270,29,c)+txt(403,47+k*75,num(v*m)+' '+u,c,'end')
 return [svg(bar(0,p,'A',mint)+bar(1,q,'B',rose),148)+table(['Food','Labeled '+u,'Per 100 g','Per '+m+' g'],[['A',x,num(p*100),num(p*m)],['B',y,num(q*100),num(q*m)]]),p===q?'Equal concentration':(p>q?'A':'B')+' has more '+type.split(' ')[0].toLowerCase()+' at equal weight','Divide the amount by labeled serving weight. Multiply this per-gram quantity by '+m+' to compare the same mass. The comparison concerns one nutrient in fictional foods.']
})
lab('movement',20,1,'A lever at the elbow','A model bar rotates about a hinge. A downward force acts at its tip. The moment arm is the perpendicular distance from the hinge to the vertical force line. The model excludes the bar’s own weight.','When the arm rises toward vertical, what happens to torque?','Find the angle that halves the horizontal-bar torque without moving the force along the bar.',[range('Angle above horizontal (degrees)',35,0,90),range('Bar length (cm)',30,10,45),range('Downward force (N)',10,1,40)],([a,r,f])=>{
 const arm=r*Math.cos(rad(a)),x=89+arm*3.2,y=163-r*Math.sin(rad(a))*3.2
 return [svg(line(80,163,327,163)+line(x,y,x,200,gold,1,'4 3')+line(89,163,x,y,mint,7)+dot(89,163,10,blue)+dot(x,y,6,mint)+line(x,y,x,y+38,rose,4)+curve([[x-6,y+30],[x,y+40],[x+6,y+30]],rose)+txt(x+17,y+23,f+' N',rose,'start')+txt(75,148,'Hinge',blue,'end')+line(89,189,x,189,gold,3)+txt(190,216,'Moment arm '+num(arm)+' cm',gold)),num(arm*f/100,3)+' N·m clockwise torque',f+' N × '+num(arm/100,4)+' m. At 90° the force line passes through the hinge, so the torque is zero even though the hinge carries a load.']
})
lab('data',21,3,'A distribution under pressure','Enter a small numerical dataset. The mean shares the total equally. The median lies in the middle of the sorted values, averaging the two middle entries for an even count. Compare their response to one unusual measurement.','Will adding a single extreme value move the mean and median equally?','Compare at least two datasets with the same average but different spreads. Explain which summary hides the most information.',[edit('Observations (up to 50)','10, 11, 12, 12, 13, 14, 15',3),choice('Additional point',['Exclude','Include']),range('Additional value',50,-100,100)],([input,incl,x])=>{
 const base=values(input)
 if(!base||base.length>50)return ['','Check the data','Enter 1–50 numbers from −1,000,000 to 1,000,000 separated by spaces or commas.']
 const vals=[...base,...(incl==='Include'?[x]:[])].sort((a,b)=>a-b),n=vals.length,mean=a=>a.reduce((t,v)=>t+v,0)/a.length,mid=(vals[Math.floor((n-1)/2)]+vals[Math.floor(n/2)])/2,average=mean(vals),lo=vals[0],hi=vals[n-1],X=v=>lo===hi?210:25+(v-lo)*370/(hi-lo)
 let bins=new Map()
 let pts=vals.map(t=>{const k=round(X(t)/13),depth=bins.get(k)||0;bins.set(k,depth+1);return [X(t),depth]})
 const max=Math.max(...bins.values()),step=Math.min(13,123/max)
 return [svg(line(25,170,395,170)+pts.map(([x,k])=>dot(x,156-k*step,Math.min(5,step*.42),blue)).join('')+line(X(mid),25,X(mid),173,rose,3)+line(X(average),25,X(average),173,mint,2,'4 3')+txt(25,191,num(lo),blue,'start')+txt(395,191,num(hi),blue,'end')+txt(97,218,'Mean '+num(average),mint)+txt(303,218,'Median '+num(mid),rose)),n+' values · range '+num(hi-lo),'Mean change from the original '+plus(average-mean(base))+'. The dashed marker is the mean. Nearby points stack to keep them visible. The plot rescales when you change the data.']
})
function file(name,type,data){
 const href=URL.createObjectURL(new Blob([data],{type}))
 const a=document.createElement('a')
 a.download=name;a.href=href;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(href),10000)
}
const branches=[
 ['Science & movement','biology binding chemistry physics orbit circuits food movement',mint],
 ['Math & computing','math code data',blue],
 ['Creative studios','art game dice story music',rose],
 ['History & language','history spanish',gold]
]
function group(id){return branches.find(([,ids])=>ids.split(' ').includes(id))}
function cat(t){return typeof courses!=='undefined'&&courses[t.i]?courses[t.i].title:t.id}
function storage(t){return 'ca.lab.'+t.id}
function read(t){
 try{return JSON.parse(localStorage.getItem(storage(t)))||{}}catch{return {}}
}
function pick(id){return list.find(t=>t.id===id)}
function link(i){
 const t=list.find(t=>t.i===+i)||pick(({3:'code',5:'art',7:'food',22:'data',24:'music',28:'history',32:'story',37:'code',38:'code',39:'game',40:'game',41:'game',42:'data',43:'math',44:'data',45:'code',46:'code',47:'code',50:'data',52:'art',53:'music'})[+i])
 return t?'<a class=lexBook href="#labs/'+t.id+'">Studio · '+e(t.title)+'</a>':''
}
function index(){
 $('app').innerHTML='<article class=cxRoot><div class=tag>Curio Academy · Practice</div><h1>Labs & studios</h1><p>Build a model, make a prediction or try a creative constraint. Save several versions to see what changed.</p><a class=cxQuest href="#labs/capstone"><span class=cxOver>Interdisciplinary capstone</span><strong>Make a playable adventure</strong><span>Turn your maze, dice rule, pixel art, story and melody into one game. Build and export →</span></a><div class=cxActions id=cxFilter>'+['Everything',...branches.map(r=>r[0])].map((name,k)=>'<button data-g="'+k+'" aria-pressed="'+!k+'">'+name+'</button>').join('')+'</div><div class=cxGallery id=cxGallery></div></article>'
 const draw=k=>{
  el('Gallery').innerHTML=branches.flatMap(([name,ids,color],j)=>k&&k!==j+1?[]:ids.split(' ').map(id=>{
   const t=pick(id),saved=read(t)
   return '<a class=cxTile style="--cx:'+color+'" href="#labs/'+id+'"><div class=cxCover>'+courseScene(t.i)+'</div><div class=cxInfo><small>'+cat(t)+'</small><h3>'+t.title+'</h3><p>'+t.question+'</p><b>'+(saved.v?'Resume':'Open')+' →</b>'+(saved.takes?.length?'<small> · '+saved.takes.length+' saved</small>':'')+'</div></a>'
  })).join('')
 }
 draw(0)
 el('Filter').onclick=ev=>{
  const b=ev.target.closest('button')
  if(!b)return
  for(const x of el('Filter').children)x.setAttribute('aria-pressed',String(x===b))
  draw(+b.dataset.g)
 }
}
function fieldHTML(f,k){
 if(f.kind==='hidden')return ''
 const attr=' data-control="'+k+'" id="cxF'+k+'"'
 const control=f.kind==='select'?'<select'+attr+'>'+f.fields.map(s=>'<option>'+e(s)+'</option>').join('')+'</select>':f.kind==='range'?'<input type=range'+attr+' min="'+f.min+'" max="'+f.max+'" step="'+f.step+'">':'<textarea'+attr+' rows="'+f.lines+'" maxlength="1500"></textarea>'
 return '<label class=cxInput>'+e(f.label)+(f.kind==='range'?'<output id=cxN'+k+'></output>':'')+control+'</label>'
}
function show(){
 stopSound();stopLoop()
 if(location.hash.split('/')[1]==='capstone')return capstone()
 const t=pick(location.hash.split('/')[1])
 if(!t)return index()
 const saved=read(t),[family,ids,color]=group(t.id),c=courses[t.i],p=c.projects[t.p]
 const fresh=()=>t.fields.map(f=>f.value)
 function safe(v){
  if(!Array.isArray(v)||v.length!==t.fields.length)return fresh()
  return t.fields.map((f,k)=>{
   const x=v[k]
   if(typeof x!==typeof f.value)return f.value
   if(f.kind==='range'&&(!Number.isFinite(x)||x<f.min||x>f.max))return f.value
   if(f.kind==='select'&&!f.fields.includes(x))return f.value
   if(f.kind==='hidden'&&typeof x==='string'&&f.value.length>0&&(x.length!==f.value.length||!/^[#.0-7]+$/.test(x)))return f.value
   return typeof x==='string'?x.slice(0,1500):x
  })
 }
 let v=safe(saved.v),takes=Array.isArray(saved.takes)?saved.takes.slice(0,8).filter(take=>take&&Array.isArray(take.v)):[]
 const refs=new Map()
 for(let k=0;k<p.len;k++){
  const {source,section}=readingFor(t.i,t.p,k)
  if(!refs.has(source[1]))refs.set(source[1],citation(source,'Reading',section))
 }
 const sources=t.id==='physics'?'<a class=line target=_blank rel=noopener href="https://openstax.org/books/college-physics-2e/pages/3-4-projectile-motion">OpenStax · Projectile motion ↗</a>':''
 $('app').innerHTML='<article class=cxRoot style="--cx:'+color+'"><div class=cxCrumbs><a href="#labs">‹ Labs & studios</a><a href="#course/'+t.i+'">'+cat(t)+'</a><a href="#glossary/course/'+t.i+'/'+t.p+'">'+p.field+' glossary</a></div><small class=cxOver>'+family+'</small><h1>'+t.title+'</h1><p>'+t.guide+'</p><div class=cxCols><div><section class=cxPanel><span class=cxOver>01 · Predict</span><label class=cxInput>'+t.question+'<textarea id=cxPredict rows=2 maxlength=1600 placeholder="I expect…"></textarea></label></section><section class=cxPanel><div class=cxFlex><span class=cxOver>02 · Explore</span><button id=cxReset>Reset controls</button></div><div id=cxControls>'+t.fields.map(fieldHTML).join('')+'</div></section></div><div class=cxRight><section class=cxPanel><span class=cxOver>Result</span><div id=cxOut></div><div class=cxActions id=cxTools></div></section><section class=cxPanel><span class=cxOver>03 · Reflect</span><label class=cxInput>'+t.challenge+'<textarea id=cxReflect rows=3 maxlength=2500 placeholder="What changed? What stayed the same?"></textarea></label><div class=cxActions><button class=primary id=cxSave>Save version</button><button id=cxExport>Export notes</button></div><small role=status id=cxStatus></small></section></div></div><section class=cxPanel><h3>Version history</h3><div id=cxVersions></div></section><details class=cxPanel><summary>Continue learning · '+p.field+'</summary><div class=cxActions><a class=lexLink href="#reading/'+t.i+'/'+p.start+'">Read the lesson</a><a class=lexLink href="#project/'+t.i+'/'+t.p+'">Project notebook</a></div><p>These simplified exercises extend linked course concepts. The scenarios and numbers are examples.</p>'+sources+Array.from(refs.values()).join('')+'</details></article>'
 if(['game','art','music','story','dice'].includes(t.id)){
   const stage=['story','game','dice','art','music'].indexOf(t.id)+1
   el('Save').parentNode?.insertAdjacentHTML('beforeend','<a class=lexLink href="#labs/capstone/'+stage+'">Use in capstone →</a>')
 }
 const pred=el('Predict'),ref=el('Reflect'),out=el('Out'),msg=el('Status')
 pred.value=str(saved.pred);ref.value=str(saved.ref)
 function state(){return {v:v.slice(),pred:pred.value,ref:ref.value}}
 function persist(status){
  try{localStorage.setItem(storage(t),JSON.stringify({...state(),takes}));msg.textContent=status||'Draft saved on this device.'}
  catch{msg.textContent='Storage unavailable. Export your work before leaving.'}
 }
 const setup=()=>t.fields.forEach((f,k)=>{if(el('F'+k))el('F'+k).value=v[k]})
 let result
 function refresh(){
  t.fields.forEach((f,k)=>{if(f.kind==='range')el('N'+k).value=num(v[k],3)})
  const [drawing,title,caption]=t.draw(v)
  result=title
  out.innerHTML='<div class=cxStage>'+drawing+'</div><div class=cxStats aria-live=polite><h3>'+e(title)+'</h3><p>'+e(caption)+'</p></div>'
  el('Tools').innerHTML=(out.querySelector('svg')?act('Save diagram','diagram'):'')+(t.id==='code'?'<a class=lexLink href="#tools/36">Open Python editor →</a>':t.id==='data'?'<a class=lexLink href="#tools/44">Open SQL editor →</a>':'')
 }
 function versions(){
 el('Versions').innerHTML=takes.length?takes.map((take,k)=>'<details><summary>'+e(take.when)+' · '+e(take.result)+'</summary><p>'+e(take.pred)+'</p><p>'+e(take.ref)+'</p><div class=cxActions>'+act('Restore','restore',k)+act('Delete','delete',k)+'</div></details>').join(''):'<p>Save a version before trying a different approach. Up to eight versions stay with this activity.</p>'
 }
 el('Controls').oninput=ev=>{
 const k=+ev.target.dataset.control,f=t.fields[k]
 if(!f)return
 v[k]=f.kind==='range'?+ev.target.value:ev.target.value
 if(t.id==='spanish'&&k===0){v[2]='';v[3]=-1;v[4]=false;v[5]='';setup()}
 if(t.id==='game'&&k===0)v[2]=v[3]=0
 stopLoop();stopSound();refresh();persist()
 }
 pred.oninput=ref.oninput=()=>persist()
 el('Reset').onclick=()=>{
 if(!confirm('Reset these controls and the active project? Saved versions and notes will remain.'))return
 v=fresh();stopLoop();stopSound();setup();refresh();persist()
 }
 el('Save').onclick=()=>{
 if(takes.length>=8){msg.textContent='Eight versions saved. Delete an older version to make room.';return}
 takes.unshift({...state(),result,when:new Date().toLocaleString()});versions();persist('Version saved on this device.')
 }
 el('Export').onclick=()=>{
  const lines=[t.title,t.guide,'',t.question,pred.value,'',...t.fields.flatMap((f,k)=>f.label?[f.label+' — '+v[k]]:[]),'',out.innerText,'',t.challenge,ref.value,'','Version history',...takes.flatMap(take=>[take.when,take.result,take.pred,take.ref,JSON.stringify(take.v)]),'','Model state',JSON.stringify(v),'','Course references',...refs.keys()]
  file('Curio-'+t.id+'.txt','text/plain',lines.join('\n'))
 }
 function actOn(event){
  const b=event.target.closest('button[data-act]')
  if(!b)return
  const key=b.dataset.act,n=+b.dataset.arg
  if(key==='diagram'){
   const figure=out.querySelector('svg').cloneNode(true)
   figure.removeAttribute('aria-hidden')
   figure.insertAdjacentHTML('afterbegin','<rect width="100%" height="100%" fill="#121322"/>')
   file('Curio-'+t.id+'.svg','image/svg+xml',figure.outerHTML)
   return
  }
  if(key==='restore'||key==='delete'){
   if(!takes[n])return
   if(key==='restore'){
    if(!confirm('Replace the current draft with this version?'))return
    const take=takes[n];v=safe(take.v);pred.value=take.pred;ref.value=take.ref;stopSound();stopLoop();setup();refresh()
   }else if(confirm('Remove this saved version?')){takes.splice(n,1);versions()}
   persist();return
  }
  const focused=b.matches(':focus-visible')
  stopLoop();t.event?.(v,key,n);setup();refresh();persist()
  if(focused)Array.from(out.querySelectorAll('[data-act]')).find(x=>x.dataset.act===key&&x.dataset.arg===b.dataset.arg)?.focus({preventScroll:true})
 }
 el('Versions').onclick=out.onclick=el('Tools').onclick=actOn
 setup();refresh();versions()
 msg.textContent=saved.v?'Your draft was restored.':'Edits save on this device.'
}
// Portable adventure. This function also runs independently in an exported file.
function runQuest(root,project,record){
 const {world,game,dice,art,music,story}=project
 const [map,goal,token]=game,[sides,count,boost,target]=dice
 const [opening,left,first,right,second,last]=story
 const colors=['#23243d','#f9eabd','#fbbb70','#ce738e','#7f63c8','#80d8ca','#38679a','#16162a']
 let player=0,steps=0,collected=false,ending='',moment='',phase=0,audio
 const node=(tag,name,inside='')=>{
  const x=document.createElement(tag);x.className=name;x.textContent=inside;return x
 }
 const button=(label,click)=>{const b=node('button','',label);b.type='button';b.onclick=click;return b}
 const available=k=>Math.abs(player%7-k%7)+Math.abs(Math.floor(player/7)-Math.floor(k/7))===1&&map[k]==='.'
 function cue(){
  if(!window.AudioContext)return
  if(audio)audio.close().catch(()=>{})
  audio=new AudioContext()
  const [tempo,type,pattern]=music,dt=30/tempo,start=audio.currentTime+.08
  for(let i=0;i<48;i++)if(pattern[i]==='1'){
   const tone=audio.createOscillator(),gain=audio.createGain(),time=start+i%8*dt
   tone.frequency.value=[523.25,440,392,329.63,293.66,261.63][i>>3]
   tone.type=type;tone.connect(gain);gain.connect(audio.destination)
   gain.gain.setValueAtTime(0,time)
   gain.gain.linearRampToValueAtTime(.045,time+.012)
   gain.gain.exponentialRampToValueAtTime(.0001,time+dt*.94)
   tone.start(time);tone.stop(time+dt)
  }
 }
 function stop(){if(audio){audio.close().catch(()=>{});audio=null}}
 function choose(risk){
  const rolls=Array.from({length:count},()=>1+Math.floor(Math.random()*sides))
  const bonus=boost+(collected?2:0),sum=rolls.reduce((x,y)=>x+y,bonus)
  const won=risk&&sum>=target
  moment=risk?'Dice '+rolls.join(' + ')+' · bonus '+bonus+' · total '+sum+' vs '+target+(won?' · Success':' · Miss. The first path becomes your fallback.'):'You took the guaranteed path.'
  ending=(won?second:first)+' '+last
  if(record)record({steps,collected,choice:risk?right:left,outcome:moment})
  draw()
 }
 function draw(){
  const top=node('div','cqHead'),title=node('div',''),canvas=node('canvas','')
  title.append(node('h3','',world[0]),node('p','',world[1]))
  canvas.width=canvas.height=12;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Your adventurer icon')
  const pen=canvas.getContext('2d')
  for(let i=0;i<144;i++){pen.fillStyle=colors[art[phase%2][i]];pen.fillRect(i%12,Math.floor(i/12),1,1)}
  top.append(canvas,title)
  const panel=node('div','cqBody')
  const turns=goal+2-steps
  const announce=node('div','cqReport',steps+' moves · '+turns+' left · '+(collected?'Star bonus +2':'Star available'))
  announce.setAttribute('role','status')
  panel.append(announce)
  if(ending){
    panel.append(node('p','',moment),node('h3','','Epilogue'),node('p','',ending))
  }else if(player===48){
    panel.append(node('p','',opening),node('p','','Choose the first path for a guaranteed outcome. The second needs '+target+' or more on '+count+'d'+sides+' with a bonus of '+(boost+(collected?2:0))+'. A miss returns you to the first outcome.'))
    const options=node('div','cqActions')
    options.append(button(left,()=>choose(false)),button(right,()=>choose(true)))
    panel.append(options)
  }else{
    const board=node('div','cqMap')
    panel.append(node('p','',turns?'Reach the gate before your light fades. Tap a highlighted neighbor or use arrow keys. The optional star adds 2 to your final roll.':'Your light faded. Restart and look for a shorter path.'))
    for(let i=0;i<49;i++){
     const wall=map[i]==='#',tile=i===player?'◆':i===48?'Exit':i===token&&!collected?'★':wall?'':'·'
     const b=button(tile,()=>move(i))
     b.className=i===player?'cqHere':i===48?'cqExit':tile==='★'?'cqStar':wall?'cqWall':''
     b.disabled=!turns||!available(i)
     b.setAttribute('aria-label','Row '+(1+Math.floor(i/7))+' column '+(1+i%7)+' '+(tile==='◆'?'Player':tile==='★'?'Star':tile==='Exit'?'Exit':wall?'Wall':'Open'))
     board.append(b)
    }
    panel.append(board)
  }
  const row=node('div','cqActions')
  row.append(button('Restart',()=>{stop();player=steps=phase=0;collected=false;ending=moment='';draw()}))
  if(window.AudioContext)row.append(button('Play theme',cue))
  panel.append(row)
  root.replaceChildren(top,panel)
 }
 function move(i){
  if(ending||player===48||steps>=goal+2||i<0||i>48||!available(i))return
  player=i;steps++;phase++;collected=collected||player===token
  if(steps===goal+2&&player!==48&&record)record({steps,collected,choice:'Unfinished',outcome:'Ran out of moves.'})
  draw();root.focus({preventScroll:true})
 }
 root.tabIndex=0
 root.onkeydown=ev=>{
  const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[ev.key]
  if(d){ev.preventDefault();move(player+d)}
 }
 draw()
 return stop
}
// This small style block is included with the game export.
const questStyle=`
.cq{font:16px/1.55 system-ui,sans-serif;color:#eeefff;background:#121322;border:1px solid #444661;border-radius:20px;padding:clamp(14px,4vw,25px);margin:14px auto;max-width:530px;overflow-wrap:anywhere}
.cq:focus{outline:1px solid #78dfc9}.cq .cqHead{display:flex;align-items:center;gap:14px;margin-bottom:12px}
.cq .cqHead canvas{width:68px;height:68px;background:#16172b;flex-shrink:0;image-rendering:pixelated;border-radius:5px}
.cq h3{font:bold 26px/1.1 Georgia;margin:0}.cq p{font:16px/1.5 system-ui;margin:9px 0;color:#d0d3ee}
.cq .cqReport{color:#fadd9b;font-size:15px;font-weight:650}
.cq .cqMap{max-width:350px;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:14px auto}
.cq button{border:1px solid #4d4d71;background:#30304f;border-radius:8px;color:white;font:600 15px/1.3 system-ui;padding:10px 13px;cursor:pointer;max-width:100%;overflow-wrap:anywhere}
.cq .cqActions{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:15px auto 0}
.cq .cqMap button{min-height:0;aspect-ratio:1;width:100%;border-radius:4px;padding:0;font-size:clamp(11px,3vw,15px)}
.cq .cqMap button:disabled{cursor:default;background:#23243d;color:#898bad;border-color:transparent;opacity:1}
.cq .cqMap button:enabled{background:#305466;border:2px solid #80d8ca}
.cq .cqMap button:disabled.cqWall{background:#545878}.cq .cqMap button:disabled.cqHere{background:#ffdc93;color:#15213a}
.cq .cqMap button.cqStar{color:#ffe390;font-size:20px}.cq .cqMap button.cqExit{color:#80d8ca}
.cq button:hover:enabled{background:#46467a;color:white}
`
function mazeData(map){
 if(typeof map!=='string'||!/^[.#]{49}$/.test(map)||map[0]!=='.'||map[48]!=='.')return null
 const length=route(map)
 if(length===undefined)return null
 function distances(k,skip){
  let queue=[k],dist={[k]:0}
  while(queue.length){const here=queue.shift();for(const n of around(here))if(n>=0&&n!==skip&&map[n]!== '#'&&dist[n]===undefined){queue.push(n);dist[n]=dist[here]+1}}
  return dist
 }
 const start=distances(0,48),end=distances(48,-1)
 let star=1,score=Infinity
 for(let i=1;i<48;i++){
  const extra=start[i]+end[i]-length,rank=Math.abs(extra-2)*20+Math.abs(start[i]-end[i])
  if(extra<=2&&rank<score){star=i;score=rank}
 }
 return [map,length,star]
}
const starterProject={
 world:['The Ember Ferry','Take the lost light across a flooded city before dawn.'],
 story:['One last ember remains. The ferryman needs it to sail, but a storm bell waits on the bank.','Light the ferry','The ferry reaches safety. The city has to wait for a warning.','Strike the bell','The warning rings. Neighbors send a second boat for the ferryman.','The tide retreats at dawn.'],
 game:mazeData(pick('game').fields[1].value),dice:[6,2,1,9],
 art:pick('art').fields.slice(2).map(f=>f.value),music:pick('music').fields.map(f=>f.value)
}
const capStages=[
 ['world','World','Name your adventure and write a one-sentence mission. Include a place, something worth carrying and a consequence of delay.','Can a new player describe the goal and stakes before taking a step?'],
 ['story','Two endings','Write a decision at the gate in the story studio. Choose a safe response first, followed by a risky alternative. The first outcome also follows a failed risk, so make it plausible in both situations.','Would a different choice change the fate of a character or place?'],
 ['game','Playable route','Shape a seven-by-seven level. You get the shortest path plus two turns. A star is placed on a reachable path, favoring a two-step detour where possible. Inspect the route with and without the star.','Can someone reach the gate and explain the opportunity cost of taking a detour?'],
 ['dice','Tabletop rule','Tune the risky path in the dice studio. The player rolls your dice, adds your bonus, then adds 2 if they found the star. Aim for a meaningful chance of success with and without it.','Roll the same check on paper. Do the tabletop and digital rules agree?'],
 ['art','Two-frame icon','Draw the object or traveler in the pixel studio. Alternate two frames to suggest movement. Walk in the preview to see the animation advance.','Is the icon still recognizable on a phone?'],
 ['music','Theme','Sketch a bar in the melody maker. Include a pause and a repeated note. Press Play theme in the game to hear your last imported melody.','Does the rhythm suggest urgency, mystery or relief?'],
 ['test','Playtest & publish','Try the guaranteed path, the risky path and a run that exhausts the move budget. Ask a second player where they hesitated. Change one thing and play again.','Write what you observed, what you changed and what happened on the next attempt.']
]
let stopQuest
function capValue(key,v){
 if(!Array.isArray(v))return null
 const ints=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
 if(key==='world'||key==='story'){
  const count=key==='world'?2:6
  if(v.length<count||v.slice(0,count).some(s=>typeof s!=='string'||!s.trim()||s.length>1500))return null
  return v.slice(0,count)
 }
 if(key==='game')return mazeData(v[0])
 if(key==='art'&&v.length===2&&v.every(f=>typeof f==='string'&&/^[0-7]{144}$/.test(f)))return v
 if(key==='dice'&&v.length===4&&[4,6,8,10,12,20].includes(+v[0])&&ints(v[1],1,4)&&ints(v[2],-5,10)&&ints(v[3],1,90))return [+v[0],...v.slice(1)]
 if(key==='music'&&v.length===3&&ints(v[0],50,170)&&['sine','triangle'].includes(v[1])&&typeof v[2]==='string'&&/^[01]{48}$/.test(v[2]))return v
 return null
}
function packageQuest(data){
 const encoded=JSON.stringify(data).replace(/</g,'\\u003c')
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; base-uri \'none\'"><title>'+e(data.world[0])+'</title><style>body{background:#10111e;margin:4vw auto;padding:0 12px}'+questStyle+'</style><main id="play" class="cq"></main><script>('+runQuest.toString()+')(document.getElementById("play"),'+encoded+')</script></html>'
}
function capstone(){
 const stored=read({id:'capstone'}),data={},notes={},completed={},source={}
 let history=Array.isArray(stored.history)?stored.history.slice(0,10).map(x=>str(x).slice(0,1600)):[]
 for(const [k] of capStages){
  if(starterProject[k])data[k]=capValue(k,stored.data?.[k])||starterProject[k].slice()
  notes[k]=str(stored.notes?.[k]).slice(0,1800)
  completed[k]=stored.completed?.[k]===true
  source[k]=str(stored.source?.[k]||'Example').slice(0,80)
 }
 const n=+location.hash.split('/')[2]||0,idx=Number.isInteger(n)&&capStages[n]?n:0
 const [key,name,guide,check]=capStages[idx],lab=pick(key)
 const address=k=>'#labs/capstone/'+k
 $('app').innerHTML='<article class=cxRoot><style>'+questStyle+'</style><div class=cxCrumbs><a href="#labs">‹ Labs & studios</a><a href="#course/0">Game development</a></div><span class=cxOver>Capstone · Five creative studios</span><h1>Make a playable adventure</h1><p>Play the example first. Replace the pieces one at a time, then export your own standalone game. Your private notes stay outside the game file.</p><div id=cxSteps class=cxActions></div><div class=cxCols><section class=cxPanel><span class=cxOver>Stage '+(idx+1)+' of 7</span><h2>'+name+'</h2><p>'+guide+'</p>'+
 (lab?'<div class=cxActions><a class=lexBook href="#labs/'+key+'">Open '+lab.title+' →</a><button id=cxUse>Import current draft</button></div><small>Make edits in the studio, then choose Use in capstone and import here. Later studio edits require a fresh import.</small><p id=cxSource></p>':idx===0?'<label class=cxInput>Title<input maxlength=80 id=cxTitle></label><label class=cxInput>Mission<textarea maxlength=300 rows=4 id=cxMission></textarea></label>':'<div id=cxTrials></div>')+
 '<label class=cxInput>'+check+'<textarea rows=4 id=cxEvidence maxlength=1800 placeholder="Design notes and evidence…"></textarea></label><div class=cxActions><button id=cxMark></button>'+(idx<6?'<a class=lexLink href="'+address(idx+1)+'">Next stage →</a>':'')+'</div><small id=cxNotice role=status></small></section><section><div class=cq id=cxDemo></div><div class=cxActions><button class=primary id=cxPlayFile>Export playable game</button><button id=cxDesignFile>Export design log</button></div><small>Open the HTML file in a browser to play offline. Android may append .txt for safety. Review the file and remove that last extension on your own export.</small></section></div></article>'
 const message=text=>el('Notice').textContent=text
 function saveCap(text){
  try{localStorage.setItem('ca.lab.capstone',JSON.stringify({data,notes,completed,source,history}));message(text||'Draft saved on this device.')}
  catch{message('Unable to save locally. Export your design log and game before leaving.')}
 }
 function status(){
  el('Steps').innerHTML=capStages.map(([k,label],j)=>'<a class=lexLink '+(idx===j?'aria-current="step"':'')+' href="'+address(j)+'">'+(completed[k]?'✓ ':j+1+' · ')+label+'</a>').join('')
  el('Mark').textContent=completed[key]?'Reopen stage':'Mark complete'
  if(lab){
   const draft=data[key]
   let detail=''
   if(key==='game')detail='Best route '+draft[1]+' steps. Star in row '+(1+Math.floor(draft[2]/7))+', column '+(1+draft[2]%7)+'.'
   if(key==='dice'){
    const chance=extra=>pick(key).draw([draft[0],draft[1],draft[2]+extra,draft[3]])[1].split(' ')[0]
    detail='Risk succeeds '+chance(0)+' without the star and '+chance(2)+' with it.'
   }
   if(key==='art')detail=[...draft[0]].filter((x,i)=>x!==draft[1][i]).length+' pixels change per step.'
   if(key==='music')detail=draft[0]+' beats per minute · '+draft[1]+' wave.'
   if(key==='story')detail=draft[1]+' / '+draft[3]
   el('Source').textContent=source[key]+' · '+detail
  }
  if(el('Trials'))el('Trials').innerHTML='<h3>Recent test runs</h3>'+(history.map(r=>'<p>'+e(r)+'</p>').join('')||'<p>Finish a run to record the outcome here.</p>')
 }
 function preview(){
  stopQuest?.()
  stopQuest=runQuest(el('Demo'),data,run=>{
   history.unshift(run.steps+' steps · '+(run.collected?'Star found':'No star')+' · '+run.choice+' · '+run.outcome)
   history=history.slice(0,10);saveCap('Playtest recorded.');status()
  })
 }
 if(idx===0){
  const title=el('Title'),mission=el('Mission')
  title.value=data.world[0];mission.value=data.world[1]
  title.oninput=mission.oninput=()=>{
   data.world=[title.value.trim()||'Untitled',mission.value.trim()||'Reach the gate.']
   completed.world=completed.test=false;saveCap();status();preview()
  }
 }
 if(lab)el('Use').onclick=()=>{
  const row=read(lab).v
  if(!Array.isArray(row)){message('Open the studio and edit the example to create your first draft.');return}
  const d=capValue(key,key==='game'?[row[1]]:key==='art'?row.slice(2):row)
  if(!d){message(key==='game'?'The exit is blocked. Open a route in the editor.':'Check that each field in the studio is valid and filled in.');return}
  if(source[key]!=='Example'&&!confirm('Replace this part of your adventure with the current studio draft?'))return
  data[key]=d;source[key]='Imported '+new Date().toLocaleString();completed[key]=completed.test=false
  saveCap('Updated. Test your change in the preview.');status();preview()
 }
 el('Evidence').value=notes[key]
 el('Evidence').oninput=ev=>{notes[key]=ev.target.value;saveCap()}
 el('Mark').onclick=()=>{
  if(!completed[key]&&!notes[key].trim()){message('Record one observation first.');return}
  if(!completed[key]&&key==='test'&&!history.length){message('Play through the game once before signing off.');return}
  if(!completed[key]&&lab&&source[key]==='Example'){message('Import a draft from the studio before marking this stage complete.');return}
  completed[key]=!completed[key];status();saveCap()
 }
 el('PlayFile').onclick=()=>file('Curio-Adventure.html','text/html',packageQuest(data))
 el('DesignFile').onclick=()=>file('Curio-Design-Log.txt','text/plain',[...data.world,'',...capStages.flatMap(([k,t,g,c])=>[t+(completed[k]?' · Reviewed':' · In progress'),g,c,notes[k],'']),'Runs',...history,'','Game settings',JSON.stringify(data,null,2)].join('\n'))
 status();preview()
}
window.addEventListener('hashchange',()=>{stopLoop();stopSound();stopQuest?.();stopQuest=null})
window.CurioLabs={show,link}
})()
