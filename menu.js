import {tr,toggleLanguage} from './locale.js'
const $=id=>document.getElementById(id)
export const config={sense:90,quality:0,motion:!matchMedia('(prefers-reduced-motion)').matches,lightning:!matchMedia('(prefers-reduced-motion)').matches}
const desktop=()=>[
 [tr("Движение","Move"),'W A S D'],[tr("Осмотреться","Look around"),tr("Мышь или стрелки","Mouse or arrow keys")],[tr("Бег","Run"),tr("Удерживать Shift","Hold Shift")],[tr("Прыжок / присесть","Jump / crouch"),tr("Пробел / C","Space / C")],[tr("Прицел","Aim"),tr("Удерживать ПКМ / Q¹","Hold right click / Q\u00b9")],[tr("Импульс","Pulse"),tr("ЛКМ или E","Left click or E")],[tr("Фонарь / звук","Flashlight / audio"),'F / M'],[tr("Скрыть интерфейс","Toggle HUD"),'H'],[tr("Пауза","Pause"),tr("Esc или P","Esc or P")]
]
const mobile=()=>[
 [tr("Движение","Move"),tr("Левый стик","Left stick")],[tr("Бег","Run"),tr("Стик до упора","Push stick to edge")],[tr("Обзор","Look around"),tr("Свайп по сцене","Swipe the scene")],[tr("Импульс","Pulse"),tr("Молния","Lightning bolt")],[tr("Прицел","Aim"),tr("Круг с метками","Reticle")],[tr("Прыжок / присесть","Jump / crouch"),tr("Стрелки ↑ / ↓","Arrows \u2191 / \u2193")],[tr("Фонарь и пауза","Light and pause"),tr("Справа сверху","Top right")]
]
function time(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
export function menus(control,audio,actions){
 const touch=control.touch
 function sheet(active){
  const shown=!!active
  $('front').hidden=shown;$('panel').hidden=!shown
  $('panelTitle').textContent=active==='keys'?tr("Управление","Controls"):tr("Настройки","Settings")
  $('keys').hidden=active!=='keys';$('prefs').hidden=active!=='prefs'
  $('controls').disabled=active==='keys';$('settings').disabled=active==='prefs'
  $('menu').classList.toggle('shade',shown||$('title').hidden)
  $('panel').scrollTop=0
 }
 const entry=(k,v)=>{
  const row=document.createElement('div');row.className='item'
  const name=document.createElement('span');name.textContent=v;row.append(k,name);$('keys').append(row)
 }
 function fillKeys(){
  $('keys').replaceChildren()
  for(const [k,v] of (touch?mobile():desktop()))entry(k,v)
 if(!touch){
  let t=document.createElement('p');t.style.cssText='font-size:13px;margin-top:15px;max-width:39em;opacity:.84'
  t.textContent=tr("¹ Q переключает прицел. Если курсор остаётся видимым, тяни кадр мышью для обзора. На трекпаде удобно стрелять клавишей E.","\u00b9 Q toggles aim. If the cursor stays visible, drag to look around. On a trackpad, press E to send a pulse.")
  $('keys').append(t)
 }
 }
 fillKeys()
 $('controls').onclick=()=>sheet('keys');$('settings').onclick=()=>sheet('prefs');$('back').onclick=()=>sheet(null)
 $('speaker').onclick=$('audio').onclick=actions.mute
 const set=(id,v)=>$(id).querySelector('span').textContent=v
 const yes=b=>b?tr("Вкл.","On"):tr("Выкл.","Off")
 function label(){
  set('motion',yes(config.motion));set('lightning',yes(config.lightning));set('audio',yes(!audio.muted))
  set('quality',[tr("Авто","Auto"),tr("Высокая","High"),tr("Экономная","Low")][config.quality])
  $('speaker').setAttribute('aria-pressed',String(!audio.muted));document.body.classList.toggle('mute',audio.muted)
 }
 label()
 $('motion').onclick=()=>{config.motion=!config.motion;label()}
 $('lightning').onclick=()=>{config.lightning=!config.lightning;label()}
 $('quality').onclick=()=>{config.quality=(config.quality+1)%3;label();actions.quality()}
 $('sensitivity').oninput=e=>{config.sense=+e.target.value}
 if(!document.documentElement.requestFullscreen&&!document.documentElement.webkitRequestFullscreen)$('full').hidden=true
 $('full').onclick=async()=>{
  try{
   if(document.fullscreenElement||document.webkitFullscreenElement)await(document.exitFullscreen||document.webkitExitFullscreen).call(document)
   else await(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement)
  }catch{}
 }
 $('lamp').onclick=actions.lamp;$('pause').onclick=actions.pause
 $('start').onclick=actions.start;$('alt').onclick=actions.alt
 function show(mode,stats,elapsed){
  const play=mode==='play',home=mode==='menu',pause=mode==='pause',win=mode==='win'
  $('menu').hidden=play;$('hud').hidden=!play;$('damage').hidden=!play;$('touch').hidden=!play||!touch
  if(play)return
  $('language').hidden=!home
  $('language').onclick=()=>{toggleLanguage();fillKeys();label();show(mode,stats,elapsed)}
  $('title').hidden=!home;$('state').hidden=home
  $('stamp').textContent=home?tr("Префектура Гумма   /   02:17","Gunma, Japan   /   02:17"):stats.free?tr("Свободный режим","Free roam"):tr("Сектор 0","Sector 0")+(stats.level+1)+'   /   03'
  $('state').textContent=pause?tr("Пауза","Pause"):win?tr("Путь свободен","Pass cleared"):tr("Щит разряжен","Shield depleted")
  $('copy').textContent=home?tr("После грозы патруль вышел из-под контроля. Отключи пять дронов и освободи дорогу.","Five patrol drones went rogue during the storm. Disable them to clear the pass."):
    pause?(stats.free?tr("Впереди только дождь и горная дорога.","Just you, the rain and a mountain road."):tr("Дронов отключено — ","Drones disabled \u00b7 ")+stats.kills+tr(" из "," of ")+stats.total+tr(". Время в пути — ",". Time \u00b7 ")+time(elapsed)+'.'):
    win?tr("Все пять дронов отключены за ","All five drones disabled in ")+time(elapsed)+tr(". Точность — ",". Accuracy \u00b7 ")+Math.round(100*stats.hits/Math.max(1,stats.shots))+'%.':
    tr("Продолжи с начала этого участка. Щит снова будет полным.","Restart the sector with a full shield.")
  $('startText').textContent=home?tr("Начать игру","Start game"):pause?tr("Продолжить","Resume"):win?tr("Сыграть снова","Play again"):tr("С контрольной точки","Retry checkpoint")
  $('alt').textContent=home?tr("Свободный режим","Free roam"):tr("В главное меню","Main menu")
  sheet(null)
 }
 return {show,label,back(){if(!$('panel').hidden){sheet(null);return true}return false}}
}
