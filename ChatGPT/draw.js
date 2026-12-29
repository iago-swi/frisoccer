"use strict";
function sprite(src){
  const im=new Image();
  im.src="assets/"+src+".webp";
  return im;
}
const faces=Array.from({length:8},(_,i)=>sprite("head"+i)),alps=sprite("alps");
const ink="#0a193a",chalk="#f5ffef",gold="#ffe434";
const kits=[["#1359e5","#559aff","#0c339e"],["#f62f40","#ff7957","#ac1635"],["#ffaf19","#ffe45b","#d86b13"],["#9538ce","#da85ff","#622395"]];
const skin=["#f6996a","#ffb887","#d4854f","#ffb581","#98502f","#f7a97a","#da8961","#c27c4b"];
const ctx=document.querySelector("#pitch").getContext("2d",{alpha:false});
function box(x,y,w,h,c){
  ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);
}
function path(points,c,w=0){
  ctx.beginPath();
  for(const [x,y] of points)ctx.lineTo(Math.round(x),Math.round(y));
  if(w){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}
  else {ctx.fillStyle=c;ctx.fill()}
}
function oval(x,y,w,h,c,line=0){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);
  if(line){ctx.strokeStyle=c;ctx.lineWidth=line;ctx.stroke()}
  else {ctx.fillStyle=c;ctx.fill()}
}
function limb(points,width,c){
  path(points,ink,width+4);path(points,c,width);
}
// Hips, knees, ankles and shoulders follow opposite phases of the running cycle.
function footballer(p,X,Y,k,active,charge,celebrate,t){
  const [shirt,hi,lo]=kits[p.team+(p.i===4?2:0)];
  const speed=clamp(Math.hypot(p.vx,p.vy)/158,0,1);
  const stride=Math.sin(p.run)*speed;
  const jump=celebrate?Math.abs(Math.sin(t*7+p.i))*23:0;
  const bob=Math.round(Math.abs(Math.sin(p.run))*speed*4+Math.sin(t*3+p.i)*1.15);
  const kick=Math.sin(p.kick/.26*Math.PI);
  ctx.save();ctx.translate(Math.round(X),Math.round(Y));ctx.scale(k,k);
  oval(4,0,31,7,"#12383666");
  if(active)oval(0,0,34,8,gold,3);
  ctx.translate(0,-jump);
  ctx.save();ctx.scale(p.face,1);
  ctx.lineJoin="round";ctx.lineCap="round";
  for(const s of [-1,1]){
    const step=stride*s,leg=s>0?kick:0;
    const knee=[s*6+step*9+leg*11,-17-bob-leg*7];
    const foot=[s*8+step*14+leg*19,-5-Math.max(0,-s*Math.cos(p.run))*11*speed-leg*17];
    limb([[s*6,-26-bob],knee,foot],8,skin[p.head]);
    path([knee,foot],shirt,8);
    box(knee[0]-4,knee[1]-2,9,4,chalk);
    box(foot[0]-6,foot[1]-4,16,8,ink);box(foot[0]+7,foot[1]-2,5,6,ink);
    box(foot[0]+3,foot[1]-2,5,2,"#7c98b3");
    box(foot[0]-4,foot[1]+4,3,2,ink);box(foot[0]+6,foot[1]+4,3,2,ink);
  }
  ctx.translate(0,-bob);
  function arm(s){
    const elbow=[s*19-stride*s*6,celebrate?-57:-36];
    const hand=[s*22-stride*s*10,celebrate?-68:-30-speed*9];
    limb([[s*12,-44],elbow,hand],7,skin[p.head]);
    limb([[s*11,-44],elbow],10,shirt);
    box(elbow[0]-4,elbow[1]-2,9,3,chalk);
  }
  arm(1);
  box(-14,-33,29,13,ink);box(-12,-32,25,10,p.i===4?lo:"#eaf6fe");
  box(-12,-31,4,9,p.i===4?hi:"#a9c6e6");box(-1,-25,3,5,ink);
  box(-14,-53,29,24,ink);box(-12,-53,25,21,shirt);box(-12,-52,6,20,lo);
  box(-11,-51,22,3,hi);box(9,-46,3,12,hi);
  arm(-1);
  ctx.save();ctx.scale(p.face,1);
  ctx.font="19px Jersey";ctx.textAlign="center";ctx.fillStyle="white";ctx.fillText(p.no,2*p.face,-32);ctx.restore();
  ctx.translate(3+speed*3,-50);
  ctx.rotate(.045*stride+(p.stun?.17:0));
  const im=faces[p.head];
  if(im.naturalWidth){
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality="medium";
    ctx.drawImage(im,-27,-56,53,59);
  }
  ctx.restore();
  if(active){
    const y=-124+Math.sin(t*5)*2;
    path([[-12,y],[12,y],[0,y+13]],ink);path([[-8,y+2],[8,y+2],[0,y+10]],gold);
    if(charge){
      box(-29,y-13,58,9,ink);
      box(-27,y-11,54*Math.min(charge/.26,1),5,charge<.26?"#7bfff5":gold);
    }
  }
  ctx.restore();
}
function ball(b,x,y,k){
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(k,k);
  oval(1,0,15,4,"#0e351f82");
  ctx.translate(0,-14-b.z);ctx.rotate(b.spin);
  oval(0,0,14,14,ink);oval(0,0,12,12,"#bcd3ef");oval(-1,-1,11,11,"white");
  path([[0,-6],[6,-2],[4,5],[-4,5],[-6,-2]],ink);
  for(let j=0;j<5;j++){
    path([[-4,-12],[4,-12],[2,-9],[-2,-9]],ink);
    path([[0,-5],[0,-11]],ink,1);ctx.rotate(Math.PI*.4);
  }
  ctx.restore();
}
let camera=W/2;
function render(m,dt,t){
  const canvas=ctx.canvas;
  const width=clamp(Math.round(canvas.clientWidth/canvas.clientHeight*648),640,1610);
  if(canvas.width!==width)canvas.width=width;
  ctx.imageSmoothingEnabled=false;
  const b=m.b,margin=width/2-129;
  const target=clamp(b.x+clamp(b.vx*.15,-128,128)+(m.owner?.dir||0)*50,margin,W-margin);
  camera=m.state==="ready"||m.state==="restart"?W/2:camera+(target-camera)*(1-Math.exp(-dt*7));
  const scale=y=>.87+y/H*.21;
  const project=(x,y)=>[width/2+(x-camera)*scale(y),232+y/H*370];
  function line(points,c=chalk,size=4){path(points.map(([x,y])=>project(x,y)),c,size)}
  box(0,0,width,214,"#53c2ff");
  if(alps.naturalWidth){
    const wide=Math.max(width+180,1260);
    ctx.drawImage(alps,-(wide-width)*(.5+(camera/W-.5)*.7),0,wide,205);
  }
  box(0,203,width,445,"#459747");
  for(let i=-2;i<18;i++){
    const x=i*110;
    path([project(x,-58),project(x+111,-58),project(x+111,H+100),project(x,H+100)],i%2?"#4eb34e":"#5cbe50");
  }
  for(let i=1;i<=1400;i++){
    const [x,y]=project(((i*239)%1969)-100,(i*137%908)-53);
    box(x,y,3+i%6,2,i%2?"#d3ed7240":"#14733930");
  }
  box(0,203,width,12,"#124e4b44");
  line([[0,0],[W,0],[W,H],[0,H],[0,0]]);
  line([[W/2,0],[W/2,H]]);
  const arc=(x,y,r,a=0,z=2*Math.PI)=>line(Array.from({length:65},(_,i)=>{
    const angle=a+(z-a)*i/64;
    return [x+Math.cos(angle)*r,y+Math.sin(angle)*r];
  }));
  arc(W/2,M,151);
  oval(...project(W/2,M),7,4,chalk);
  for(const side of [0,W]){
    const d=side?-1:1;
    for(const [depth,w] of [[280,243],[110,154]]){
      line([[side,M-w],[side+depth*d,M-w],[side+depth*d,M+w],[side,M+w]]);
    }
    oval(...project(side+d*191,M),6,4,chalk);
    arc(side+d*191,M,132,side?Math.PI-.81:-.81,side?Math.PI+.81:.81);
    for(const y of [0,H]){
      const [x,v]=project(side,y);
      box(x-1,v-36,3,36,chalk);box(x-1,v-36,19,12,"#ffcb27");
    }
    const [ax,ay]=project(side,M-GOAL),[cx,cy]=project(side,M+GOAL);
    const A=[ax,ay],B=[ax,ay-85],C=[cx,cy-85],D=[cx,cy];
    const back=([x,y])=>[x-d*62,y-8];
    path([A,back(A),back(D),D],"#164d445c");
    path([back(A),back(B),back(C),back(D)],"#cee8f588");
    path([B,back(B),back(C),C],"#ecffff83");
    for(let j=0;j<=12;j++){
      const a=ax+(cx-ax)*j/12,v=ay+(cy-ay)*j/12;
      path([back([a,v]),back([a,v-85]),[a,v-85]],"#fff9",2);
    }
    for(let j=0;j<=8;j++)path([back([ax,ay-j*10.5]),back([cx,cy-j*10.5])],"#fff9",2);
    path([A,B,C,D,back(D),back(C),C],"#385477",8);
    path([A,B,C,D,back(D),back(C),C],"white",5);
  }
  for(const p of [...m.players].sort((a,b)=>a.y-b.y))
    footballer(p,...project(p.x,p.y),scale(p.y),p===m.active,m.charge,m.state==="goal"&&p.team===m.scored,t);
  ball(b,...project(b.x,b.y),scale(b.y));
  // Keep the controlled player's name legible even when the far touchline is crowded.
  const p=m.active;
  const [sx,sy]=project(p.x,p.y);
  ctx.font="27px Jersey";ctx.textAlign="center";
  const name=p.name.toUpperCase()+" #"+p.no;
  const size=ctx.measureText(name).width+22, x=clamp(sx,size/2+5,width-size/2-5);
  const y=sy>593?sy-179:sy+13;
  box(x-size/2,y,size,30,ink);ctx.fillStyle=gold;ctx.fillText(name,x,y+23);
}
