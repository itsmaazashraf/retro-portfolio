const world = (() => {
  const $ = s=>document.querySelector(s)
  const root = document.body, room=$('.interior'), clockButton=$('#now')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const clamp=(x,l,h)=>Math.max(l,Math.min(x,h))
  const tau=2*Math.PI
  let message, forecast, wet=false, mode=null, weather=null, inside=false, width, view, height, camera=0
  const local=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Karachi',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
  const phases=['Sunrise','Day','Sunset','Night']
  let phase=3
  function notice(text){
    const panel=$('.notice')
    clearTimeout(message)
    panel.textContent=text
    message=setTimeout(()=>panel.textContent='',2400)
  }
  // Approximate solar elevation at Lahore, in degrees, from the UTC instant.
  function solar(date){
    const day=(+date-Date.UTC(date.getUTCFullYear(),0,0))/86400000
    const gamma=tau/365*(day-1.5)
    const latitude=31.52*Math.PI/180
    const declination=.006918-.399912*Math.cos(gamma)+.070257*Math.sin(gamma)
      -.006758*Math.cos(2*gamma)+.000907*Math.sin(2*gamma)
      -.002697*Math.cos(3*gamma)+.00148*Math.sin(3*gamma)
    const correction=229.18*(.000075+.001868*Math.cos(gamma)-.032077*Math.sin(gamma)
      -.014615*Math.cos(2*gamma)-.040849*Math.sin(2*gamma))
    const minutes=(date.getUTCHours()*60+date.getUTCMinutes()+74.36*4+correction)%1440
    const angle=tau*(minutes/1440-.5)
    const elevation=Math.asin(Math.sin(latitude)*Math.sin(declination)+
      Math.cos(latitude)*Math.cos(declination)*Math.cos(angle))*180/Math.PI
    return {elevation,morning:angle<0}
  }
  function updateTime(date=new Date()){
    const {elevation,morning}=solar(date)
    phase=mode??(elevation < -5?3:elevation>9?1:morning?0:2)
    const daylight=mode===null?clamp((elevation-3)/11,0,1):phase===1?1:0
    const dusk=mode===null?clamp((1-elevation)/9,0,1):phase===3?1:0
    root.style.setProperty('--light-level',daylight)
    root.style.setProperty('--dusk',dusk)
    root.style.setProperty('--inside-day',mode===null?clamp((elevation+4)/13,0,1):[.68,1,.23,0][phase])
    root.classList.toggle('night',dusk>.51)
    root.dataset.phase=phases[phase]
    clockButton.textContent=local.format(date)
    clockButton.title='Lahore · '+phases[phase]+' · Restore automatic time and weather'
    clockButton.setAttribute('aria-label',clockButton.textContent+' · '+clockButton.title)
    clockButton.classList.toggle('override',mode!==null||weather!==null)
    $('#time').title=$('#time').ariaLabel='Switch to '+phases[(phase+1)%4].toLowerCase()
  }
  function changeTime(next){
    mode=next
    updateTime()
    notice(phases[phase]+' · Tap the clock for Lahore time')
  }
  function updateWeather(){
    wet=weather??forecast??false
    root.classList.toggle('rain',wet)
    $('#weather').title=$('#weather').ariaLabel=wet?'Clear the sky':'Make it rain'
    $('#weather').setAttribute('aria-pressed',String(wet))
    clockButton.classList.toggle('override',mode!==null||weather!==null)
    window.dispatchEvent(new Event('ambience'))
  }
  function front(){
    // Short local showers, with longer clear spells. No weather service or geolocation.
    forecast=!forecast
    updateWeather()
    setTimeout(front,(forecast?22+Math.random()*20:95+Math.random()*160)*1000)
  }
  $('#weather').onclick=()=>{
    weather=!wet;updateWeather()
    notice(wet?'Monsoon rain':'Clear skies')
  }
  $('#time').onclick=()=>changeTime((phase+1)%4)
  clockButton.onclick=()=>{
    mode=weather=null;updateTime();updateWeather();notice('Lahore · '+phases[phase]+' · Automatic weather')
  }
  updateTime();updateWeather()
  setInterval(()=>updateTime(),20000)
  setTimeout(front,75000+Math.random()*70000)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateTime()})

  function roomChange(toRoom){
    if(toRoom===inside)return
    inside=toRoom
    root.classList.toggle('inside',inside)
    room.hidden=!inside
    $('.roof').hidden=inside
    $('.lights').hidden=inside
    $('.kite').hidden=inside
    $('.menu').hidden=inside
    $('.landscape').hidden=inside
    $('.notice').textContent=''
    window.dispatchEvent(new Event('roomchange'))
    window.dispatchEvent(new Event('ambience'))
    if(!reduced.matches) $('main').animate([{opacity:.12},{opacity:1}],{duration:340,easing:'ease-out'})
    $('.sr').textContent=inside?'Inside Maaz’s room. Walk right to explore.':'Back on the rooftop.'
  }
  function measure(w,h) {
    view=w;height=h
    width=inside?Math.max(w,Math.round(h*1.55)):w
    room.style.width=width+'px'
    camera=0
    room.style.left='0px'
    return width
  }
  function pan(x){
    const next=inside?clamp(Math.round(x-view*.5),0,width-view):0
    if(next!==camera){
      camera=next
      room.style.left=-camera+'px'
    }
    $('#west').hidden=!inside||camera===0
    $('#east').hidden=!inside||camera>=width-view
  }
  function interact(id){
    if(id==='bed'){
      room.classList.remove('rest')
      void room.offsetWidth
      room.classList.add('rest')
      changeTime((phase+1)%4)
      return
    }
    if(id==='radio'){
      $('#sound').click()
      return
    }
    location.hash=id
  }
  function draw(ctx,t){
    const w=view,h=height
    ctx.save()
    if(inside){
      ctx.beginPath()
      ctx.rect(width*.367-camera,h*.126,width*.262,h*.32)
      ctx.clip()
    }
    if(!inside){
      // Distant clusters of stepped pixel clouds drift independently.
      const step=Math.floor(t*w*.004)
      const u=Math.max(1.4,h/310)
      const color=root.classList.contains('night')?'#585593':'#fffaea'
      ctx.fillStyle=wet?'#576182':color
      ctx.globalAlpha=wet?.39:root.classList.contains('night')?.16:.37
      for(let j=0;j<4;j++){
        const left=(w*(.51+j*.353)+step*(1+j*.4))%(w+92*u)-85*u
        const base=h*[.398,.16,.367,.315][j]
        for(let i=0;i<46;i++){
          const len=Math.floor(Math.max(0,4*Math.sin(i/10)+3*Math.sin(i/3.6)+2*Math.cos(i/2)+1))
          if(len>0)ctx.fillRect(left+i*u*1.5,base-u*len,u*1.6,u*len)
        }
        ctx.fillRect(left-7*u,base,57*u,1.3*u)
        ctx.fillRect(left+21*u,base+3*u,39*u,u)
      }
    }
    if(wet){
      ctx.fillStyle='rgba(38,46,88,.18)'
      ctx.fillRect(0,0,w,h)
      const span=w+160
      ctx.lineWidth=Math.max(1.15,h/600)
      for(let i=0;i<Math.max(130,w*.23);i++){
        const speed= .63+(i*47%23)/28
        const y=((i*.61803399+t*speed)%1)*h
        const x=(i*99.721+span*3-y*.16)%span
        const len=6+speed*6
        ctx.beginPath()
        ctx.moveTo(x,y);ctx.lineTo(x-len*.16,y+len)
        ctx.strokeStyle='rgba(214,235,255,'+(.16+speed*.25)+')'
        ctx.stroke()
      }
    }
    ctx.restore()
  }
  return {draw,measure,pan,interact,roomChange,notice,solar,updateTime,
    get wet(){return wet},get inside(){return inside},get camera(){return camera},get width(){return width}}
})()
