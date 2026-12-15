
// STAGE 02 final boss: endurance, then armor → grounded core.
const FORGE_OPENING=10, FORGE_DEFENSE=21, FORGE_FRENZY=10, FORGE_INTRO=1.45;
const FORGE_WALL_END=FORGE_OPENING+FORGE_DEFENSE;
const FORGE_STORM_TIMES=[0,2.85,5.43,7.70,9.73,11.53,13.08,14.42,15.57,16.51];
const FORGE_STORM_DIRS=[
  {nx:1,ny:0,mark:"→",name:"左",color:"#7fe9ff"},
  {nx:0,ny:1,mark:"↓",name:"上",color:"#b3f2a3"},
  {nx:-1,ny:0,mark:"←",name:"右",color:"#a5bfff"},
  {nx:Math.SQRT1_2,ny:Math.SQRT1_2,mark:"↘",name:"左上",color:"#ffc379"},
  {nx:-Math.SQRT1_2,ny:Math.SQRT1_2,mark:"↙",name:"右上",color:"#f6abc9"}
];
const FORGE_WALL_HALF=64;
const FORGE_SHELTER_SHIFT=114;
const FORGE_SURVIVAL=FORGE_WALL_END+FORGE_FRENZY;
const FORGE_ARMOR_MAX=100, FORGE_CORE_HP=5, FORGE_BODY_HP=20;
const FORGE_SWEEP_TELL=1.07, FORGE_SWEEP_GAP=.30, FORGE_SWEEP_SPEED=2020;
const FORGE_SWEEP_COUNT=3, FORGE_SWEEP_RECOVER=.36;
const FORGE_SWEEP_LOW=251, FORGE_SWEEP_HIGH=266, FORGE_SWEEP_DEPTH=34;
const FORGE_LINE_INTERVAL=.045, FORGE_LINE_SPEED=218;
const FORGE_LINE_ANGLES=[-.42,-.24,-.11,.11,.27];
const FORGE_LINE_COLORS=["#b7adff","#7cecff","#9ff7da"];
const FORGE_GATES=[
 {side:-1,pad:81,wall:115,x:25,y:128,name:"左",color:"#77eaff"},
 {side:1,pad:559,wall:525,x:615,y:174,name:"右",color:"#a7efaf"}
];
function forgeBoss(){
  return activeStage===2?enemies.find(e=>e.alive&&e.type==="impactForge"):null;
}
function initForgeBoss(e){
  Object.assign(e,{phase:"survival",x:WORLD.width/2-e.w/2,y:54,
    survive:shipEndurance(FORGE_SURVIVAL),survivalClock:0,survivalPart:-1,forgeNext:0,forgePlans:[],forgeWalls:[],
    bodyTimer:1.2,bodyVolley:0,forgeGuideTime:0,
    hp:FORGE_BODY_HP,maxHp:FORGE_BODY_HP,forgeBodyHeight:e.h});
}
function forgeIsOpen(e){return e.phase==="core";}
function forgeShot(e,x,y,a,speed,kind,side=0,size=side?7:8,extra={}){
  const stageShot=extra.forgeKey||extra.impactLesson?false:extra.forgeSweep?"sweep":extra.forgeOfuda?"ofuda":extra.forgeBeam!==undefined?"quiet":"danmaku";
  const b=createBullet(x,y,a,{owner:"enemy",ownerId:e.id,speed,danmaku:kind,stageShot});
  Object.assign(b,{x:x-size/2,y:y-size/2,w:size,h:size,
    impactNoReflect:true,shieldErases:true,forgeSide:side},extra);
  bullets.push(b);
  return b;
}
function forgeAim(x,y){return Math.atan2(player.y+player.h/2-y,impactPlayerX()-x);}
function forgeWallWindow(e){return !!e&&e.phase==="survival"&&e.survivalPart===1;}
function forgeWallShotMode(){return forgeWallWindow(forgeBoss());}
function setupForgePart(e,part){
  e.survivalPart=part;e.bodyVolley=0;e.bodyTimer=part===0?.65:.24;
  if(part===0)return;
  clearRoundBullets();e.forgePlans=[];e.forgeWalls=[];e.forgeGuideTime=0;
  if(part===2)playSfx("frenzy");
}
// Intersect the line behind a target with the arena and take the source-side edge.
function forgeStormEntry(x,y,nx,ny){
  let near=0,far=Infinity;
  for(const [p,n,limit] of [[x,nx,WORLD.width],[y,ny,floor.y]]){
    if(!n){if(p<2||p>limit-2)return -1;continue;}
    const a=(p-2)/n,b=(p-limit+2)/n;
    near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
  }
  return far>=near?far:-1;
}
function forgeQueueStorm(e,i){
  const oldX=impactPlayerX(), y=floor.y-player.h/2;
  const preferred=i%FORGE_STORM_DIRS.length;
  let dir=FORGE_STORM_DIRS[preferred], move=dir.nx===0?(oldX<WORLD.width/2?1:-1):Math.sign(dir.nx);
  if(oldX+move*FORGE_SHELTER_SHIFT<34||oldX+move*FORGE_SHELTER_SHIFT>WORLD.width-34){
    move=-move;
    dir=FORGE_STORM_DIRS[({0:2,1:1,2:0,3:4,4:3})[preferred]];
  }
  const {nx,ny}=dir,x=oldX+move*FORGE_SHELTER_SHIFT, reach=56;
  const tell=.98-i*.047, t=FORGE_STORM_TIMES[i];
  const key=forgeShot(e,x-nx*reach,y-ny*reach,Math.atan2(ny,nx),9,"gap",0,26,
    {impactStyle:"forgeKey",shieldErases:false,forgeKey:true,forgeKeyIndex:i,forgeKeyMark:dir.mark});
  const plan={i,dir,x,y,oldX,reach,key,next:t+tell,burst:0,
    nextHerd:t+tell-.35,herd:0,expires:t+tell+1.32,duration:4.35-i*.16,bursts:i<5?3:2};
  e.forgePlans.push(plan);
  impactRing(key.x+13,key.y+13,46,.46,dir.color);
  playSfx("chargeHigh");
  return plan;
}
// The gold key is forward of the shelter. A distinct incoming burst clears the old position.
function forgeHerd(e,p){
  const {nx,ny}=p.dir, tx=-ny,ty=nx;
  for(const lane of [-8,0,8]){
    const x=p.oldX+tx*lane,y=p.y+ty*lane;
    const far=forgeStormEntry(x,y,nx,ny);
    if(far<0)continue;
    const speed=Math.max(45,far/.39);
    forgeShot(e,x-nx*far,y-ny*far,Math.atan2(ny,nx),speed,"aim",0,8,
      {forgeDot:true,forgeStorm:true,forgeHerd:true,forgeStormId:p.i,forgeStop:x*nx+y*ny+16,forgeNX:nx,forgeNY:ny,forgeTint:"#ff83a7"});
  }
}
function forgePressure(e,plan){
  const {nx,ny}=plan.dir, tx=-ny,ty=nx, count=25+plan.i%3;
  const kind=plan.burst%2?"gap":"aim";
  for(let i=0;i<count;i++){
    const lane=(i-(count-1)*.5)*6+(Math.random()-.5)*6;
    const x=plan.x+tx*lane,y=plan.y+ty*lane;
    const far=forgeStormEntry(x,y,nx,ny);
    if(far<0)continue;
    const speed=Math.max(65,far/(.36+Math.random()*.08));
    forgeShot(e,x-nx*far,y-ny*far,Math.atan2(ny,nx),speed,kind,0,7,
      {forgeDot:true,forgeStorm:true,forgeStormId:plan.i,forgeStop:x*nx+y*ny+25,forgeNX:nx,forgeNY:ny,forgeTint:plan.dir.color});
  }
  playSfx("wave");
}
function updateForgeDefense(e){
  const t=e.survivalClock-FORGE_OPENING+1e-8;
  while(e.forgeNext<FORGE_STORM_TIMES.length&&FORGE_STORM_TIMES[e.forgeNext]<=t)
    forgeQueueStorm(e,e.forgeNext++);
  e.forgeWalls=e.forgeWalls.filter(w=>w.until>t);
  for(const p of e.forgePlans){
    if(t>=p.expires)p.key.alive=false;
    if(p.herd<3&&t>=p.nextHerd){forgeHerd(e,p);p.herd++;p.nextHerd+=.16;}
    if(p.burst<p.bursts&&t>=p.next){forgePressure(e,p);p.burst++;p.next+=p.i<5?.34:.19;}
  }
  e.forgePlans=e.forgePlans.filter(p=>p.key.alive||p.burst<p.bursts);
}
// A shot opens a wall perpendicular to the approaching volley. Walls coexist independently.
function forgeInterceptBullet(b){
  if(b.forgeOfuda&&b.y>floor.y+10){b.alive=false;return true;}
  if(b.forgeSweep){
    if((b.x+b.w/2-WORLD.width/2)*b.forgeSweep>22){b.alive=false;return true;}
    return false;
  }
  if(b.owner==="enemy"&&!b.forgeStorm&&!b.forgeDuelWave)return false;
  const e=forgeBoss();
  if(e?.phase==="duel")return forgeDuelIntercept(e,b);
  if(e?.phase==="cube")return forgeCubeShootDisc(e,b);
  if(b.owner==="player"&&b.wasHostile)return false;
  if(!forgeWallWindow(e))return false;
  const x=b.x+b.w/2,y=b.y+b.h/2;
  if(b.owner==="enemy"){
    if(x*b.forgeNX+y*b.forgeNY>=b.forgeStop){b.alive=false;return true;}
    for(const w of e.forgeWalls){
      if(w.planIndex!==b.forgeStormId)continue;
      const {nx,ny}=w.dir, dx=x-w.x,dy=y-w.y;
      const radius=b.w*.5;
      if(Math.abs(dx*nx+dy*ny)>6+radius||Math.abs(-dx*ny+dy*nx)>FORGE_WALL_HALF+radius)continue;
      b.alive=false;
      if(e.elapsed-w.spark>.055){
        w.spark=e.elapsed;createReflectEffect(x,y,true);
      }
      return true;
    }
    return false;
  }
  const p=e.forgePlans.find(p=>p.key.alive&&aabb(b,p.key));
  if(!p)return false;
  const wx=p.key.x+p.key.w/2,wy=p.key.y+p.key.h/2;
  p.key.alive=false;b.alive=false;
  e.forgeWalls.push({x:wx,y:wy,dir:p.dir,planIndex:p.i,until:e.survivalClock-FORGE_OPENING+p.duration,spark:-Infinity});
  impactRing(wx,wy,64,.43,p.dir.color);createReflectEffect(wx,wy,true);playSfx("reflect");
  return true;
}
function forgeCluster(e,strong=false){
  const x=impactCenter(e),y=e.y+e.h/2, n=e.bodyVolley++;
  const a=forgeAim(x,y), spin=n*1.27;
  const arms=strong?7:5,grains=strong?12:8;
  for(let k=0;k<arms;k++){
    const dir=a+(k-(arms-1)/2)*.44+Math.sin(n*1.8)*.15;
    const cx=x+Math.cos(dir)*30,cy=y+Math.sin(dir)*30;
    const ring=strong?{expanded:false}:null;
    for(let j=0;j<grains;j++){
      const t=spin+j*2*Math.PI/grains,r=strong?20:13;
      forgeShot(e,cx+Math.cos(t)*r,cy+Math.sin(t)*r,dir,145+k*9+(n%3)*15,
        (n+k)%2?"gap":"aim",0,strong?forgeCubeRand(5.3,9.1):5,{forgeDot:true,...(strong?{forgeTint:FORGE_CUBE_COLORS[(k+n)%8],forgeShockRing:ring,forgeShockAngle:t}:{})});
    }
  }
  // Keep the small clusters intact. Every fourth volley adds two larger drifting rings.
  if(strong?n%2===1:n%4===2){
    for(let k=0;k<(strong?3:2);k++){
      // Sample the arena-facing arc without using the player's position.
      const dir=.16+Math.random()*(Math.PI-.32);
      const cx=x+Math.cos(dir)*55,cy=y+Math.sin(dir)*55;
      const bits=strong?24:18, radius=strong?44:32;
      const ring=strong?{expanded:false}:null;
      for(let j=0;j<bits;j++){
        const t=spin+j*2*Math.PI/bits;
        forgeShot(e,cx+Math.cos(t)*radius,cy+Math.sin(t)*radius,dir,116,"gap",0,strong?forgeCubeRand(6,10):6,
          {forgeDot:true,forgeClusterLarge:true,forgeTint:strong?FORGE_CUBE_COLORS[(k*2+n)%8]:"#e4c2ff",...(strong?{forgeShockRing:ring,forgeShockAngle:t}:{})});
      }
    }
  }
  playSfx("frenzy",{volume:.50});
}
function updateForgeSurvival(e,dt){
  e.survivalClock=Math.min(FORGE_SURVIVAL,e.survivalClock+dt*FORGE_SURVIVAL/shipEndurance(FORGE_SURVIVAL));
  e.survive=shipEndurance(Math.max(0,FORGE_SURVIVAL-e.survivalClock));
  if(e.survive<=1e-8){
    e.survive=0;e.phase="warning";e.phaseTimer=FORGE_INTRO;
    clearRoundBullets();clearImpactRound();e.forgeWalls=[];e.forgePlans=[];
    power.bombTimer=0;power.bombShields=[];
    playSfx("survivalAlarm");
    return;
  }
  const t=e.survivalClock+1e-8;
  const part=t<FORGE_OPENING?0:t<FORGE_WALL_END?1:2;
  if(e.survivalPart!==part){setupForgePart(e,part);return;}
  e.x=WORLD.width/2-e.w/2+(part===0?0:84)*Math.sin(e.elapsed*1.15);
  e.y=part===0?54:49+11*Math.sin(e.elapsed*1.7);
  if(part===1){updateForgeDefense(e);return;}
  e.bodyTimer-=dt;
  if(e.bodyTimer>0)return;
  if(part===0){
    const origins=[FORGE_GATES[0],{x:impactCenter(e),y:e.y+e.h/2},FORGE_GATES[1]];
    // Re-aim each release; grains that are already flying stay on their original trajectories.
    for(let i=0;i<origins.length;i++){
      const {x,y}=origins[i], aim=forgeAim(x,y);
      const sign=i===2?-1:1;
      for(const angle of FORGE_LINE_ANGLES)
        forgeShot(e,x,y,aim+sign*angle,FORGE_LINE_SPEED,"gap",0,5,{forgeBeam:i});
    }
    if(e.bodyVolley++%10===0)playSfx("wave");
    e.bodyTimer+=FORGE_LINE_INTERVAL;
  }else{
    forgeCluster(e);e.bodyTimer+=.45;
  }
}
// Phase two owns its hazards. The survival attacks above retain their original timing.
function startForgeArmor(e){
  e.phase="duel";e.h=e.forgeBodyHeight;e.armorLeft=shipRequirement(FORGE_ARMOR_MAX);e.coreLeft=0;e.duelClock=0;
  e.attackTimer=1.05;e.attackIndex=0;e.duelKeys=[];e.duelWalls=[];e.duelLasers=null;e.duelSweep=null;e.armorPattern=0;
  e.hitTimer=0;e.x=WORLD.width/2-e.w/2;e.y=132;
}
function forgeOpenCore(e){
  e.phase="core";e.h=36;e.coreLeft=Math.min(FORGE_CORE_HP,e.hp);e.coreDir=impactCenter(e)<WORLD.width/2?1:-1;
  e.y=floor.y-e.h;e.hitTimer=0;
  clearRoundBullets();e.duelWalls=[];e.duelKeys=[];e.duelLasers=null;e.duelSweep=null;
  impactRing(impactCenter(e),e.y+e.h/2,107,.65,"#ffed9c");playSfx("chargeHigh");
}
function forgeCoreDamage(e,n,source,rapid=false){
  if(!forgeIsOpen(e)||!e.alive||(!rapid&&e.hitTimer>0)||n<=0||!["stomp","bullet","shield","reflected"].includes(source))return 0;
  const lost=Math.min(n,e.coreLeft,e.hp);
  e.hp=Math.max(0,Number((e.hp-lost).toFixed(6)));e.coreLeft=Math.max(0,Number((e.coreLeft-lost).toFixed(6)));e.hitTimer=rapid?.075:.22;
  createHitEffect(impactCenter(e),e.y+e.h/2);
  if(e.hp<=0)forgeStartCube(e);
  else if(e.coreLeft<=0){
    clearRoundBullets();startForgeArmor(e);
    impactRing(impactCenter(e),e.y+e.h/2,80,.48,"#8bf4ff");playSfx("chargeMid");
  }
  return lost;
}
const FORGE_CUBE_CODES=[[2,1],[1,3],[3,2],[2,3],[3,1]];
const FORGE_CUBE_HP=FORGE_CUBE_CODES.length+1;
const FORGE_CUBE_PENALTY=1.55, FORGE_CUBE_PULSE=.80;
const FORGE_CUBE_COLORS=["#ff729e","#ffa758","#ffec82","#a1ff94","#59efdf","#81c8ff","#b6a0ff","#fab3ff"];
const forgeCubeRand=(a,b)=>a+(b-a)*Math.random();
const forgeCubeColor=()=>FORGE_CUBE_COLORS[Math.floor(Math.random()*FORGE_CUBE_COLORS.length)];

function forgeShipBurst(e){
  if(!e?.alive||e.type!=="impactForge")return false;
  if(e.phase==="duel"){
    loseReplayBadge("legit");e.armorLeft=0;forgeOpenCore(e);
  }else if(e.phase==="core"){
    e.hitTimer=0;forgeCoreDamage(e,10,"reflected");
  }else if(e.phase==="cube"){
    const c=e.cube;
    for(let i=0;i<2&&!c.last&&c.intro<=0&&c.penalty<=0;i++){
      if(!forgeCubeTurn(e,forgeCubeDirection(c),true))break;
      loseReplayBadge("legit");
    }
  }
  // Consume the burst on invulnerable scripted phases without skipping them.
  return true;
}
function forgeCubeClear(c){
  c.attack=null;c.grains=[];c.waves=[];c.discs=[];c.streams=[];
  c.guard=0;c.hop=null;
  clearRoundBullets();
}
function forgeStartCube(e){
  clearImpactRound();
  e.phase="cube";e.maxHp=FORGE_CUBE_HP;e.hp=e.maxHp;e.w=64;e.h=64;
  e.x=(WORLD.width-e.w)/2;e.y=floor.y-e.h;e.hitTimer=0;
  e.cube={intro:1.55,index:0,right:0,left:0,last:null,
    heading:0,turnFrom:0,turn:0,penalty:0,latch:false,age:0,fire:1.15,
    attackIndex:0,discVariant:Math.random()<.5?"gap":"aim",hopWait:.80,guardWait:4.2,penaltyGrains:[]};
  forgeCubeClear(e.cube);
  impactRing(impactCenter(e),e.y+e.h/2,146,.82,"#fff5c3");
  playSfx("survivalAlarm");
}
function forgeCubeCode(c){return FORGE_CUBE_CODES[c.index].map(shipRequirement);}
function forgeCubeDirection(c){return c.right<forgeCubeCode(c)[0]?1:-1;}
function forgeCubeTurn(e,dir,burst=false){
  const c=e.cube;
  if(e.phase!=="cube"||c.intro>0||c.penalty>0||c.last||!dir
    ||(!burst&&(c.turn>0||c.guard>0||floor.y-e.h-e.y>13)))return false;
  const [needR,needL]=forgeCubeCode(c);
  c.turnFrom=c.heading;c.heading+=dir;c.turn=.27;
  const expect=forgeCubeDirection(c);
  if(dir!==expect){
    c.right=0;c.left=0;c.penalty=.001;c.latch=false;c.fire=1.40;impact.waves=[];
    forgeCubeClear(c);e.y=floor.y-e.h;
    // A chaotic fullscreen pulse, with independent directions, shapes and speeds.
    c.penaltyGrains=Array.from({length:960},(_,i)=>({
      x:forgeCubeRand(0,WORLD.width),y:forgeCubeRand(0,floor.y),
      a:forgeCubeRand(0,2*Math.PI),speed:forgeCubeRand(85,670),r:forgeCubeRand(1.25,4.8),
      phase:forgeCubeRand(0,6.28),curve:forgeCubeRand(-16,16),color:i%FORGE_CUBE_COLORS.length
    }));
    playSfx("survivalAlarm");
    return false;
  }
  if(dir>0)c.right++;else c.left++;
  playSfx(dir>0?"chargeMid":"chargeHigh");
  if(c.right===needR&&c.left===needL){
    e.hp--;c.index++;c.right=0;c.left=0;
    forgeCubeClear(c);impact.waves=[];e.y=floor.y-e.h;
    c.fire=1.6;c.hopWait=.70;c.guardWait=3.8;
    impactRing(impactCenter(e),e.y+e.h/2,99,.53,"#ffe689");
    if(e.hp===1)forgeStartLast(e);
  }
  return true;
}
function forgeCubeHop(e,slam=false){
  const c=e.cube,from=impactCenter(e),dir=from<WORLD.width*.43?1:from>WORLD.width*.57?-1:Math.random()<.5?1:-1;
  c.hop={t:0,time:slam?1.06:.76,from,to:Math.max(53,Math.min(WORLD.width-53,from+dir*forgeCubeRand(82,156))),height:slam?146:85,slam};
  c.hopWait=forgeCubeRand(2.55,3.7);
}
function forgeCubeUpdateHop(e,dt){
  const c=e.cube,h=c.hop;
  if(!h)return;
  h.t+=dt;
  const q=Math.min(1,h.t/h.time);
  e.x=h.from+(h.to-h.from)*q*q*(3-2*q)-e.w/2;
  e.y=floor.y-e.h-Math.sin(Math.PI*q)*h.height;
  if(q<1)return;
  c.hop=null;e.y=floor.y-e.h;
  if(!h.slam)return;
  for(const dir of [-1,1])c.waves.push({x:h.to,dir,bounces:0}); queueStage2Shot("sweep",2);
  impactRing(h.to,floor.y,125,.49,"#ffad70");triggerStompShake();playSfx("stomp",{volume:.9});
}

const FORGE_MISS_INTERVAL=.114,FORGE_MISS_TELL=1.18;
function forgeCubeMissSpawn(c){
  // Fill every angular sector in each volley. Only the fixed snapshot has a hole.
  const a=c.attack,turn=a.emitted++,lanes=20,step=2*Math.PI/lanes;
  const phase=turn*2.39996+(a.spin??=forgeCubeRand(0,2*Math.PI));
  for(let j=0;j<lanes;j++){
    const theta=phase+(j+forgeCubeRand(-.23,.23))*step;
    const vx=Math.cos(theta),vy=Math.sin(theta);
    const dx=vx>=0?WORLD.width+25-a.x:a.x+25;
    const dy=vy>=0?floor.y+25-a.y:a.y+25;
    const len=Math.min(dx/Math.max(.0001,Math.abs(vx)),dy/Math.max(.0001,Math.abs(vy)));
    const pad=forgeCubeRand(2,35),s=-len-pad;
    c.grains.push({x:a.x-vx*s,y:a.y-vy*s,cx:a.x,cy:a.y,nx:-vx,ny:-vy,s,
      side:(j+turn)%2?1:-1,clearance:forgeCubeRand(49,67),
      v:forgeCubeRand(176,338),r:forgeCubeRand(2.35,6.4),
      color:FORGE_CUBE_COLORS[(j+turn*3)%FORGE_CUBE_COLORS.length]});
  }
  queueStage2Shot("danmaku",lanes);
}
function drawForgeMissTell(e){
  const c=e.cube,a=c.attack,q=c.last;
  if(a?.kind!=="miss"||a.emitted>0||q?.stage==="frenzy")return;
  const t=q?.stage==="mix"?q.t:a.t;
  const f=Math.min(1,t/FORGE_MISS_TELL);
  const x=impactPlayerX(),y=player.y+player.h/2;
  ctx.save();
  ctx.lineWidth=2;ctx.strokeStyle="#ffe7a6";ctx.globalAlpha=.5+.5*f;
  const r=56-25*f;
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.stroke();
  const edge=ctx.createLinearGradient(0,0,WORLD.width,0);
  FORGE_CUBE_COLORS.forEach((color,i)=>edge.addColorStop(i/(FORGE_CUBE_COLORS.length-1),color));
  ctx.strokeStyle=edge;ctx.lineWidth=2+4*f;ctx.globalAlpha=.28+.42*f;
  ctx.strokeRect(3,3,WORLD.width-6,floor.y-6);
  ctx.fillStyle="#fff0b7";ctx.globalAlpha=1;ctx.font="bold 12px system-ui";ctx.textAlign="center";
  ctx.fillText("静止",x,y>36?y-r-6:y+r+14);
  ctx.restore();
}
function forgeCubeSmooth(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
function forgeCubeGrainStep(g,dt){
  g.s+=g.v*dt;
  const bend=forgeCubeSmooth((g.s+92)/65)*(1-forgeCubeSmooth((g.s-27)/76))*g.clearance*g.side;
  g.x=g.cx+g.nx*g.s-g.ny*bend;
  g.y=g.cy+g.ny*g.s+g.nx*bend;
}
function forgeCubeDiscBurst(e,d){
  const c=e.cube;
  if(d.dead)return;
  d.dead=true;
  const base=d.anchor?Math.atan2(d.anchor.y-d.y,d.anchor.x-d.x):forgeAim(d.x,d.y);
  const a=base+(d.mode==="gap"?Math.PI/8:0);
  c.streams.push({x:d.x,y:d.y,angle:a,kind:d.mode,next:0,left:7,seq:d.i});
  impactRing(d.x,d.y,40,.36,d.mode==="gap"?"#7ef5df":"#ffabcf");
  playSfx("chargeMid",{volume:.29});
}
function forgeCubeShootDisc(e,b){
  if(b.owner!=="player"||b.wasHostile||!b.alive)return false;
  const d=e.cube.discs.find(d=>!d.dead&&aabb(b,{x:d.x-10,y:d.y-10,w:20,h:20}));
  if(!d)return false;
  b.alive=false;
  forgeCubeDiscBurst(e,d);return true;
}
function updateForgeCubeHazards(e,dt){
  const c=e.cube,hit=endurancePlayerHitbox();
  for(const g of c.grains){
    forgeCubeGrainStep(g,dt);
    if(aabb(hit,{x:g.x-g.r,y:g.y-g.r,w:g.r*2,h:g.r*2})){
      damagePlayer(1);g.dead=true;
    }
  }
  c.grains=c.grains.filter(g=>!g.dead&&g.s<900&&(g.s<0||g.x>-24&&g.x<WORLD.width+24&&g.y>-24&&g.y<floor.y+24));
  for(const w of c.waves){
    w.x+=w.dir*470*dt;
    if(w.x<=7||w.x>=WORLD.width-7){
      w.x=Math.max(7,Math.min(WORLD.width-7,w.x));w.dir*=-1;w.bounces++;
      impactRing(w.x,floor.y-2,33,.29,"#ffad70");
    }
    const height=112-w.bounces*9;
    if(aabb(hit,{x:w.x-10,y:floor.y-height,w:20,h:height}))damagePlayer(1);
  }
  c.waves=c.waves.filter(w=>w.bounces<=3);
  for(const d of c.discs){
    if(d.dead)continue;
    d.age+=dt;
    const q=forgeCubeSmooth(d.age/.68),rx=(1-q)*36,ry=(1-q)*51;
    d.x=d.tx+Math.cos(d.a+d.age*3)*rx+Math.sin(d.age*3.1+d.a)*13;
    d.y=d.ty+Math.sin(d.a+d.age*3)*ry+Math.cos(d.age*2.2+d.a)*11;
    if(d.age>=d.life)forgeCubeDiscBurst(e,d);
    else if(d.age>.5&&aabb(hit,{x:d.x-9,y:d.y-9,w:18,h:18}))damagePlayer(1);
  }
  c.discs=c.discs.filter(d=>!d.dead);
  for(const s of c.streams){
    s.next-=dt;
    while(s.left>0&&s.next<=0){
      for(let i=0;i<8;i++){
        const angle=s.angle+i*Math.PI/4;
        // Fixed direction throughout each stream leaves distinct aligned grains.
        forgeShot(e,s.x,s.y,angle,220,s.kind,0,4.8,{forgeDot:true,
          forgeCubeStream:true,forgeTint:FORGE_CUBE_COLORS[(s.seq+2*i)%FORGE_CUBE_COLORS.length]});
      }
      s.next+=.064;s.left--;
    }
  }
  c.streams=c.streams.filter(s=>s.left);
}
function forgeCubeBeginAttack(e){
  const c=e.cube,kind=["miss","quake","discs"][c.attackIndex++%3];
  c.attack={kind,t:0,next:kind==="miss"?FORGE_MISS_TELL:.7,emitted:0,x:0,y:0,mode:c.discVariant};
  if(kind==="discs")c.discVariant=c.discVariant==="aim"?"gap":"aim";
  const tint=kind==="miss"?"#bda6ff":kind==="quake"?"#ffb47f":c.attack.mode==="aim"?"#ffacc9":"#8afbeb";
  impactRing(impactCenter(e),e.y+e.h/2,78,.64,tint);
  playSfx(kind==="quake"?"chargeHigh":"chargeMid",{volume:.70});
}
function updateForgeCubeAttack(e,dt){
  const c=e.cube,a=c.attack;
  a.t+=dt;
  if(a.kind==="miss"){
    const cutoff=a.until??(FORGE_MISS_TELL+2.48);
    if(a.t>=a.next&&a.t<cutoff){
      if(!a.emitted){a.x=impactPlayerX();a.y=player.y+player.h/2;}
      forgeCubeMissSpawn(c);a.next+=FORGE_MISS_INTERVAL;
    }
    if(a.t>=cutoff&&!c.grains.length)c.attack=null;
  }else if(a.kind==="quake"){
    if(a.t>=.70&&!a.emitted){forgeCubeHop(e,true);a.emitted=1;}
    if(a.t>=2&&!c.hop&&!c.waves.length)c.attack=null;
  }else {
    if(a.t>=.68&&!a.emitted){
      a.emitted=1;
      for(let i=0;i<10;i++){
        const tx=(i%5+.5)*WORLD.width/5+forgeCubeRand(-17,17);
        const ty=(i<5?.31:.68)*floor.y+forgeCubeRand(-26,26),angle=i*2.399;
        c.discs.push({x:tx,y:ty,tx,ty,a:angle,i,age:0,life:2.08+i*.22+forgeCubeRand(0,.13),mode:a.mode});
      }
      queueStage2Shot("quiet",10);
    }
    if(a.emitted&&!c.discs.length&&!c.streams.length&&!bullets.some(b=>b.alive&&b.forgeCubeStream))c.attack=null;
  }
  if(!c.attack)c.fire=1.12;
}
function updateForgeCube(e,dt){
  const c=e.cube;
  c.age+=dt;c.turn=Math.max(0,c.turn-dt);
  if(c.last){updateForgeLast(e,dt);return;}
  if(c.intro>0){c.intro=Math.max(0,c.intro-dt);return;}
  if(c.penalty>0){
    c.penalty+=dt;
    if(!c.latch&&c.penalty>=FORGE_CUBE_PULSE){
      c.latch=true;damagePlayer(1);triggerStompShake();playSfx("frenzy");
    }
    if(c.penalty>=FORGE_CUBE_PENALTY){c.penalty=0;c.penaltyGrains=[];c.fire=1.55;}
    return;
  }
  c.guard=Math.max(0,c.guard-dt);c.guardWait-=dt;c.hopWait-=dt;
  // A hop can evade the shockwave; a separate, visible shield blocks it on the ground.
  if(!c.hop&&c.guard<=0&&c.guardWait<=0&&c.attack?.kind!=="quake"){
    c.guard=1.14;c.guardWait=forgeCubeRand(4.4,5.7);
    impactRing(impactCenter(e),e.y+e.h/2,53,.36,"#92f4ff");playSfx("reflect",{volume:.42});
  }else if(!c.hop&&c.guard<=0&&c.hopWait<=0&&c.attack?.kind!=="quake"&&c.turn<=0)forgeCubeHop(e);
  forgeCubeUpdateHop(e,dt);
  updateForgeCubeHazards(e,dt);
  if(c.attack)updateForgeCubeAttack(e,dt);
  else if((c.fire-=dt)<=0&&!c.hop&&c.guard<=0)forgeCubeBeginAttack(e);
}
function forgeOverloadTier(c){
  return ["mix","ofuda","frenzy"].indexOf(c.last?.stage);
}
function forgeOverloadPose(e){
  const q=e.cube.last,r=e.w/2,reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t=e.cube.age,arrival=q.stage==="mix"?Math.min(1,q.t/.78):1;
  const p=arrival*arrival*(3-2*arrival);
  const x=impactCenter(e),groundY=floor.y-e.h+r;
  const targetY=floor.y*.43+(reduced?0:Math.sin(t*3.8)*4);
  const y=groundY+(targetY-groundY)*p;
  return {x:x+(WORLD.width/2-x)*p,y,reduced};
}
function drawForgeOverloadArena(e,W,H,tier){
  const c=e.cube,{x,y,reduced}=forgeOverloadPose(e),t=c.age;
  const q=c.last;
  // Only the low-alpha backdrop cycles; the center glow pulses independently.
  const hue=reduced?([266,312,234][tier]):t*([29,49,79][tier])+tier*54;
  const saturation=[72,85,96][tier],strength=[.085,.139,.194][tier];
  const wash=ctx.createLinearGradient(0,H,W,0);
  const color=(h,l,a)=>"hsla("+((h%360+360)%360)+","+saturation+"%,"+l+"%,"+a+")";
  wash.addColorStop(0,color(hue,36,strength*.66));
  wash.addColorStop(.32,color(hue+94,49,strength));
  wash.addColorStop(.69,color(hue+183,48,strength));
  wash.addColorStop(1,color(hue+270,38,strength*.8));
  ctx.fillStyle=wash;ctx.fillRect(0,0,W,H);
  const breathing=t*(Math.PI*2)*.92;
  const light=ctx.createRadialGradient(x,y,8,x,y,tier===2?161:128);
  const pulse=tier===2&&!reduced ? .045+.064*(.5+.5*Math.sin(breathing))**2 : .04;
  light.addColorStop(0,color(hue+132,69,strength+pulse));
  light.addColorStop(.44,color(hue+222,52,strength*.74+pulse*.4));
  light.addColorStop(1,color(hue,42,0));
  ctx.fillStyle=light;ctx.fillRect(0,0,W,H);
  if(reduced)return;
  // Outer radius encompasses every corner. It contracts into the same pose
  // used by the cube renderer instead of following the simulation hitbox.
  const start=Math.hypot(Math.max(x,W-x),Math.max(y,H-y))+20,end=e.w*.42;
  const period=[3.15,2.09,1.34][tier],pace=[.99,1.12,1.35][tier];
  const alpha=[.135,.25,.36][tier];
  for(let i=0;i<3;i++){
    const progress=((t/period+i*.34)%1);
    const enter=q.stage==="mix"?Math.min(1,q.t*1.2):1;
    const radius=start+(end-start)*Math.pow(progress,pace);
    ctx.globalAlpha=Math.sin(Math.PI*progress)**.78*enter;
    ctx.lineWidth=[1,1.35,1.65][tier]+i*.31;
    ctx.strokeStyle=color(hue+116+i*73,[72,76,81][tier],alpha);
    ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.stroke();
  }
  ctx.globalAlpha=1;
}
function drawForgeCubeArena(e){
  const c=e.cube,H=floor.y,W=WORLD.width;
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
  const tier=forgeOverloadTier(c);
  if(tier>=0)drawForgeOverloadArena(e,W,H,tier);
  drawForgeMissTell(e);
  for(const g of c.grains){
    ctx.fillStyle=g.color;ctx.beginPath();ctx.arc(g.x,g.y,g.r,0,2*Math.PI);ctx.fill();
    ctx.fillStyle="#fff9f3";ctx.beginPath();ctx.arc(g.x,g.y,g.r*.36,0,2*Math.PI);ctx.fill();
  }
  for(const w of c.waves){
    const height=112-w.bounces*9;
    const paint=ctx.createLinearGradient(0,H-height,0,H);
    paint.addColorStop(0,"#fff2a6");paint.addColorStop(.45,"#ff7e61");paint.addColorStop(1,"#ef46ad");
    ctx.fillStyle=paint;ctx.strokeStyle="#ffecab";ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(w.x-w.dir*31,H);ctx.quadraticCurveTo(w.x-w.dir*19,H-height*.71,w.x+w.dir*10,H-height);
    ctx.quadraticCurveTo(w.x+w.dir*21,H-height*.52,w.x+w.dir*13,H);ctx.closePath();ctx.fill();ctx.stroke();
  }
  for(const d of c.discs){
    ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.age*(d.i%2?6:-6)+d.a);
    ctx.lineWidth=4;ctx.strokeStyle=d.mode==="aim"?"#ff99c9":"#78f8df";
    ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.stroke();
    ctx.lineWidth=1.4;ctx.strokeStyle="#fff6ee";
    for(let k=0;k<4;k++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(12,-4);ctx.lineTo(8,-6);ctx.stroke();}
    ctx.restore();
  }
  if(c.penalty>0){
    const t=c.penalty,pulse=Math.max(0,1-Math.abs(t-FORGE_CUBE_PULSE)*5);
    ctx.fillStyle="rgba(44,13,62,"+(.21+.31*pulse)+")";ctx.fillRect(0,0,W,H);
    ctx.globalAlpha=Math.min(1,t*5,(FORGE_CUBE_PENALTY-t)*5);
    const wrap=(z,n)=>((z%n)+n)%n;
    for(let i=0;i<FORGE_CUBE_COLORS.length;i++){
      ctx.fillStyle=FORGE_CUBE_COLORS[i];ctx.beginPath();
      for(let j=i;j<c.penaltyGrains.length;j+=FORGE_CUBE_COLORS.length){
        const g=c.penaltyGrains[j],vx=Math.cos(g.a),vy=Math.sin(g.a),s=t*g.speed*(.8+.27*Math.sin(g.phase+2*t));
        const bend=g.curve*Math.sin(g.phase+5*t),x=wrap(g.x+vx*s-vy*bend,W+22)-11,y=wrap(g.y+vy*s+vx*bend,H+22)-11;
        const r=g.r*(.74+.29*Math.sin(t*13+g.phase));
        ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,2*Math.PI);
      }
      ctx.fill();
    }
  }
  ctx.restore();
}
function drawForgeCubeMark(x,y,dir,left){
  ctx.save();ctx.translate(x,y);
  ctx.strokeStyle="#f5e9ff";ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=3.2;
  const start=dir===1?-2.38:-.76, end=dir===1?3.15:-3.9;
  ctx.beginPath();ctx.arc(0,0,16,start,end,dir<0);ctx.stroke();
  const tx=Math.cos(end)*16,ty=Math.sin(end)*16,dx=-Math.sin(end)*dir,dy=Math.cos(end)*dir;
  ctx.beginPath();ctx.moveTo(tx+dx*5,ty+dy*5);ctx.lineTo(tx-dx*4-dy*5,ty-dy*4+dx*5);
  ctx.lineTo(tx-dx*4+dy*5,ty-dy*4-dx*5);ctx.closePath();ctx.fill();
  ctx.textAlign="center";ctx.font="900 17px system-ui";ctx.fillText(String(left),0,6);
  ctx.restore();
}
function drawForgeOverloadCube(cx,cy,r,c){
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ringPhase=c.last.stage!=="mix",t=c.age,angle=reduced?.67:t*14;
  const liftRoom=cy-floor.y*.46;
  const raise=12+Math.max(0,liftRoom)*.33;
  const rise=reduced||ringPhase?1:Math.min(1,c.last.t/.65);
  const lift=raise*(1-(1-rise)**2)+(reduced?0:Math.sin(t*4.7)*4*rise);
  const colors=["#70faff","#fa8cff","#ffe889","#a2d0ff"];
  const corners=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
  // Positive Z faces the camera. Draw only front-facing polygons, farthest first.
  const faces=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]];
  const project=(x,y,z)=>{const f=5/(5-z);return [x*r*f,y*r*f,z];};
  function hull(a,alpha,ghost){
    const s=Math.sin(a),k=Math.cos(a),p=corners.map(([x,y,z])=>{
      const xx=x*k+z*s, zz=z*k-x*s;
      return project(xx,y*.965-zz*.262,zz*.965+y*.262);
    });
    const order=faces.map((ids,i)=>({ids,i,z:ids.reduce((sum,id)=>sum+p[id][2],0)})).sort((a,b)=>a.z-b.z);
    for(const {ids,i} of order){
      const [a,b,d]=ids.map(id=>p[id]);
      if((b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])<=0)continue;
      const color=ghost?colors[i%colors.length]:"hsl("+((i*63+(reduced?205:t*100))%360)+" 95% 74%)";
      ctx.beginPath();ids.forEach((id,j)=>j?ctx.lineTo(p[id][0],p[id][1]):ctx.moveTo(p[id][0],p[id][1]));ctx.closePath();
      if(!ghost){
        const fill=ctx.createLinearGradient(-r,-r,r,r);
        fill.addColorStop(0,"#fff9ff");fill.addColorStop(.31,color);fill.addColorStop(1,"#37224e");
        ctx.fillStyle=fill;ctx.globalAlpha=alpha;ctx.fill();
      }
      ctx.globalAlpha=alpha;ctx.strokeStyle=ghost?color:"#fff6ff";ctx.lineWidth=ghost?1:1.6;ctx.stroke();
    }
  }
  function rings(front){
    for(let i=0;i<4;i++){
      const a=i*Math.PI/4+.22+(reduced?0:.15*Math.sin(t*1.4+i));
      const k=Math.cos(a),s=Math.sin(a),rad=1.82+i*.12,depth=.71+i*.08;
      ctx.beginPath();
      // Half-orbits meet at depth zero; layer the cube between the two passes.
      for(let j=0;j<=32;j++){
        const u=(front?0:Math.PI)+j*Math.PI/32;
        const x=Math.cos(u)*rad,y=Math.sin(u)*.42,z=Math.sin(u)*depth;
        const p=project(x*k-y*s,x*s+y*k,z);
        if(j)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);
      }
      ctx.strokeStyle=colors[i];ctx.lineWidth=front?1.35:1;ctx.globalAlpha=front?.67:.32;ctx.stroke();
      const phase=i*1.68+(reduced?0:t*(4.2+i*.35)*(i%2?-1:1));
      if((Math.sin(phase)>=0)===front){
        const pAt=u=>{const x=Math.cos(u)*rad,y=Math.sin(u)*.42;return project(x*k-y*s,x*s+y*k,Math.sin(u)*depth);};
        const lead=pAt(phase),tail=pAt(phase-(i%2?-.18:.18));
        ctx.strokeStyle=colors[i];ctx.lineWidth=front?3:1.8;ctx.globalAlpha=front?.86:.48;
        ctx.beginPath();ctx.moveTo(tail[0],tail[1]);ctx.lineTo(lead[0],lead[1]);ctx.stroke();
        ctx.fillStyle="#fff7ff";ctx.beginPath();ctx.ellipse(lead[0],lead[1],front?1.8:1.25,front?1.3:.9,a,0,Math.PI*2);ctx.fill();
      }
    }
  }
  ctx.save();ctx.translate(cx,cy);
  const glow=ctx.createRadialGradient(0,0,r*.35,0,0,r*2.05);
  glow.addColorStop(0,"#e8d5ff96");glow.addColorStop(.54,"#9c6cff40");glow.addColorStop(1,"#a580ff00");
  ctx.fillStyle=glow;ctx.fillRect(-r*2.1,-r*2.1,r*4.2,r*4.2);
  if(ringPhase)rings(false);
  if(!reduced){
    for(let i=3;i>=1;i--){
      ctx.save();ctx.translate(-i*2.3,i*1.05);hull(angle-i*.46,.065+(3-i)*.035,true);ctx.restore();
    }
    for(let i=0;i<8;i++){
      const a=t*5+i*Math.PI/4,rx=Math.cos(a),ry=Math.sin(a)*.67;
      ctx.beginPath();ctx.moveTo(rx*r*1.40,ry*r*1.40);ctx.lineTo(rx*r*1.40-ry*(7+i%3*3),ry*r*1.40+rx*(7+i%3*3));
      ctx.globalAlpha=.27;ctx.strokeStyle=colors[i%4];ctx.lineWidth=1.25;ctx.stroke();
    }
  }
  ctx.globalAlpha=1;ctx.shadowColor="#cf8dff";ctx.shadowBlur=reduced?6:12;hull(angle,1,false);ctx.shadowBlur=0;
  if(ringPhase)rings(true);
  ctx.restore();
}
function drawForgeCube(e){
  const c=e.cube,r=e.w/2;
  ctx.save();
  const overloaded=forgeOverloadTier(c)>=0;
  const pose=overloaded?forgeOverloadPose(e):null;
  const cx=pose?.x??impactCenter(e),cy=pose?.y??e.y+r;
  ctx.fillStyle=overloaded?"#090a1f42":"#090a1f77";
  ctx.beginPath();ctx.ellipse(cx,floor.y-2,overloaded?26:21,4,0,0,2*Math.PI);ctx.fill();
  if(overloaded){
    drawForgeOverloadCube(cx,cy,r,c);ctx.restore();return;
  }
  ctx.translate(cx,cy);ctx.save();
  const open=c.last?.stage==="down"||c.last?.stage==="burst",danger=c.penalty>0;
  const q=c.turn?1-c.turn/.27:1;
  ctx.rotate(open?-.24:(c.turnFrom+(c.heading-c.turnFrom)*q*q*(3-2*q))*Math.PI/2);
  ctx.fillStyle=open?"#664726":danger?"#6e1836":"#292648";
  ctx.strokeStyle=open?"#fff2ad":danger?"#ff8fb0":"#cdbbff";ctx.lineWidth=3;
  ctx.fillRect(-r,-r,2*r,2*r);ctx.strokeRect(-r,-r,2*r,2*r);
  ctx.fillStyle=open?"#ffe08b":danger?"#ff769f":"#a58afe";
  if(c.last||danger){ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(8,0);ctx.lineTo(0,8);ctx.lineTo(-8,0);ctx.closePath();ctx.fill();}
  ctx.globalAlpha=.7;ctx.fillRect(-r+7,-r+5,2*r-14,3);ctx.fillRect(-r+6,r-8,7,3);
  ctx.restore();
  if(!c.last&&!danger){
    const dir=forgeCubeDirection(c),[right,left]=forgeCubeCode(c);
    drawForgeCubeMark(0,0,dir,dir===1?right-c.right:left-c.left);
  }
  if(c.guard>0){
    ctx.strokeStyle="#83efff";ctx.lineWidth=3;ctx.globalAlpha=Math.min(1,c.guard*7);
    for(let i=0;i<3;i++){
      const a=c.age*2.8+i*Math.PI*2/3,result=a+1.38;
      ctx.beginPath();ctx.arc(0,0,r+16,a,result);ctx.stroke();
      ctx.fillStyle="#cafaff";ctx.fillRect(Math.cos(result)*(r+16)-2.4,Math.sin(result)*(r+16)-2.4,4.8,4.8);
    }
  }
  ctx.restore();
}
function forgeCubeCue(e){
  const c=e.cube;
  if(c.last)return forgeLastCue(e);
  if(c.intro>0)return ["最終形態：真・炉心キューブ",""];
  if(c.penalty>0)return ["回転ミス：全域反撃",""];
  if(c.attack?.kind==="miss")return ["ミスディレクション",c.attack.emitted?"":"静止の構え"];
  if(c.attack?.kind==="quake")return ["跳躍衝撃波","床を走り、壁で跳ね返る。"];
  if(c.attack?.kind==="discs")return ["チャクラム ｜ "+(c.attack.mode==="aim"?"自機狙い":"自機外し"),"この召喚では同じ種類の弾幕が連なる。"];
  return ["真・炉心キューブ",""];
}


// Last HP: timed endurance, then three ground impacts to release the stored energy.
const FORGE_LAST_MIX=10, FORGE_LAST_OFUDA=20, FORGE_LAST_CLUSTER=30;
const FORGE_CLUSTER_TAIL=1.75, FORGE_CLUSTER_LESSONS=[.62,4.35];
const FORGE_CLUSTER_SLOW=.36, FORGE_CLUSTER_LESSON_TIME=1.65;
const FORGE_CLUSTER_SHOCK_GAP=.62, FORGE_CLUSTER_RING_CUT=3;
const FORGE_CLUSTER_SPREAD=34;
const FORGE_LAST_STEPS=["sweep","laser1","laser2","sweepOne","miss","cluster"];
const FORGE_TIGHT_HIT_SIZE=2;
function forgeFinalCluster(e){
  const q=e?.phase==="cube"?e.cube?.last:null;
  return q?.stage==="frenzy"&&q.move==="cluster"?q:null;
}
function forgeClusterTimeScale(realDt){
  const q=forgeFinalCluster(forgeBoss());
  if(!q)return 1;
  if(q.lessonLeft<=0&&q.guideIndex<FORGE_CLUSTER_LESSONS.length&&q.t>=FORGE_CLUSTER_LESSONS[q.guideIndex]){
    q.guideIndex++;q.lessonLeft=FORGE_CLUSTER_LESSON_TIME;q.guideHit=false;
    playSfx("chargeLow",{volume:.45});
  }
  const scale=q.lessonLeft>0?FORGE_CLUSTER_SLOW:1;
  q.feedback=Math.max(0,q.feedback-realDt);
  q.lessonLeft=Math.max(0,q.lessonLeft-realDt);
  return scale;
}
function forgeShockFinalCluster(e,x){
  const q=forgeFinalCluster(e);
  if(!q)return false;
  const groups=new Map();
  for(const b of bullets){
    if(!b.alive||b.owner!=="enemy"||b.ownerId!==e.id||!b.forgeShockRing)continue;
    const ring=b.forgeShockRing;
    if(!groups.has(ring))groups.set(ring,{ring,members:[],x:0,y:0,vx:0,vy:0});
    const g=groups.get(ring);
    g.members.push(b);g.x+=b.x+b.w/2;g.y+=b.y+b.h/2;g.vx+=b.vx;g.vy+=b.vy;
  }
  if(!groups.size)return false;
  const sorted=[...groups.values()];
  for(const g of sorted){
    const n=g.members.length;
    g.x/=n;g.y/=n;g.vx/=n;g.vy/=n;
    const ahead=g.vy>25?Math.min(.9,Math.max(0,(floor.y-g.y)/g.vy)):0;
    g.score=Math.min(Math.abs(g.x-x),Math.abs(g.x+ahead*g.vx-x))+.42*Math.abs(floor.y-g.y);
  }
  sorted.sort((a,b)=>a.score-b.score);
  const cut=sorted.slice(0,FORGE_CLUSTER_RING_CUT);
  for(const g of cut){
    for(const b of g.members)b.alive=false;
    impactRing(g.x,g.y,g.members.length>15?66:35,.40,"#fff0ab");
  }
  for(const g of sorted.slice(cut.length)){
    if(g.ring.expanded)continue;
    g.ring.expanded=true;
    for(const b of g.members){
      b.vx=g.vx*.29+FORGE_CLUSTER_SPREAD*Math.cos(b.forgeShockAngle);
      b.vy=g.vy*.29+FORGE_CLUSTER_SPREAD*Math.sin(b.forgeShockAngle);
    }
  }
  q.next=Math.max(q.next,q.t+FORGE_CLUSTER_SHOCK_GAP);
  q.feedback=.85;q.removed=cut.length;
  if(q.lessonLeft>0&&!q.guideHit){q.guideHit=true;q.lessonLeft=Math.min(q.lessonLeft,.62);}
  playSfx("chargeMid",{volume:.65});
  return true;
}
function forgeTightPlayerHitbox(){
  if(activeStage!==2)return false;
  const e=forgeBoss();
  const q=e?.phase==="cube"?e.cube?.last:null;
  return q?.stage==="ofuda"||(q?.stage==="frenzy"&&q.move==="cluster");
}
function forgeLastBombMode(){
  const e=forgeBoss();
  return !!e&&e.phase==="cube"&&["mix","ofuda","frenzy"].includes(e.cube.last?.stage);
}
function forgeLastClear(e){
  forgeCubeClear(e.cube);e.duelSweep=null;e.duelLasers=null;impact.waves=[];
}
function forgeStartLast(e){
  forgeLastClear(e);
  e.cube.last={stage:"warning",t:0,next:0,step:-1,finishes:0,pulse:0,row:0};
  e.y=floor.y-e.h;
  playSfx("survivalAlarm");impactRing(impactCenter(e),e.y+e.h/2,180,.84,"#ffad7e");
}
function forgeLastMix(e){
  const c=e.cube,q=c.last;
  q.stage="mix";q.t=0;q.next=FORGE_MISS_TELL;
  c.attack={kind:"miss",t:0,emitted:0,x:impactPlayerX(),y:player.y+player.h/2}; queueStage2Shot("quiet",10);
  // Discs and bending grains overlap, but all discs in this phase are off-aim.
  for(let i=0;i<10;i++){
    const tx=(i%5+.5)*WORLD.width/5,ty=i<5?66:143;
    c.discs.push({x:tx,y:ty,tx,ty,a:i*2.399,i,age:0,life:2.4+i*.61,mode:"gap",anchor:c.attack});
  }
}
function forgeLastRain(e,q){
  const n=q.row++,phase=Math.min(1,q.t/shipEndurance(FORGE_LAST_OFUDA));
  // Alternating tilted curtains; the broader moving gaps leave a lane to route through.
  const dir=n%6<3?1:-1,angle=Math.PI/2+dir*(.22+.13*Math.sin(n*.46));
  const lane=320+Math.sin(n*.58)*162;
  for(let i=-3;i<=22;i++){
    const landing=i*32+Math.sin(n*.73)*19;
    if(Math.abs(landing-lane)<53-phase*12)continue;
    const y=-11-forgeCubeRand(0,18);
    const x=landing-Math.cos(angle)/Math.sin(angle)*(floor.y-y);
    if(x < -168||x>WORLD.width+168)continue;
    forgeShot(e,x,y,angle+forgeCubeRand(-.024,.024),forgeCubeRand(141,199)+phase*47,"gap",0,7,
      {forgeOfuda:true,forgeTint:["#85f3f0","#ff8cae","#ffe394","#b8a9ff"][(n+i+4)%4],forgeWideEntry:true});
  }
}
function forgeLastNext(e){
  const c=e.cube,q=c.last;
  forgeLastClear(e);q.t=0;
  const next=FORGE_LAST_STEPS[++q.step];q.move=next;
  if(next==="sweep"||next==="sweepOne"){
    const count=next==="sweep"?3:1;
    forgeStartSweep(e,count, count===3?undefined:[true]);
  }else if(next==="laser1"||next==="laser2"){
    const angle=next==="laser1"?-.29:.06;
    e.duelLasers={x:impactCenter(e),y:135,angle,beams:12,elapsed:0,ringSent:false,final:true};
    e.y=135-e.h/2;
    impactRing(impactCenter(e),135,91,.56,"#ffc2f5");playSfx("chargeHigh");
  }else if(next==="miss"){
    c.attack={kind:"miss",t:0,next:0,until:2.55,emitted:0,x:0,y:0};
  }else if(next==="cluster"){
    Object.assign(q,{next:.17,guideIndex:0,lessonLeft:0,guideHit:false,feedback:0,removed:0});
    e.y=58;e.bodyVolley=0;
    playSfx("frenzy");
  }else{
    q.stage="down";e.y=floor.y-e.h;e.x=(WORLD.width-e.w)/2;
    impactRing(impactCenter(e),floor.y,156,.65,"#affff3");playSfx("chargeMid");
  }
}
function updateForgeLast(e,dt){
  const c=e.cube,q=c.last;
  q.t+=dt;q.pulse=Math.max(0,q.pulse-dt);

  if(q.stage==="warning"){
    if(q.t>=1.65)forgeLastMix(e);
  }else if(q.stage==="mix"){
    if(q.t>=shipEndurance(FORGE_LAST_MIX)){
      forgeLastClear(e);q.stage="ofuda";q.t=0;q.next=.18;
      playSfx("chargeHigh");return;
    }
    updateForgeCubeHazards(e,dt);
    if(q.t>=q.next&&q.t<shipEndurance(FORGE_LAST_MIX)-1.8){
      if(!c.attack.emitted){c.attack.x=impactPlayerX();c.attack.y=player.y+player.h/2;}
      forgeCubeMissSpawn(c);q.next+=FORGE_MISS_INTERVAL*1.24;
    }
  }else if(q.stage==="ofuda"){
    if(q.t>=shipEndurance(FORGE_LAST_OFUDA)){
      q.stage="frenzy";playSfx("frenzy");forgeLastNext(e);return;
    }
    if(q.t>=q.next&&q.t<shipEndurance(FORGE_LAST_OFUDA)-.20){
      forgeLastRain(e,q);q.next+=.41-.17*Math.min(1,q.t/shipEndurance(FORGE_LAST_OFUDA));
    }
  }else if(q.stage==="frenzy"){
    const patternDt=dt/shipEndurance(1);
    if(q.move==="sweep"||q.move==="sweepOne"){
      updateForgeSweep(e,patternDt);if(!e.duelSweep)forgeLastNext(e);
    }else if(q.move==="laser1"||q.move==="laser2"){
      updateForgeLasers(e,patternDt);if(!e.duelLasers)forgeLastNext(e);
    }else if(q.move==="miss"){
      updateForgeCubeHazards(e,dt);updateForgeCubeAttack(e,patternDt);
      if(!c.attack||q.t>=shipEndurance(4.65))forgeLastNext(e);
    }else if(q.move==="cluster"){
      if(q.t>=shipEndurance(FORGE_LAST_CLUSTER)-1e-6){forgeLastNext(e);return;}
      if(q.t>=q.next&&q.t<shipEndurance(FORGE_LAST_CLUSTER)-FORGE_CLUSTER_TAIL){
        forgeCluster(e,true);
        q.next=q.t+.48-.12*(q.t/shipEndurance(FORGE_LAST_CLUSTER));
      }
    }
  }else if(q.stage==="burst"&&q.t>=1.35&&player.hp>0){
    e.hp=0;finishEnemy(e);
  }
}
function forgeLastImpact(e){
  const q=e.cube.last;
  if(q?.stage!=="down")return false;
  const need=shipRequirement(3);q.finishes++;q.pulse=.53;
  const x=impactCenter(e),y=e.y+e.h/2;
  const color=q.finishes>=need?"#ffffff":q.finishes/need>=.5?"#f8c4ff":"#ffe3a5";
  impactRing(x,y,75+q.finishes*45,.72,color);triggerStompShake();
  playSfx(q.finishes===1?"chargeLow":q.finishes<need?"chargeMid":"chargeHigh");
  if(q.finishes>=need){
    q.stage="burst";q.t=0;
    for(let i=0;i<120;i++)forgeShot(e,x,y,i*2.399,forgeCubeRand(109,438),"gap",0,forgeCubeRand(3,10),
      {forgeDot:true,forgeTint:forgeCubeColor(),impactLesson:true});
    playSfx("bomb");
  }
  return true;
}
function forgeLastCue(e){
  const q=e.cube.last;
  if(q.stage==="warning")return ["⚠ WARNING ｜ 最終耐久",""];
  if(q.stage==="mix")return ["最終耐久 ｜ 曲がる弾とチャクラム","あと "+Math.ceil(shipEndurance(FORGE_LAST_MIX)-q.t)+" 秒 ｜ 左クリック：ショット ／ B・X：ボム"];
  if(q.stage==="ofuda")return ["最終耐久 ｜ 御札の雨","あと "+Math.ceil(shipEndurance(FORGE_LAST_OFUDA)-q.t)+" 秒"];
  if(q.stage==="down")return ["炉心ダウン","衝撃波 "+q.finishes+" / "+shipRequirement(3)];
  if(q.stage==="burst")return ["炉心解放",""];
  if(q.move.startsWith("sweep")){
    const p=e.duelSweep;
    return ["発狂 ｜ 高速横断弾",forgeSweepInstruction(p)];
  }
  if(q.move.startsWith("laser"))return ["発狂 ｜ 屈折レーザー "+(q.move==="laser1"?"1":"2")+" / 2","曲線で拡散 → 直線で収束"];
  if(q.move==="cluster"){
    const time=Math.max(0,Math.ceil(shipEndurance(FORGE_LAST_CLUSTER)-q.t));
    const tip=q.lessonLeft>0
      ?(q.guideHit?"衝撃波で大輪がほどけた！":"SLOW "+q.guideIndex+"/2 ｜ ジャンプ → "+controlLabel("dive")+" で急降下")
      :q.feedback>0?"大輪を "+q.removed+" 個消去 ｜ 残りは円形に拡散":"";
    return ["発狂 ｜ 大輪の弾幕　あと "+time+" 秒",tip];
  }
  return ["発狂 ｜ ミスディレクション",""];
}
function drawForgeClusterLessonArrows(q){
  if(!(q.lessonLeft>0)||q.guideHit)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cx=player.x+player.w/2,cy=player.y+player.h/2;
  const gap=player.w/2+23;
  const bounce=reduced?0:7*(.5-.5*Math.cos((FORGE_CLUSTER_LESSON_TIME-q.lessonLeft)*9));
  const y=Math.max(28,Math.min(floor.y-31,cy-16+bounce));
  ctx.lineJoin="round";ctx.lineCap="round";
  for(const x of [cx-gap,cx+gap]){
    if(x<13||x>WORLD.width-13)continue;
    ctx.beginPath();ctx.moveTo(x-8,y-15);ctx.lineTo(x+8,y-15);
    ctx.lineTo(x+12,y-11);ctx.lineTo(x+12,y+4);ctx.lineTo(x,y+16);
    ctx.lineTo(x-12,y+4);ctx.lineTo(x-12,y-11);ctx.closePath();
    ctx.lineJoin="miter";ctx.fillStyle="#102736";ctx.fill();
    ctx.lineWidth=4;ctx.strokeStyle="#10182b";ctx.stroke();
    ctx.lineWidth=1.4;ctx.strokeStyle="#8ffff5";ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-3,y-8);ctx.lineTo(x-3,y+1);
    ctx.lineTo(x-7,y+1);ctx.lineTo(x,y+9);ctx.lineTo(x+7,y+1);
    ctx.lineTo(x+3,y+1);ctx.lineTo(x+3,y-8);
    ctx.closePath();ctx.fillStyle="#ffe499";ctx.fill();
  }
}
function drawForgeLastOverlay(e){
  const q=e.cube?.last;
  if(!q)return;
  ctx.save();
  if(q.stage==="frenzy"&&q.move==="cluster")drawForgeClusterLessonArrows(q);
  if(q.stage==="warning"){
    const f=Math.sin(q.t*8)**2;
    ctx.fillStyle="rgba(126,24,56,"+(.15+.15*f)+")";ctx.fillRect(0,0,WORLD.width,floor.y);
    ctx.fillStyle="#ffe2a2";ctx.textAlign="center";ctx.font="900 37px system-ui";
    ctx.fillText("⚠  WARNING",WORLD.width/2,168);
  }
  if(q.finishes){
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const brightness=q.stage==="burst"?Math.min(.97,.29+.24*q.pulse/.53+.65*q.t):.195*q.finishes/shipRequirement(3)+.22*q.pulse/.53;
    ctx.fillStyle="rgba(255,247,220,"+(reduced?Math.min(.54,brightness):brightness)+")";
    ctx.fillRect(0,0,WORLD.width,WORLD.height);
    if(q.stage==="burst"){
      const x=impactCenter(e),y=e.y+e.h/2,scale=1-Math.exp(-q.t*4);
      for(let i=0;i<3;i++){
        ctx.globalAlpha=Math.max(0,.8-q.t*.58);
        ctx.strokeStyle=["#fffce8","#f5d0ff","#b8fff2"][i];ctx.lineWidth=3+i*3;
        ctx.beginPath();ctx.arc(x,y,Math.max(1,(180+i*115)*scale-i*16),0,Math.PI*2);ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function forgeDuelRing(e,x,y,angle,count,speed){
  const phase=e.attackIndex;
  for(let i=0;i<count;i++){
    forgeShot(e,x,y,angle+i*2*Math.PI/count,speed,"gap",0,5+(i%4===0?2:0),
      {forgeDot:true,forgeTint:phase%2?"#ffc5f3":"#ed9de8"});
  }
}
function forgeDuelCast(e){
  const n=e.attackIndex++, level=1-Math.ceil(e.hp/FORGE_CORE_HP)/4;
  const x=impactCenter(e),y=e.y+e.h/2;
  if(n%2===0){
    const angle=Math.PI/2+n*.39, beams=10+(level>=.5?2:0);
    e.duelLasers={x,y,angle,beams,elapsed:0,ringSent:false};
    forgeDuelRing(e,x,y,angle+.14,28,116+level*32);
    impactRing(x,y,89,.60,"#ffc2f5");playSfx("chargeHigh");
  }else{
    const p=n>>1,dir=FORGE_STORM_DIRS[[1,3,4,1][p%4]], {nx,ny}=dir;
    const keyX=impactClamp(impactPlayerX(),118,WORLD.width-118)-nx*67;
    const keyY=floor.y-16-ny*105;
    const key=forgeShot(e,keyX,keyY,Math.atan2(ny,nx),8,"gap",0,26,
      {impactStyle:"forgeKey",shieldErases:false,forgeKey:true,forgeKeyMark:dir.mark});
    const id=n+1;
    e.duelKeys.push({id,key,dir,x:keyX,y:keyY,next:e.duelClock+1.26,burst:0,end:e.duelClock+2.85});
    impactRing(keyX,keyY,58,.60,"#ffe48f");playSfx("chargeMid");
  }
}
function forgeDuelPressure(e,p){
  const {nx,ny,color}=p.dir,tx=-ny,ty=nx;
  // Tile the same 35-lane ripple over the arena's whole cross-section.
  const corners=[-p.x*tx-p.y*ty,(WORLD.width-p.x)*tx-p.y*ty,
    -p.x*tx+(floor.y-p.y)*ty,(WORLD.width-p.x)*tx+(floor.y-p.y)*ty];
  const span=WORLD.width+floor.y, step=6.2, drift=p.burst%2?3:0;
  const angle=Math.atan2(ny,nx);
  for(let i=Math.ceil((Math.min(...corners)-drift)/step);i<=Math.floor((Math.max(...corners)-drift)/step);i++){
    const lane=i*step+drift, x=p.x+tx*lane,y=p.y+ty*lane;
    // Rebase past the farthest corner so even lines past the wall find an inlet.
    const entry=forgeStormEntry(x+nx*span,y+ny*span,nx,ny);
    if(entry<0)continue;
    const far=entry-span, tile=((i+17)%35+35)%35-17;
    const delay=.54+.12*(.5+.5*Math.cos(tile*.93+p.burst*1.35));
    forgeShot(e,x-nx*far,y-ny*far,angle,Math.max(142,far/delay),"aim",0,7,
      {forgeDot:true,forgeTint:color,shieldErases:false,forgeRain:true,forgeDuelWave:p.id});
  }
  playSfx("wave",{volume:.72});
}
function forgeDuelIntercept(e,b){
  const x=b.x+b.w/2,y=b.y+b.h/2;
  if(b.owner==="enemy"){
    if(!b.forgeDuelWave)return false;
    const w=e.duelWalls.find(w=>w.id===b.forgeDuelWave);
    if(!w)return false;
    const dx=x-w.x,dy=y-w.y,{nx,ny}=w.dir;
    if(Math.abs(dx*nx+dy*ny)>7+b.w/2||Math.abs(-dx*ny+dy*nx)>77+b.w/2)return false;
    if(e.duelClock-w.spark>.075){w.spark=e.duelClock;createReflectEffect(x,y,true);playSfx("reflect",{volume:.65});}
    b.owner="player";b.ownerId=PLAYER_ID;b.forgeReturn=e.id;b.forgeReturnLife=2.4;b.forgeDuelWave=0;
    b.forgeTint="#8ffff5";b.travelDistance=0;
    // Keep the original grain, with a short arc before it homes in.
    const a=Math.atan2(e.y+e.h/2-y,impactCenter(e)-x)+(w.returns++%2?1:-1)*.60;
    b.vx=Math.cos(a)*468;b.vy=Math.sin(a)*468;
    return true;
  }
  if(!b.wasHostile){
    const p=e.duelKeys.find(p=>p.key.alive&&aabb(b,p.key));
    if(p){
      b.alive=false;p.key.alive=false;
      const wx=p.key.x+p.key.w/2,wy=p.key.y+p.key.h/2;
      e.duelWalls.push({id:p.id,x:wx,y:wy,dir:p.dir,end:p.end+.72,spark:-Infinity,returns:0});
      impactRing(wx,wy,76,.44,"#8ffff5");createReflectEffect(wx,wy,true);playSfx("reflect");
      return true;
    }
  }
  if(b.damage>0&&aabb(b,e)){
    b.alive=false;
    // Independent of body hurt cooldown: every actual hit counts, exactly once.
    e.armorLeft--;
    if(e.armorLeft===0)forgeOpenCore(e);
    else if(e.armorLeft%5===0)impactRing(impactCenter(e),e.y+e.h/2,45,.27,"#80f5ff");
    return true;
  }
  return false;
}
function updateForgeReturn(b,dt){
  const e=forgeBoss();
  b.forgeReturnLife-=dt;
  if(!e||e.id!==b.forgeReturn||e.phase!=="duel"||b.forgeReturnLife<=0){b.alive=false;return;}
  const dx=impactCenter(e)-b.x-b.w/2,dy=e.y+e.h/2-b.y-b.h/2,d=Math.hypot(dx,dy)||1;
  const steer=1-Math.exp(-dt*20),vx=b.vx+(468*dx/d-b.vx)*steer,vy=b.vy+(468*dy/d-b.vy)*steer;
  const m=Math.hypot(vx,vy)||1;b.vx=vx*468/m;b.vy=vy*468/m;
}
const FORGE_LASER_TELL=.78, FORGE_LASER_SPEED=540, FORGE_LASER_IN=570, FORGE_LASER_TAIL=188, FORGE_LASER_TURN=.46;
function forgeLaserRange(c){
  return Math.hypot(Math.max(c.x,WORLD.width-c.x),Math.max(c.y,floor.y-c.y))+34;
}
function forgeLaserPass(c){
  const range=forgeLaserRange(c),outEnd=FORGE_LASER_TELL+(range+FORGE_LASER_TAIL)/FORGE_LASER_SPEED;
  if(c.elapsed<FORGE_LASER_TELL)return {tell:true,back:false,range,start:12,end:range};
  if(c.elapsed<outEnd){
    const d=(c.elapsed-FORGE_LASER_TELL)*FORGE_LASER_SPEED;
    return {tell:false,back:false,range,start:Math.max(12,d-FORGE_LASER_TAIL),end:Math.min(range,d)};
  }
  const t=c.elapsed-outEnd;
  if(t<FORGE_LASER_TURN)return {tell:true,back:true,range,start:10,end:range};
  const head=range-(t-FORGE_LASER_TURN)*FORGE_LASER_IN;
  if(head+FORGE_LASER_TAIL<10)return null;
  return {tell:false,back:true,range,start:Math.max(10,head),end:Math.min(range,head+FORGE_LASER_TAIL)};
}
function forgeLaserPoint(c,i,d,back=false){
  const step=2*Math.PI/c.beams;
  const a=c.angle+i*step+(back?.47*step:0);
  const bend=back?0:18*Math.min(1,d/61)*Math.sin(d*.037+i*.91);
  return [c.x+d*Math.cos(a)-bend*Math.sin(a),c.y+d*Math.sin(a)+bend*Math.cos(a)];
}
function forgeLaserSegments(c,i,p,segment){
  if(!p||p.end<=p.start)return;
  let a=forgeLaserPoint(c,i,p.start,p.back);
  if(p.back){segment(a,forgeLaserPoint(c,i,p.end,true));return;}
  for(let d=p.start;d<p.end;){
    d=Math.min(p.end,d+9);
    const b=forgeLaserPoint(c,i,d);segment(a,b);a=b;
  }
}
function updateForgeLasers(e,dt){
  const c=e.duelLasers;
  if(!c)return;
  c.elapsed+=dt;
  const p=forgeLaserPass(c);
  if(!p){e.duelLasers=null;return;}
  if(!p.tell&&!p.back&&!c.ringSent){
    c.ringSent=true;
    forgeDuelRing(e,c.x,c.y,c.angle+Math.PI/c.beams,c.final?30:36,c.final?194:183);
    queueStage2Shot("laser",c.beams);
  }
  if(p.back&&!c.returnTell){c.returnTell=true;playSfx("chargeLow");}
  if(p.back&&!p.tell&&!c.returnSent){c.returnSent=true;queueStage2Shot("laser",c.beams);playSfx("reflect",{volume:.72});}
  if(p.tell||impactBuried()||player.hitTimer>0)return;
  const h=endurancePlayerHitbox(),x=h.x+h.w/2,y=h.y+h.h/2;
  const radius=3.3+h.w/2;
  let hit=false;
  for(let i=0;i<c.beams&&!hit;i++)forgeLaserSegments(c,i,p,([ax,ay],[bx,by])=>{
    if(hit)return;
    const dx=bx-ax,dy=by-ay,t=impactClamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);
    if((x-ax-dx*t)**2+(y-ay-dy*t)**2<radius**2)hit=true;
  });
  if(hit)damagePlayer(1);
}
function drawForgeLasers(e){
  const c=e.duelLasers;
  if(!c)return;
  const p=forgeLaserPass(c);
  if(!p)return;
  ctx.save();ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();
  for(let i=0;i<c.beams;i++){
    let started=false;
    forgeLaserSegments(c,i,p,(a,b)=>{
      if(!started){ctx.moveTo(...a);started=true;}
      ctx.lineTo(...b);
    });
  }
  if(p.tell){
    ctx.setLineDash(p.back?[3,6]:[4,7]);ctx.strokeStyle=p.back?"#9eefff8c":"#dd89d570";
    ctx.lineWidth=1.5;ctx.stroke();
  }else{
    const palette=p.back?[[15,"#70c9ff41"],[8,"#7deef0ca"],[3.7,"#ebffff"]]:[[16,"#f45ade35"],[9,"#fb68d9bd"],[3.7,"#fff2ff"]];
    for(const [width,color] of palette){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  }
  ctx.restore();
}

// Two color-coded curtains per pair; the deeper orange curtain needs the second jump.
function forgeStartSweep(e,count=FORGE_SWEEP_COUNT,script){
  const pairs=script||Array.from({length:count},(_,i)=>Math.random()<(i===0?.38:.47));
  // In a three-pair roll, guarantee one of each, but not in a fixed slot.
  if(!script&&count>=3&&pairs.every(x=>x===pairs[0])){
    const i=Math.floor(Math.random()*count);pairs[i]=!pairs[i];
  }
  let t=FORGE_SWEEP_TELL;
  const moments=[];
  for(let i=0;i<pairs.length;i++){
    const gap=pairs[i]?.34:FORGE_SWEEP_GAP;
    moments.push(t,t+gap);
    t+=gap+(pairs[i+1]?.95:.74);
  }
  e.duelSweep={t:0,fired:0,pairs,moments,end:moments[moments.length-1]+FORGE_SWEEP_RECOVER};
  playSfx("chargeLow");
  impactRing(impactCenter(e),e.y+e.h/2,92,.64,"#ffba88");
}
function forgeSweepBand(upper,double){
  return upper?[6,double?181:FORGE_SWEEP_HIGH]:[double?145:FORGE_SWEEP_LOW,floor.y-3];
}
function forgeLaunchSweep(e,upper,double){
  const [first,last]=forgeSweepBand(upper,double);
  const color=upper?"#a3e6ff":double?"#ffcf73":"#ffad81";
  for(const sign of [1,-1]){
    const edge=sign===1?0:WORLD.width;
    for(let row=first;row<=last;row+=9){
      for(let col=0;col<2;col++){
        const x=edge-sign*(6+col*FORGE_SWEEP_DEPTH);
        forgeShot(e,x,row,sign===1?0:Math.PI,FORGE_SWEEP_SPEED,"aim",0,8,{
          forgeSweep:sign,forgeDot:true,shieldErases:false,forgeTint:color
        });
      }
    }
    impactRing(edge,(first+last)/2,45,.29,color);
  }
  playSfx(upper?"chargeHigh":"wave",{volume:.86});
}
function updateForgeSweep(e,dt){
  const p=e.duelSweep;
  if(!p)return;
  p.t+=dt;
  while(p.fired<p.moments.length&&p.t>=p.moments[p.fired]){
    forgeLaunchSweep(e,p.fired%2!==0,p.pairs[Math.floor(p.fired/2)]);p.fired++;
  }
  if(p.t>=p.end)e.duelSweep=null;
}
function forgeSweepInstruction(p){
  if(!p)return "";
  const n=Math.min(p.pairs.length-1,Math.floor(p.fired/2));
  return (p.pairs[n]?"二段ジャンプ":"ジャンプ")+" → 急降下";
}
function drawForgeSweepCue(e){
  const p=e.duelSweep;
  if(!p||p.fired>=p.moments.length)return;
  const upper=p.fired%2!==0,double=p.pairs[Math.floor(p.fired/2)];
  const [first,last]=forgeSweepBand(upper,double);
  const top=first-4,h=last-first+8,wait=upper?.34:double?.83:.57;
  const remain=p.moments[p.fired]-p.t;
  if(remain>wait)return;
  const bright=1-impactClamp(remain/wait,0,1);
  ctx.save();ctx.fillStyle=upper?"#83dfff":double?"#ffd272":"#ff9d65";
  ctx.globalAlpha=.14+.23*bright;
  ctx.fillRect(0,top,34,h);ctx.fillRect(WORLD.width-34,top,34,h);
  ctx.globalAlpha=.48+.42*bright;
  ctx.fillRect(0,top,4,h);ctx.fillRect(WORLD.width-4,top,4,h);
  ctx.font="bold 13px system-ui";ctx.textAlign="center";
  for(let y=top+15;y<top+h;y+=24){
    ctx.fillText(upper?"↓":double?"↑↑":"↑",17,y);ctx.fillText(upper?"↓":double?"↑↑":"↑",WORLD.width-17,y);
  }
  ctx.restore();
}
function updateForgeBoss(e,dt){
  if(player.hp<=0)return;
  e.forgeGuideTime=Math.max(0,e.forgeGuideTime-dt);
  if(e.phase==="survival"){updateForgeSurvival(e,dt);return;}
  if(e.phase==="warning"){
    e.phaseTimer-=dt;
    if(e.phaseTimer<=0){startForgeArmor(e);playSfx("chargeMid");}
    return;
  }
  if(e.phase==="cube"){updateForgeCube(e,dt);return;}
  if(forgeIsOpen(e)){
    e.y=floor.y-e.h;
    e.x+=e.coreDir*57*dt;
    if(e.x<68||e.x>WORLD.width-e.w-68){
      e.x=impactClamp(e.x,68,WORLD.width-e.w-68);e.coreDir*=-1;
    }
    return;
  }
  e.duelClock+=dt;e.attackTimer-=dt;
  if(!e.duelLasers){
    e.x=WORLD.width/2-e.w/2+67*Math.sin(e.elapsed*1.30);
    e.y=103+20*Math.cos(e.elapsed*1.71);
  }
  if(e.attackTimer<=0){
    if(e.armorPattern%3===0){
      forgeStartSweep(e);e.attackTimer+=e.duelSweep.end+.66;
    }else{
      forgeDuelCast(e);e.attackTimer+=e.duelLasers?4.00:4.05;
    }
    e.armorPattern++;
  }
  for(const p of e.duelKeys){
    if(p.burst<3&&e.duelClock>=p.next){forgeDuelPressure(e,p);p.next+=.26;p.burst++;}
    if(e.duelClock>=p.end)p.key.alive=false;
  }
  e.duelKeys=e.duelKeys.filter(p=>p.key.alive||p.burst<3);
  e.duelWalls=e.duelWalls.filter(w=>w.end>e.duelClock);
  updateForgeLasers(e,dt);
  updateForgeSweep(e,dt);
}
function forgeCue(e){
  if(e.phase==="cube")return forgeCubeCue(e);
  if(e.phase==="survival"){
    if(e.survivalPart<=0)return ["第1形態：ご挨拶","五方向の弾列が現在位置を外して飛ぶ。最初は止まって、弾の隙間を見よう。"];
    if(forgeWallWindow(e))return ["防壁戦 "+e.forgeNext+" / "+FORGE_STORM_TIMES.length+" ｜ 壁 "+e.forgeWalls.length+"枚",
      "金色弾を撃つと、その波専用の防壁が出る。"];
    return ["ラスト10秒：気合避け","小弾の輪に大きな輪が混ざる。輪と輪の間を抜ける。"];
  }
  if(e.phase==="warning")return ["第2形態：装甲起動","金色弾を撃って防壁を作り、弾幕を追尾弾として返す。"];
  if(forgeIsOpen(e))return ["コア露出 ｜ 残り "+e.coreLeft+" ダメージ","地上のコアに踏みつけ・ショット・盾が通る。"];
  return ["弾アーマー "+e.armorLeft+" / "+shipRequirement(FORGE_ARMOR_MAX),e.duelSweep?forgeSweepInstruction(e.duelSweep):"ショットか防壁の追尾反撃で装甲を削る。"];
}
function drawForgeDefense(e){
  const t=e.survivalClock-FORGE_OPENING;
  ctx.save();ctx.beginPath();ctx.rect(0,0,WORLD.width,floor.y);ctx.clip();
  ctx.lineCap="round";
  for(const w of e.forgeWalls){
    const dx=-w.dir.ny*FORGE_WALL_HALF,dy=w.dir.nx*FORGE_WALL_HALF;
    const left=w.until-t;
    ctx.strokeStyle=w.dir.color;
    ctx.globalAlpha=.24*Math.min(1,left*3);ctx.lineWidth=15;
    ctx.beginPath();ctx.moveTo(w.x-dx,w.y-dy);ctx.lineTo(w.x+dx,w.y+dy);ctx.stroke();
    ctx.globalAlpha=.88*Math.min(1,left*3);ctx.lineWidth=2.5;ctx.stroke();
    ctx.globalAlpha=1;ctx.fillStyle=w.dir.color;ctx.font="bold 10px system-ui";
    ctx.textAlign="center";ctx.fillText(w.dir.name+" "+left.toFixed(1)+"s",w.x,w.y-18);
  }
  const newest=e.forgePlans.at(-1);
  if(newest&&newest.herd<3){
    ctx.strokeStyle="#ff83a7";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.ellipse(newest.oldX,floor.y-3,19,6,0,0,Math.PI*2);ctx.stroke();
  }
  for(const p of e.forgePlans){
    if(!p.key.alive)continue;
    const {nx,ny,color}=p.dir,x=p.key.x+p.key.w/2,y=p.key.y+p.key.h/2;
    const far=forgeStormEntry(x,y,nx,ny);
    ctx.setLineDash([4,6]);ctx.strokeStyle=color;ctx.globalAlpha=.42;ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(x-nx*far,y-ny*far);ctx.lineTo(x,y);ctx.stroke();
  }
  ctx.restore();
}
function drawForgeArena(e){
  if(e.phase==="cube"){
    drawForgeCubeArena(e);ctx.save();ctx.beginPath();ctx.rect(0,0,WORLD.width,floor.y);ctx.clip();
    drawForgeSweepCue(e);drawForgeLasers(e);ctx.restore();return;
  }
  if(e.phase==="survival"){
    if(forgeWallWindow(e)){drawForgeDefense(e);return;}
    if(e.survivalPart>0)return;
    ctx.save();ctx.lineWidth=1.5;
    FORGE_GATES.forEach((g,i)=>{
      ctx.strokeStyle=FORGE_LINE_COLORS[i*2];ctx.fillStyle="#15263d";
      ctx.beginPath();ctx.arc(g.x,g.y,10+Math.sin(e.elapsed*7)*1.4,0,2*Math.PI);
      ctx.fill();ctx.stroke();
    });
    ctx.restore();
    return;
  }
  if(e.phase!=="duel")return;
  ctx.save();ctx.beginPath();ctx.rect(0,0,WORLD.width,floor.y);ctx.clip();
  ctx.lineCap="round";ctx.lineJoin="round";
  drawForgeSweepCue(e);
  drawForgeLasers(e);
  for(const w of e.duelWalls){
    const dx=-w.dir.ny*77,dy=w.dir.nx*77,alpha=Math.min(1,(w.end-e.duelClock)*4);
    ctx.beginPath();ctx.moveTo(w.x-dx,w.y-dy);ctx.lineTo(w.x+dx,w.y+dy);
    ctx.globalAlpha=alpha;ctx.strokeStyle="#53ffec35";ctx.lineWidth=19;ctx.stroke();
    ctx.strokeStyle="#8ffff5";ctx.lineWidth=3;ctx.stroke();
    ctx.setLineDash([2,8]);ctx.strokeStyle="#ffffff";ctx.lineWidth=2;ctx.stroke();ctx.setLineDash([]);
    ctx.globalAlpha=1;
  }
  for(const p of e.duelKeys){
    if(!p.key.alive)continue;
    const {nx,ny}=p.dir;
    const far=forgeStormEntry(p.x,p.y,nx,ny);
    ctx.setLineDash([6,9]);ctx.strokeStyle="#ffe2a482";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(p.x-nx*far,p.y-ny*far);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.setLineDash([]);
  }
  ctx.restore();
}
function drawForgeBoss(e){
  if(e.phase==="cube"){drawForgeCube(e);return;}
  const cx=impactCenter(e),cy=e.y+e.h/2;
  const open=forgeIsOpen(e), pulse=.65+.35*Math.sin(e.elapsed*5);
  ctx.save();
  ctx.translate(cx,cy);
  if(e.duelSweep?.fired===0){
    const q=impactClamp(e.duelSweep.t/FORGE_SWEEP_TELL,0,1);
    ctx.save();
    ctx.strokeStyle="#ffb978";ctx.lineWidth=1.8+2*q;
    for(let i=0;i<3;i++){
      const r=42+(1-q)*(30+18*i)+4*i;
      ctx.globalAlpha=.22+.62*q-i*.07;
      ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.stroke();
    }
    ctx.globalAlpha=.12+.42*q;ctx.fillStyle="#ffe0a5";
    ctx.beginPath();ctx.arc(0,0,35,0,2*Math.PI);ctx.fill();
    ctx.restore();
  }
  if(e.phase==="duel"){
    ctx.save();ctx.rotate(e.elapsed*.64);
    ctx.strokeStyle="#92f6ee99";ctx.lineWidth=2.2;
    for(let i=0;i<4;i++){
      ctx.beginPath();ctx.arc(0,0,47,i*Math.PI/2+.15,i*Math.PI/2+1.24);ctx.stroke();
    }
    ctx.restore();
  }
  ctx.strokeStyle=open?"#fff1ae":"#78ced4";ctx.fillStyle=open?"#eabd71":"#23505b";
  ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-e.w/2,-e.h/2+9);
  ctx.lineTo(-e.w/2+9,-e.h/2);ctx.lineTo(e.w/2-9,-e.h/2);
  ctx.lineTo(e.w/2,-e.h/2+9);ctx.lineTo(e.w/2,e.h/2);
  ctx.lineTo(-e.w/2,e.h/2);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.globalAlpha=pulse;ctx.fillStyle=open?"#fff6cf":"#9ae2d9";
  ctx.fillRect(-9,-8,18,16);ctx.globalAlpha=1;
  ctx.fillStyle=open?"#432e19":"#142e40";
  if(!open){ctx.fillRect(-e.w/2+4,-11,e.w-8,5);ctx.fillRect(-e.w/2+4,6,e.w-8,5);}
  ctx.restore();

}
function drawForgeHud(e){
  if(!e)return;
  const [head,tip]=forgeCue(e),frenzy=e.phase==="survival"&&e.survive<=shipEndurance(FORGE_FRENZY);
  ctx.save();ctx.textAlign="center";
  ctx.fillStyle="#0d172aec";ctx.fillRect(132,12,376,52);
  ctx.strokeStyle=frenzy||e.phase==="warning"?"#ff8eb9":"#7ddbd9";ctx.strokeRect(132.5,12.5,375,51);
  ctx.fillStyle=frenzy?"#ffb3ce":"#eaffee";ctx.font="bold 14px system-ui";
  const timer=e.phase==="survival"?"  "+Math.ceil(e.survive)+"s":"";
  ctx.fillText(head+timer,320,34);
  ctx.font="11px system-ui";ctx.fillStyle="#d2e8ec";
  if(forgeFinalCluster(e)?.lessonLeft>0){ctx.fillStyle="#ffe49a";ctx.font="bold 12px system-ui";}
  ctx.fillText(tip,320,52,352);
  if(e.phase==="cube"){
    const bar=346/e.maxHp,c=e.cube;
    ctx.fillStyle="#0d172a";ctx.fillRect(132,67,376,19);
    for(let i=0;i<e.maxHp;i++){
      ctx.fillStyle=i>=e.hp?"#304657":c.last?"#ffe28c":"#c1a9ff";
      ctx.fillRect(147+i*bar,77,bar-2,5);
    }
    ctx.font="bold 9px system-ui";ctx.fillStyle="#f1e8ff";
    ctx.fillText("真・炉心 HP "+e.hp+" / "+e.maxHp,320,75);
  }
  if(e.phase==="duel"||e.phase==="core"){
    ctx.fillStyle="#0d172a";ctx.fillRect(132,67,376,19);
    ctx.fillStyle="#304657";ctx.fillRect(147,77,346,5);
    for(let i=0;i<FORGE_BODY_HP;i++){
      if(i<e.hp){
        ctx.fillStyle=i<e.hp-e.coreLeft?"#72dcd7":"#ffe9a6";
        ctx.fillRect(147+i*17.3,77,15.8,5);
      }
    }
    ctx.font="bold 9px system-ui";ctx.fillStyle="#dffcf6";ctx.fillText("本体 HP "+e.hp+" / "+e.maxHp,320,75);
  }
  ctx.restore();
}
