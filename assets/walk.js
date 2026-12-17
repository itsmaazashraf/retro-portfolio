// The canvas and the HTML objects share a single coordinate system in CSS pixels.
function rooftopWalk(scene, reduce) {
  const dialog = document.querySelector('dialog')
  const actor = scene.querySelector('.player')
  const allStops = Array.from(scene.querySelectorAll('.stop'), link => ({link, x:0, gap:0}))
  const secrets=Array.from(scene.querySelectorAll('.secret'),link=>({link}))
  let stops=[], wasInside=false
  const held = new Set()
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v))
  let minX, maxX, width, height, unit, nearby, trip, jumpTime=0, compact
  let selected=null, explored=false, facing=-1, turnFor=0, phase=0, walking=false, dx=0
  const status = scene.querySelector('.sr')
  const state={x:0,y:0,feet:0,dir:-1,swing:0,bob:0,walking:false,jumping:false}
  const announce = text => { status.textContent=text }

  function measure(w,h,u){
    const old=width
    const entered=world.inside!==wasInside
    wasInside=world.inside
    stops=allStops.filter(item=>item.link.getClientRects().length)
    if(entered){
      reset()
      nearby?.link.classList.remove('near')
      nearby=selected=null
      jumpTime=0
      turnFor=1
      facing=world.inside?1:-1
    }
    width=w; height=h; unit=u
    compact=(w<=860 || w<=h) && w/h<1.45
    minX=world.inside?10*u:compact ? 10*u : Math.max(11*u,.191*w)
    maxX=w-11*u
    state.feet=h*(world.inside?.90:.889)
    const start=world.inside ? .115 : entered ? (compact ? .83 : .883) : (compact ? .402 : .534)
    state.x=clamp(old&&!entered&&(explored||world.inside)?state.x*w/old:w*start,minX,maxX)
    actor.style.width=20*u+'px'
    actor.style.height=47*u+'px'
    for(const item of stops) {
      const rect=(item.link.querySelector('.object')||item.link).getBoundingClientRect()
      item.x=rect.left+rect.width/2
      item.gap=world.inside ? u*10 : rect.width*.48+11*u
    }
    for(const [i,item] of stops.entries()){
      const right=stops[i+1], left=stops[i-1]
      item.before=left?Math.min(item.gap,(item.x-left.x)/2):item.gap
      item.after=right?Math.min(item.gap,(right.x-item.x)/2):item.gap
    }
    if(world.inside)for(const item of secrets){
      const rect=item.link.getBoundingClientRect()
      item.x=rect.left+rect.width/2
      item.before=item.after=unit*7
    }
    if(trip?.item) moveTo(trip.item)
    else if(trip) cancel()
  }

  function cancel(){
    trip?.item?.link.classList.remove('target')
    trip=null
    dx=0
  }

  function destination(item){
    // Approach from the current side when there is room on the ledge.
    const direction=state.x<=item.x?-1:1
    const target=item.x+(direction<0?-item.before:item.after)
    if(target<minX||target>maxX) return clamp(item.x+(direction<0?item.after:-item.before),minX,maxX)
    return target
  }

  function moveTo(item){
    cancel()
    held.clear()
    selected=stops.includes(item)?item:null
    const x=destination(item)
    item.link.classList.add('target')
    trip={item,x,speed:Math.max(92*unit,Math.abs(x-state.x)/1.18),delay:0}
    if(reduce.matches){
      state.x=x
      arrive()
    }
  }

  function arrive(){
    const item=trip.item
    cancel()
    if(!item)return
    turnFor=1.6
    facing=Math.sign(item.x-state.x)||1
    item.link.focus({preventScroll:true})
    window.dispatchEvent(new CustomEvent('chime',{detail:stops.includes(item)?stops.indexOf(item):5}))
    world.interact(item.link.dataset.place||item.link.hash.slice(1))
  }

  function jump(){
    if(jumpTime||reduce.matches)return
    jumpTime=.5
    window.dispatchEvent(new CustomEvent('chime',{detail:4}))
  }

  for(const item of [...allStops,...secrets]){
    item.link.addEventListener('focus',()=>{
      if(!world.inside||dialog.open||!item.link.matches(':focus-visible'))return
      if(Math.abs(item.x-state.x)>scene.clientWidth*.41)point(item.x)
    })
    item.link.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button!==0)return
      e.preventDefault()
      moveTo(item)
    })
  }
  actor.onclick=jump

  // Walking closer to a different object, reopening a link and changing direction
  // must never leave a scheduled dialog behind.
  const reset=()=>{cancel();held.clear()}
  window.addEventListener('blur',reset)
  window.addEventListener('hashchange',reset)
  document.addEventListener('visibilitychange',()=>{if(document.hidden) reset()})
  document.addEventListener('keydown',e=>{
    if(dialog.open||e.metaKey||e.ctrlKey||e.altKey)return
    const key=e.key.toLowerCase()
    if(key==='escape'){if(!trip&&world.inside)world.interact('roof');reset();return}
    if(key==='tab'){reset();return}
    if(['arrowleft','arrowright','a','d'].includes(key)){
      if(e.defaultPrevented)return
      e.preventDefault()
      if(held.has(key))return
      cancel()
      if(document.activeElement!==document.body)document.activeElement.blur()
      held.add(key)
      // A short press should take a visible step even between frames.
      dx=key==='a'||key==='arrowleft'?-1:1
      return
    }
    if(e.defaultPrevented||e.repeat)return
    const playerFocus=document.activeElement===actor || document.activeElement===document.body
    if(key==='e'||(key==='enter'&&playerFocus)){
      e.preventDefault()
      const next=[...stops,...secrets].find(stop=>stop.link===document.activeElement)||nearby||closest()
      moveTo(next)
    }else if((key===' '&&playerFocus)||key==='w'||(key==='arrowup'&&playerFocus)){
      e.preventDefault()
      jump()
    }
  })
  document.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()))

  let finger=null
  const point = x => {
    const target=clamp(x,minX,maxX)
    trip={x:target,speed:Math.max(85*unit,Math.abs(target-state.x)/1.25)}
    if(reduce.matches){state.x=target;cancel()}
  }
  scene.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||e.target.closest('a,button'))return
    const onActor=Math.abs(e.clientX+world.camera-state.x)<11*unit && e.clientY>=state.y-48*unit && e.clientY<=state.y+4
    if(!onActor && e.clientY<height*.70)return
    reset()
    scene.setPointerCapture(e.pointerId)
    finger={id:e.pointerId,x:e.clientX,onActor}
    if(!onActor)point(e.clientX+world.camera)
  })
  scene.addEventListener('pointermove',e=>{
    if(e.pointerId!==finger?.id)return
    if(Math.abs(e.clientX-finger.x)>5)finger.onActor=false
    if(!finger.onActor)point(e.clientX+world.camera)
  })
  scene.addEventListener('lostpointercapture',e=>{if(finger?.id===e.pointerId)finger=null})
  scene.addEventListener('pointerup',e=>{
    if(e.pointerId!==finger?.id)return
    if(finger.onActor)jump()
    finger=null
  })
  for(const [id,dir] of [['west',-1],['east',1]]){
    document.getElementById(id).onclick=()=>{
      reset()
      point(state.x+dir*scene.clientWidth*.73)
    }
  }
  function closest(){
    const distance=item=>Math.abs(state.x-item.x)
    const nearest=stops.reduce((a,b)=>distance(a)<distance(b)?a:b)
    // Adjacent objects can share a standing position on small screens.
    return selected && distance(selected)<=distance(nearest)+1 ? selected : nearest
  }
  function step(dt){
    const prev=state.x
    const keyDir=Number(held.has('arrowright')||held.has('d'))-Number(held.has('arrowleft')||held.has('a'))
    if(keyDir||dx){
      state.x=clamp(prev+(keyDir||dx)*Math.max(width*.26,unit*74)*Math.max(dt,dx?.032:0),minX,maxX)
      dx=0
    }else if(trip){
      const delta=trip.x-prev
      const amount=trip.speed*dt
      state.x+=clamp(delta,-amount,amount)
      if(Math.abs(delta)<=amount){
        if(trip.item) {
          facing=Math.sign(trip.item.x-state.x)||1
          turnFor=.5
          trip.delay+=dt
        }
        if(!trip.item||trip.delay>=.135)arrive()
      }
    }
    if(keyDir && ((world.inside && keyDir<0 && state.x<=minX)||(!world.inside && keyDir>0 && state.x>=maxX))){
      reset()
      world.interact(world.inside?'roof':'room')
    }
    const diff=state.x-prev
    walking=Math.abs(diff)>.01
    if(walking)explored=true
    if(walking){
      phase+=Math.min(.64,Math.abs(diff)/unit*.145)
      facing=Math.sign(diff)
      turnFor=.55
    }else if(!held.size) phase=0
    turnFor-=dt
    for(const stop of stops){
      const underLabel=Math.abs(stop.x-state.x)<stop.gap+unit*2
      stop.link.classList.toggle('beside',underLabel)
    }
    const next=closest()
    const inReach=Math.abs(next.x-state.x)<=next.gap+unit*6.5 ? next : null
    if(inReach!==nearby){
      nearby?.link.classList.remove('near')
      nearby=inReach
      nearby?.link.classList.add('near')
      if(nearby&&!trip)announce(nearby.link.textContent.trim()+' nearby. Press E to open.')
    }
    jumpTime=Math.max(0,jumpTime-dt)
    const lift=jumpTime?Math.sin(Math.PI*jumpTime/.5)*unit*22:0
    state.walking=walking&&!reduce.matches
    state.dir=turnFor>0?facing:0
    state.jumping=lift>0
    state.swing=state.walking?Math.sin(phase):0
    state.bob=Math.abs(state.swing)*unit*1.45
    state.y=state.feet-lift
    if(scene.dataset.walking!==String(state.walking))scene.dataset.walking=String(state.walking)
    world.pan(state.x)
    actor.style.left=(state.x-world.camera)+'px'
    actor.style.top=state.y+'px'
    return state
  }
  return {measure,step,get holding(){return !!finger}}
}
