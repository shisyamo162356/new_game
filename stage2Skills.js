// Stage 02 unlockable skills and dice outcomes. Only the shop owns saved state.
const IMPACT_GUARD_CHARGE=1;
const IMPACT_SKILLS=[
  {id:"chargeShield",name:"三連チャージ盾",cost:1,icon:"⬡",desc:"Eを"+IMPACT_GUARD_CHARGE+"秒長押し。1.5秒だけ盾3枚。紫の反射不能弾を消し、反射できる弾を3方向に分ける。"},
  {id:"burrow",name:"潜地ダイブ",cost:1,icon:"⬇",desc:"高所からS / ↓を押したまま着地。強衝撃を放って3秒潜行する。上入力で早めに飛び出し、着地で弱衝撃。"}
];
const impactPerks={};
function resetImpactPerks(){
  Object.assign(impactPerks,{hold:null,charge:0,under:0,emerge:false,barrier:false,reverseRound:0});
}
function impactHas(id){return activeStage===2&&campaignUI.hasSkill(id);}
function impactCharged(){return activeStage===2&&impactPerks.charge>0;}
function impactBuried(){return activeStage===2&&impactPerks.under>0;}
function impactReversed(){return activeStage===2&&impactPerks.reverseRound===round;}
function impactPressGuard(){
  if(!impactHas("chargeShield"))return false;
  if(impactPerks.hold===null)impactPerks.hold={time:0,used:false};
  return true;
}
function impactReleaseGuard(toggle){
  const h=impactPerks.hold;impactPerks.hold=null;
  if(h&&!h.used&&gameState==="play")toggle();
}
function updateImpactPerks(dt){
  if(activeStage!==2)return;
  impactPerks.charge=Math.max(0,impactPerks.charge-dt);
  const h=impactPerks.hold;
  if(h&&!h.used&&!impactBuried()){
    h.time+=dt;
    if(h.time>=IMPACT_GUARD_CHARGE-1e-8){h.used=true;impactPerks.charge=1.5;playSfx("chargeHigh");}
  }
}
function impactEnterBurrow(){
  if(!impactHas("burrow")||impactPerks.emerge||impactBuried())return;
  impactPerks.under=3;
  impactRing(impactPlayerX(),floor.y,58,.31,"#b6f2cd");
  if(impactPerks.hold)impactPerks.hold.used=true;
}
function impactExitBurrow(){
  impactPerks.under=0;impactPerks.emerge=true;
  player.y=floor.y-player.h-1;player.vy=-510;player.isGrounded=false;
  player.jumpsLeft=1;player.impactDive=false;
  impactRing(impactPlayerX(),floor.y,52,.30,"#b6f2cd");
  playSfx("chargeMid");
}
function impactAbsorbHit(){
  if(activeStage!==2||!impactPerks.barrier)return false;
  impactPerks.barrier=false;
  impactRing(impactPlayerX(),player.y+player.h/2,74,.47,"#ffe590");
  playSfx("reflect");return true;
}
function drawImpactPerks(){
  if(activeStage!==2)return;
  const h=impactPerks.hold, charge=impactPerks.charge;
  const labels=[];
  if(impactPerks.barrier)labels.push(["◇ バリア ×1","#ffdd91"]);
  if(impactReversed())labels.push(["⇄ このラウンドは左右反転","#ffa9da"]);
  if(impactBuried())labels.push(["⬇ 潜行 "+impactPerks.under.toFixed(1)+"s / ↑で浮上","#a7f5ce"]);
  if(charge>0)labels.push(["⬡ 三連盾 "+charge.toFixed(1)+"s","#ffe896"]);
  else if(h&&!h.used)labels.push(["⬡ チャージ "+Math.min(IMPACT_GUARD_CHARGE,h.time).toFixed(1)+" / "+IMPACT_GUARD_CHARGE.toFixed(1),"#adf2ff"]);
  ctx.save();ctx.textAlign="left";ctx.font="bold 12px system-ui";
  labels.forEach(([label,color],i)=>{
    const y=19+i*20;ctx.fillStyle="#0a1629dc";ctx.fillRect(8,y-13,ctx.measureText(label).width+14,17);
    ctx.fillStyle=color;ctx.fillText(label,15,y);
  });
  ctx.restore();
}

const IMPACT_CLOCK_SPEED=1.20, IMPACT_CLOCK_CORE=15, IMPACT_CLOCK_REACH=166;
const IMPACT_DICE_LABELS=["吸収弾・3波","刻み十字・20秒","ハズレ / 何もなし","追尾チャクラム ×10","次ラウンド操作反転","大当たり / バリア ×1"];
// 3 is the most frequent blank; the debuff and jackpot are the two rare faces.
const IMPACT_DICE_WEIGHTS=[24,18,34,14,5,5];
function pickImpactDiceFace(random=Math.random()){
  let ticket=random*100;
  for(let i=0;i<IMPACT_DICE_WEIGHTS.length;i++){
    ticket-=IMPACT_DICE_WEIGHTS[i];
    if(ticket<0)return i+1;
  }
  return 6;
}
const DICE_WEAVE_WARN=.62,DICE_WEAVE_SPACING=.86,DICE_WEAVE_SPEED=370,DICE_WEAVE_WAVES=4;
function startImpactDiceWeave(e){
  const base=impactClamp(impactPlayerX(),67,WORLD.width-67);
  const dir=base<WORLD.width/2?1:-1;
  const lanes=[base,base+dir*65,base+dir*118,base+dir*53].map(x=>impactClamp(x,62,WORLD.width-62));
  const fall=(floor.y+14)/DICE_WEAVE_SPEED;
  e.diceWeave={t:0,lanes,next:0,end:DICE_WEAVE_WARN+(DICE_WEAVE_WAVES-1)*DICE_WEAVE_SPACING+fall+.25};
}
function updateImpactDiceWeave(e,dt){
  const q=e.diceWeave;
  q.t+=dt;
  if(q.next<DICE_WEAVE_WAVES&&q.t>=q.next*DICE_WEAVE_SPACING+DICE_WEAVE_WARN){
    const gap=q.lanes[q.next++];
    for(let x=8;x<WORLD.width;x+=16){
      if(Math.abs(x-gap)<56)continue;
      const b=createBullet(x,-8,Math.PI/2,{owner:"enemy",ownerId:e.id,speed:DICE_WEAVE_SPEED});
      b.forgeTint=q.next%2?"#ffc99e":"#a8d9ff";b.forgeDot=true;
      bullets.push(b);
    }
    playSfx("wave",{volume:.48});
  }
  if(q.t>=q.end)e.diceWeave=null;
}
function drawImpactDiceWeave(q){
  if(!q||q.next>=DICE_WEAVE_WAVES)return;
  const tell=q.t-q.next*DICE_WEAVE_SPACING;
  if(tell<0)return;
  const x=q.lanes[q.next],y=floor.y-18;
  ctx.save();
  ctx.fillStyle="#76e7ff18";ctx.fillRect(x-50,0,100,floor.y);
  ctx.strokeStyle="#b4f6ff";ctx.lineWidth=1.5;ctx.setLineDash([5,8]);
  ctx.beginPath();
  for(const edge of [x-50,x+50]){ctx.moveTo(edge,0);ctx.lineTo(edge,y-14);}ctx.stroke();
  ctx.setLineDash([]);ctx.fillStyle="#122a3e";ctx.fillRect(x-49,y-13,98,24);
  ctx.strokeRect(x-49,y-13,98,24);
  ctx.fillStyle="#c8fbff";ctx.font="bold 12px system-ui";ctx.textAlign="center";
  ctx.fillText("抜け道 "+(q.next+1)+" / "+DICE_WEAVE_WAVES,x,y+3);
  ctx.fillStyle="#ffbd89";
  for(let col=8;col<WORLD.width;col+=16)if(Math.abs(col-x)>=56)ctx.fillRect(col-2,8,4,10);
  ctx.restore();
}
function impactDiceRoll(e,face=pickImpactDiceFace(),count=1){
  const required=shipRequirement(5);
  if(e.dicePending||e.diceClock||e.diceWeave||e.rolls>=required)return false;
  impactRoll(e,1+Math.floor(Math.random()*3));
  e.diceFace=face;e.dicePending=face;e.recover=.45;e.rolls=Math.min(required,e.rolls+count);
  e.hp=Math.max(1,3-Math.floor(e.rolls*3/required));
  playSfx("chargeMid");return true;
}
function resolveImpactDice(e,face){
  impactDiceBurst(impactCenter(e),e.y+e.h/2,face);
  e.diceResult=1.8;e.diceWeaveResult=face===2&&!!e.diceCrossSeen;
  if(face===1){
    e.diceVolley={left:3,next:.12};
  }else if(face===2){
    // Start the timed pattern cleanly instead of overlapping leftovers from a previous roll.
    e.diceVolley=null;
    for(const b of bullets)if(b.owner==="enemy"&&b.ownerId===e.id)b.alive=false;
    impact.hazards=impact.hazards.filter(h=>h.kind!=="disc");
    if(e.diceCrossSeen){startImpactDiceWeave(e);playSfx("chargeLow");}
    else {
    e.diceCrossSeen=true;
    e.diceClock={time:shipEndurance(20),arms:[-1,1].map(side=>({
      side,dir:side<0?1:-1,x:side<0?-156:WORLD.width+156,y:floor.y*.54,
      angle:side<0?.14:.44
    }))};
    playSfx("chargeLow");
    }
  }else if(face===4){
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      impact.hazards.push({kind:"disc",x:impactClamp(impactCenter(e)+Math.cos(a)*27,10,WORLD.width-10),
        y:impactClamp(e.y+Math.sin(a)*27,10,floor.y-10),a,t:-i*.035});
    }
    playSfx("wave");
  }else if(face===5)impactPerks.reverseRound=round+1;
  else if(face===6){impactPerks.barrier=true;playSfx("chargeHigh");}
  if(e.rolls===shipRequirement(5))e.diceOutro=face===1?3.4:face===4?4.2:1.1;
}
function updateImpactDice(e,dt){
  e.diceResult=Math.max(0,(e.diceResult||0)-dt);
  if(e.dicePending&&!e.turn){
    const face=e.dicePending;e.dicePending=0;resolveImpactDice(e,face);
  }
  const v=e.diceVolley;
  if(v){
    v.next-=dt;
    if(v.next<=0){
      const x=impactClamp(impactCenter(e)+(Math.random()-.5)*48,25,WORLD.width-25);
      const y=e.y-15-Math.random()*31;
      const a0=Math.random()*Math.PI*2;
      for(let i=0;i<12;i++)bullets.push(createBullet(x,y,a0+i*Math.PI/6,{owner:"enemy",ownerId:e.id,type:"drain",speed:166}));
      impactRing(x,y,45,.37,"#8dffb1");playSfx("wave");
      if(--v.left===0)e.diceVolley=null;else v.next=.41;
    }
  }
  if(e.diceWeave)updateImpactDiceWeave(e,dt);
  const c=e.diceClock;
  if(c){
    c.time=Math.max(0,c.time-dt);
    const elapsed=shipEndurance(20)-c.time,p=Math.min(1,elapsed/.95),entrance=1-(1-p)**3;
    for(const arm of c.arms){
      arm.angle+=arm.dir*IMPACT_CLOCK_SPEED*dt;
      arm.hitTime=Math.max(0,(arm.hitTime||0)-dt);
      // Carry the rotating spokes past the upper and lower corners of each half.
      const phase=elapsed*(arm.side<0?.97:1.11)+(arm.side<0?.16:2.43);
      const inset=111+58*Math.cos(phase);
      const anchor=arm.side<0?inset:WORLD.width-inset;
      const outside=arm.side<0?-156:WORLD.width+156;
      arm.x=outside+(anchor-outside)*entrance;
      arm.y=floor.y*.50+98*Math.sin(phase);
      if(elapsed>.95)forEachDiceFire(arm,(x,y,size)=>{
        if(aabb(player,{x:x-size/2,y:y-size/2,w:size,h:size}))damagePlayer(1);
      });
    }
    if(c.time<=1e-8)e.diceClock=null;
  }
  if(e.rolls===shipRequirement(5)&&!e.dicePending&&!e.diceClock&&!e.diceWeave&&!e.diceVolley){
    e.diceOutro-=dt;
    if(e.diceOutro<=0){e.hp=0;finishEnemy(e);}
  }
}
function impactTryClockShot(b){
  if(b.owner!=="player"||b.wasHostile)return false;
  const clock=enemies.find(e=>e.alive&&e.type==="impactDice")?.diceClock;
  const arm=clock?.arms.find(a=>a.x>=0&&a.x<=WORLD.width&&aabb(b,{
    x:a.x-IMPACT_CLOCK_CORE,y:a.y-IMPACT_CLOCK_CORE,w:IMPACT_CLOCK_CORE*2,h:IMPACT_CLOCK_CORE*2
  }));
  if(!arm)return false;
  b.alive=false;
  if(!(arm.hitTime>0)){
    for(const linked of clock.arms){linked.dir*=-1;linked.hitTime=.18;}
    impactRing(arm.x,arm.y,68,.35,"#b8f8ff");createReflectEffect(arm.x,arm.y,true);playSfx("reflect");
  }
  return true;
}
function forEachDiceFire(c,visit){
  for(let arm=0;arm<4;arm++){
    const a=c.angle+arm*Math.PI/2;
    for(let r=26;r<=IMPACT_CLOCK_REACH;r+=14){
      const size=r>96?12:11;
      visit(c.x+Math.cos(a)*r,c.y+Math.sin(a)*r,size);
    }
  }
}
function drawImpactDiceClock(c){
  ctx.save();
  for(const arm of c.arms){
    const left=arm.side<0;
    ctx.strokeStyle=left?"#f2a67463":"#f491c176";
    ctx.lineWidth=1;ctx.beginPath();ctx.arc(arm.x,arm.y,IMPACT_CLOCK_REACH,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle=left?"#f8ad7e99":"#dd92bb99";
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      ctx.fillRect(arm.x+Math.cos(a)*(IMPACT_CLOCK_REACH+3)-2,arm.y+Math.sin(a)*(IMPACT_CLOCK_REACH+3)-2,4,4);
    }
    ctx.globalAlpha=c.time>19.05?.35:1;
    forEachDiceFire(arm,(x,y,size)=>{
      ctx.fillStyle=left?"#fa765a":"#ec5895";ctx.fillRect(x-size/2,y-size/2,size,size);
      ctx.fillStyle=left?"#ffe49a":"#ffdbf0";ctx.fillRect(x-size/4,y-size/4,size/2,size/2);
    });
    ctx.globalAlpha=1;
    ctx.fillStyle=arm.hitTime>0?"#96eaff":"#172840";ctx.strokeStyle="#b0edf9";ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(arm.x,arm.y,IMPACT_CLOCK_CORE-1,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.textAlign="center";ctx.font="bold 18px system-ui";ctx.fillStyle=arm.hitTime>0?"#152745":"#f1fcff";
    ctx.fillText(arm.dir>0?"↻":"↺",arm.x,arm.y+6);
  }
  ctx.textAlign="center";ctx.font="bold 15px system-ui";
  const x=WORLD.width/2;
  ctx.fillStyle="#271a25";ctx.fillRect(x-99,28,198,24);
  ctx.fillStyle="#ffe49a";ctx.fillText("耐久 "+Math.ceil(c.time)+"s ｜ 核を撃って反転",x,45);ctx.restore();
}

const IMPACT_DICE_FX=[
  {color:"#80f4b0",count:18,kind:"in",life:.59},
  {color:"#ff9f6f",count:24,kind:"tick",life:.66},
  {color:"#ddebf0",count:10,kind:"dust",life:.4},
  {color:"#ff9fcf",count:20,kind:"disc",life:.68},
  {color:"#bc9cff",count:22,kind:"arrow",life:.74},
  {color:"#ffe18b",count:33,kind:"star",life:.93}
];
function impactDiceBurst(x,y,face){
  const fx=IMPACT_DICE_FX[face-1];
  const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const count=calm?Math.min(8,fx.count):fx.count;
  for(let i=0;i<count;i++){
    const a=(i+Math.random()*.6)*Math.PI*2/count, radius=(calm?.65:1)*(32+Math.random()*34);
    const outward=fx.kind!=="in";
    impact.diceFx.push({fx,x:x+Math.cos(a)*(outward?3:radius),y:y+Math.sin(a)*(outward?3:radius),
      vx:Math.cos(a)*radius*(outward?1:-1)/fx.life,vy:Math.sin(a)*radius*(outward?1:-1)/fx.life,
      a,t:0,size:2+Math.random()*3.8});
  }
}
function drawImpactDiceFx(){
  ctx.save();
  for(const p of impact.diceFx){
    const {fx,t,vx,vy,size,a}=p;
    ctx.save();
    ctx.globalAlpha=(1-t/fx.life)**.86;
    ctx.fillStyle=ctx.strokeStyle=fx.color;ctx.lineWidth=1.4;
    ctx.translate(p.x+vx*t,p.y+vy*t+(fx.kind==="dust"?30*t*t:0));
    ctx.rotate(a+t*(fx.kind==="disc"?16:2));
    if(fx.kind==="disc"){
      ctx.beginPath();ctx.arc(0,0,size,0,Math.PI*1.55);ctx.stroke();ctx.fillRect(-size,-1,size,2);
    }else if(fx.kind==="tick"){
      ctx.fillRect(-size,-1.5,size*2,3);
    }else if(fx.kind==="arrow"){
      ctx.beginPath();ctx.moveTo(-size,0);ctx.lineTo(size,0);ctx.lineTo(0,-size);
      ctx.moveTo(size,0);ctx.lineTo(0,size);ctx.stroke();
    }else if(fx.kind==="star"){
      ctx.beginPath();ctx.moveTo(-size*1.7,0);ctx.lineTo(-1,-1);ctx.lineTo(0,-size*1.35);ctx.lineTo(1,-1);
      ctx.lineTo(size*1.7,0);ctx.lineTo(1,1);ctx.lineTo(0,size*1.35);ctx.lineTo(-1,1);ctx.closePath();ctx.fill();
    }else{
      ctx.beginPath();ctx.arc(0,0,fx.kind==="dust"?size*.47:size*.75,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}
