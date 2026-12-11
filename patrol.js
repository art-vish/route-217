import * as T from 'three'
import {point} from './world.js'
import {clamp} from './motor.js'
const {PI,sin,cos,exp}=Math, V=(...a)=>new T.Vector3(...a)
const tint=(r,g,b)=>new T.Color().setRGB(r,g,b)
export function flashMat(warm=false){
 return new T.ShaderMaterial({
  uniforms:{power:{value:1}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`varying vec2 q;
  void main(){
   q=uv*2.-1.;
   vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
   v.xy+=position.xy*length(modelMatrix[0].xyz);
   gl_Position=projectionMatrix*v;
  }`,
  fragmentShader:`varying vec2 q;uniform float power;
  void main(){
    float d=length(q);
    float a=exp(-d*d*8.)*.17+exp(-d*15.)*1.59+.33*exp(-abs(q.y)*113.-abs(q.x)*5.);
    gl_FragColor=vec4(${warm?"vec3(1.,.107,.009)":"vec3(.067,.72,1.)"}*a*power,1.);
  }`
 })
}
export function proxy(world){
 // A light collision mesh keeps queries independent of the millions of rendering vertices.
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide})
 const wall=world.grid(4,413,(u,v)=>{
  const s=v*73-9,h=world.wallH(s)*u
  return [point(s,world.wallX(s,h),h),u,v]
 })
 const rail=world.grid(1,279,(u,v)=>[point(v*73-9,2.36,.42+.36*u),u,v])
 const meshes=[world.road,new T.Mesh(wall,mat),new T.Mesh(rail,mat)]
 for(const s of [-7,58.46]){
  const g=world.grid(1,1,(u,v)=>[point(s,u*4.6-2.3,.69+.45*v),u,v])
  meshes.push(new T.Mesh(g,mat))
 }
 if(world.sign)meshes.push(world.sign)
 return meshes
}
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {solidVS,common} from './shaders.js'
function hullGeometry(){
 const bits=[]
 function put(g,xyz,kind,rotation=[0,0,0]){
  if(g.index)g=g.toNonIndexed()
  g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)))
  g.translate(...xyz)
  g.setAttribute('shade',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(kind),3))
  bits.push(g)
 }
 const shell=(x,y,z,w,h,d,k,edge=.014,rotation)=>put(new RoundedBoxGeometry(w,h,d,1,edge),[x,y,z],k,rotation)
 const ring=(x,y,z,r,th,k,rotation,arc=PI*2)=>put(new T.TorusGeometry(r,th,7,38,arc),[x,y,z],k,rotation)
 function disk(z,r,d,k,count=26){put(new T.CylinderGeometry(r,r,d,count),[0,0,z],k,[PI/2,0,0])}
 shell(0,0,-.042,.48,.305,.428,0,.096)
 disk(.088,.179,.245,0,12)
 disk(.178,.165,.079,1)
 disk(.216,.141,.038,0)
 ring(0,0,.236,.125,.012,2)
 ring(0,0,.249,.099,.011,4)
 disk(.238,.091,.024,1)
 put(new T.SphereGeometry(.069,28,15).scale(1,1,.52),[0,0,.256],4)
 ring(0,0,.29,.043,.006,5)
 shell(0,.178,-.035,.297,.07,.351,2,.025)
 shell(0,.213,-.009,.125,.013,.27,0,.005)
 for(let i=0;i<5;i++)shell(0,.222,-.082+i*.032,.104,.009,.014,1,.003)
 const levels=[PI*.25,PI*.75,PI*1.25,PI*1.75]
 for(const a of levels)put(new T.CylinderGeometry(.012,.012,.021,8),[.148*cos(a),.148*sin(a),.219],0,[PI/2,0,0])
 for(let side of [-1,1]){
  shell(side*.199,.054,.013,.133,.211,.376,2,.041,[.11,side*-.119,side*-.21])
  shell(side*.189,-.071,.023,.118,.11,.35,0,.026,[.03,side*-.14,side*.14])
  shell(side*.18,-.126,.047,.096,.052,.269,1,.016)
  shell(side*.231,.117,.147,.045,.035,.132,3,.007,[0,0,-side*.25])
  shell(side*.192,.074,.218,.056,.015,.012,4,.004)
  for(let j=0;j<3;j++) shell(side*(.191+.003*j),.052-.02*j,.218,.045,.009,.012,0,.003)
  shell(side*.33,.03,-.056,.248,.077,.132,0,.023,[0,.14*side,.22*side])
  shell(side*.332,.066,-.056,.211,.033,.126,1,.013,[0,.14*side,.22*side])
  shell(side*.425,.101,-.211,.082,.37,.109,0,.019,[.62,-side*.092,-side*.34])
  shell(side*.46,.199,-.26,.028,.118,.084,3,.015,[.62,-side*.092,-side*.34])
  const rot=[1.105,.27*side,.19*side]
  ring(side*.474,.046,-.035,.195,.037,0,rot)
  ring(side*.474,.053,-.035,.168,.008,6,rot)
  ring(side*.474,.058,-.035,.219,.014,1,rot)
  for(let j=0;j<5;j++){
   ring(side*.474,.053,-.035,.201,.04,j===1?3:2,[rot[0],rot[1],j*1.256+.11],.873)
  }
  shell(side*.468,.022,-.044,.164,.143,.177,1,.041,rot)
  ring(side*.468,-.039,-.013,.067,.012,6,rot)
  ring(side*.468,-.049,-.014,.047,.009,6,rot)
  shell(side*.209,-.138,-.119,.053,.258,.094,1,.017,[-.47,0,side*.34])
  shell(side*.254,-.237,-.071,.052,.074,.081,3,.013,[-.47,0,side*.34])
  shell(side*.097,-.156,-.059,.057,.11,.23,2,.021)
  for(let i=0;i<4;i++)shell(side*.099,-.166,.062,.039,.009,.016,0,.002,[-.13,0,0])
 }
 return mergeGeometries(bits,false)
}
const housing=common+`
 varying vec3 P,N,tint;
 uniform float charge,hitGlow;
 void main(){
  vec3 n=normalize(N),eye=normalize(cameraPosition-P);
  float id=tint.x;
  vec3 base=vec3(.009,.013,.022);
  if(id>.5)base=vec3(.154,.176,.195);
  if(id>1.5)base=vec3(.76,.754,.705);
  if(id>2.5)base=vec3(.94,.219,.027);
  float x=fb(P.xy*239.);
  base*=.78+.28*x;
  vec3 glossy=reflect(-eye,n);
  vec3 c=light(P,n,eye,base,.227,1.05,.98);
  c+=vec3(.115,.153,.202)*(base+.053)*(1.+.45*n.y);
  c+=vec3(.225,.374,.531)*smoothstep(.26,.91,glossy.y)*(.11+.58*pow(1.-sat(dot(eye,n)),3.));
  if(id>3.5)c=vec3(3.5,.074,.002)*(1.+2.47*charge);
  if(id>4.5)c=vec3(6.,1.23,.19)*(1.+charge);
  if(id>5.5)c=vec3(.22,1.32,1.91);
  c+=hitGlow*vec3(.84,1.73,2.34);
  gl_FragColor=vec4(mist(P,c),1.);
 }`
export function createFleet(world,scene){
 const geometry=hullGeometry()
 return [0,1].map((id)=>{
  const mat=world.material(solidVS,housing,{charge:0,hitGlow:0})
  mat.side=T.FrontSide
  const root=new T.Group(),body=new T.Mesh(geometry,mat)
  root.add(body);scene.add(root)
  const eye=new T.Mesh(new T.PlaneGeometry(1.37,1.37),flashMat(true))
  eye.position.set(0,0,.325);root.add(eye)
  const jets=[]
  for(const s of [-1,1]){
   const jet=new T.Mesh(new T.PlaneGeometry(.51,.51),flashMat())
   jet.position.set(.47*s,-.07,.024)
   jet.material.uniforms.power.value=.73
   root.add(jet);jets.push(jet)
  }
  function pose(p,to,t,charge,hit){
    root.position.copy(p)
    root.lookAt(to)
    root.rotateZ(.077*sin(t*2.68+id*2.9));root.rotateX(.072*cos(t*2.01+id))
    mat.uniforms.charge.value=charge
    mat.uniforms.hitGlow.value=hit
    eye.material.uniforms.power.value=.86+.21*sin(t*4.03)+2.7*charge
    eye.scale.setScalar(1+.61*charge)
  }
  return {id,root,pose}
 })
}
