"use strict";
const $=id=>document.getElementById(id);
const modal=$("modal"),keys=new Set(),stick={x:0,y:0};
let game=null,captain=0,sound=true,audio,mode="",pointer=null,kicker=null;
$("version").textContent="v"+document.querySelector('meta[name="version"]').content;
function tone(freq,len,offset=0,level=.045,type="square"){
  if(!sound||!audio)return;
  const src=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime+offset;
  src.type=type;src.frequency.value=freq;src.connect(g);g.connect(audio.destination);
  g.gain.setValueAtTime(level,at);g.gain.exponentialRampToValueAtTime(.0001,at+len);
  src.start(at);src.stop(at+len);
}
function signal(event){
  const notes={goal:[523,659,784,1046,784,1046,1318],whistle:[1568,1760],end:[1760,1760,1318],save:[245,330],pass:[155],shoot:[95,170],tackle:[82]}[event];
  notes.forEach((f,i)=>tone(f,event==="goal"?.45:.21,i*.09,f>1400?.024:.055,f<180?"triangle":"square"));
}
function wake(){
  if(!window.AudioContext||!sound)return;
  if(!audio)audio=new AudioContext();
  if(audio.state==="suspended")audio.resume();
}
function icon(id,name,label){
  $(id).querySelector("use").setAttribute("href","#"+name);
  $(id).setAttribute("aria-label",label);$(id).title=label;
}
document.addEventListener("click",e=>{
  if(e.target.closest("button")&&e.target.closest("button").id!=="kick"){
    wake();tone(650,.1);
  }
},true);
$("sound").onclick=()=>{
  sound=!sound;
  if(sound){wake();tone(750,.14)}
  icon("sound",sound?"on":"off",sound?"Mute sound":"Turn sound on");
};
if(!document.fullscreenEnabled)$("full").hidden=true;
$("full").onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
};
document.onfullscreenchange=()=>icon("full",document.fullscreenElement?"shrink":"expand",document.fullscreenElement?"Exit full screen":"Full screen");
function input(){
  const axis=(a,b)=>Number(keys.has(a)||keys.has(b));
  return {x:stick.x||axis("ArrowRight","KeyD")-axis("ArrowLeft","KeyA"),y:stick.y||axis("ArrowDown","KeyS")-axis("ArrowUp","KeyW")};
}
function clearInput(){
  keys.clear();pointer=kicker=null;
  stick.x=stick.y=0;
  $("stick").firstElementChild.style.transform="";
  if(game)game.charge=0;
}
function closePanel(){
  modal.close();mode="";clearInput();document.activeElement?.blur();lastTime=performance.now();
}
function panel(kind,title,html){
  mode=kind;clearInput();
  $("title").textContent=title;
  $("exit").hidden=kind==="finish";
  $("panel").innerHTML=html;
  modal.showModal();
}
$("exit").onclick=closePanel;
modal.oncancel=e=>{e.preventDefault();if(mode!=="finish")closePanel()};
$("help").onclick=()=>{
  panel("help","Controls",`
    <p>You're in blue. Attack the right goal!</p>
    <div class="keys">Move<span>Arrows / WASD</span></div>
    <div class="keys">Pass<span>Tap Space</span></div>
    <div class="keys">Shoot<span>Hold Space</span></div>
    <div class="keys">Chase the ball<span>Space in defense</span></div>
    <div class="keys">Pause<span>Esc / P</span></div>
    <p>Steer toward a teammate to pass. Aim high or low with ↑ or ↓. Switching and tackles are automatic.</p>
    <p>On touchscreens, use the stick and Kick button.</p>
    <button class="gold" id="done">Got it</button>`);
  $("done").onclick=closePanel;
};
$("squad").onclick=()=>{
  panel("team","My Team",`
    <p>Choose who takes kickoff.</p>
    ${roster.map((p,i)=>`<button class="player" aria-pressed="${i===captain}"><img src="${faces[p.head].src}" alt="">${p.name} #${p.no}<em>${i===captain?"KICKOFF":""}</em></button>`).join("")}
    <button class="gold" id="done">Done</button>`);
  const buttons=[...document.querySelectorAll(".player")];
  buttons.forEach((el,i)=>el.onclick=()=>{
    captain=i;
    buttons.forEach((button,j)=>{
      button.setAttribute("aria-pressed",i===j);
      button.querySelector("em").textContent=i===j?"KICKOFF":"";
    });
  });
  $("done").onclick=closePanel;
};
function start(){
  wake();closePanel();
  game=new Match(captain,signal);
  $("home").hidden=true;
  $("match").hidden=$("pause").hidden=false;
  update(0);
}
$("start").onclick=start;
function pause(){
  if(!game||modal.open)return;
  const done=game.state==="over";
  const [a,b]=game.score;
  panel(done?"finish":"pause",done?a>b?"You win!":a===b?"Draw":"Reds win":"Paused",`
    <p>${done?"Full time":"Half "+game.half+" of 2"} · Blues ${a} – ${b} Reds</p>
    ${done?"":'<button class="gold" id="resume">Resume</button>'}
    <button id="again" class="${done?"gold":""}">${done?"Play again":"Restart match"}</button>
    <button id="back">Main menu</button>`);
  if(!done)$("resume").onclick=closePanel;
  $("again").onclick=start;
  $("back").onclick=()=>{
    closePanel();game=null;$("home").hidden=false;
    $("match").hidden=$("pause").hidden=true;
  };
}
$("pause").onclick=pause;
window.addEventListener("blur",()=>{if(game)pause()});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&game)pause()});
window.addEventListener("keydown",e=>{
  if(modal.open){
    if(e.code==="KeyP"&&mode==="pause")closePanel();
    return;
  }
  if(!game){
    if((e.code==="Enter"||e.code==="Space")&&!e.repeat&&document.activeElement===document.body){e.preventDefault();start()}
    return;
  }
  if(["Escape","KeyP"].includes(e.code)){
    e.preventDefault();if(!e.repeat)pause();return;
  }
  if(!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyW","KeyA","KeyS","KeyD","Space"].includes(e.code))return;
  e.preventDefault();if(e.repeat)return;
  keys.add(e.code);if(e.code==="Space")game.press();
});
window.addEventListener("keyup",e=>{
  if(game&&!modal.open&&keys.has(e.code)&&e.code==="Space")game.release(input());
  keys.delete(e.code);
});
function steer(e){
  if(pointer!==e.pointerId)return;
  const rect=$("stick").getBoundingClientRect();
  const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2,d=Math.hypot(x,y);
  const r=Math.min(1,rect.width*.35/(d||1));
  $("stick").firstElementChild.style.transform=`translate(${x*r}px,${y*r}px)`;
  stick.x=Math.abs(x)>Math.max(4,d*.22)?x/d:0;
  stick.y=Math.abs(y)>Math.max(4,d*.22)?y/d:0;
}
$("stick").onpointerdown=e=>{
  pointer=e.pointerId;$("stick").setPointerCapture(pointer);steer(e);
};
$("stick").onpointermove=steer;
$("stick").onlostpointercapture=e=>{
  if(pointer!==e.pointerId)return;
  pointer=null;stick.x=stick.y=0;$("stick").firstElementChild.style.transform="";
};
$("kick").onpointerdown=e=>{
  kicker=e.pointerId;$("kick").setPointerCapture(kicker);game.press();
};
$("kick").onlostpointercapture=e=>{
  if(kicker===e.pointerId){game.release(input());kicker=null}
};
let lastTime=performance.now(),elapsed=0;
function setText(id,val){if($(id).textContent!==val)$(id).textContent=val}
function update(dt){
  elapsed+=dt;
  const m=game,control=input();
  // Small steps prevent a fast shot passing through a keeper on slower screens.
  for(let left=dt;left>0;left-=1/120)m.tick(Math.min(left,1/120),control);
  render(m,dt,elapsed);
  setText("homeScore","BLU  "+m.score[0]);
  setText("awayScore",m.score[1]+"  RED");
  const s=Math.ceil(m.time);
  setText("time",m.half+"H "+Math.floor(s/60)+":"+String(s%60).padStart(2,"0"));
  const touch=getComputedStyle($("touch")).display!=="none";
  setText("banner",{
    ready:touch?"Move to start   •   Attack →":"Move to start   •   Tap Space to pass   •   Hold to shoot   →",
    restart:"Reds kick off",break:"Half time",goal:m.scored?"Reds score!":"GOAL!  +1",over:"Full time"
  }[m.state]||"");
  if(m.state==="over")pause();
}
function frame(now){
  if(game&&!modal.open)update(clamp((now-lastTime)/1000,0,.1));
  lastTime=now;requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
