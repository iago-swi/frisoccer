"use strict";
// Pitch coordinates are independent of the camera and the screen aspect ratio.
const W=1760, H=760, M=H/2, GOAL=128;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near=(list,b)=>list.reduce((a,p)=>dist(a,b)<dist(p,b)?a:p);
const roster=[
  {name:"Philippe N.",no:10,head:0},
  {name:"Patrick M.",no:7,head:1},
  {name:"Pascal P.",no:8,head:2},
  {name:"Patrick M.",no:4,head:3}
];
class Match {
  constructor(captain,signal){
    this.captain=captain;
    this.signal=signal;
    this.score=[0,0];
    this.half=1;
    this.time=60;
    this.reset(0);
  }
  reset(side){
    this.players=[];
    this.b={x:W/2,y:M,z:0,vx:0,vy:0,vz:0,spin:0};
    for(let team=0;team<2;team++){
      const dir=team?-1:1;
      const lane=Math.random()>.5?1:-1;
      const spots=[[team===side?W/2-27:W/2-194,team===side?M:M+lane*124],[582,134],[562,H-130],[310,M],[46,M]];
      spots.forEach(([x,y],i)=>{
        const member=team||i===4?{name:i===4?"Keeper":"Red "+(i+2),no:i===4?1:i+2,head:i===4?(team?3:5):4+i}:roster[(i+this.captain)%4];
        this.players.push({...member,team,dir,i,x:team?W-x:x,y,face:dir,vx:0,vy:0,run:0,kick:0,stun:0});
      });
    }
    this.blue=this.players.slice(0,4);
    this.red=this.players.slice(5,9);
    this.active=this.blue[0];
    this.take(this.players[side*5]);
    this.kickoff=true;
    this.state=side?"restart":"ready";
    this.wait=1.25;
    this.charge=0;
    this.lock=0;
    this.aim=null;
    this.last=null;
    this.shot=false;
  }
  take(p){
    this.kickoff=false;
    this.owner=p;
    this.hold=0;
    this.charge=0;
    this.shot=false;
    this.aim=null;
    if(!p.team&&p.i!==4)this.active=p;
    Object.assign(this.b,{vx:0,vy:0,vz:0,z:0});
  }
  begin(){
    if(this.state==="ready"){
      this.state="play";
      this.signal("whistle");
    }
  }
  press(){
    this.begin();
    if(this.state!=="play")return;
    if(this.owner===this.active)this.charge=.001;
    else if(!this.lock){
      this.active=near(this.blue,this.b);
      this.active.burst=.22;
      this.lock=.7;
    }
  }
  release(input){
    if(this.charge&&this.state==="play"&&this.owner===this.active)
      this.kick(this.charge>=.26,input);
    this.charge=0;
  }
  kick(shoot,input={}){
    const p=this.owner,b=this.b,goal=p.team?0:W;
    const options=(p.team?this.red:this.blue).filter(q=>q!==p);
    let target,speed;
    if(shoot){
      // Auto-aim at the far corner. Up and down choose the side of the net.
      const side=input.y|| (p.team?(Math.random()>.5?1:-1):p.y>M?-1:1);
      const accuracy=p.team?40+Math.random()*55:input.y?96:55+Math.random()*43;
      target={x:goal,y:M+Math.sign(side)*accuracy};
      speed=p.team?685:1010;
      b.vz=Math.min(230,80+dist(b,target)*.18);
    }else{
      const dx=input.x||(!input.y?p.dir:0),dy=input.y||0;
      const rank=q=>{
        const d=Math.max(1,dist(b,q));
        const angle=((q.x-b.x)*dx+(q.y-b.y)*dy)/d;
        const clearance=p.i===4?(q.x-b.x)*p.dir/450:0;
        return angle-d/1800+(q.x-b.x)*p.dir/2400+clearance;
      };
      this.aim=options.sort((a,c)=>rank(c)-rank(a))[0];
      target=this.aim;
      speed=clamp(dist(b,target)*1.65,600,925);
      b.vz=80;
    }
    const d=Math.max(1,dist(b,target));
    b.vx=(target.x-b.x)*speed/d;b.vy=(target.y-b.y)*speed/d;
    p.face=Math.sign(b.vx)||p.dir;p.kick=.26;
    this.shot=shoot;
    this.owner=null;
    this.last=p;
    this.flight=0;
    this.charge=0;
    this.signal(shoot?"shoot":"pass");
  }
  steer(p,x,y,s,dt){
    const d=Math.hypot(x,y)||1, k=Math.min(dt*16,1);
    p.vx+=(s*x/d-p.vx)*k;p.vy+=(s*y/d-p.vy)*k;
    p.x=clamp(p.x+p.vx*dt,22,W-22);
    p.y=clamp(p.y+p.vy*dt,12,H-12);
    if(Math.abs(p.vx)>20&&!p.kick)p.face=Math.sign(p.vx);
    p.run+=Math.hypot(p.vx,p.vy)*dt/15;
  }
  move(p,chaser,dt,input){
    const b=this.b,bot=p.team===1,keeper=p.i===4;
    p.kick=Math.max(0,p.kick-dt);
    p.stun=Math.max(0,p.stun-dt);
    p.burst=Math.max(0,(p.burst||0)-dt);
    if(p.stun>0||p===this.aim)return this.steer(p,0,0,0,dt);
    if(p===this.active){
      return this.steer(p,input.x,input.y,p.burst?445:this.owner===p?306:340,dt);
    }
    let x,y,s=bot?185:221;
    const own=this.owner===p;
    if(keeper){
      x=bot?W-43:43;
      y=M+clamp((b.y-M)*.76,-99,99);
      s=bot?122:168;
      if(this.shot&&this.flight<.17)s*=.2;
      p.face=p.dir;
    }else if(own){
      x=0;y=M+Math.sin(p.x/110)*110+(this.kickoff?(p.no%2?1:-1)*110:0);
      s=196;
    }else if(p===chaser){
      x=b.x+b.vx*.08;y=b.y+b.vy*.08;
      s=bot?196:245;
      if(this.kickoff&&this.hold<.58)s*=.35;
    }else{
      const attacking=(this.owner||this.last)?.team===p.team;
      const depth=bot?W-b.x:b.x;
      const line=[290,145,125,-355][p.i]-(attacking?0:385);
      const tx=clamp(depth*.75+235+line,[285,205,205,112][p.i],[1600,1540,1540,1050][p.i]);
      x=bot?W-tx:tx;
      y=[M,129,H-129,M][p.i]+(b.y-M)*.31;
      if(!attacking&&p.i===3)y=M+(b.y-M)*.76;
    }
    this.steer(p,x-p.x,y-p.y,Math.min(s,dist(p,{x,y})*6),dt);
  }
  loose(dt){
    const b=this.b;
    this.flight+=dt;
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
    b.vz-=715*dt;
    if(b.z<0){b.z=0;b.vz=Math.abs(b.vz)*.34}
    const drag=Math.exp(-(b.z>1?.16:.83)*dt);
    b.vx*=drag;b.vy*=drag;b.spin+=b.vx*dt/15;
    if(b.y<0||b.y>H){b.vy*=-.78;b.y=clamp(b.y,0,H);this.aim=null}
    if(b.x<0||b.x>W){
      if(Math.abs(b.y-M)<GOAL-5&&b.z<75){
        this.goal(b.x>W?0:1);
        return;
      }
      b.vx*=-.64;b.x=clamp(b.x,0,W);this.aim=null;this.shot=false;
      this.signal("pass");
    }
    if(this.aim&&this.flight>1.3)this.aim=null;
    for(const p of this.players){
      if(p.stun||(p===this.last&&this.flight<.34))continue;
      if(this.last.i===4&&this.flight<.27&&p.team!==this.last.team)continue;
      const g=p.i===4;
      if(this.shot&&!g&&p.team===this.last.team)continue;
      if(b.z>(g?65:24)||dist(p,b)>(g?39:p===this.aim?44:this.shot?16:26))continue;
      this.take(p);
      if(g)this.signal("save");
      break;
    }
  }
  goal(team){
    this.score[team]++;
    this.scored=team;
    this.state="goal";
    this.wait=2;
    this.charge=0;
    this.signal("goal");
  }
  tick(dt,input){
    if(this.state==="over")return;
    if(this.state==="ready"){
      if(input.x||input.y)this.begin();
      else return;
    }
    if(this.state!=="play"){
      this.wait-=dt;
      if(this.wait>0)return;
      if(this.state==="goal")this.reset(1-this.scored);
      else if(this.state==="break"){this.time=60;this.half=2;this.reset(1)}
      else {this.state="play";this.signal("whistle")}
      return;
    }
    this.time=Math.max(0,this.time-dt);
    if(this.time===0){
      this.state=this.half===1?"break":"over";
      this.wait=2;this.signal("end");return;
    }
    this.hold+=dt;this.lock=Math.max(0,this.lock-dt);
    if(this.charge>0){
      this.charge+=dt;
      if(this.charge>=.58)this.release(input);
    }
    const b=this.b;
    if(!this.owner||this.owner.team||this.owner.i===4){
      const next=near(this.blue,b);
      if(!this.lock&&dist(next,b)+66<dist(this.active,b))this.active=next;
    }
    const r=this.owner?.team===1?null:near(this.red,b);
    const a=this.owner?.team===0?null:near(this.blue.filter(p=>p!==this.active),b);
    for(const p of this.players)this.move(p,p.team?r:(a&&dist(a,b)<260?a:null),dt,input);
    if(!this.owner){this.loose(dt);return}
    const p=this.owner,g=p.i===4;
    b.x=p.x+p.face*26;b.y=p.y+4;
    b.spin+=p.vx*dt/16;
    b.z=Math.abs(Math.sin(p.run))*3;
    if(g){
      if(this.hold>.72)this.kick(false);
      return;
    }
    if(b.x<0||b.x>W){
      if(Math.abs(b.y-M)<GOAL-5){this.goal(b.x>W?0:1);return}
      b.x=clamp(b.x,2,W-2);
    }
    // Delay the next tackle after a turnover so the ball never flickers between feet.
    if(this.hold>.46){
      const q=near(this.players.filter(q=>q.team!==p.team),b);
      const reach=q.i===4?42:q===this.active?50:p.team?32:23;
      if(!q.stun&&(dist(q,b)<reach||dist(p,q)<reach*.88)){
        p.stun=.45;this.take(q);this.signal("tackle");return;
      }
    }
    if(p.team){
      if(this.kickoff&&this.hold>.72&&Math.abs(p.x-W/2)<180)this.kick(false,{y:Math.random()>.5?1:-1});
      else if(p.x<385&&this.hold>.42)this.kick(true);
      else if(this.hold>1.05&&p.x>550&&this.red.some(q=>q.x<p.x-95))this.kick(false,{x:-1});
    }
  }
}
