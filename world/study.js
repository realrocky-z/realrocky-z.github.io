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
for(const [x,z,w,d] of [[0,5,26,1.7],[0,7,1.9,9],[-9,2,1.6,6],[9,2,1.6,6]]){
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
 if(found===gems.length)document.body.classList.add("night")
 if(!reduced.matches)score.animate([
  {transform:'none'}, {transform:'translateY(-9px) scale(1.22)',background:'#ffdf65',boxShadow:'0 0 26px gold'},
  {transform:'translateY(2px) scale(.96)'},{transform:'none'}
 ],{duration:470})
}
const offset=new T.Vector3(9,10,12)
function explore(p,t,dt){
 cam.position.lerp(offset.clone().add(p),1-Math.exp(-5*dt))
 sun.target.position.copy(p)
 sun.position.copy(p).add(new T.Vector3(3,8,5))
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
  sun.intensity=T.MathUtils.damp(sun.intensity,.13,2,dt)
  scene.children[0].color.lerp(new T.Color(0x6573b7),dt*2)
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
for(let k of [-1,1]){
 oval(ink,k*.178,1.10,.352,.038,.045,.038,body)
 oval(cream,k*.322,.4,-.07,.11,.2,.34,body)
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
 dest.copy(goose.position)
 action.hidden=true
 const list=card.querySelector('nav')
 list.replaceChildren()
 function link(title,path){
  const a=document.createElement('a')
  a.textContent=title
  a.href=new URL(path,new URL('../',location.href))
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
function mark(){
 marker.position.copy(dest)
 marker.position.y=.09
 marker.visible=true
 age=0
}
function visit(i){wake();pending=i;dest.set(stops[i][0],.08,stops[i][1]);mark()}

r.domElement.onpointerdown=e=>{
 wake()
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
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
onkeydown=e=>{if(e.code==="KeyE"&&!e.repeat&&!action.hidden)return openSpot(nearby);
 if(!card.open&&/^Key[WASD]$/.test(movement(e))){keys.add(movement(e));wake();pending=-1}}
onkeyup=e=>keys.delete(movement(e))
onblur=()=>keys.clear()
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
 goose.rotation.y=Math.atan2(dest.x-p.x,dest.z-p.z)
 p.lerp(dest,Math.min(1,dt*3/d))
 }else if(pending>=0){
 openSpot(pending)
 }
 body.scale.y=T.MathUtils.damp(body.scale.y,awake?1:.92,10,dt)
 body.rotation.z=d>.01?.14*Math.sin(t*15):0
 body.position.y=.019*Math.sin(t*3)+(d>.01?.08*Math.abs(Math.sin(t*15)):0)
 explore(p,t,dt)
 cam.updateMatrixWorld()
 guide(p)
 r.render(scene,cam)
})

