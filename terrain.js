import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {heading,point} from './world.js'
import {solidVS,common} from './shaders.js'

// What the original dolly never saw. Actual geometry and retroreflective paint at either end.
export function closePass(world){
 const {solid,material,add,put,piles}=world
 const dark=solid([.075,.068,.056],.28,.59,'METAL')
 const concrete=solid([.69,.68,.66],.32,.35,'','rock')
 const stone=solid([.48,.52,.55],.3,.51,'','rock')
 const rust=solid([.64,.13,.026],.25,.81,'METAL')
 const amber=solid([1,.17,.009],.21,.4,'',null,1)
 const endRed=solid([1,.034,.005],.19,.4,'',null,2)
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=192
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#decaa6';ctx.fillRect(0,0,1024,192)
 ctx.save()
 for(let i=-170;i<1130;i+=130){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+71,0);ctx.lineTo(i+196,192);ctx.lineTo(i+125,192);ctx.fillStyle='#c73917';ctx.fill()}
 ctx.restore();ctx.fillStyle='#e7dfca';ctx.fillRect(197,0,630,192)
 ctx.fillStyle='#231a18';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 125px "Hiragino Sans","Noto Sans CJK JP",sans-serif';ctx.fillText('通 行 止',512,102)
 const printMap=new T.CanvasTexture(canvas);printMap.anisotropy=4
 const decal=material(solidVS,common+`
  varying vec2 U;varying vec3 P,N;uniform sampler2D printMap;
  void main(){
   vec3 color=texture2D(printMap,U).rgb;
   color*=.61+.56*fb(U*vec2(54.,8.));
   gl_FragColor=vec4(mist(P,color*color*(zenith*.53+heads(P)*17.+vec3(.055,.019,.001))),1.);
  }`,{printMap})
 let r=217
 const rand=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296)
 for(const [s,dir] of [[-7,-1],[58.46,1]]){
  const ang=-heading(s)+(dir===1?0:Math.PI),P=point(s)
  function at(g,x,y,z,m){g.translate(x,y,z).rotateY(ang);put(g,m,P)}
  function box(x,y,z,w,h,d,m){at(new T.BoxGeometry(w,h,d),x,y,z,m)}
  for(const side of [-1,1]){
   for(const a of [-.28,.28])at(new T.BoxGeometry(.064,1.28,.046).rotateX(a),side*1.78,.605,-.1,rust)
   box(side*1.78,1.27,-.11,.155,.116,.143,dark)
   at(new T.CylinderGeometry(.057,.079,.124,12),side*1.78,1.385,-.11,dir===1?amber:endRed)
   box(side*1.78,.059,-.12,.23,.107,1.2,dark)
  }
  box(0,.916,0,4.63,.445,.08,dark)
  box(0,.323,-.015,4.53,.102,.08,rust)
  at(new T.PlaneGeometry(4.58,.409),0,.916,.045,decal)
  for(let i=0;i<64;i++){
   let x=rand()*12-6,y=rand()**2*4.3-.24,z=-(1.9+rand()*4+y*.5)
   const rock=new T.DodecahedronGeometry(.37+rand()*1.72,1)
   rock.scale(.74+rand(),.41+rand(),.63).rotateX(rand()).rotateY(rand())
   at(rock,x,y,z,i%3?stone:concrete)
  }
  for(let j=-4;j<=4;j++){
   const g=new T.DodecahedronGeometry(2.45,1)
   g.scale(1.07,.81+rand()*.67,.82).rotateZ(rand()*.42)
   at(g,j*1.79,2.21+rand()*1.12,-5.37+rand(),stone)
  }
 }
 for(let [m,parts] of piles)add(mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g),false),m)
 piles.clear()
 return t=>{
  amber.uniforms.glow.value=.16+3*Math.pow(Math.max(0,Math.sin(t*3.78)),4)
  endRed.uniforms.glow.value=.19+3*Math.pow(Math.max(0,Math.cos(t*3.78)),4)
 }
}
