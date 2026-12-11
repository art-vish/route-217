// Looping stereo rainfall + independent synthesized cues. All sounds stop with the game clock.
export class Sound {
 constructor(){this.muted=false}
 start(){
  if(!this.ctx){
   try{
    const c=this.ctx=new AudioContext()
    this.out=c.createGain();this.out.gain.value=this.muted?0:.8
    const limiter=c.createDynamicsCompressor()
    limiter.threshold.value=-12;limiter.ratio.value=5;limiter.attack.value=.004
    this.out.connect(limiter).connect(c.destination)
    this.noise=c.createBuffer(1,4*c.sampleRate,c.sampleRate)
    let s=this.noise.getChannelData(0)
    for(let i=0;i<s.length;i++)s[i]=2*Math.random()-1
    fetch(window._files?.['rain.mp3']||'assets/rain.mp3').then(r=>r.arrayBuffer()).then(b=>c.decodeAudioData(b)).then(buffer=>{
      const src=c.createBufferSource(),vol=c.createGain()
      vol.gain.value=.67;src.buffer=buffer;src.loop=true;src.connect(vol).connect(this.out);src.start()
    }).catch(()=>{this.hiss(20,.16,1850,0)})
    this.hum=c.createOscillator();this.hum.frequency.value=103;this.humGain=c.createGain();this.humGain.gain.value=0
    this.pan=c.createStereoPanner();this.hum.connect(this.humGain).connect(this.pan).connect(this.out);this.hum.start()
   }catch(e){this.ctx=null;return}
  }
  this.ctx.resume().catch(()=>{})
 }
 update(level,pan){
   if(!this.ctx)return
   this.humGain.gain.setTargetAtTime(.050*level,this.ctx.currentTime,.06)
   this.pan.pan.setTargetAtTime(pan,this.ctx.currentTime,.09)
 }
 mute(){
  this.muted=!this.muted
  if(this.out)this.out.gain.setTargetAtTime(this.muted?0:.8,this.ctx.currentTime,.035)
 }
 pause(){this.ctx?.suspend().catch(()=>{})}
 envelope(node,t,d,a,pan,attack){
   const c=this.ctx,vol=c.createGain(),st=c.createStereoPanner()
   vol.gain.setValueAtTime(.0001,t);vol.gain.linearRampToValueAtTime(Math.max(a,.0002),t+attack)
   vol.gain.exponentialRampToValueAtTime(.0001,t+d)
   st.pan.value=pan;node.connect(vol).connect(st).connect(this.out)
 }
 tone(f,end,d,amp,lag=0,pan=0,wave='sine'){
   let c=this.ctx;if(!c)return
   const src=c.createOscillator(),t=c.currentTime+lag
   src.type=wave;src.frequency.setValueAtTime(f,t);src.frequency.exponentialRampToValueAtTime(end,t+d*.74)
   this.envelope(src,t,d,amp,pan,.004);src.start(t);src.stop(t+d)
 }
 hiss(d,amp,fc,pan=0,lag=0,attack=.005,mode='bandpass'){
   let c=this.ctx;if(!c)return
   const src=c.createBufferSource(),lp=c.createBiquadFilter(),t=c.currentTime+lag
   src.buffer=this.noise;src.loop=true;lp.type=mode;lp.frequency.value=fc
   lp.Q.value=.78;src.connect(lp);this.envelope(lp,t,d,amp,pan,attack)
   src.start(t,Math.random()*3);src.stop(t+d)
 }
 step(a,pan){
   this.hiss(.19,a*1.32,135+Math.random()*45,pan,.002,.008,'lowpass')
   this.hiss(.147,.278*a,760+Math.random()*411,pan,.012)
   this.hiss(.27,a*.118,3030+711*Math.random(),pan,.046,.023)
   this.tone(105+20*Math.random(),53,.157,a*.14,.01,pan)
   for(let i=0;i<6;i++)this.tone(673+i*151,1078+i*233,.046,.018*a,.023+.106*Math.random(),pan)
 }
 thunder(){ for(const v of [[2.52,2.5,96,.26,0,.055],[2.37,1.57,187,-.34,.18,.085],[3.16,2.3,61,.18,.62,.22],[3.83,2.37,89,-.51,1.07,.42]])this.hiss(...v,'lowpass') }
 pulse(){
  this.tone(600,85,.26,.14,0,.04,'triangle');this.tone(176,41,.43,.36)
  this.hiss(.32,.39,1280);this.hiss(.45,.37,296,0,.068)
  this.tone(1160,120,.37,.034,.065,-.41);this.tone(655,129,.46,.073,.12,.46)
 }
 tick(){this.hiss(.09,.17,2910);this.tone(323,217,.09,.067)}
 done(n){
  for(let i=0;i<n;i++){let f=[392,523.25,587.33,784,1046,1175][i];this.tone(f,f*.995,1.1,.094,i*.118);this.tone(f*2,f*2.005,.99,.028,i*.118+.014)}
 }
}
