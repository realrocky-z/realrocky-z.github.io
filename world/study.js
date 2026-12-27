const T=THREE, scene=new T.Scene(), cam=new T.OrthographicCamera(-6,6,5,-5,.1,60)
const r=new T.WebGLRenderer({alpha:true,antialias:true})
document.body.append(r.domElement)
r.shadowMap.enabled=true
r.shadowMap.type=T.PCFSoftShadowMap
scene.add(new T.HemisphereLight(0xfff7ee,0xffd3ba,2))
const sun=new T.DirectionalLight(0xffe4ba,2.1)
sun.position.set(3,8,5)
sun.castShadow=true
sun.shadow.mapSize.set(1024,1024)
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6})
sun.shadow.normalBias=.024
scene.add(sun)
const wood=0xad6843,cream=0xffefcc,green=0x426955,gold=0xffac38,ink=0x342c30
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,24,16)
function put(parent,m,x,y,z){
 parent.add(m);m.position.set(x,y,z);return m
}
function group(x,y,z,parent=scene){return put(parent,new T.Group(),x,y,z)}
function shape(g,c,x,y,z,w,h,d,p=scene){
 const m=put(p,new T.Mesh(g,new T.MeshStandardMaterial({color:c})),x,y,z)
 m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;return m
}
const box=(...a)=>shape(cube,...a), oval=(...a)=>shape(ball,...a)
box(wood,0,-.24,0,8,.38,6.6)
for(let i=0;i<13;i++)box(i%2?0xe5ad77:0xeab981,0,-.06,i*.5-3,8,.12,.493)
box(0xffdeb1,0,1.8,-3.23,8,3.6,.16)
box(wood,0,3.62,-3.23,8,.09,.21)
oval(cream,.35,.01,.75,2.36,.045,1.62)
oval(0x96b8a2,.35,.03,.75,2.21,.045,1.49)
const shelf=group(-6,0,-2.45),board=group(-1.52,2.24,-3.05),desk=group(1.8,0,-2.35)
shelf.rotation.y=-Math.PI/2
box(wood,-.35,1.17,0,.1,2.34,2.4,shelf)
for(let i=0;i<4;i++){
 box(wood,0,.1+i*.73,0,.83,.13,2.4,shelf)
 if(i<3)for(let j=0;j<10;j++){
 let h=.36+.19*Math.sin(j*4+i)**2
 box([green,cream,0xcc6142,gold,0x638197][(j+2*i)%5],0,.17+i*.73+h/2,j*.213-.96,.54,h,.19,shelf)
 }
}
for(let k of [-1,1])box(wood,0,1.2,k*1.16,.82,2.3,.1,shelf)
box(wood,0,0,0,3.25,1.98,.16,board)
box(0x244d43,0,0,.09,3.04,1.77,.05,board)
for(let i=-22;i<=22;i++){
 let x=i*.06
 oval(cream,x,.96*Math.exp(-4*x*x)-.53,.129,.037,.039,.016,board)
}
box(cream,0,-.57,.13,2.76,.022,.02,board)
box(wood,0,1.13,0,3.55,.18,1.43,desk)
for(let x of [-1.55,1.55])for(let z of [-.53,.53])box(wood,x,.55,z,.16,1.1,.16,desk)
box(ink,0,1.55,0,.13,.64,.16,desk)
box(ink,0,2,.02,1.75,1,.14,desk)
box(0x649caa,0,2,.1,1.6,.86,.04,desk)
for(let i=0;i<5;i++)box(cream,-.39+i%3*.09,2.28-i*.14,.13,.52+i%3*.18,.035,.01,desk)
box(cream,0,1.26,.45,1.21,.09,.39,desk)
box(gold,1.24,1.41,.28,.32,.38,.32,desk)
function plant(x,y,z){
 const pot=group(x,y,z)
 shape(new T.CylinderGeometry(.34,.24,.52,24),0xc96039,0,.26,0,1,1,1,pot)
 for(let i=-2;i<=2;i++)oval(i%2?green:0x799e50,i*.17,.86,Math.cos(i*4)*.18,.16,.49,.12,pot).rotation.z=-i*.48
}
plant(-6.75,2.36,-2.45)
plant(-3.15,0,-2.35)
// Garden paths meet at the front of the open deck.
box(0xacc982,0,-.54,4,90,1,90)
const paths=[[0,5,26,1.7],[0,7,1.9,9],[-9,2,1.6,6],[9,2,1.6,6]]
for(const [x,z,w,d] of paths){
 oval(0xefd59e,x,-.04,z,w/2,.055,d/2)
}
function tree(x,z,i){
 box(wood,x,.84,z,.36,1.8,.36)
 oval(i%2?0x68985c:0x88ad58,x,2,z,1.2,1.7,1.15)
 oval(0xacc759,x+.68,1.72,z+.18,.81,1,.79)
}
for(let i=-6;i<=6;i++){
 tree(i*2.6,-5-Math.cos(i),i)
 if(i%2)tree(i*2.7,15,i)
}
for(let i=0;i<6;i++)for(let k of [-1,1])tree(15*k,i*3,i)
const lights=[]
for(let i=0;i<64;i++){
 const x=13*Math.sin(i*23),z=5+6*Math.cos(i*7)
 if(Math.abs(x)<4&&z<4)continue
 oval(0x7caa57,x,.035,z,.24,.11,.16)
 lights.push(oval(i%2?cream:gold,x,.17,z,.081,.081,.081))
}
const gems=[[-9,1],[9,2],[0,10]].map(([x,z])=>{
 const m=shape(new T.OctahedronGeometry(),gold,x,.8,z,.32,.55,.32)
 m.material.emissive.setHex(0xe67700)
 return m
})
let found=0
const score=document.querySelector('#score')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function screenPoint(position){
 const v=position.clone().project(cam)
 return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]
}
async function collect(m){
 const [x,y]=screenPoint(m.position)
 const target=score.querySelector('span').getBoundingClientRect()
 const dx=target.left+target.width/2-x,dy=target.top+target.height/2-y
 if(!reduced.matches){
  const spark=document.createElement('div')
  spark.className='spark'
  spark.textContent='★'
  spark.style.left=x+'px'
  spark.style.top=y+'px'
  document.body.append(spark)
  const frame=(a,b,s,brightness)=>({
   transform:'translate(-50%,-50%) translate('+a+'px,'+b+'px) scale('+s+')',
   filter:'brightness('+brightness+')'
  })
  await spark.animate([
   frame(0,0,1,1),frame(0,0,1.85,2),frame(0,0,.36,1.7),
   frame(dx*.62,dy*.35-50,.29,1.8),frame(dx,dy,.2,2)
  ],{duration:950,easing:'ease-in-out'}).finished
  spark.remove()
 }
 score.querySelector('b').textContent=++found+'/'+gems.length
 if(found===gems.length)beginNight()
 if(!reduced.matches)score.animate([
  {transform:'none'}, {transform:'translateY(-9px) scale(1.22)',background:'#ffdf65',boxShadow:'0 0 26px gold'},
  {transform:'translateY(2px) scale(.96)'},{transform:'none'}
 ],{duration:470})
}
const offset=new T.Vector3(9,10,12)
function explore(p,t,dt){
 cam.position.lerp(offset.clone().add(dragging!==null||dawn?field:p),1-Math.exp(-5*dt))
 sun.target.position.copy(cam.position).sub(offset)
 sun.position.copy(sun.target.position).add(new T.Vector3(3,8,5))
 gems.forEach((m,i)=>{
  if(!m.visible)return
  m.rotation.y=t*2
  m.position.y=.85+.14*Math.sin(t*3+i)
  if(Math.hypot(p.x-m.position.x,p.z-m.position.z)<.85){
   m.visible=false
   collect(m)
  }
 })
 if(found===3){

  lights.forEach((m,i)=>{
   m.position.y=.88+.64*Math.sin(i+t)
   m.material.emissive.setHex(0xffce46)
  })
 }
}
scene.add(sun.target)
const goose=group(.42,.08,.92),body=group(0,0,0,goose),white=0xfffaf0
// One continuous silhouette: height, half-width, depth, forward shift.
const profile=[
 [.055,.001,.001,0],[.12,.24,.31,0],[.26,.36,.47,-.02],
 [.4,.39,.51,-.025],[.53,.36,.46,-.01],[.62,.30,.354,.045],
 [.7,.222,.236,.104],[.78,.18,.18,.12],[.84,.185,.18,.118],
 [.91,.244,.24,.125],[1.03,.294,.29,.13],[1.15,.274,.27,.13],
 [1.24,.205,.20,.13],[1.30,.104,.10,.13],[1.315,.001,.001,.13]
]
const skin=new T.LatheGeometry(profile.map(([y,w])=>new T.Vector2(w,y)),48)
const pos=skin.attributes.position
for(let i=0;i<pos.count;i++){
 const [,w,depth,shift]=profile[i%profile.length]
 pos.setZ(i,pos.getZ(i)*depth/w+shift)
}
skin.computeVertexNormals()
shape(skin,white,0,0,0,1,1,1,body)
oval(gold,0,1.00,.43,.15,.082,.18,body)
const wings=[]
for(let k of [-1,1]){
 oval(ink,k*.178,1.10,.352,.038,.045,.038,body)
 wings.push(oval(cream,k*.322,.4,-.07,.11,.2,.34,body))
 oval(gold,k*.17,.065,.16,.13,.06,.19,goose)
}
goose.rotation.y=.34
const spots=[shelf,board,desk], stops=[[-6,-1],[-1.5,-1],[1.8,-1]]

const keys=new Set(),dest=goose.position.clone(),ray=new T.Raycaster()
let awake=false,pending=-1
const action=document.querySelector('#action'),card=document.querySelector('#card')
const names=['Browse books','Read board','Open desk']
let nearby=-1
function guide(p){
 const distances=stops.map(([x,z])=>Math.hypot(x-p.x,z-p.z))
 const nearest=Math.min(...distances)
 nearby=nearest<1.95?distances.indexOf(nearest):-1
 action.hidden=nearby<0||card.open||pending>=0
 if(action.hidden)return
 const label=names[nearby]+' · E'
 if(action.textContent!==label)action.textContent=label
 const [x,y]=screenPoint(spots[nearby].position.clone().setY(nearby===1?2.4:2))
 action.style.left=T.MathUtils.clamp(x,104,innerWidth-104)+'px'
 action.style.top=T.MathUtils.clamp(y,120,innerHeight-50)+'px'
}
function openSpot(i){
 if(i<0||card.open)return
 keys.clear()
 pending=-1
 waypoints.length=0;dest.copy(goose.position)
 action.hidden=true
 const list=card.querySelector('nav')
 list.replaceChildren()
 function link(title,path){
  const a=document.createElement('a')
  a.textContent=title
  a.href=new URL(path.replace('index.html#','index.html?garden='+(night?'night':'day')+'#'),new URL('../',location.href))
  a.target='_blank'
  a.rel='noopener'
  list.append(a)
 }
 card.querySelector('h2').textContent=['Notes & Handouts','Bayesian Statistics & Computing','Interactive Projects'][i]
 if(i===0){
  for(const item of [...CONFIG.notes,...CONFIG.tutoring])link(item.title,item.file)
  link('All study materials','index.html#notes')
 }else if(i===1){
  for(const item of [...CONFIG.notes,...CONFIG.tutoring]){
   if(/Bayesian|Statistical Computing/.test(item.title))link(item.title,item.file)
  }
  link('Read my blog','index.html#blog')
 }else{
  for(const item of CONFIG.work){
   if(item.lab)link('Try '+item.title,item.lab)
   if(item.pdf||item.link)link(item.title+' · Project overview',item.pdf||item.link)
  }
  link('Explore the workshop','index.html#work')
 }
 card.showModal()
 card.scrollTop=0
}
action.onclick=()=>openSpot(nearby)
function wake(){awake=true}
const marker=group(0,0,0)
const paint=new T.MeshBasicMaterial({color:0xfff4be,transparent:true,depthWrite:false})
for(const geometry of [new T.RingGeometry(.265,.3,48),new T.CircleGeometry(.066,32)]){
 const mesh=new T.Mesh(geometry,paint)
 mesh.rotation.x=-Math.PI/2
 marker.add(mesh)
}
marker.visible=false
let age=0
// The goose and each planted stem share a circular clearance on the ground.
const clearance=.82
const waypoints=[]
function plantedCenters(){
 return beds.filter(b=>b.flower.visible).map(b=>b.pot.position)
}
const bearGap=1.25
function radius(c){return c===bear.position?bearGap:clearance}
function pushOutside(point,center,from){
 let dx=point.x-center.x,dz=point.z-center.z
 const len=Math.hypot(dx,dz)
 if(len>=radius(center))return
 if(len<1e-6){dx=from.x-center.x;dz=from.z-center.z}
 const scale=(radius(center)+.001)/(Math.hypot(dx,dz)||1)
 point.x=center.x+dx*scale
 point.z=center.z+dz*scale
}
function clearPath(a,b,centers){
 const dx=b.x-a.x,dz=b.z-a.z
 return centers.every(c=>{
  const u=T.MathUtils.clamp(((c.x-a.x)*dx+(c.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
  return Math.hypot(a.x+dx*u-c.x,a.z+dz*u-c.z)>=radius(c)
 })
}
function planWalk(start,end){
 waypoints.length=0
 const centers=[...plantedCenters(),bear.position]
 for(const c of centers)pushOutside(end,c,start)
 if(clearPath(start,end,centers))return
 // Find a short route around the planted flowers only when the straight line is blocked.
 const nodes=[start,end]
 for(const c of centers)for(let i=0;i<16;i++){
  const angle=i*Math.PI/8,radiusAtNode=radius(c)*1.05
  const z=c.z+radiusAtNode*Math.sin(angle)
  if(z>=-1)nodes.push(new T.Vector3(c.x+radiusAtNode*Math.cos(angle),start.y,z))
 }
 const cost=nodes.map(()=>Infinity),prev=[],done=new Set()
 cost[0]=0
 while(true){
  let best=-1
  for(let i=0;i<nodes.length;i++){
   if(!done.has(i)&&cost[i]<(best<0?Infinity:cost[best]))best=i
  }
  if(best<0){end.copy(start);return}
  if(best===1)break
  done.add(best)
  nodes.forEach((v,i)=>{
   if(done.has(i))return
   const next=cost[best]+nodes[best].distanceTo(v)
   if(next<cost[i]&&clearPath(nodes[best],v,centers)){cost[i]=next;prev[i]=best}
  })
 }
 for(let i=prev[1];i!==0;i=prev[i])waypoints.unshift(nodes[i])
}
function walkStep(p,dt){
 if(!keys.size&&!clearPath(p,waypoints[0]||dest,[bear.position]))planWalk(p,dest)
 const target=waypoints[0]||dest
 const length=p.distanceTo(target)
 const next=p.clone().lerp(target,Math.min(1,dt*3/(length||1)))
 for(const c of plantedCenters())pushOutside(next,c,p)
 pushOutside(next,bear.position,p)
 if(p.distanceTo(next)>.0001)goose.rotation.y=Math.atan2(next.x-p.x,next.z-p.z)
 p.copy(next)
 if(waypoints.length&&p.distanceTo(target)<.001)waypoints.shift()
}
function mark(){
 planWalk(goose.position,dest)
 marker.position.copy(dest)
 marker.position.y=.09
 marker.visible=true
 age=0
}
function visit(i){wake();pending=i;dest.set(stops[i][0],.08,stops[i][1]);mark()}

r.domElement.onpointerdown=e=>{
 if(dragging!==null||dawn)return
 wake()
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
 approach=false
 if(!waving&&ray.intersectObject(bear,true).length){
  if(!host.hidden)return talk()
  pending=-1;approach=true
  dest.copy(bear.position);dest.z+=1.45;dest.y=.08;mark();return
 }
 const star=ray.intersectObjects(gems.filter(m=>m.visible))[0]
 if(star){pending=-1;dest.copy(star.object.position);dest.y=.08;mark();return}
 const hit=ray.intersectObjects(spots,true)[0]
 if(hit)return visit(spots.indexOf(hit.object.parent))
 pending=-1
 ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-.08),dest)
 dest.x=T.MathUtils.clamp(dest.x,-12,12)
 dest.z=T.MathUtils.clamp(dest.z,-1,11)
 mark()
}
const movement=e=>({ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'}[e.code]||e.code)
onkeydown=e=>{if(sunMenu.open||chapter.open||dragging!==null||dawn||chat.open)return
 if(e.code==="KeyE"&&!e.repeat&&!host.hidden)return talk()
 if(e.code==="KeyE"&&!e.repeat&&!action.hidden)return openSpot(nearby);
 if(!card.open&&/^Key[WASD]$/.test(movement(e))){keys.add(movement(e));wake();pending=-1}}
onkeyup=e=>keys.delete(movement(e))
onblur=()=>keys.clear()
// Rocky Bear's route: reading nook, chalkboard, keyboard.
const bear=group(-5.5,0,-1.37),cub=group(0,0,0,bear)
const head=group(0,1.26,0,cub),paws=[],feet=[]
oval(white,0,.69,0,.395,.49,.33,cub)
oval(white,0,0,0,.54,.46,.445,head)
oval(cream,0,-.105,.402,.198,.13,.071,head)
oval(ink,0,-.062,.469,.065,.045,.032,head)
oval(green,0,.917,0,.414,.098,.355,cub)
box(green,.194,.767,.322,.14,.28,.056,cub).rotation.z=.22
for(const k of [-1,1]){
 oval(white,k*.37,.332,0,.169,.166,.125,head)
 oval(0xf0b9a0,k*.37,.34,.089,.093,.095,.044,head)
 oval(ink,k*.206,.012,.409,.033,.048,.025,head)
 oval(0xffbcad,k*.294,-.068,.364,.066,.036,.023,head)
 paws.push(oval(white,k*.349,.683,.26,.126,.149,.215,cub))
 feet.push(oval(white,k*.197,.204,0,.165,.225,.193,cub))
}
const book=group(0,.74,.52,cub)
box(0x994629,0,0,0,.78,.06,.48,book)
box(cream,0,.05,0,.73,.075,.43,book)
const leaf=group(0,.096,0,book)
box(white,.18,0,0,.36,.011,.42,leaf)
book.rotation.x=.56
const seat=group(1.8,0,-1.13)
box(wood,0,.57,0,1,.15,.85,seat)
for(const k of [-1,1]){
 box(wood,k*.39,.31,-.32,.09,.62,.09,seat)
 box(wood,k*.39,.6,.33,.09,1.2,.09,seat)
}
box(wood,0,1.09,.33,.87,.22,.09,seat)
const host=document.querySelector('#host'), chat=document.querySelector('#chat')
const route=[[-5.5,-1.37],[-1.65,-1.72],[1.8,-1.13],[-1.65,-1.72]]
let stop=0,rest=11,walking=false,approach=false
const goodbye=document.querySelector('#goodbye')
let waving=0
function farewell(line){
 chat.close()
 waving=3.4
 goodbye.textContent=line
 goodbye.hidden=false
 host.hidden=true
}
function updateBear(t,dt){
 if(waving>0){
  waving=Math.max(0,waving-dt)
  const [x,y]=screenPoint(bear.position.clone().setY(2.05+cub.position.y))
  goodbye.style.left=T.MathUtils.clamp(x,120,innerWidth-120)+'px'
  goodbye.style.top=T.MathUtils.clamp(y,92,innerHeight-60)+'px'
  const swing=reduced.matches?0:Math.sin(10*waving)
  paws[0].position.set(-.55+.095*swing,1.26+.05*swing,.16)
  paws[0].rotation.z=.45*swing
  if(!waving){
   goodbye.hidden=true
   paws[0].rotation.z=0
   paws[0].position.x=-.349
  }
  return
 }
 const b=bear.position
 if(chat.open||approach||card.open)return
 if(!walking&&(rest-=dt)<=0){walking=true;stop=(stop+1)%route.length}
 const [x,z]=route[stop],dx=x-b.x,dz=z-b.z,d=Math.hypot(dx,dz)
 if(walking){
  const stride=Math.min(1,dt*1.24/(d||1))
  const nx=b.x+dx*stride,nz=b.z+dz*stride
  if(Math.hypot(nx-goose.position.x,nz-goose.position.z)<bearGap)return
  b.x=nx;b.z=nz
  if(d<.04){walking=false;rest=stop%2?7:12}
 }
 const reading=!walking&&stop===0,sitting=!walking&&stop===2
 const facing=walking?Math.atan2(dx,dz):sitting?Math.PI:reading?.57:.52*Math.sin(t*.64)
 bear.rotation.y+=Math.atan2(Math.sin(facing-bear.rotation.y),Math.cos(facing-bear.rotation.y))*Math.min(1,7*dt)
 cub.position.y=T.MathUtils.damp(cub.position.y,sitting?.434:0,6,dt)
 head.rotation.x=reading?.34:.055*Math.sin(t*1.8)
 book.visible=reading
 leaf.rotation.z=Math.PI*T.MathUtils.smoothstep(t%3,1.6,2.7)
 for(let i=0;i<2;i++){
  const step=Math.sin(t*9+i*Math.PI)
  feet[i].position.z=sitting?.35:walking?.139*step:0
  feet[i].position.y=sitting?.31:walking?.204+.09*Math.max(0,step):.204
  paws[i].position.z=sitting?.595:reading?.38:walking?-.19*step:.06
  paws[i].position.y=sitting?.96+.041*step:reading?.7:.61
 }
}
function showHost(){
 const b=bear.position
 host.hidden=waving>0||chat.open||card.open||approach||pending>=0||goose.position.distanceTo(b)>2.55
 if(host.hidden)return
 const [x,y]=screenPoint(b.clone().setY(2.12+cub.position.y))
 host.style.left=T.MathUtils.clamp(x,85,innerWidth-85)+'px'
 host.style.top=T.MathUtils.clamp(y,106,innerHeight-40)+'px'
 if(!action.hidden&&Math.abs(parseFloat(action.style.left)-x)<190){
  action.style.top=host.offsetTop+58+'px'
 }
}
function say(who,line){
 chat.querySelector('b').textContent=who
 chat.querySelector('span').textContent=line
}
function talk(){
 if(waving)return
 keys.clear();pending=-1;approach=false;waypoints.length=0;dest.copy(goose.position)
 marker.visible=false
 const b=bear.position
 goose.rotation.y=Math.atan2(b.x-dest.x,b.z-dest.z)
 bear.rotation.y=goose.rotation.y+Math.PI
 book.visible=false
 paws.forEach(m=>m.position.set(m.position.x,.62,.15))
 const greeting=found===3?'You found all three stars! See the fireflies?':'Welcome to Ruihong’s garden. What’s on your mind?'
 const choices=chat.querySelector('#choices')
 let answer,after
 function phase(name){
  chat.dataset.phase=name
  choices.inert=name!=='menu'
  if(chat.open)chat.focus()
 }
 function menu(){
  phase('menu')
  say('Rocky Bear',greeting)
 }
 function option(label,lines,finish=menu){
  const btn=document.createElement('button')
  btn.textContent=label
  btn.onclick=e=>{
   e.stopPropagation()
   if(choices.inert)return
   answer=lines[Math.floor(Math.random()*lines.length)]
   after=finish
   phase('goose')
   say('Goose',label)
  }
  choices.append(btn)
 }
 function advance(){
  switch(chat.dataset.phase){
   case 'menu': chat.close();break
   case 'goose': if(after===farewell){farewell(answer);break} phase('bear');say('Rocky Bear',answer);break
   case 'bear': after();break
  }
 }
 chat.onclick=advance
 chat.onkeydown=e=>{
  if(e.target===chat&&(e.key==='Enter'||e.key===' ')){
   e.preventDefault()
   if(!e.repeat)advance()
  }
 }
 choices.replaceChildren()
 option('Hello!',['Hello, little wanderer!','There you are! I saved you a spot on the rug.','Honk! Did I say that right?'])
 option('What are you up to?',[walking?'Stretching my legs between chapters.':[
  'Just one more chapter. I said that three chapters ago.',
  'Watching the paths. I wonder where you’ll wander next.',
  'Writing code. Would you mind keeping those webbed feet off the keyboard?',
  'Thinking about random walks. You’re quite good at them.'
 ][stop]])
 option('Any garden secrets?',found===3?['The stars woke the fireflies. This is my favorite hour.']:found?['I can still smell stardust on the paths.','Look beyond the desk and the books.']:['Three stars are hiding along the paths.','Follow the pale trails. Look for gold.'])
 option('Can we take a photo together?',['Of course! Let’s stand on the rug. Say “honk!”'],()=>{
  phase('camera')
  postcard(menu)
 })
 option('See you later!',['Bye, Goose! Come back soon!','See you next time, Goose!'],farewell)
 menu()
 chat.showModal()
}
function speakingPose(t){
 const phase=chat.open&&!reduced.matches?chat.dataset.phase:null
 const chirp=phase==='goose'?.5+.5*Math.sin(11*t):0
 const wave=phase==='bear'?.5+.5*Math.sin(7*t):0
 body.rotation.x=chirp*.14
 wings.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*chirp*.56)
 head.rotation.z=wave*.16
 if(chat.open){
  head.rotation.x=wave*.1
  paws[0].position.set(-.349-.18*wave,.62+.52*wave,.15)
 }else paws[0].position.x=-.349
}
host.onclick=talk
function postcard(menu){
 const photo=document.querySelector('#photo'),input=photo.querySelector('input')
 const paper=photo.querySelector('canvas'),ctx=paper.getContext('2d')
 const save=photo.querySelector('a')
 // Pose for one render only, leaving the live scene and its camera unchanged.
 const portrait=new T.OrthographicCamera(-3.7,3.7,2.45,-2.45,.1,50)
 portrait.position.set(2.1,4.5,10);portrait.lookAt(-.45,1.17,-.35)
 const pair=[bear,goose,cub,head,...feet,...paws]
 const saved=pair.map(m=>[m.position.clone(),m.rotation.clone()])
 const size=r.getSize(new T.Vector2()),ratio=r.getPixelRatio()
 try{
  bear.position.set(-1.09,0,.55);goose.position.set(.29,.08,.65)
  cub.position.y=0;head.rotation.set(0,0,-.12)
  feet.forEach(m=>m.position.set(m.position.x,.204,0))
  paws[0].position.y=1.18;paws[0].position.x=-.52
  bear.rotation.y=.44;goose.rotation.y=-.18
  r.setPixelRatio(1);r.setSize(1140,755,false)
  r.render(scene,portrait)
  ctx.fillStyle='#fff8e8';ctx.fillRect(0,0,1200,960)
  ctx.drawImage(r.domElement,30,30)
 }finally{
  pair.forEach((m,i)=>{m.position.copy(saved[i][0]);m.rotation.copy(saved[i][1])})
  r.setPixelRatio(ratio);r.setSize(size.x,size.y);r.render(scene,cam)
 }
 function caption(){
  ctx.fillStyle='#fff8e8';ctx.fillRect(0,785,1200,175)
  ctx.fillStyle='#274c40';ctx.font='italic 53px Georgia'
  ctx.fillText('Greetings from Ruihong’s Garden',42,857)
  ctx.font='30px Georgia'
  ctx.fillText('With '+(input.value.trim()||'a friend')+'  ·  Rocky Bear & the Goose',45,918,830)
  ctx.font='22px monospace'
  ctx.fillText(new Date().toLocaleDateString('en-GB'),990,915)
  ctx.strokeStyle='#967450';ctx.lineWidth=3
  ctx.strokeRect(967,812,190,120)
  ctx.fillStyle='#967450';ctx.font='bold 21px Georgia';ctx.fillText('GOOSE POST',989,861)
 }
 input.oninput=caption
 save.href='#'
 save.onclick=()=>{save.href=paper.toDataURL('image/png')}
 photo.querySelector('button').onclick=()=>photo.close()
 const finder=chat.querySelector('#finder')
 const preview=finder.querySelector('canvas')
 function finish(){
  finder.hidden=true
  if(!chat.open)return
  caption()
  photo.onclose=menu
  photo.showModal()
 }
 if(reduced.matches)return finish()
 preview.getContext('2d').drawImage(paper,30,30,1140,755,0,0,1140,755)
 finder.hidden=false
 const timer=setTimeout(finish,1340)
 chat.oncancel=()=>{clearTimeout(timer);finder.hidden=true}
}
// Store only the current garden cycle, never the visitor's nickname.
const harvest=document.querySelector('#harvest')
const sky=document.querySelector('#sunrise'),home=document.querySelector('header a')
const curtain=document.querySelector('#home-fade')
home.addEventListener('click',async e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||reduced.matches)return
 e.preventDefault()
 if(!curtain.hidden)return
 const destination=home.href
 curtain.style.background=night?'#121d2c':'#fdf8f4'
 curtain.hidden=false
 await curtain.animate([{opacity:0},{opacity:1}],{duration:480,easing:'ease-in-out'}).finished
 location.assign(destination)
})
addEventListener('pageshow',()=>{curtain.hidden=true})
const price=100, drops=new Set(),daylight=new T.Color(0xfff7ee),moonlight=new T.Color(0x6573b7)
const field=new T.Vector3(5,.08,4.55)
let night=false,energy=0,delay=0,nextDrop=0,dawn=0
// Shared artwork for the seed packet and the world sprites.
function artwork(kind){
 const c=document.createElement('canvas')
 c.width=c.height=256
 const g=c.getContext('2d')
 function oval(x,y,w,h,fill,stroke,angle=0){
  g.beginPath();g.ellipse(x,y,w,h,angle,0,Math.PI*2)
  g.fillStyle=fill;g.fill()
  if(stroke){g.strokeStyle=stroke;g.lineWidth=5;g.stroke()}
 }
 if(kind==='sun'){
  const glow=g.createRadialGradient(128,128,12,128,128,128)
  glow.addColorStop(0,'white');glow.addColorStop(.55,'#fff575');glow.addColorStop(1,'#ffed4200')
  g.fillStyle=glow;g.fillRect(0,0,256,256)
  g.beginPath()
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12,r=i%2?65:110
   g.lineTo(128+r*Math.cos(a),128+r*Math.sin(a))
  }
  g.closePath();g.shadowColor='#ffec39';g.shadowBlur=14
  g.fillStyle='#fff56e';g.fill();g.strokeStyle='#fffde0';g.lineWidth=5;g.stroke()
  const fill=g.createRadialGradient(110,105,7,128,128,61)
  fill.addColorStop(0,'#fffffa');fill.addColorStop(.47,'#fff624');fill.addColorStop(1,'#ffce12')
  oval(128,128,60,60,fill)
 }else{
  const edge='#40230e'
  oval(128,176,9,59,'#63bd26','#1d4914')
  for(const k of [-1,1]){
   oval(128+k*42,213,53,25,'#62ce23','#194613',k*.36)
   oval(128+k*47,206,26,6,'#adf54d',null,k*.36)
  }
  for(let j=0;j<20;j++){
   const a=j*Math.PI/10
   oval(128+86*Math.cos(a),95+69*Math.sin(a),26,14,'#ffcf26',edge,a)
  }
  const face=g.createLinearGradient(0,35,0,160)
  face.addColorStop(0,'#efac58');face.addColorStop(1,'#9a4d22')
  oval(128,95,83,65,face,edge)
  for(const x of [99,157]){
   oval(x,84,8,15,'#31160a');oval(x-2,78,2.8,4,'white')
  }
  g.beginPath();g.moveTo(76,108);g.bezierCurveTo(94,139,163,139,180,108)
  g.strokeStyle=edge;g.lineWidth=6;g.lineCap='round';g.stroke()
 }
 return c
}
const seed=document.querySelector('#seed'),sunIcon=artwork('sun'),flowerIcon=artwork('flower')
harvest.querySelector('output').prepend(sunIcon);seed.prepend(flowerIcon)
const ghost=artwork('flower')
ghost.id='ghost';ghost.hidden=true;document.body.append(ghost)
function spriteMaterial(c){
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return new T.SpriteMaterial({map,transparent:true,depthWrite:false})
}
const sunPaint=spriteMaterial(sunIcon)
let dragging=null
// The stem pivots at ground level. The whole plant participates in the shadow pass.
const beds=Array.from({length:3},(_,i)=>{
 const pot=group(0,-.04,0)
 pot.rotation.y=.64+(i-1)*.17
 const flower=group(0,0,0,pot)
 const height=1.26+i*.074
 shape(new T.CylinderGeometry(.036,.064,height,10),0x56832e,0,height/2,0,1,1,1,flower)
 for(const side of [-1,1]){
  oval(0x71a83d,side*.214,.38+side*.08,.015,.302,.092,.15,flower).rotation.z=side*.53
  oval(0x98be4d,side*.15,.13,.13,.25,.064,.14,flower).rotation.y=-side*.52
 }
 const disk=group(0,height,0,flower)
 disk.rotation.x=-.32
 const petals=[]
 for(let j=0;j<16;j++){
  const a=j*Math.PI/8
  const petal=oval(j%2?0xffb517:0xffd641,.391*Math.cos(a),.391*Math.sin(a),j%2?.012:0,.174,.087,.068,disk)
  petal.rotation.z=a
  petals.push(petal.material)
 }
 oval(0xab5e22,0,0,0,.354,.335,.135,disk)
 oval(0xd79142,0,.004,.045,.324,.312,.117,disk)
 for(const side of [-1,1]){
  oval(ink,.111*side,.047,.156,.028,.055,.021,disk)
  oval(white,.111*side-.006,.067,.175,.008,.012,.006,disk)
 }
 const smile=new T.QuadraticBezierCurve3(new T.Vector3(-.16,-.064,.148),new T.Vector3(0,-.186,.19),new T.Vector3(.16,-.064,.148))
 shape(new T.TubeGeometry(smile,16,.012,6,false),ink,0,0,0,1,1,1,disk)
 const lamp=put(disk,new T.PointLight(0xffc14f,0,4),0,0,.3)
 flower.visible=false
 return {pot,flower,petals,lamp,disk}
})
function sway(t){
 beds.forEach(({flower,disk},i)=>{
  if(!flower.visible||reduced.matches)return
  const wind=Math.sin(t*1.86+i*.83)
  flower.rotation.z=.117*wind+.034*Math.sin(t*3.4+i)
  disk.rotation.z=.056*Math.sin(t*1.86+i*.83-.6)
  disk.rotation.x=-.32+.05*wind
 })
}
// Only show dashed planting cells over actual open lawn.
function grassAt(x,z){
 if(Math.abs(x)>11.3||z<.65||z>10.55||Math.abs(x)<4.8&&z<4.1)return false
 if(paths.some(([cx,cz,w,d])=>((x-cx)/(w/2+.8))**2+((z-cz)/(d/2+.8))**2<=1))return false
 if(Math.hypot(x-goose.position.x,z-goose.position.z)<1.12)return false
 return plantedCenters().every(c=>Math.hypot(x-c.x,z-c.z)>1.78)
}
const plots=[]
const plane=new T.PlaneGeometry(1.48,1.48)
const corners=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([x,y])=>new T.Vector3(.74*x,.74*y,.01))
const outline=new T.BufferGeometry().setFromPoints(corners)
const chalk=new T.LineDashedMaterial({color:0xfff6c4,dashSize:.135,gapSize:.076})
for(let i=-6;i<=6;i++)for(const z of [1.26,3.16,6.88,8.78,10.5]){
 const x=i*1.88
 const tile=put(scene,new T.Mesh(plane,new T.MeshBasicMaterial({color:0xffef92,opacity:.18,transparent:true,depthWrite:false})),x,-.012,z)
 tile.rotation.x=-Math.PI/2;tile.visible=false
 const border=new T.Line(outline,chalk)
 border.computeLineDistances();tile.add(border)
 plots.push(tile)
}
function syncGarden(){
 const mode=night?'night':'day'
 const planted=beds.map(b=>b.flower.visible)
 home.href='../index.html?garden='+mode
 harvest.querySelector('b').textContent=energy
 seed.disabled=energy<price||!night||!!dawn
 try{
  localStorage.setItem('garden.light',mode)
  localStorage.setItem('garden.beds',JSON.stringify({energy,planted}))
 }catch{}
}
function beginNight(saved){
 night=true;delay=learned?0:7+Math.random()*4;nextDrop=0
 sunriseText.textContent=originalSunrise
 updateSunButton()
 if(learned)score.hidden=true
 document.body.classList.remove('daybreak')
 document.querySelector('#dawn small').textContent='✦  DAYBREAK  ✦'
 document.querySelector('#dawn strong').textContent='The Golden Hour'
 document.body.classList.add('night')
 // Resume a night with the same purchasing power, but no pre-planted flowers.
 const spent=(saved?.planted?.filter(Boolean).length||0)*price
 energy=Math.min(price*beds.length,(saved?.energy||0)+spent)
 beds.forEach(b=>{b.flower.visible=false})
 syncGarden()
}
// One soft contact shadow per drop, anchored to its world-space landing point.
const landingTexture=new T.CanvasTexture((()=>{
 const c=document.createElement('canvas')
 c.width=c.height=128
 const g=c.getContext('2d'),fade=g.createRadialGradient(64,64,4,64,64,64)
 fade.addColorStop(0,'#100e22ee');fade.addColorStop(.6,'#171123bb');fade.addColorStop(1,'#17112300')
 g.fillStyle=fade;g.fillRect(0,0,128,128)
 g.strokeStyle='#ffe890';g.lineWidth=3
 g.beginPath();g.arc(64,64,49,0,2*Math.PI);g.stroke()
 return c
})())
const landingPlane=new T.PlaneGeometry(1,1)
function attachLanding(m){
 const mat=new T.MeshBasicMaterial({map:landingTexture,transparent:true,depthWrite:false})
 const shade=put(scene,new T.Mesh(landingPlane,mat),m.position.x,.085,m.position.z)
 shade.rotation.x=-Math.PI/2
 m.userData.shade=shade
}
function removeDrop(m){
 const shade=m.userData.shade
 scene.remove(shade,m)
 shade.material.dispose()
 drops.delete(m)
}
let flying=0
async function bankSun(position){
 flying++
 if(!reduced.matches){
  const [x,y]=screenPoint(position)
  const rect=sunIcon.getBoundingClientRect()
  const dx=rect.left+rect.width/2-x,dy=rect.top+rect.height/2-y
  const duration=1220
  const flights=[]
  for(let i=0;i<6;i++){
   const star=document.createElement('span')
   star.className='sun-trail';star.textContent='✦'
   star.setAttribute('aria-hidden','true')
   Object.assign(star.style,{left:x+'px',top:y+'px',fontSize:(i?17-i:38)+'px'})
   document.body.append(star)
   const frames=Array.from({length:31},(_,j)=>{
    const u=j/30,arc=4*u*(1-u)
    const px=dx*u+arc*(34+5*i),py=dy*u-arc*Math.min(95,y*.42)
    return {transform:'translate(-50%,-50%) translate('+px+'px,'+py+'px) rotate('+u*170+'deg) scale('+(1-.56*u+.35*Math.sin(u*6))+')',
     opacity:i?.8-u*.65:1}
   })
   const anim=star.animate(frames,{duration:duration-i*25,delay:i*36,fill:'backwards',easing:'cubic-bezier(.35,.02,.55,1)'})
   flights.push(anim.finished.finally(()=>star.remove()))
  }
  await Promise.all(flights)
 }
 flying--
 if(!planting||dawn)return
 energy+=50
 syncGarden()
 if(!reduced.matches){
  harvest.querySelector('b').animate([{scale:1},{scale:1.36,color:'#be5600'},{scale:1}],530)
  harvest.querySelector('output').animate([{scale:1},{scale:1.1,boxShadow:'0 0 32px #ffdf54'},{scale:1}],580)
 }
}
const chapter=document.querySelector('#chapter')
const revisit=document.querySelector('#revisit')
let planting=false,learned=false
const sunMenu=document.querySelector('#sun-menu')
const sunriseText=document.querySelector('#dawn em')
const originalSunrise=sunriseText.textContent
function updateSunButton(){
 revisit.hidden=!learned
 revisit.disabled=!night||!!dawn
}
function rememberChapter(){
 learned=true
 try{localStorage.setItem('garden.chapterSeen','yes')}catch{}
 updateSunButton()
}
function offerSunflowers(){
 keys.clear();waypoints.length=0;dest.copy(goose.position);marker.visible=false
 pending=-1;approach=false
 rememberChapter()
 chapter.showModal()
}
let folding=false
async function chooseSunflowers(play){
 if(folding||!chapter.open)return
 if(!play&&!reduced.matches){
  folding=true
  revisit.hidden=false
  revisit.style.visibility='hidden'
  const target=revisit.getBoundingClientRect()
  const icon=chapter.querySelector('svg')
  const source=icon.getBoundingClientRect()
  const dx=target.left+23-source.left-source.width/2
  const dy=target.top+target.height/2-source.top-source.height/2
  const fades=Array.from(chapter.querySelectorAll('small,h2,p,footer'),el=>
   el.animate([{opacity:1},{opacity:0}],{duration:300,fill:'forwards'}))
  const flight=icon.animate([
   {transform:'none'},
   {transform:'translate(0,-8px) scale(.88)',offset:.2},
   {transform:'translate('+dx+'px,'+dy+'px) scale('+(20/source.width)+')'}
  ],{duration:900,easing:'cubic-bezier(.45,0,.2,1)',fill:'forwards'})
  const shade=chapter.animate([{opacity:1},{opacity:0}],{duration:410,delay:510,fill:'forwards'})
  await shade.finished
  chapter.close()
  for(const effect of [...fades,flight,shade])effect.cancel()
  revisit.style.visibility=''
  revisit.animate([
   {clipPath:'inset(0 65% 0 0 round 24px)',opacity:.55,scale:.86},
   {clipPath:'inset(0 0 0 0 round 24px)',opacity:1,scale:1}
  ],{duration:380,easing:'ease-out'})
  folding=false
  return
 }
 chapter.close()
 planting=play
 updateSunButton()
 if(play){
  harvest.hidden=false
  nextDrop=reduced.matches?0:1.8
 }
}
chapter.oncancel=e=>{e.preventDefault();chooseSunflowers(false)}
document.querySelector('#plant').onclick=()=>chooseSunflowers(true)
document.querySelector('#stay').onclick=()=>chooseSunflowers(false)
revisit.onclick=()=>{
 if(!night||dawn||dragging!==null)return
 keys.clear()
 document.querySelector('#grow').textContent=planting?'Continue Planting':'Plant Sunflowers'
 sunMenu.showModal()
}
document.querySelector('#keep').onclick=()=>sunMenu.close()
document.querySelector('#grow').onclick=()=>{
 sunMenu.close()
 planting=true;harvest.hidden=false
 nextDrop=reduced.matches?0:1.8
}
document.querySelector('#skip').onclick=()=>{
 sunMenu.close()
 planting=false;harvest.hidden=true
 drops.forEach(removeDrop)
 energy=0
 field.copy(goose.position)
 dawn=2.3
 sunriseText.textContent='A pale sky, a quiet path. Morning returns to the garden.'
 updateSunButton()
}
function sunshine(){
 const m=new T.Sprite(sunPaint)
 m.scale.setScalar(1.05)
 for(let i=0;i<18;i++){
  const a=Math.random()*Math.PI*2
  m.position.set(T.MathUtils.clamp(goose.position.x+2.5*Math.cos(a),-11.6,11.6),4,
   T.MathUtils.clamp(goose.position.z+2.5*Math.sin(a),-.55,10.7))
  if(m.position.distanceTo(goose.position)>4.3&&[...drops].every(other=>Math.hypot(other.position.x-m.position.x,other.position.z-m.position.z)>1.3))break
 }
 attachLanding(m);scene.add(m);drops.add(m)
}
function dropFrame(dt,p){
 for(const m of drops){
  m.position.y=Math.max(.51,m.position.y-dt*.76)
  const depth=1-(m.position.y-.51)/3.49
  const shade=m.userData.shade
  shade.scale.setScalar(1.32-depth*.42)
  shade.material.opacity=.48+depth*.52
  if(m.position.y<1&&Math.hypot(p.x-m.position.x,p.z-m.position.z)<.84){
   removeDrop(m)
   bankSun(m.position)
  }else if(Math.hypot(p.x-m.position.x,p.z-m.position.z)>6){
   removeDrop(m);nextDrop=0
  }
 }
}
function hoverTile(e){
 ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px'
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
 const hit=plots.find(tile=>tile.visible&&ray.intersectObject(tile,false).length)
 for(const tile of plots)tile.material.opacity=tile===hit?.58:.12
 return hit
}
function finishDrag(){
 dragging=null;ghost.hidden=true
 plots.forEach(tile=>tile.visible=false)
}
seed.onpointerdown=e=>{
 if(seed.disabled||dragging!==null||e.button!==0)return
 seed.setPointerCapture(e.pointerId);dragging=e.pointerId
 keys.clear();waypoints.length=0;dest.copy(goose.position);pending=-1;approach=false
 ghost.hidden=false
 field.copy(goose.position)
 // If standing on the deck, frame the closest grass instead of the furniture.
 if(Math.abs(field.x)<4.8&&field.z<4.1)field.z=6.95
 cam.position.copy(offset).add(field);cam.updateMatrixWorld()
 for(const tile of plots){
  tile.visible=grassAt(tile.position.x,tile.position.z)
  tile.updateWorldMatrix(true,false)
 }
 hoverTile(e)
}
seed.onpointermove=e=>{if(dragging===e.pointerId)hoverTile(e)}
seed.onlostpointercapture=seed.onpointercancel=e=>{if(dragging===e.pointerId)finishDrag()}
seed.onpointerup=e=>{
 if(e.pointerId!==dragging)return
 const tile=hoverTile(e)
 finishDrag()
 const bed=beds.find(b=>!b.flower.visible)
 if(!tile||!bed||energy<price)return
 bed.pot.position.set(tile.position.x,-.04,tile.position.z)
 dest.copy(goose.position)
 energy-=price;bed.flower.visible=true;bed.flower.scale.setScalar(.05)
 if(beds.every(b=>b.flower.visible)){
  field.copy(bed.pot.position);dawn=.001;harvest.hidden=true;updateSunButton()
  drops.forEach(removeDrop)
 }
 syncGarden()
}
function cycle(dt,p){
 if(!night)return
 const paused=sunMenu.open||chapter.open||dragging!==null||chat.open||card.open||document.hidden
 if(!paused&&!dawn){
  if(delay>0){
   delay-=dt
   if(delay<=0){
    offerSunflowers()
    if(reduced.matches)score.hidden=true
    else score.animate([{opacity:1},{opacity:0}],650).finished.then(()=>score.hidden=true)
   }
  }
  dropFrame(dt,p)
  const needed=beds.filter(b=>!b.flower.visible).length*price
  if(planting&&(nextDrop-=dt)<=0&&drops.size<3&&energy+(drops.size+flying)*50<needed){
   sunshine();nextDrop=2+Math.random()*2
  }
 }
 if(dawn&&!paused)dawn+=dt
 const light=T.MathUtils.smoothstep(dawn,2.3,6.3)
 sun.intensity=T.MathUtils.damp(sun.intensity,.13+1.97*light,3,dt)
 scene.children[0].color.lerp(moonlight.clone().lerp(daylight,light),dt*3)
 sky.style.opacity=String(Math.sin(Math.PI*light)*.8)
 beds.forEach(({flower,petals,lamp},i)=>{
  if(!flower.visible)return
  flower.scale.setScalar(T.MathUtils.damp(flower.scale.x,1,5,dt))
  const power=(.16+T.MathUtils.smoothstep(dawn,i*.45,2+i*.45)*2)*(1-light)
  for(const mat of petals)mat.emissive.setHex(0xffa218).multiplyScalar(power*.63)
  lamp.intensity=power*1.24
 })
 if(dawn>=6.3){
  planting=false;night=false;dawn=0;found=0;document.body.classList.remove('night')
  score.hidden=false;score.querySelector('b').textContent='0/3'
  gems.forEach(m=>m.visible=true)
  lights.forEach(m=>{m.position.y=.17;m.material.emissive.setHex(0)})
  scene.children[0].color.copy(daylight);sun.intensity=2.1
  updateSunButton()
  document.body.classList.add('daybreak')
  syncGarden()
 }
}
// The invitation carries the reading mode even when file URLs have separate storage.
const entryMode=new URLSearchParams(location.search).get('goose')
let previousMode='day',savedBeds=null
try{
 learned=localStorage.getItem('garden.chapterSeen')==='yes'
 previousMode=localStorage.getItem('garden.light')||'day'
 savedBeds=JSON.parse(localStorage.getItem('garden.beds')||'null')
}catch{}
updateSunButton()
if(entryMode==='night'||(!entryMode&&previousMode==='night')){
 found=3;gems.forEach(m=>m.visible=false);score.querySelector('b').textContent='3/3'
 beginNight(previousMode==='night'?savedBeds:null)
}else if(entryMode==='day'&&previousMode==='night'){
 document.querySelector('#dawn small').textContent='✦  SECRET DISCOVERED  ✦'
 document.querySelector('#dawn strong').textContent='The Reading Light'
 sunriseText.textContent='Rocky Bear: “You turned on the sun from the homepage? Don’t tell the sunflowers!”'
 document.body.classList.add('daybreak')
 syncGarden()
}
if(entryMode){
 try{history.replaceState(null,'',location.pathname+location.hash)}catch{}
}

const clock=new T.Clock()
function resize(){
 let aspect=innerWidth/innerHeight,h=Math.max(4.45,3.35/aspect)
 Object.assign(cam,{left:-h*aspect,right:h*aspect,top:h,bottom:-h})
 cam.position.set(9,10,12)
 cam.lookAt(0,1.4,0)
 cam.updateMatrixWorld()
 cam.updateProjectionMatrix()
 r.setPixelRatio(Math.min(devicePixelRatio,2))
 r.setSize(innerWidth,innerHeight)
}
onresize=resize
resize()
r.setAnimationLoop(()=>{
 const dt=Math.min(.05,clock.getDelta()),t=clock.elapsedTime,p=goose.position
 if(keys.size){
  waypoints.length=0
  approach=false
 const a=keys.has('KeyD')-keys.has('KeyA'),b=keys.has('KeyS')-keys.has('KeyW')
 dest.copy(p)
 dest.x=T.MathUtils.clamp(p.x+.8*a+.6*b,-12,12)
 dest.z=T.MathUtils.clamp(p.z-.6*a+.8*b,-1,11)
 }
 const d=p.distanceTo(dest)
 if(marker.visible){
  age+=dt
  marker.visible=!keys.size&&d>.01
  paint.opacity=Math.min(.96,d*2.8)
  marker.scale.setScalar(reduced.matches?1:1+.35*Math.exp(-age*8)+.07*Math.sin(age*6))
 }
 if(d>.01){
 walkStep(p,dt)
 if(keys.size)dest.copy(p)
 }else if(approach){talk()}
 else if(pending>=0){
 openSpot(pending)
 }
 body.scale.y=T.MathUtils.damp(body.scale.y,awake?1:.92,10,dt)
 body.rotation.z=d>.01?.14*Math.sin(t*15):0
 body.position.y=.019*Math.sin(t*3)+(d>.01?.08*Math.abs(Math.sin(t*15)):0)
 explore(p,t,dt)
 cam.updateMatrixWorld()
 cycle(dt,p)
 sway(t)
 guide(p)
 speakingPose(t)
 updateBear(t,dt)
 showHost()
 if(dragging!==null||dawn){host.hidden=true;action.hidden=true}
 r.render(scene,cam)
})

