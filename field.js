import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {sin,cos,PI}=Math
const Z=new T.Vector3(0,0,1)
const vec=(...v)=>new T.Vector3(...v)
const surface=`
 uniform float time,storm,pulse,beam;
 uniform vec3 lampA,lampB;
 uniform sampler2D noiseMap;
 varying vec3 P,N,L,localN,tint;
 varying vec2 U;
 varying float type;
 uniform sampler2D label;
 float sat(float a){return clamp(a,0.,1.);}
 float n2(vec2 p){return texture2D(noiseMap,p/256.).r;}
 void main(){
   vec3 n=normalize(N);
   vec3 v=normalize(cameraPosition-P);
   vec3 col=tint;
   vec2 q=(L.xy+L.z*vec2(.661,.56))*178.;
   float grit=n2(q*6.);
   float mottling=n2(q*.5);
   float s=n2(vec2(q.x*3.73+sin(q.y)*.12,.08*q.y));
   float edge=1.-smoothstep(.52,1.,max(abs(localN.x),max(abs(localN.y),abs(localN.z))));
   float wear=smoothstep(.51,.78,grit*.36+s*.17+mottling*.31+edge*.88);
   float metal=1.-step(1.5,type);
   float rubber=step(1.5,type);
   if(type>4.5){
    vec3 tex=texture2D(label,U).rgb;
    col=tex*tex;if(type>5.5){gl_FragColor=vec4(col*1.15,1.);return;}
   }
   col*=.66+.27*mottling+.34*grit;
   if(type>2.5&&type<3.5){
      gl_FragColor=vec4(tint*(1.+pulse*1.45),1.);return;
   }
   col=mix(col,vec3(.19,.191,.192),wear*metal*.32);
   // Fine weave, wet raised edges and specular droplets.
   if(type>1.5&&type<2.5){
     float weave=sin(L.x*3900.+L.z*4200.)*sin(L.z*3700.-L.y*4700.);
     col*=.84+.16*weave+.15*grit;
     n=normalize(n+.09*vec3(sin(97.*L.x+L.y*42.),sin(59.*L.x+L.z*71.),cos(88.*L.x+L.y*17.)));
   }
   vec3 dv=texture2D(noiseMap,(q*4.2)/256.).rgb-.5;
   float water=smoothstep(.76,.97,n2(q*2.73))*max(0.,n.y+.31);
   n=normalize(n+dv*(.083+rubber*.11+water*.66));
   float sky=sat(n.y*.68+.43);
   vec3 refl=reflect(-v,n);
   float coat=.056+.944*pow(1.-sat(dot(n,v)),4.);
   float rim=smoothstep(.21,.79,refl.y);
   vec3 cold=vec3(.117,.22,.36)*storm;
   vec3 rgb=col*(cold*(.24+.89*sky)+vec3(.059,.06,.061));
   rgb+=cold*coat*(.11+rim*.84)*(.33+.68*metal+water);
   vec3 span=normalize(vec3(.24,.74,-.5));
   rgb+=cold*pow(sat(dot(span,refl)),7.)*(.085+.37*metal);
   for(int i=0;i<2;i++){
    vec3 d=(i==0?lampA:lampB)-P;
    vec3 a=vec3(1.,.36,.091)*14./(1.+dot(d,d));d=normalize(d);
    rgb+=a*(col*sat(dot(n,d))+pow(sat(dot(d,refl)),mix(24.,58.,metal))*(.15+.64*metal+water));
   }
   float glaze=pow(sat(dot(normalize(vec3(-.48,.72,.13)),refl)),44.);
   rgb+=vec3(.44,.73,.98)*glaze*(.087+.17*metal);
   rgb+=vec3(.36,.77,1.)*(pulse*(.08+.36*sky)+.009*beam)*(.08+col);
   float shadow=1.-.63*smoothstep(.025,.118,-L.y)*smoothstep(-.4,.03,L.z);
   rgb*=shadow*(.94+.12*grit);
   rgb+=vec3(.017,.22,.26)*max(0.,.085-abs(L.y-.033))*(1.-smoothstep(.07,.145,abs(L.x)));
   gl_FragColor=vec4(rgb,1.);
 }`
const vs=`
 attribute vec3 dye;attribute float kind;
 varying vec3 P,N,L,localN,tint;
 varying vec2 U;varying float type;
 void main(){
   L=position;localN=normal;U=uv;tint=dye;type=kind;
   P=(modelMatrix*vec4(position,1.)).xyz;
   N=normalize(mat3(modelMatrix)*normal);
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
// Ceramic, anodised enamel and textile shell. The housing and hands are one draw call.
export function emitter({handScene,camera,G}){
 const parts=[]
 const dark=[.040,.045,.049],steel=[.245,.249,.265],black=[.009,.012,.016],blue=[.065,.104,.133],
  slate=[.113,.137,.15],orange=[.86,.222,.024],ivory=[.81,.76,.59],gold=[.54,.28,.079],
  ice=[.069,1.8,2.67],tangerine=[2.61,.51,.047],skin=[.046,.047,.042],rubber=[.012,.016,.018],
  fabric=[.105,.122,.086]
 function place(g,p,c,kind=0,rot=[0,0,0]){
  if(g.index)g=g.toNonIndexed()
  const n=g.attributes.position.count,r=new Float32Array(n*3)
  for(let i=0;i<n;i++)r.set(c,i*3)
  g.setAttribute('dye',new T.BufferAttribute(r,3))
  g.setAttribute('kind',new T.BufferAttribute(new Float32Array(n).fill(kind),1))
  if(rot.isQuaternion)g.applyQuaternion(rot)
  else g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rot)))
  g.translate(...p)
  parts.push(g)
 }
 function box(x,y,z,w,h,d,c,rad=.004,kind=0,rot){
  place(rad?new RoundedBoxGeometry(w,h,d,1,rad):new T.BoxGeometry(w,h,d),[x,y,z],c,kind,rot)
 }
 function drum(x,y,z,r,l,c,kind=0,sides=32){
  place(new T.CylinderGeometry(r,r,l,sides).rotateX(PI/2),[x,y,z],c,kind)
 }
 function ring(x,y,z,r,t,c,kind=0,arc=PI*2,angle=0){
  place(new T.TorusGeometry(r,t,8,48,arc),[x,y,z],c,kind,[0,0,angle])
 }
 function limb(a,b,r1,r2,c,kind=2,segments=16){
   const v=vec(...a),d=vec(...b).sub(v)
   const g=new T.CylinderGeometry(r2,r1,d.length(),segments,1,false)
   const center=v.clone().lerp(vec(...b),.5)
   place(g,[...center],c,kind,new T.Quaternion().setFromUnitVectors(vec(0,1,0),d.normalize()))
 }
 function joint(x,y,z,w,h,d,c,rot=[0,0,0]){
  place(new T.SphereGeometry(1,14,10).scale(w,h,d),[x,y,z],c,2,rot)
 }
 // Field generator, visible flux rings and rolling fins.
 drum(0,.002,-.177,.057,.318,black)
 for(let i=0;i<7;i++){
  const p=-.166-i*.027
  drum(0,0,p,.072-.001*i,.014,i===1?orange:slate,0,12)
  ring(0,0,p-.009,.062,.0026,ice,3)
  ring(0,0,p+.006,.068-.001*i,.002,steel)
 }
 for(let k of [-1,1]){
  box(.055*k,-.024,-.21,.031,.069,.265,dark,.011)
  box(.060*k,-.016,-.21,.032,.046,.235,slate,.01)
  box(.066*k,-.051,-.21,.013,.009,.237,orange)
  box(.049*k,.041,-.216,.011,.021,.261,gold)
 }
 ring(0,0,-.33,.066,.0074,dark)
 // Offset yoke, protective bumper and small countersunk details.
 box(0,-.012,.0,.139,.126,.25,black,.022,1)
 box(0,.008,-.013,.156,.113,.256,dark,.017,1)
 box(0,.012,.042,.159,.112,.172,slate,.014)
 box(0,.027,.048,.155,.083,.122,orange,.012)
 box(0,.021,.111,.157,.095,.032,dark,.009)
 box(0,.020,.124,.139,.077,.016,steel,.005)
 box(0,.020,.134,.133,.072,.012,black)
 for(const k of [-1,1]){
  const x=k*.076
  box(x,.013,-.091,.029,.106,.146,black,.012)
  box(x,.014,-.085,.034,.095,.133,blue,.008)
  box(x,.032,-.084,.036,.041,.131,orange,.007)
  for(let i=0;i<6;i++){
    box(x,.045,-.128+i*.016,.038,.025,.006,black,.002,1,[-.3,0,0])
  }
  box(x,-.008,-.083,.037,.007,.123,steel)
  box(x,-.026,-.082,.037,.014,.074,black,.003,2)
  box(x,-.026,-.092,.039,.005,.046,ice,.002,3)
  box(x,.005,.081,.018,.082,.087,dark,.007)
  for(let i=0;i<4;i++)box(x,.005,.054+i*.015,.025,.081,.006,slate,.002)
  box(x,.044,.036,.022,.022,.041,orange,.004)
  drum(x,.023,.127,.013,.011,black,1)
  drum(x,.023,.134,.009,.006,gold,0,8)
  box(x,.023,.138,.011,.002,.001,black,0)
  for(let j of [-1,1]){
   const u=.057*k,y=.02+.027*j
   drum(u,y,.141,.0042,.003,slate,0,8)
   box(u,y,.1427,.0047,.0009,.0008,black,0,1,[0,0,k*j*.63])
  }
 }
 box(0,-.052,.135,.123,.043,.055,dark,.008)
 box(0,-.061,.161,.117,.016,.007,orange,.003)
 box(0,-.03,.154,.121,.008,.009,black,.002)
 for(let i=0;i<10;i++)box(-.047+.0105*i,-.048,.164,.0065,.008,.004,i<7?steel:black,.001)
 box(0,-.086,.102,.096,.074,.085,black,.014,2)
 box(0,.057,-.057,.064,.03,.297,black,.006)
 for(let i=0;i<7;i++)box(0,.074,-.157+.015*i,.051,.005,.008,steel,.001)
 // Transparent centre of the flux gauge always stays clear when focusing.
 box(0,.062,.021,.094,.032,.082,slate,.007)
 box(0,.077,.018,.074,.028,.064,black,.004)
 box(0,.088,.015,.061,.012,.058,orange,.002)
 for(let k of [-1,1]){
  drum(k*.042,.083,.023,.009,.026,dark)
  drum(k*.042,.083,.037,.005,.004,gold,0,8)
 }
 ring(0,.131,.022,.047,.0075,black)
 ring(0,.131,.007,.048,.0064,slate)
 ring(0,.131,.029,.048,.0021,steel)
 ring(0,.131,.028,.041,.00121,ice,3,PI*.73,PI*1.135)
 for(let i of [0,1,2,3])ring(0,.131,.031,.047,.00192,orange,1,.19,PI*.5*i-.095)
 for(let i of [-1,1])box(.048*i,.131,.024,.014,.021,.028,dark,.004)
 box(0,.181,.019,.017,.009,.02,black,.003)
 box(0,.181,.03,.008,.003,.001,tangerine,0,3)
 // A gloved hand wraps under the front. Sleeve tapers from the elbow to the cuff.
 const fore=[-.369,-.265,.169],wrist=[-.098,-.078,-.157]
 limb(fore,wrist,.082,.049,fabric,2,24)
 for(let i=0;i<10;i++){
   let t=i*.078+.104,r=.083-.036*t
   let a=vec(...fore).lerp(vec(...wrist),t),b=vec(...fore).lerp(vec(...wrist),t+.064)
   limb([...a],[...b],r,r+.006*sin(i*17),i===8?dark:fabric,2,24)
 }
 limb([-.168,-.128,-.072],wrist,.061,.049,skin)
 limb([-.175,-.131,-.061],[-.151,-.115,-.092],.064,.063,rubber)
 limb([-.158,-.12,-.082],[-.153,-.117,-.088],.065,.065,orange)
 limb([-.141,-.109,-.104],[-.129,-.1,-.119],.057,.056,dark)
 joint(-.073,-.072,-.177,.056,.043,.062,skin)
 joint(-.059,-.08,-.22,.054,.031,.062,rubber)
 for(let i=0;i<4;i++){
  const z=-.243+i*.024
  joint(-.043,-.079,z,.058,.024,.016,skin)
  joint(.008,-.066,z,.013,.023,.015,skin)
 }
 joint(-.102,-.036,-.196,.024,.028,.058,skin,[.415,.25,-.07])
 joint(-.097,-.011,-.235,.018,.026,.033,rubber,[.29,.22,0])
 joint(-.104,-.025,-.22,.019,.022,.026,skin)
 for(let i=0;i<3;i++)joint(-.108,-.018-i*.006,-.207+i*.011,.017,.013,.004,rubber,[.12,.24,.3])
 // Right sleeve and knuckles, mostly below the lower crop.
 limb([.168,-.187,.342],[.056,-.115,.126],.087,.05,fabric,2,24)
 joint(.037,-.095,.115,.062,.048,.071,skin)
 for(let i=0;i<4;i++)joint(-.041,-.076-i*.017,.096,.025,.013,.044,rubber)
 joint(-.044,-.061,.116,.024,.02,.047,skin)
 for(const k of [-1,1]){
  box(k*.077,.02,-.009,.014,.063,.034,dark,.003)
  for(let j=0;j<4;j++)box(k*.084,.032-j*.008,-.011,.002,.003,.021,j<3?ivory:orange,.0004)
  box(k*.042,.07,-.017,.022,.008,.082,black,.002)
  for(let j=0;j<5;j++)box(k*.042,.074,-.044+j*.013,.019,.002,.002,steel,.0005)
  box(k*.051,.069,.077,.036,.003,.019,ivory,.001)
  for(let j=0;j<4;j++)box(k*(.038+.007*j),.071,.077,.003,.001,.017,black,.0001)
 }
 const lcd=document.createElement('canvas');lcd.width=512;lcd.height=242
 const ink=lcd.getContext('2d'),map=new T.CanvasTexture(lcd)
 map.anisotropy=4
 const write=(value)=>{
  const x=ink
  x.fillStyle='#101e24';x.fillRect(0,0,512,242)
  x.fillStyle='#c3f6f4';x.font='bold 67px Menlo,monospace';x.fillText('KIRI',23,84)
  x.fillStyle='#91b6ba';x.font='bold 38px Menlo,monospace';x.fillText('霧  /  217',247,80)
  for(let j=0;j<14;j++){
   x.fillStyle=j<value?(j>10?'#fabc61':'#70e9fa'):'#243339'
   x.fillRect(27+j*33,129,23,72)
  }
  for(let i=0;i<242;i+=4){x.fillStyle='rgba(0,0,0,.19)';x.fillRect(0,i,512,1)}
  map.needsUpdate=true
 }
 let level=14;write(level)
 place(new T.PlaneGeometry(.091,.042),[0,.021,.141],ivory,6)
 const geometry=mergeGeometries(parts,false)
 const pulse={value:0}
 const mat=new T.ShaderMaterial({vertexShader:vs,fragmentShader:surface,uniforms:{...G,pulse,label:{value:map}}})
 const hand=new T.Group(),holder=new T.Group(),unit=new T.Mesh(geometry,mat)
 hand.add(holder);holder.add(unit);handScene.add(hand)
 const tip=vec()
 return function pose(p,time,amount,recharge){
  const a=p.aim,b=1-a,r=p.sprint*b,w=p.bob*b*amount
  const sw=sin(p.step),stride=cos(2*p.step-.71)
  const breath=sin(time*1.82)
  const ratio=Math.tan(camera.fov*PI/360)/Math.tan(57*PI/360)
  const nx=Math.min(1,camera.aspect*.8+.115)
  hand.position.copy(camera.position);hand.quaternion.copy(camera.quaternion)
  hand.scale.setScalar(.417)
  holder.position.set(
   (.231*nx+.008*sw*w-.111*r-.134*p.driftX*amount)*b,
   (-.216+.004*breath*amount+.011*stride*w-.044*r+.088*p.driftY*amount-.015*p.land*amount)*b-.131*a,
   -.603+.107*a+.034*p.kick*amount+.017*r*sw*amount)
  holder.rotation.set(.062*b+.048*p.kick*amount-.131*r+.16*p.driftY*b*amount,
   (.196+.015*sw*w+.447*r-.24*p.driftX*amount)*b,
   (-.08-.032*sw*w+.29*r-.32*p.roll*amount)*b,'YXZ')
  // Compensate for the lens animation. The ring stays readable throughout the transition.
  holder.position.z/=ratio
  pulse.value=p.flash
  const val=Math.round(14*recharge)
  if(level!==val){level=val;write(val)}
  return unit.localToWorld(tip.set(0,0,-.354))
 }
}
