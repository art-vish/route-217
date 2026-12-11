import {tr} from './locale.js'
import * as T from 'three'
import {point,heading} from './world.js'
import {clamp} from './motor.js'
import {flashMat,proxy,createFleet} from './patrol.js'
const {sin,cos,exp}=Math, V=(...args)=>new T.Vector3(...args)
const tint=(r,g,b)=>new T.Color().setRGB(r,g,b)
const rate=.295
const sectors=[
 {start:[1,-.31,-.04],packs:[[12,-.49,1.61,1,.5]]},
 {start:[16,.21,heading(19.4)],packs:[[26.75,.63,1.84,1,.69],[30.81,-.77,2.36,2,.61]]},
 {start:[34.6,.31,heading(39.1)],packs:[[44.5,-.68,1.56,2,.78],[48.36,.83,2.33,2,.73]]}
]
const total=sectors.reduce((n,s)=>n+s.packs.length,0)
export function mission({scene,G,camera,world},audio){
 const collision=proxy(world),raycast=new T.Raycaster()
 const fleet=createFleet(world,scene)
 const shot=new T.Mesh(new T.IcosahedronGeometry(.098,1),new T.MeshBasicMaterial({color:tint(5.3,.74,.021)}))
 const halo=new T.Mesh(new T.PlaneGeometry(1.42,1.42),flashMat(true))
 shot.add(halo);scene.add(shot);shot.visible=false
 const dest=V(),loc=V()
 let span=0,flight=0,burst=1,spark=1,clean=false
 // Traces dissipate across multiple frames, even when the camera moves.
 const traces=[]
 for(let i=0;i<2;i++){
  const m=new T.MeshBasicMaterial({color:i?tint(.11,.92,2.1):tint(1.8,4.41,5.3),transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  const trail=new T.Mesh(new T.CylinderGeometry(1,1,1,9),m)
  trail.frustumCulled=false;scene.add(trail);traces.push(trail)
 }
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:tint(.29,2,3),transparent:true,blending:T.AdditiveBlending,depthWrite:false}),78)
 sparks.frustumCulled=false;scene.add(sparks)
 const splash=new T.Mesh(new T.PlaneGeometry(2,2),flashMat());scene.add(splash)
 const temp=new T.Object3D(),end=V(),origin=V(),axis=V(0,1,0)

 function effects(dt){
  burst+=dt;spark+=dt
  traces.forEach((a,i)=>{a.visible=burst<.142;a.material.opacity=(i?.24:.84)*exp(-burst*24.)})
  sparks.visible=splash.visible=spark<.62
  G.echo.value.w=G.trace.value.w=0
  if(sparks.visible){
   const v=clean?1:.48
   for(let i=0;i<sparks.count;i++){
    const a=i*2.32,b=i*5.19,r=(.045+spark*(1+2.83*(.5+.5*sin(i*59))))*v
    const dir=V(cos(a)*sin(b),cos(b),sin(a)*sin(b))
    temp.position.copy(end).addScaledVector(dir,r)
    temp.position.y=Math.max(.025,temp.position.y+v*spark*(.75-2.97*spark))
    temp.quaternion.setFromUnitVectors(axis,dir)
    const size=clamp(1.-spark*1.79)*v
    temp.scale.set(.01*size,.078*size,.01*size)
    temp.updateMatrix();sparks.setMatrixAt(i,temp.matrix)
   }
   sparks.instanceMatrix.needsUpdate=true
   sparks.material.opacity=clamp(1.-spark*1.8)
   splash.material.uniforms.power.value=4.*exp(-spark*8.1)
   splash.position.copy(end);splash.scale.setScalar(.43+spark*(clean?4:2.4))
   G.echo.value.set(...end,v*7.1*exp(-spark*9.))
   G.trace.value.set(...origin,1.91*exp(-spark*21.))
  }
 }
 let level=0,free=false,shots=0,hits=0,kills=0,shield=4,complete=false,dead=false,wait=0,cool=0,flash=0,phase=0
 let nearest=null,target=null,timer=0,next=0,fireTime=0,charging=null,hurt=0,checkpoint=null
 let pan=0,vol=0,msg='',duration=0
 const tell=(s,t)=>{msg=s;duration=t}
 function clear(){
  complete=false;dead=false;shield=4;timer=0;next=0;flash=0;hurt=0;wait=0;phase=0
  nearest=null;target=null;charging=null;cool=0;burst=1;spark=1;shot.visible=false
  for(let d of fleet){
   d.pack=sectors[level].packs[d.id]
   d.hp=(!free&&d.pack)?d.pack[3]:0;d.glow=0;d.root.visible=false
  }
 }
 function enter(){
  clear()
  checkpoint={shots,hits,kills}
  if(level>0)tell(tr("Сектор 0","Sector 0")+(level+1)+tr("   /   Щит восстановлен","   /   Shield restored"),2.3)
  else duration=0
 }
 function reset(walk){
  free=walk;level=0;shots=hits=kills=0;enter()
 }
 function resume(player){
  const [s,u,yaw]=sectors[level].start
  ;({shots,hits,kills}=checkpoint)
  player.reset();player.ground.copy(point(s,u));Object.assign(player,{s,u,yaw,pitch:0})
  enter()
 }
 function unobstructed(p,q){
  const delta=q.clone().sub(p)
  const len=delta.length()
  if(len<.55)return true
  raycast.set(p,delta.normalize());raycast.far=len-.34
  return !raycast.intersectObjects(collision,true).length
 }
 function update(dt,t,player,menu){
  duration-=dt;cool=Math.max(0,cool-dt);flash=Math.max(0,flash-dt);hurt=Math.max(0,hurt-dt)
  phase+=dt;wait-=dt;nearest=target=null
  G.emberA.value.w=G.emberB.value.w=G.source.value.w=0
  effects(dt)
  if(menu){
   const d=fleet[0]
   d.root.visible=true;d.root.scale.setScalar(1);fleet[1].root.visible=false
   const aspect=camera.aspect,dx=aspect<1?.145*aspect:Math.min(1.21,aspect*.81)
   const p=point(4.64,dx-.34+.11*sin(.51*t),1.62+Math.max(0,1.17-aspect)*1.16+.073*sin(1.62*t))
   d.pose(p,camera.position,t,.1,0)
   d.root.rotateY(-.35);d.root.rotateZ(-.09)
   G.emberA.value.set(...p,.31)
   return
  }
  if(free){audio.update(0,0);return}
  if(!complete&&!dead&&fleet.every(d=>!d.hp)&&wait<=0){
   level++;enter()
  }
  let best=Infinity,alongBest=Infinity
  for(const d of fleet){
   d.root.visible=d.hp>0
   if(!d.hp)continue
   const [s,u,h,health,amplitude]=d.pack
   const a=phase*(1.07+level*.19)+d.id*2.91
   const ds=s+.68*sin(a*.67)
   const pos=point(ds,u+amplitude*sin(a),h+.191*sin(1.97*a+d.id)+.197*cos(.59*a))
   const delta=pos.clone().sub(camera.position)
   d.dist=delta.length();d.s=ds
   if(d.dist<best){nearest=d;best=d.dist}
   const along=delta.dot(player.dir)
   const size=.396+.011*d.dist
   if(along>=-.07&&along<alongBest&&delta.addScaledVector(player.dir,-along).length()<size){
    target=d;alongBest=along
   }
   d.glow*=exp(-dt*10)
   const cf=charging===d?clamp(1-fireTime/1.13):0
   d.pose(pos,camera.position,t,cf,d.glow)
   if(d.dist<.8)d.root.scale.setScalar(clamp(d.dist/.8,.01,1))
   else d.root.scale.setScalar(1)
   G[d.id?'emberB':'emberA'].value.set(...pos,.24+cf*2.3+d.glow*.72)
  }
  if(nearest&&!dead){
   const to=nearest.root.position.clone().sub(camera.position).normalize()
   pan=clamp(to.x*cos(player.yaw)+to.z*sin(player.yaw),-1,1);vol=clamp(4.5/(best+.35))
  }else vol=0
  audio.update(vol,pan)
  if(complete||dead)return
  // The patrol takes turns. A warning note precedes each travelling ball of light.
  if(charging){
   fireTime-=dt
   if(fireTime<=0){
    loc.copy(charging.root.position);dest.copy(camera.position)
    if(unobstructed(loc,dest)){
     shot.position.copy(loc);shot.visible=true
     span=.61+.035*charging.dist;flight=0
     audio.tone(490,90,.45,.18,0,pan,'triangle')
    }
    charging=null
   }
  }else if(shot.visible){
   flight+=dt/span
   shot.position.lerpVectors(loc,dest,clamp(flight))
   G.emberB.value.set(...shot.position,.85)
   if(flight>=.995){
    shot.visible=false
    const d=camera.position.distanceTo(dest)
    if(d<.5){
     shield--;hurt=.54
     audio.hiss(.57,.82,292);audio.tone(146,31,.48,.31)
     if(shield<=0){dead=true;wait=.68;tell(tr("Щит разряжен","Shield depleted"),.69)}
     else tell(tr("Разряд  /  −1","Shield  /  \u22121"),.68)
    }else{audio.hiss(.25,.146,1800,pan);tell(tr("Уклонение","Dodged"),.61)}
   }
  }else if(nearest){
   timer+=dt
   const period=level===0?3.9:level===1?2.47:1.88
   if(timer>=period){
    const patrol=fleet.filter(d=>d.hp&&d.dist<14&&unobstructed(d.root.position,camera.position))
    if(patrol.length){
     charging=patrol[(next++)%patrol.length];fireTime=1.13
     audio.tone(740,795,.196,.115,0,pan);audio.tone(901,990,.213,.10,.25,pan)
     if(!kills)tell(tr("Разряд! Двигайся в сторону","Incoming! Move sideways"),1.8)
     timer=0
    }else timer=period-.37
   }
  }
 }
 function pulse(player,tip){
  if(cool>0||complete||dead)return false
  shots++;cool=rate
  player.kick=player.flash=1
  audio.pulse()
  origin.copy(tip)
  raycast.set(camera.position,player.dir);raycast.far=42
  const wall=raycast.intersectObjects(collision,true)[0]
  clean=!!target&&(!wall||wall.distance>target.dist-.4)&&target.dist<42
  if(clean)end.copy(target.root.position)
  else if(wall)end.copy(wall.point)
  else raycast.ray.at(42,end)
  burst=0;spark=clean||wall?0:1
  for(const [i,a] of traces.entries()){
   const d=end.clone().sub(origin),r=i?.021:.005
   a.position.copy(origin).lerp(end,.5);a.scale.set(r,d.length(),r)
   a.quaternion.setFromUnitVectors(axis,d.normalize())
  }
  if(clean){
   hits++;flash=.183;target.hp--;target.glow=1.04
   if(!target.hp){
    kills++;target.root.visible=false
    if(target===charging){charging=null;timer=0}
    audio.hiss(.9,.88,271);audio.hiss(.87,.34,1237);audio.done(2)
    const empty=!fleet.some(d=>d.hp)
    if(empty){
     charging=null;shot.visible=false
     if(level===sectors.length-1){
      complete=true;wait=1.59;tell(tr("Перевал свободен","Pass cleared"),1.66);audio.done(6)
     }else{wait=.99;tell(tr("Контрольная точка","Checkpoint"),1.15)}
    }
   }else audio.done(1)
  }
  effects(0)
  return true
 }
 return {reset,resume,update,pulse,get stats(){return {level,free,complete,dead,shield,nearest,target,kills,total,hits,shots,
    charge:1-cool/rate,hurt,flash,warning:!!charging||shot.visible,done:(complete||dead)&&wait<=0,message:duration>0?msg:''}}}
}
