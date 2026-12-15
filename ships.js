
/* Machine loadouts shared by campaign, collisions and the HUD. */
const SHIP_IDS=["standard","shooter","parry","beginner"];
const SHIP_COLORS={standard:"#7ef5e1",shooter:"#bdb1ff",parry:"#ffcf79",beginner:"#8cf1bb"};
const SHIP_LABELS={standard:"スタンダード型",shooter:"弾幕シューター型",parry:"変則型",beginner:"初心者寄り添い型"};
const SHIP_PARRY_WINDOW=.135, SHIP_PARRY_COOLDOWN=.32, SHIP_BURST_RADIUS=170;
const SHIP_OPTION_INTERVAL=.20, SHIP_SHOT_DAMAGE=.05, SHIP_BEGINNER_POP=.72, SHIP_BEGINNER_GUARD=.20;
let selectedShip="standard";
const shipState={};
function shipIs(id){return selectedShip===id;}
function shipMilestone(key){return typeof shipProgress!=="undefined"&&shipProgress.active(key);}
function shipStandardShieldCount(){return shipIs("standard")&&shipMilestone("lv5")?2:1;}
function shipOptionCount(){return 2+Number(shipMilestone("lv5"))+Number(shipMilestone("lv10"));}
function shipDamage(amount){return shipIs("beginner")?amount*(shipMilestone("lv5")?.50:.25):amount;}
function shipEndurance(seconds){return shipIs("beginner")?seconds*1.5:seconds;}
function shipRequirement(count){return Math.ceil(shipEndurance(count));}
function shipMaxHp(){return ((shipIs("beginner")?MAX_HP*2:MAX_HP)+(typeof shipProgress!=="undefined"?shipProgress.hpBonus():0))*(anotherRules()?.hp??1);}
function resetShip(){Object.assign(shipState,{age:0,parry:0,cooldown:0,pips:0,pulse:0,kind:"",held:false,serial:0,cutin:null,ripples:[],invuln:0,chain:0});}
function shipParryLesson(e){return e?.type==="sequenceBoss"&&shipIs("parry")&&!e.recoveryLesson&&bossStep(e)?.attack==="bullet";}
function shipMark(kind){shipState.kind=kind;shipState.pulse=.55;}
function shipLocalClear(x,y,r){
  const inside=(a,b)=>Math.hypot(a-x,b-y)<=r;
  for(const b of bullets)if(b.alive&&b.owner==="enemy"&&!b.forgeKey&&!b.impactLesson&&inside(b.x+b.w/2,b.y+b.h/2))b.alive=false;
  if(activeStage!==2)return;
  for(const h of impact.hazards)if(["ground","disc","spear","seamOrb","slash"].includes(h.kind)&&!h.lesson&&inside(h.x,h.y??floor.y))h.dead=true;
  for(const d of impact.drops)if(d.kind!=="gold"&&inside(d.x,d.y))d.life=0;
}
function shipOption(i){
  const a=shipState.age*2.8+i*(2*Math.PI/shipOptionCount());
  return {x:player.x+player.w/2+24*Math.cos(a),y:player.y+player.h/2-7+17*Math.sin(a)};
}
function shipMotionAngle(b,tx,ty){
  const a=Math.atan2(b.vy,b.vx), target=Math.atan2(ty-(b.y+b.h/2),tx-(b.x+b.w/2));
  return Math.atan2(Math.sin(target-a),Math.cos(target-a));
}
function shipTarget(b,withGimmicks=false){
  const list=[];
  for(const e of enemies){
    if(!e.alive||e.type==="impactChime")continue;
    if(!withGimmicks&&e.type.startsWith("impact")&&!impactHitboxOpen(e))continue;
    list.push({x:e.x+e.w/2,y:e.y+e.h/2,extra:0});
  }
  const spell=activeStage===ANOTHER_STAGE?anotherFight.attackTarget():null;
  if(spell)list.push({x:spell.x+spell.w/2,y:spell.y+spell.h/2,extra:0});
  if(activeStage===2&&withGimmicks){
    for(const h of bullets)if(h.alive&&(h.forgeKey||h.impactLesson||h.impactStyle==="bell")&&h.owner==="enemy")
      list.push({x:h.x+h.w/2,y:h.y+h.h/2,extra:145});
    for(const h of impact.hazards)if(h.kind==="disc"&&!h.dead)list.push({x:h.x,y:h.y,extra:145});
    const armor=enemies.find(e=>e.alive&&e.type==="impactArmor"&&e.armor>0);
    if(armor)for(const k of armor.chains)if(k.hp>0)list.push({x:k.x,y:k.y,extra:0});
  }
  const x=b.x+b.w/2,y=b.y+b.h/2,a=b.shipHeading??Math.atan2(b.vy,b.vx);
  let best=null,score=Infinity;
  for(const t of list){
    const dx=t.x-x,dy=t.y-y,dist=Math.hypot(dx,dy);
    const dot=(dx*Math.cos(a)+dy*Math.sin(a))/(dist||1);
    if(dot<(withGimmicks?.15:.62)||dist>(withGimmicks?600:245))continue;
    const c=dist*(1+(1-dot)*2)-t.extra;
    if(c<score){score=c;best=t;}
  }
  return best;
}
function shipFire(angle){
  if(shipIs("shooter")){
    const i=shipState.serial++,slot=i%shipOptionCount(),p=shipOption(slot),turn=slot%2?-.24:.24;
    const b=createBullet(p.x,p.y,angle+turn,{speed:350});
    Object.assign(b,{shipHoming:true,shipHeading:angle,damage:SHIP_SHOT_DAMAGE});
    bullets.push(b);// Interleave all emitters: each option contributes five shots per second.
    shotCooldown+=SHIP_OPTION_INTERVAL/shipOptionCount();
    if(i%3===0)playSfx("shot",{volume:.42});return true;
  }
  if(!shipIs("beginner"))return false;
  const x=Math.max(12,Math.min(WORLD.width-12,player.x+player.w/2+34*Math.cos(angle)));
  const y=Math.max(12,Math.min(floor.y-9,player.y+player.h/2+34*Math.sin(angle)));
  const b=createBullet(x,y,angle,{speed:0});
  Object.assign(b,{shipSeed:true,shipHeading:angle,seedTime:SHIP_BEGINNER_POP});
  bullets.push(b);shotCooldown=.62;playSfx("chargeLow",{volume:.45});return true;
}
function shipBulletStep(b,dt){
  if(b.shipSeed){
    b.seedTime-=dt;
    if(b.seedTime<=0){
      b.alive=false;
      const x=b.x+b.w/2,y=b.y+b.h/2,t=shipTarget(b,true);
      const a=t?Math.atan2(t.y-y,t.x-x):b.shipHeading;
      for(const offset of [-.26,-.13,0,.13,.26]){
        const shot=createBullet(x,y,a+offset,{speed:440});
        shot.shipBloom=true;bullets.push(shot);
      }
      if(activeStage===2)impactRing(x,y,45,.32,"#9df2be");
      playSfx("wave",{volume:.42});
    }
    return false;
  }
  if(b.shipHoming&&b.owner==="player"&&!b.wasHostile){
    const target=shipTarget(b,true);
    if(target){
      const max=(b.forgeKey?1:2.8)*dt;
      let angle=Math.atan2(b.vy,b.vx)+Math.max(-max,Math.min(max,shipMotionAngle(b,target.x,target.y)));
      const off=Math.atan2(Math.sin(angle-b.shipHeading),Math.cos(angle-b.shipHeading));
      angle=b.shipHeading+Math.max(-1.05,Math.min(1.05,off));
      const speed=Math.hypot(b.vx,b.vy);
      b.vx=Math.cos(angle)*speed;b.vy=Math.sin(angle)*speed;
    }
  }
  return true;
}
function shipMirrorShot(b){
  if(!b.shipHoming||b.owner!=="player"||b.wasHostile)return false;
  const mirror=enemies.find(e=>e.alive&&e.type==="mirrorBoss");
  if(!mirror)return false;
  const orb=bullets.find(h=>h.alive&&h.owner==="enemy"&&h.ownerId===mirror.id&&aabb(b,h));
  if(!orb)return false;
  b.alive=false;
  reflectFromShield(orb,{x:orb.x,y:orb.y,w:orb.w,h:orb.h,angle:0});
  return true;
}

const SHIP_RIPPLE_SPEED=825, SHIP_RIPPLE_ERASE=.38;
function shipParryDash(owner, x, y, sourceX=x){
  const another=activeStage===ANOTHER_STAGE&&anotherFight.attackTarget();
  const e=owner || enemies.find(actor=>actor.alive) || another;
  // Opposite the side the player came from. At the arena edge, arc over the enemy.
  const cx=e?e.x+e.w/2:x, cy=e?e.y+e.h/2:y;
  const dir=x<cx?1:x>cx?-1:sourceX<x?1:sourceX>x?-1:player.facing||1;
  let nx=e?cx+dir*(e.w/2+player.w/2+18):x+dir*84;
  let ny=e?cy:y;
  const min=player.w/2+7, max=WORLD.width-min;
  if(e&&(nx<min||nx>max))ny=Math.min(y,e.y-player.h/2-15);
  nx=Math.max(min,Math.min(max,nx));
  ny=Math.max(player.h/2+7,Math.min((anotherFight.inSpace()?WORLD.height:floor.y)-player.h/2,ny));
  player.x=nx-player.w/2;player.y=ny-player.h/2;
  player.vx=0;player.vy=0;player.isGrounded=player.y+player.h>=floor.y-.01;
  if(player.isGrounded)player.jumpsLeft=MAX_JUMPS;
  player.impactDive=false;player.impactDiveHeight=0;player.facing=nx>=cx?-1:1;
  shipState.cutin={x,y,nx,ny,left:.29};
  shipState.ripples.push({x:nx,y:ny,r:0,hit:false,target:e,another:!!another,seen:new WeakSet(),shotSeen:new WeakSet()});
}

const SHIP_RIPPLE_DAMAGE=10;
function shipShotProbe(x,y,r=3){
  return {x:x-r,y:y-r,w:r*2,h:r*2,owner:"player",ownerId:PLAYER_ID,
    alive:true,wasHostile:false,damage:SHIP_RIPPLE_DAMAGE};
}
function shipParryImpact(e,w){
  if(e.recoveryLesson)return;
  if(e.type==="impactForge"){
    if(forgeShockFinalCluster(e,w.x))return;
    if(e.phase==="cube")impactAcceptWave(e,{x:w.x,heavy:true});
    else if(e.phase==="duel")forgeDuelIntercept(e,shipShotProbe(e.x+e.w/2,e.y+e.h/2));
    else if(e.phase==="core")forgeCoreDamage(e,SHIP_RIPPLE_DAMAGE,"bullet");
    return;
  }
  if(e.type==="impactBud"){
    if(!e.shower&&!impact.drops.length){e.shower=IMPACT_GOLD_DELAY;playSfx("chargeLow");}
    return;
  }
  if(e.type==="impactLesson"){
    if(e.lesson===1)advanceImpactLesson(e);
    return;
  }
  if(e.type.startsWith("impact")){
    // Prefer a valid shot hit. If it can't hurt, apply the wave's strong-impact
    // reaction (or a legal stomp hit), never a second dose of damage.
    if(e.type==="impactSpring"&&!e.lifted){
      impactAcceptWave(e,{x:w.x,heavy:true});
      if(e.lifted)impactDamage(e,SHIP_RIPPLE_DAMAGE,"bullet",false,true);
      return;
    }
    if(impactDamage(e,SHIP_RIPPLE_DAMAGE,"bullet",false,true)>0)return;
    if(["impactArmor","impactFace","impactSeam"].includes(e.type)&&impactDamage(e,SHIP_RIPPLE_DAMAGE,"stomp",false,true)>0)return;
    impactAcceptWave(e,{x:w.x,heavy:true});return;
  }
  if(e.type==="enduranceBoss")return;
  if(e.type==="finalBoss"){
    if(finalDuelIsOpen(e)&&["bullet","stomp"].includes(e.weak))finalAcceptHit(e,e.weak);
    return;
  }
  const kind=canDamageEnemy(e,"bullet")?"bullet":e.type!=="sequenceBoss"&&canDamageEnemy(e,"stomp")?"stomp":null;
  if(kind&&damageEnemy(e,SHIP_RIPPLE_DAMAGE,kind)>0)createHitEffect(e.x+e.w/2,e.y+e.h/2);
}
function shipRippleMechanisms(w,reaches){
  const e=w.target;
  if(activeStage!==2||!e?.alive)return;
  const shot=(o,x,y,r,fn)=>{
    if(w.shotSeen.has(o)||!reaches(x,y,r))return false;
    w.shotSeen.add(o);
    return fn(shipShotProbe(x,y));
  };
  if(e.type==="impactForge"){
    for(const p of [...(e.forgePlans??[]),...(e.duelKeys??[])]){
      if(p.key.alive)shot(p.key,p.key.x+p.key.w/2,p.key.y+p.key.h/2,12,forgeInterceptBullet);
    }
    for(const d of e.cube?.discs??[])if(!d.dead)shot(d,d.x,d.y,10,forgeInterceptBullet);
  }
  if(e.type==="impactArmor"&&e.armor>0){
    for(const root of e.chains)if(root.hp>0)shot(root,root.x,root.y,12,impactTryChainShot);
  }
  if(!w.clockShot)for(const arm of e.diceClock?.arms??[]){
    if(arm.x>=0&&arm.x<=WORLD.width&&shot(arm,arm.x,arm.y,14,impactTryClockShot)){
      w.clockShot=true;break;
    }
  }
  for(const h of impact.hazards){
    if(h.kind==="disc"&&!h.dead)shot(h,h.x,h.y,10,impactTryShootHazard);
  }
  if(!w.bellShot)for(const b of bullets){
    if(b.owner==="enemy"&&b.alive&&b.impactStyle==="bell"&&shot(b,b.x+b.w/2,b.y+b.h/2,9,impactInterceptBellBullet)){
      w.bellShot=true;break;
    }
  }
}
function updateParryRipples(dt){
  if(shipState.cutin)shipState.cutin.left-=dt;
  for(const w of shipState.ripples){
    const previous=w.r;w.r+=SHIP_RIPPLE_SPEED*dt;
    const reaches=(x,y,pad=0)=>{
      const d=Math.hypot(x-w.x,y-w.y);
      return d+pad>=previous&&d-pad<=w.r;
    };
    shipRippleMechanisms(w,reaches);
    if(activeStage===ANOTHER_STAGE)anotherFight.goldRipple(reaches);
    const e=w.target;
    const spell=w.another&&activeStage===ANOTHER_STAGE&&anotherFight.attackTarget();
    if(!w.hit&&spell&&reaches(spell.x+spell.w/2,spell.y+spell.h/2,spell.w/2)){
      w.hit=anotherFight.damageAttack(SHIP_RIPPLE_DAMAGE);
    }
    if(!w.hit&&e?.alive&&reaches(e.x+e.w/2,e.y+e.h/2,Math.max(e.w,e.h)/2)){
      w.hit=true;shipParryImpact(e,w);
    }
    const tryClear=(o,x,y,pad,clear)=>{
      if(w.seen.has(o)||!reaches(x,y,pad))return;
      w.seen.add(o);
      if(Math.random()<SHIP_RIPPLE_ERASE)clear();
    };
    for(const b of bullets){
      if(b.alive&&b.owner==="enemy"&&!b.forgeKey&&!b.impactLesson)
        tryClear(b,b.x+b.w/2,b.y+b.h/2,Math.max(b.w,b.h)/2+12,()=>{b.alive=false;});
    }
    if(activeStage===2){
      for(const h of impact.hazards){
        if(!h.dead&&!h.lesson&&["disc","seamOrb","slash"].includes(h.kind))
          tryClear(h,h.x,h.y,18,()=>{h.dead=true;});
      }
      for(const d of impact.drops){
        if(d.kind!=="gold"&&d.t>=0&&!d.dead)
          tryClear(d,d.x,d.y,(d.r||6)+12,()=>{d.dead=true;d.life=0;});
      }
      const c=forgeBoss()?.cube;
      for(const g of c?.grains??[])if(!g.dead)
        tryClear(g,g.x,g.y,g.r+12,()=>{g.dead=true;});
      for(const d of c?.discs??[])if(!d.dead)
        tryClear(d,d.x,d.y,22,()=>{d.dead=true;});
    }
  }
  const limit=Math.hypot(WORLD.width,WORLD.height)+22;
  shipState.ripples=shipState.ripples.filter(w=>w.r<limit);
}
function drawParryWave(){
  if(!shipIs("parry")||!shipState.ripples?.length)return;
  ctx.save();
  for(const w of shipState.ripples){
    const fade=Math.max(0,1-w.r/(Math.hypot(WORLD.width,WORLD.height)+22));
    for(const [offset,color,width,alpha] of [[-13,"#faad61",1,.42],[-6,"#ffd487",5,.39],[0,"#fff0bb",1.7,.88]]){
      if(w.r+offset<=0)continue;
      ctx.globalAlpha=fade*alpha;ctx.strokeStyle=color;ctx.lineWidth=width;
      ctx.beginPath();ctx.arc(w.x,w.y,w.r+offset,0,Math.PI*2);ctx.stroke();
    }
  }
  ctx.restore();
}
function drawParryCutin(){
  const c=shipState.cutin;
  if(!shipIs("parry")||!c||c.left<=0||gameState!=="play")return;
  const fade=Math.min(1,c.left/.12), reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  ctx.save();ctx.globalAlpha=fade;
  if(!reduced){
    ctx.strokeStyle="#e99b5e70";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(c.nx,c.ny);ctx.stroke();
    ctx.strokeStyle="#fff3c1";ctx.lineWidth=1.2;ctx.stroke();
  }
  const x=Math.max(9,Math.min(WORLD.width-137,c.nx-62)),y=Math.max(50,Math.min(floor.y-59,c.ny-67));
  ctx.translate(x,y);
  ctx.fillStyle="#101a26e8";ctx.strokeStyle="#ffc775";ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(129,0);ctx.lineTo(119,26);ctx.lineTo(0,26);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle="#ffc775";ctx.fillRect(13,10,9,6);ctx.fillStyle="#fff2cf";ctx.font="900 13px system-ui";
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("PARRY  /  RIPPLE",73,13.4);
  ctx.restore();
}

function shipParryCatch(b,body){
  if(!shipIs("parry")||shipState.parry<=0||!shipMilestone("lv5"))return false;
  const pad=6;
  return aabb(b,{x:body.x-pad,y:body.y-pad,w:body.w+2*pad,h:body.h+2*pad})&&shipIncoming(b);
}
function shipParryInvulnerable(){return shipIs("parry")&&shipState.invuln>0;}
function shipIncoming(b=null){
  if(player.hp<=0||player.hitTimer>0||isBombActive()||impactBuried())return false;
  const x=player.x+player.w/2,y=player.y+player.h/2;
  if(shipIs("parry")&&shipState.parry>0){
    shipState.parry=0;shipState.pips=Math.min(3,shipState.pips+1);
    shipState.chain=shipState.invuln>0?shipState.chain+1:1;
    shipState.invuln=.50;shipState.cooldown=0;shipMark("parry");
    playParrySfx(shipState.chain);createReflectEffect(x,y,true);
    const owner=b&&enemies.find(e=>e.alive&&e.id===b.ownerId);
    if(owner?.type==="mirrorBoss"){
      reflectFromShield(b,{x:player.x,y:player.y,w:player.w,h:player.h,angle:0});
    }else if(b)b.alive=false;
    const target=owner||enemies.find(e=>e.alive);
    shipParryDash(target,x,y,b?b.x+b.w/2:x);
    return true;
  }
  const passive=shipIs("beginner")?(shipMilestone("lv10")?.50:SHIP_BEGINNER_GUARD):0;
  const guard=Math.min(.75,passive+(anotherRules()?.guard??0));
  if(guard>0&&!shipParryInvulnerable()&&Math.random()<guard){
    if(b)b.alive=false;
    player.hitTimer=.34;shipLocalClear(x,y,106);shipMark("guard");
    playSfx("reflect");createReflectEffect(x,y,true);return true;
  }
  return false;
}
function shipDirect(e,n){
  const lost=Math.min(e.hp,n);
  e.hp=Math.max(0,e.hp-n);e.hitTimer=.22;
  createHitEffect(e.x+e.w/2,e.y+e.h/2);
  if(e.hp<=0){
    if(e.type==="impactChime")e.chimeOutro=.95;
    else finishEnemy(e);
  }
  return lost;
}
function shipBurstTarget(e){
  if(!e.alive||e.recoveryLesson)return;
  if(e.type==="impactForge"){forgeShipBurst(e);return;}
  if(e.type==="enduranceBoss"||e.type==="impactLesson"||e.type==="sequenceBoss")return;
  if(e.type==="finalBoss"){
    if(finalDuelIsOpen(e))finalShipBurst(e);
    return;
  }
  if(e.type==="impactDice"){if(impactDiceRoll(e,undefined,2))loseReplayBadge("legit");return;}
  if(e.type==="impactArmor"&&e.armor>0){loseReplayBadge("legit");impactCrackArmor(e,0);return;}
  if(e.type==="impactChime"){impactAcceptWave(e,{x:player.x+player.w/2,heavy:true});return;}
  if(["impactBud","mirrorBoss"].includes(e.type)){loseReplayBadge("legit");shipDirect(e,2);return;}
  if(["impactFace","impactSeam"].includes(e.type)&&e.face!==0){loseReplayBadge("legit");impactRoll(e,2);e.face=0;return;}
  if(e.type==="impactMole"&&!e.open){loseReplayBadge("legit");e.open=3.9;e.tell=0;return;}
  if(e.type==="impactBrace"&&!e.open){loseReplayBadge("legit");e.open=3.5;return;}
  if(e.type==="impactSpring"&&!e.lifted){impactAcceptWave(e,{x:player.x,heavy:true});return;}
  if(["impactFace","impactSeam"].includes(e.type)&&e.turn>0)loseReplayBadge("legit");
  shipDirect(e,10);
}
function shipParryAction(){
  if(!shipIs("parry"))return false;
  if(gameState!=="play"||isPetrified(player)||impactBuried()||player.hp<=0||shipState.cooldown>0)return true;
  const x=player.x+player.w/2,y=player.y+player.h/2;
  if(shipState.pips===3&&!shipParryInvulnerable()){
    shipState.pips=0;shipState.cooldown=.65;shipState.parry=0;
    shipLocalClear(x,y,SHIP_BURST_RADIUS);
    const spell=activeStage===ANOTHER_STAGE&&anotherFight.attackTarget();
    if(spell&&Math.hypot(spell.x+spell.w/2-x,spell.y+spell.h/2-y)<=SHIP_BURST_RADIUS)anotherFight.damageAttack(10);
    for(const e of enemies)if(Math.hypot(e.x+e.w/2-x,e.y+e.h/2-y)<=SHIP_BURST_RADIUS)shipBurstTarget(e);
    shipMark("burst");playSfx("chargeHigh");createReflectEffect(x,y,true);triggerStompShake();
    return true;
  }
  shipState.parry=SHIP_PARRY_WINDOW+(shipMilestone("lv10")?.055:0);shipState.cooldown=SHIP_PARRY_COOLDOWN;
  if(activeStage===2){
    // The close-range blade may activate mechanisms that would normally need a shot.
    const hit={x:x-47,y:y-48,w:94,h:96,owner:"player",ownerId:PLAYER_ID,alive:true,wasHostile:false,damage:0};
    if(forgeInterceptBullet(hit)||impactInterceptBellBullet(hit)||impactTryShootHazard(hit)||impactTryClockShot(hit)||impactTryChainShot(hit))playSfx("reflect",{volume:.6});
  }
  return true;
}
function updateShip(dt){
  shipState.age+=dt;
  for(const k of ["parry","cooldown","pulse","invuln"])shipState[k]=Math.max(0,shipState[k]-dt);
  if(shipIs("shooter")&&shipState.held)firePlayerShot();
}
function drawShip(){
  if(shipIs("standard")||player.hp<=0||impactBuried())return;
  const x=player.x+player.w/2,y=player.y+player.h/2;
  ctx.save();ctx.strokeStyle=SHIP_COLORS[selectedShip];ctx.fillStyle=SHIP_COLORS[selectedShip];
  ctx.lineWidth=1.5;ctx.strokeRect(player.x+4,player.y+4,player.w-8,player.h-8);
  if(shipIs("shooter"))for(let i=0;i<shipOptionCount();i++){
    const p=shipOption(i);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.PI/4);
    ctx.fillStyle="#c3b5ffbb";ctx.fillRect(-4,-4,8,8);ctx.strokeRect(-4,-4,8,8);ctx.restore();
  }
  if(shipIs("parry")){
    for(let i=0;i<3;i++){ctx.fillStyle=i<shipState.pips?"#ffcf79":"#344861";ctx.fillRect(x-15+i*11,y+21,8,3);}
    if(shipParryInvulnerable()){
      ctx.strokeStyle="#ffdc97";ctx.globalAlpha=.30+.68*shipState.invuln/.50;ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(x,y,23,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
    }
    if(shipState.parry>0){ctx.strokeStyle="#fff8cf";ctx.beginPath();ctx.arc(x,y,shipMilestone("lv5")?34:28,0,Math.PI*2);ctx.stroke();}
  }
  if(shipState.pulse>0){
    const fraction=1-shipState.pulse/.55;
    const radius=shipState.kind==="burst"?SHIP_BURST_RADIUS:shipState.kind==="guard"?106:39;
    ctx.globalAlpha=shipState.pulse/.55;ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(x,y,17+radius*fraction,0,Math.PI*2);ctx.stroke();
    ctx.globalAlpha=1;ctx.fillStyle="#e9fffb";ctx.font="800 11px system-ui";ctx.textAlign="center";
    ctx.fillText(shipState.kind==="burst"?"BURST":shipState.kind==="guard"?"AUTO GUARD":"PARRY",x,Math.max(13,y-26));
  }
  ctx.restore();
}

function shipPrimaryLabel(){return controls.inputDevice()==="gamepad"?controlLabel("primary"):"左クリック / "+controlLabel("primary");}
