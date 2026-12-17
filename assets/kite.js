// All interactive artwork is drawn on an independent, low-resolution canvas.
(() => {
const scene = document.querySelector('main')
const canvas = scene.querySelector('canvas')
const ctx = canvas.getContext('2d')
const kite = scene.querySelector('.kite')
const cat = scene.querySelector('.cat')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const walk = rooftopWalk(scene,reduce)
const clamp = (x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const {sin,cos,PI} = Math
let W,H,pixel,unit,wing,anchor,kitty,portrait,night
let goal,position,drag=null,style=0,pet=-5,clock=0,last=0,frame
let following=false
const tail=[]
const palette=[
  ['#a01d3d','#fc393c','#ffc33b','#fff5af'],
  ['#163565','#0c9b94','#fff299','#fff8ce'],
  ['#482769','#7d4dce','#ea6099','#ffdf61'],
  ['#9b3f1d','#ff9d20','#27204a','#fff2cc']
]
const dark='#231937'
function box(x,y,w,h,color){
  ctx.fillStyle=color
  ctx.fillRect(Math.round(x),Math.round(y),w,h)
}
function path(points,fill,stroke,width=1){
  ctx.beginPath()
  for(let i=0;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1])
  if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
}
function place(button,x,y,size){
  button.style.left=x+'px'
  button.style.top=y+'px'
  button.style.width=button.style.height=size+'px'
}
function resize(){
  W=scene.clientWidth
  H=scene.clientHeight
  portrait=W<=H
  pixel=clamp(H/505,1,2.5)
  canvas.width=Math.round(W/pixel)
  canvas.height=Math.round(H/pixel)
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
  unit=clamp(Math.min(H/273,W/183),1.33,4.8)
  wing=clamp(Math.min(H*.055,W*.082),20,65)
  const worldWidth=world.measure(W,H)
  if(world.inside)unit=H/134
  walk.measure(worldWidth,H,unit)
  anchor=walk.step(0)
  const ground=portrait || (W<=860&&W/H<1.45) || following
  kitty={x:W*(ground?(following?.355:.175):.614),y:ground?H*.982:anchor.feet}
  if(world.inside)kitty={x:anchor.x+18*unit,y:H*.959}
  place(cat,kitty.x-world.camera,kitty.y-unit*6,unit*19)
  if(goal && document.body.classList.contains("played")){
    goal.x=position.x=goal.rx*W
    goal.y=position.y=goal.ry*H
  }else{
    goal={rx:portrait?.765:.674,ry:portrait?.32:.20}
    position={x:goal.rx*W,y:goal.ry*H,vx:0,vy:0}
    goal.x=position.x
    goal.y=position.y
  }
  tail.length=0
  draw(0)
}

// Original 8-bit sprites. The arm rotates to follow the bridle.
function flyer(t) {
  const shadow=night?'#676598':'#9883a2', light=night?'#c7d1f3':'#fff0be'
  const cloth=night?'#929fcd':'#efc9a6',skin=night?'#d48a69':'#fbbe80'
  const hair=night?'#45456c':'#63304a'
  const angle=Math.atan2(position.y-(anchor.y-28*unit),anchor.x-position.x)
  const left=anchor.dir?anchor.dir<0:world.inside?false:position.x<=anchor.x
  const behind=left!==(position.x<=anchor.x)
  const a=clamp(behind?(left?-PI-angle:angle):(left?angle:-PI-angle),-1.07,-.12)+anchor.swing*.08
  const dx=-6-9*cos(a),dy=-27+9*sin(a)
  ctx.save()
  ctx.translate(anchor.x,anchor.y-anchor.bob)
  ctx.scale(left?unit:-unit,unit)
  ctx.lineJoin='round'
  box(-12,(anchor.feet-anchor.y+anchor.bob)/unit-.6,26,1.45,'#241637ab')
  if(anchor.walking||anchor.jumping) {
    // Alternate planted and swinging feet. Each knee bends on the return step.
    for(const side of [-1,1]){
      const stride=anchor.jumping?.68*side:anchor.swing*side
      const heel=(anchor.jumping?3.8:Math.max(0,-Math.cos(2*Math.asin(Math.abs(stride))))*2)
      const foot=stride*10+side*1.5
      const ground=anchor.bob/unit-heel
      const knee=-2+stride*4.8
      path([side*2,-13,knee,-7-heel*.7,foot,ground-2],null,dark,6.4)
      path([side*2,-13,knee,-7-heel*.7,foot,ground-2],null,side<0?shadow:'#543759',3.5)
      box(foot-5,ground-2.5,8,3,dark)
      box(foot-4,ground-2,5,1,'#bb674c')
    }
  }else{
  // shoes and loose trousers
  path([-6,-16,7,-16,8,-7,7,-5,8,-1,3,-1,1,-9,-2,-3,-4,-1,-9,-1,-7,-6,-8,-7],dark,dark)
  path([-6,-14,0,-14,-4,-4,-7,-4,-6,-6,-7,-8],shadow)
  path([2,-13,6,-14,7,-7,5,-5,4,-3],hair)
  box(-11,-2,8,2,dark);box(2,-2,7,2,dark)
  box(-10,-2,5,1,'#ae5a45');box(3,-2,4,1,'#ad5946')
  }
  // kurta
  path([-4,-33,3,-33,7,-30,8,-23,7,-19,9,-12,6,-12,6,-10,-5,-10,-8,-12,-9,-12,-6,-21,-7,-29],cloth,dark,1.4)
  path([-5,-30,0,-31,-2,-23,-3,-16,-6,-12,-8,-13,-6,-21],light)
  path([5,-29,7,-23,6,-20,8,-13,4,-12,1,-13,4,-21],shadow)
  box(-4,-12,9,1,light)
  ctx.save()
  ctx.translate(1,-29);ctx.rotate(-anchor.swing*.6);ctx.translate(-1,29)
  path([-1,-31,3,-29,5,-21,2,-18,0,-19,-1,-17,-3,-18,-2,-21,1,-23],shadow)
  path([-1,-31,2,-30,4,-23,2,-21,1,-22],cloth)
  box(-4,-21,4,2,skin)
  ctx.restore()
  box(-4,-33,6,3,'#b76250')
  // face and tousled hair
  path([-7,-41,-4,-44,5,-43,6,-36,2,-32,-3,-32,-7,-34,-7,-36,-8,-37],skin,dark)
  box(-5,-38,1.45,2.1,dark)
  box(-6,-34,3,1,'#e47e5c')
  path([-8,-39,-9,-42,-7,-42,-9,-45,-5,-44,-4,-47,-1,-46,2,-47,6,-45,8,-43,7,-41,9,-38,7,-38,7,-35,4,-36,3,-33,0,-34,-1,-38,-4,-40,-4,-42],dark,dark)
  path([-8,-44,-4,-44,-4,-46,0,-45,2,-46,6,-44,0,-44,-2,-42,-5,-42,-7,-40],hair)
  box(-6,-45,3,1,night?'#8588c3':'#f38b52')
  box(-9,-44,3,1,night?'#8588c3':'#f38b52')
  box(-1,-38,2,3,'#d77a53')
  if(world.inside){
    ctx.translate(-5,-28);ctx.rotate(anchor.swing*.75)
    path([-2,-2,2,-1,2,9,-3,9],cloth,dark,1.2)
    box(-2,8,4,3,dark);box(-2,8,3,2,skin)
    ctx.restore()
    return
  }
  // Switch hands as the kite crosses behind a walking sprite.
  if(behind)ctx.scale(-1,1)
  ctx.translate(-6,-27);ctx.rotate(-a)
  path([1,-2,-4,-2,-6,-3,-7,1,-2,3,2,2],cloth,dark,1.15)
  box(-6,-2,5,1.5,light)
  box(-10,-2,4,4,dark);box(-10,-3,3,2,dark)
  box(-9,-2,2,3,skin);box(-8,-1,2,2,skin)
  ctx.restore()
  return {x:anchor.x+dx*unit*(left!==behind?1:-1),y:anchor.y-anchor.bob+dy*unit}
}
function drawCat(t,dt){
  const age=clock-pet
  // After a pat, the cat hops down to the paving and trails the kite flyer.
  const floor=H*(world.inside?.959:.982)
  const onWall=kitty.y<floor-1
  const targetX=clamp(anchor.x-22*unit,world.inside?13*unit:W*(portrait?.07:.22),world.width-14*unit)
  if(onWall && Math.abs(kitty.x-anchor.x)<unit*18 && !reduce.matches)following=true
  const follow=(following||world.inside)&&!reduce.matches
  let running=false
  if(follow && age>.45){
    const gap=targetX-kitty.x
    const pace=Math.max(W*.3,unit*92)*dt
    const hurry=clamp((Math.abs(gap)-5)/unit*.13,0,1)
    kitty.x+=clamp(gap,-pace*hurry,pace*hurry)
    kitty.y=Math.min(floor,kitty.y+dt*H*.32)
    running=Math.abs(gap)>unit*5
  }
  if(world.inside&&reduce.matches)kitty.x=targetX
  place(cat,kitty.x-world.camera,kitty.y-unit*6,unit*19)

  const lift=age<.43&&!reduce.matches?sin(age/.43*PI)*5:running?Math.abs(sin(t*12))*2:0
  ctx.save()
  ctx.translate(kitty.x,kitty.y-unit*lift)
  ctx.scale(follow&&targetX<kitty.x-4?-unit:unit,unit)
  const fur=night?'#bf6c4d':'#eb7a32', light=night?'#f79852':'#ffbb52'
  const wag=sin(t*2.8)*1.6
  path([-2,-2,-8,-1,-11,-3,-12,-6,-10+wag,-9],null,dark,3)
  path([-2,-2,-8,-1,-11,-3,-12,-6,-10+wag,-9],null,fur,1.55)
  path([-5,0,-5,-5,-3,-9,-4,-12,-4,-17,0,-14,3,-14,6,-17,6,-12,5,-9,4,-8,5,-1,6,0],fur,dark,1.3)
  box(-3,-13,8,4,light);box(-2,-12,1,1,dark);box(3,-12,1,1,dark)
  box(0,-10,2,1,dark)
  box(-1,-8,4,5,'#ffe0a3')
  box(-4,-7,2,1,'#9f4936');box(-4,-5,3,1,'#9f4936')
  box(-2,-1,2,1,light);box(2,-1,2,1,light)
  if(running){
    const stride=sin(t*16)*2.7
    box(-4-stride,-1,3,2.5,light)
    box(2+stride,-1,3,2.5,light)
  }
  if(age<1.55){
    const y=-23-(reduce.matches?0:age*8)
    ctx.globalAlpha=clamp((1.55-age)*4,0,1)
    path([-4,y-3,-2,y-5,0,y-4,2,y-5,4,y-3,4,y-1,0,y+3,-4,y-1],'#ff4d60',dark,.8)
  }
  ctx.restore()
}

function sky(t) {
  if(night) {
    for(let i=0;i<29;i++){
      const x=(i*.618%1)*W, y=(.035+(i*.413%1)*.41)*H
      const r=Math.pow((1+sin(t*1.6+i*31))/2,7)*3.3
      ctx.globalAlpha=.4+r*.14
      box(x-r,y,2*r+1.4,1.6,'#fffed1');box(x,y-r,1.7,r*2+1.4,'#fffed1')
    }
    ctx.globalAlpha=1
  }
  const birds=portrait?4:7
  for(let i=0;i<birds;i++){
    const x=((.49+i*.032+t*.016)%1.24-.10)*W
    const y=(.453+sin(i*4.55)*.027+sin(i*8.6+t*.63)*.016)*H
    if(x < (portrait?.42:.27)*W)continue
    const d=Math.hypot(x-position.x,y-position.y)
    const r=clamp(H/170,2,6)*(1+i%3*.19)
    const flap=sin(7*t+i*3)*.56
    ctx.save()
    ctx.translate(x,y-30*Math.max(0,1-d/125))
    ctx.scale(r,r)
    path([-1,flap,-.55,flap*.66-.09,0,.17,.52,flap*.66-.09,1,flap],null,night?'#bdadcc':'#583853',.23)
    ctx.restore()
  }
}

function drawKite(t,dt,hand){
  const x=position.x,y=position.y
  const tilt=-.36+sin(t*1.7)*.09+clamp(position.vx/850,-.45,.62)
  const r=wing
  // Tension increases as the kite moves away from the flyer.
  const dist=Math.hypot(x-hand.x,y-hand.y)
  const slack=clamp(1-dist/H, .08,.77)*H*.29
  ctx.strokeStyle=night?'#fff2bacc':'#392439ce'
  ctx.lineWidth=1.24
  ctx.beginPath();ctx.moveTo(x,y)
  ctx.quadraticCurveTo((x+hand.x)/2+slack*.3,(y+hand.y)/2+slack,hand.x,hand.y)
  ctx.stroke()
  // Verlet chain with a light crosswind and fixed-length segments.
  const end={x:x-sin(tilt)*r*1.08,y:y+cos(tilt)*r*1.08}
  const len=r*.17
  if(!tail.length) for(let i=0;i<19;i++){
    const X=end.x+i*len*.69,Y=end.y+i*len*.61
    tail.push({x:X,y:Y,px:X,py:Y})
  }
  Object.assign(tail[0],end)
  for(let i=1;i<tail.length;i++){
    const p=tail[i], ox=p.x,oy=p.y
    if (reduce.matches) continue
    p.x+=(p.x-p.px)*.84+(310+sin(4*t-i*.55)*680)*dt*dt
    p.y+=(p.y-p.py)*.84+370*dt*dt
    p.px=ox;p.py=oy
  }
  for(let pass=0;pass<7;pass++){
    for(let i=1;i<tail.length;i++){
      const b=tail[i],a=tail[i-1],dx=b.x-a.x,dy=b.y-a.y
      const f=1-len/(Math.hypot(dx,dy)||1)
      const share=i===1?1:.5
      b.x-=dx*f*share;b.y-=dy*f*share
      if(i>1){a.x+=dx*f*.5;a.y+=dy*f*.5}
    }
  }
  const [deep,red,gold,pale]=palette[style]
  path(tail.flatMap(p=>[p.x,p.y]),null,deep,2)
  for(let i=3;i<tail.length;i+=4){
    const p=tail[i],a=tail[i-1]
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.y-a.y,p.x-a.x))
    ctx.scale(r/45,r/45)
    path([-4,-7,0,-2,4,-7,3,7,0,2,-4,7],i%8===3?red:gold,deep,1)
    ctx.restore()
  }
  ctx.save()
  ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(r/40,r/40)
  path([0,-44,39,-1,0,44,-39,-1],red,dark,2)
  path([0,-42,38,-1,0,42],deep)
  path([-34,-5,0,-25,34,-5,38,-1,28,11,0,-8,-28,11,-38,-1],gold)
  path([0,-24,0,-9,-28,10,-37,-1],pale)
  path([0,23,12,29,0,43,-12,29],gold)
  path([0,-43,0,44],null,'#35102b88',1.6)
  ctx.beginPath();ctx.moveTo(-38,-1);ctx.quadraticCurveTo(0,-32,38,-1)
  ctx.strokeStyle='#50122e88';ctx.lineWidth=1.2;ctx.stroke()
  ctx.restore()
  place(kite,goal.x,goal.y,wing*2.3)
}

function draw(dt){
  const t=reduce.matches?0:clock
  night=!world.inside&&document.body.classList.contains('night')
  ctx.clearRect(0,0,W,H)
  const free=drag===null&&!reduce.matches
  for(const axis of ['x','y']){
    const sway=free?(axis==='x'?sin(t*.9)*wing*.32:sin(t*1.48)*wing*.25):0
    const delta=goal[axis]+sway-position[axis]
    if(reduce.matches){position[axis]=goal[axis];continue}
    const key='v'+axis
    position[key]=(position[key]+delta*128*dt)*Math.exp(-17*dt)
    position[axis]+=position[key]*dt
  }
  anchor=walk.step(dt)
  world.draw(ctx,t)
  if(!world.inside&&!world.wet)sky(t)
  ctx.save()
  ctx.translate(-world.camera,0)
  drawCat(t,dt)
  const hand=flyer(t)
  if(!world.inside)drawKite(t,reduce.matches?0:dt,hand)
  ctx.restore()
}
function tick(now){
  const dt=Math.min(.033,(now-last)/1000)
  if(dt>=.015&&!document.querySelector('dialog').open){
    clock+=dt;last=now
    draw(dt)
  }
  frame=requestAnimationFrame(tick)
}
function aim(x,y){
  document.body.classList.add('played')
  goal.x=clamp(x,wing*1.35,W-wing*1.35)
  goal.y=clamp(y,wing*1.36,H*.61)
  goal.rx=goal.x/W;goal.ry=goal.y/H
  if(reduce.matches)tail.length=0
}
function color(){
  style=(style+1)%palette.length
  document.body.classList.add('played')
  document.querySelector('.sr').textContent=['Red','Teal','Purple','Yellow'][style]+' kite'
}
scene.addEventListener('pointerdown',e=>{
  if(world.inside||!e.isPrimary||e.button!==0||walk.holding||e.target.closest('nav,.settings,.cat,.player,.lights'))return
  if(!e.target.closest('.kite')&&e.clientY>=H*.70)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,kite:!!e.target.closest('.kite'),moved:false}
  e.target.setPointerCapture(e.pointerId)
  if(!drag.kite)aim(e.clientX,e.clientY)
})
scene.addEventListener('pointermove',e=>{
  if(e.pointerId!==drag?.id)return
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true
  if(drag.moved) aim(e.clientX,e.clientY)
})
scene.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId)return
  if(drag.kite&&!drag.moved)color()
  if(drag.moved || !drag.kite) {
    const menu=scene.querySelector('.menu').getBoundingClientRect()
    const buttons=scene.querySelector('.settings').getBoundingClientRect()
    if(goal.y>menu.top-wing && goal.y<menu.bottom+wing && goal.x<menu.right+wing){
      const width=menu.right
      aim(Math.max(goal.x,width+wing*1.55),goal.y)
    }
    if(goal.y<buttons.bottom+wing&&goal.x>buttons.left-wing)aim(goal.x,buttons.bottom+wing*1.5)
  }
  drag=null
})
scene.addEventListener('pointercancel',()=>{drag=null})
kite.onclick=e=>{if(!e.detail)color()}
kite.onkeydown=e=>{
  const move={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
  if(!move)return
  e.preventDefault()
  aim(goal.x+move[0]*24,goal.y+move[1]*24)
}
cat.onclick=()=>{
  pet=clock
  following=true
  document.querySelector('.sr').textContent='Purr!'
  window.dispatchEvent(new CustomEvent('chime',{detail:5}))
}
window.addEventListener('resize',resize)
window.addEventListener('roomchange',()=>{drag=null;resize()})
window.addEventListener('pagehide',()=>cancelAnimationFrame(frame))
window.addEventListener('pageshow',event=>{if(event.persisted)tick(performance.now())})
resize()
tick(performance.now())
})()
