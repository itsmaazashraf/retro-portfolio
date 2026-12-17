const find = s => document.querySelector(s)
const dialog = find('dialog')
const article = find('article')
const topTitle = document.title
let lastLink

function render(){
  dialog.onkeydown=null
  const id=location.hash.slice(1)
  if(id==='room'||id==='puzzle'||id==='horizon'||id==='shelf')world.roomChange(true)
  else if(!id||id==='roof')world.roomChange(false)
  const target = document.getElementById('page-' + location.hash.slice(1))
  if (!target) {
    dialog.close()
    document.title = world.inside ? "Maaz Ashraf · My room" : topTitle
    if(lastLink?.getClientRects().length)lastLink.focus({preventScroll:true})
    return
  }
  if (!dialog.open) lastLink = document.activeElement
  article.replaceChildren(target.content.cloneNode(true))
  document.title = article.querySelector('h2').textContent+' · Maaz Ashraf'
  if (!dialog.open) dialog.showModal()
  if(id==='puzzle')startPuzzle()
  article.scrollTop = 0
  find('#close').focus()
}
function dismiss(){
  history.replaceState(null,'',location.pathname+location.search+(world.inside?'#room':''))
  render()
}
window.addEventListener('hashchange',render)
find('#close').onclick = dismiss
dialog.oncancel = e => { e.preventDefault(); dismiss() }
dialog.onclick = event => {
  if (event.target===dialog) dismiss()
}
render()

// A quiet pentatonic loop. Only start audio after an explicit click.
const sound = find('#sound')
const AudioEngine = window.AudioContext || window.webkitAudioContext
if (!AudioEngine) sound.hidden=true
let context, master, beat=0, nextBeat, interval
const melody = [76,79,81,0,79,74,0,0,72,74,76,0,67,0,0,0,
  69,72,74,0,76,72,0,0,67,69,72,0,0,0,0,0,
  79,76,0,74,72,0,74,76,81,0,79,0,76,0,0,0,
  74,72,0,67,69,0,64,0,67,0,72,0,0,0,0,0]
function pluck(pitch,when,duration,volume){
  const osc=context.createOscillator(),gain=context.createGain()
  osc.type='triangle'
  osc.frequency.value=440*Math.pow(2,(pitch-69)/12)
  gain.gain.setValueAtTime(0,when)
  gain.gain.linearRampToValueAtTime(volume,when+.023)
  gain.gain.exponentialRampToValueAtTime(.0001,when+duration)
  osc.connect(gain).connect(master)
  osc.start(when)
  osc.stop(when+duration+.02)
}
function schedule(){
  nextBeat=Math.max(context.currentTime,nextBeat)
  while(nextBeat<context.currentTime+.25){
    const note=melody[beat]
    if(note) pluck(note,nextBeat,1,.062)
    if(beat%4===0) pluck([48,55,45,52,41,48,43,50][beat/4%8],nextBeat,2,.067)
    nextBeat+=.285
    beat=(beat+1)%melody.length
  }
}
function silence(){
  clearInterval(interval)
  interval=null
  master?.disconnect()
  rainSource?.stop()
  rainSource=null
  document.body.classList.remove('playing')
  sound.setAttribute('aria-pressed','false')
  sound.setAttribute('aria-label','Play music')
}
sound.onclick=async()=>{
  if(interval){silence();return}
  try{
    context ||= new AudioEngine()
    await context.resume()
    if(interval)return
    master=context.createGain()
    master.connect(context.destination)
    nextBeat=context.currentTime+.04
    interval=setInterval(schedule,120)
    schedule()
    document.body.classList.add('playing')
    ambience()
    sound.setAttribute('aria-pressed','true')
    sound.setAttribute('aria-label','Mute music')
  }catch{silence();find('.sr').textContent='Music is unavailable in this browser.'}
}
document.addEventListener('visibilitychange',()=>{
  if(!context||!interval)return
  if(document.hidden) context.suspend()
  else context.resume()
})
window.addEventListener('pagehide',silence)

// Object sounds share the opt-in music switch.
window.addEventListener('chime',({detail})=>{
  if(!interval||context.state!=='running')return
  const notes=[[72,79,84],[76,81],[79,76,81],[72,76,79],[64,72],[81,79,84]][detail]
  notes?.forEach((pitch,i)=>pluck(pitch,context.currentTime+i*.065,.35,.065))
})

// Prime audio on a direct gesture before the walk to the radio.
function primeRadio(){
  if(!AudioEngine||!world.inside||interval)return
  context ||= new AudioEngine()
  context.resume().catch(()=>{})
}
find('[data-place=radio]').addEventListener('click',primeRadio)
document.addEventListener('keydown',e=>{
  if(!dialog.open && world.inside && ['e','E','Enter'].includes(e.key))primeRadio()
})
let rainSource=null, rainLevel
function ambience(){
  if(!interval)return
  if(!rainSource){
    const buffer=context.createBuffer(1,context.sampleRate*4,context.sampleRate)
    const samples=buffer.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*(.85+.14*Math.cos(i*2*Math.PI/samples.length))
    rainSource=context.createBufferSource()
    rainSource.buffer=buffer
    rainSource.loop=true
    const filter=context.createBiquadFilter()
    filter.type='lowpass'
    filter.frequency.value=3000
    rainLevel=context.createGain()
    rainLevel.gain.value=0
    rainSource.connect(filter).connect(rainLevel).connect(master)
    rainSource.start()
  }
  rainLevel.gain.setTargetAtTime(world.wet?(world.inside?.041:.088):0,context.currentTime,.34)
}
window.addEventListener('ambience',ambience)

function startPuzzle(){
  const board=find('.circuit'), queue=find('.queue')
  const walls=[2,6,8,16,18,19,23]
  const symbols=['←','↑','↓','→'], shifts=[-1,-5,5,1], moves=[]
  const keys=[...article.querySelectorAll('[data-step]')]
  let at=20, busy=false, solved=false
  const paint=()=>{
    board.replaceChildren()
    let alt='Five by five grid. '
    for(let i=0;i<25;i++){
      const cell=document.createElement('span')
      const type=i===at?'packet':i===4?'flag':walls.includes(i)?'brick':''
      cell.className=type
      if(type)alt+=type+' at row '+(Math.floor(i/5)+1)+', column '+(i%5+1)+'. '
      cell.textContent=i===at?'●':i===4?'⚑':''
      board.append(cell)
    }
    board.setAttribute('aria-label',alt)
  }
  function refresh(text){
    queue.textContent=text||moves.map(d=>symbols[d]).join(' ')||'Choose a direction'
    keys.forEach(b=>b.disabled=busy||solved||moves.length===8)
    find('[data-run]').disabled=busy||solved||!moves.length
    find('[data-undo]').disabled=busy||solved||!moves.length
    find('[data-reset]').disabled=busy
    paint()
  }
  dialog.onkeydown=e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return
    const d=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].indexOf(e.key)
    if(d<0)return
    e.preventDefault()
    if(!e.repeat)keys[d].click()
  }
  keys.forEach((button,d)=>button.onclick=()=>{at=20;moves.push(d);refresh()})
  find('[data-undo]').onclick=()=>{moves.pop();at=20;refresh()}
  find('[data-reset]').onclick=()=>{moves.length=0;at=20;solved=false;refresh()}
  find('[data-run]').onclick=async()=>{
    at=20;busy=true;refresh()
    for(const d of moves){
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)await new Promise(r=>setTimeout(r,190))
      if(!board.isConnected||!dialog.open)return
      const next=at+shifts[d]
      if(next<0||next>24||walls.includes(next)||(d===0&&at%5===0)||(d===3&&at%5===4)){
        busy=false;refresh('Blocked. Undo a move or reset.');return
      }
      at=next
      paint()
    }
    busy=false;solved=at===4
    if(solved)window.dispatchEvent(new CustomEvent('chime',{detail:2}))
    refresh(solved?'Delivered in eight moves!':'Try adding another move.')
  }
  refresh()
}
