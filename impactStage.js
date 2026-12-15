// STAGE 02 / floor shock from a deliberate fast-fall landing.
const IMPACT_TITLE="踏圧試験区";
const IMPACT_OPPONENTS=[
  ["impactLesson","踏圧チュートリアル","#9ee8d7",42,0,"弱い急降下 → 強い急降下 → チャクラムを撃つ → 紫弾を撃って壁を作る。"],
  ["impactFace","転面ブロック","#eba854",46,47,"同じ側から衝撃波を2回当てて金の面を上にし、踏んでダメージ。"],
  ["impactSpring","スプリング玉","#8de8ac",42,34,"浮いたらショット。着地の衝撃波はジャンプで越える。"],
  ["impactMole","地潜りブロック","#b3d17d",42,78,"本物に先に衝撃を当て、出てきたら踏み・銃・盾。ダミーに先に当たると連続槍。"],
  ["impactArmor","剣盾の重装兵","#8d9fbf",48,54,"強い衝撃波3回、または鎖の青い根元3つにショットを10発ずつ。鎧が外れたら踏む。"],
  ["impactDice","運試しダイス","#c2a2ff",46,34,"6つの出目。床の衝撃で5回転がす。十字時計の中心を撃つと回転が逆になる。"],
  ["impactBrace","受け身箱","#ff9980",44,0,"追尾刃は盾かショットで消せる。足を上げたら衝撃で崩し、踏み・銃・盾。"],
  ["impactSeam","すきま渡り","#92b8ff",44,40,"敵と同じ区画から衝撃。時間が経つと大玉が増える。青い輪はワープ予告。"],
  ["impactBud","天井花の番人","#f68cbb",52,0,"中央の金色の蕾は固定。番人がその真下に近づくタイミングで急降下。"],
  ["impactChime","跳弾の鳴子","#ffc276",42,0,"場所はどこでもOK。ジャンプして S / ↓ で急降下、着地の衝撃波3回で突破。紫弾は反射不可。撃つと弾消し壁が3秒出る。"],
  ["impactForge","双門の炉守","#70c8cc",64,0,"第1形態は弾幕を耐える。第2形態は金色弾を撃って防壁を展開。追尾反撃かショット100発で装甲を剥がし、地上のコアに5ダメージ。最終形態は左右からの踏圧で指定どおり回す。"]
].map(([type,name,color,size,speed,hint])=>({type,name,color,size,speed,hp:3,hint}));

const IMPACT_RANGE=196, IMPACT_HEAVY_RANGE=278, IMPACT_HEAVY_HEIGHT=176, IMPACT_SPEED=690, IMPACT_TURN=.26;
const impact={};
const impactClamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const impactCenter=e=>e.x+e.w/2;
const impactPlayerX=()=>impactCenter(player);
function clearImpactRound(){
  Object.assign(impact,{waves:[],drops:[],hazards:[],decoys:[],rings:[],bellWall:null,diceFx:[],seam:320,trap:null});
}
function resetImpact(){clearImpactRound();Object.assign(impact,{landing:0,cooldown:0,heavy:false});}
function initImpactEnemy(e){
  e.x=e.type==="impactSeam"?455:e.type==="impactMole"?382:e.type==="impactChime"?WORLD.width/2-e.w/2:400;
  e.y=e.type==="impactChime"?126:floor.y-e.h;
  Object.assign(e,{face:2,turn:0,turnDir:1,open:0,elapsed:0,action:0,recover:0,
    jumpV:0,lifted:false,channel:0,shower:0,budPattern:0,bellTimer:IMPACT_BELL_START,lesson:0,seamOrbs:0,nextOrb:.82,rolls:0,armor:3,
    facing:-1,wait:1.24,windup:0,swing:0,tell:0,nextDisc:.85});
  if(e.type==="impactMole"){e.molePhase=0;e.moleStomps=0;impactRespawnDecoys(e);}
  if(e.type==="impactForge")initForgeBoss(e);
  if(e.type==="impactLesson")e.x=478;
  if(e.type==="impactChime"){e.chimeFirst=true;e.chimeWallMade=false;}
  if(["impactChime","impactBud"].includes(e.type))e.hp=e.maxHp=shipRequirement(e.maxHp);
  if(e.type==="impactArmor")e.armor=shipRequirement(3);
  if(e.type==="impactArmor")e.chains=IMPACT_CHAIN_ROOTS.map(([x,y])=>({x,y,hp:shipRequirement(IMPACT_CHAIN_HP),flash:0}));
  if(e.type==="impactDice"){e.diceFace=0;e.dicePending=0;e.diceClock=null;e.diceCrossSeen=false;e.diceWeave=null;}
  return e;
}
function impactRespawnDecoys(e){
  const cx=impactCenter(e), count=2+e.moleStomps;
  const slots=Array.from({length:9},(_,i)=>40+i*70).filter(x=>Math.abs(x-cx)>67&&Math.abs(x-impactPlayerX())>37);
  const offset=Math.floor(Math.random()*slots.length);
  impact.decoys=Array.from({length:count},(_,i)=>({
    x:slots[(offset+i*Math.floor(slots.length/count))%slots.length],
    vx:(i%2===0?1:-1)*(42+i*4),wait:.45+i*.12
  }));
}
function impactHitboxOpen(e){return e.type!=="impactLesson"&&e.type!=="impactChime"&&(e.type!=="impactMole"||e.open>0)&&(e.type!=="impactForge"||forgeIsOpen(e));}
function onImpactLanding(x,height=0){
  if(activeStage!==2||impact.cooldown>0||gameState!=="play")return;
  const heavy=height>=IMPACT_HEAVY_HEIGHT;
  Object.assign(impact,{cooldown:.30,landing:.29,heavy});
  const mole=enemies.find(e=>e.alive&&e.type==="impactMole");
  impact.waves.push({x,dist:0,last:0,hit:false,heavy,range:heavy?IMPACT_HEAVY_RANGE:IMPACT_RANGE,wall:impact.seam,molePhase:mole?.molePhase});
  triggerStompShake();playSfx("stomp");
  forgeShockFinalCluster(forgeBoss(),x);
  if(heavy){playSfx("chargeHigh");impactRing(x,floor.y,120,.35,"#fff1a5");}
  const e=enemies.find(e=>e.alive&&e.type==="impactSeam");
  const lesson=enemies.find(actor=>actor.alive&&actor.type==="impactLesson");
  if(lesson&&((lesson.lesson===0&&!heavy)||(lesson.lesson===1&&heavy)))advanceImpactLesson(lesson);
  const chime=enemies.find(actor=>actor.alive&&actor.type==="impactChime");
  if(chime)impactAcceptWave(chime,{x,heavy});
  const bud=enemies.find(actor=>actor.alive&&actor.type==="impactBud");
  if(bud&&!bud.shower&&!impact.drops.length){
    bud.shower=IMPACT_GOLD_DELAY;
    playSfx("chargeLow");
  }
  if(e&&!impact.trap&&(x<impact.seam)!==(impactCenter(e)<impact.seam))impactStartTrap(x);
}
function impactRoll(e,dir){e.turnDir=dir;e.face=(e.face+dir+4)%4;e.turn=IMPACT_TURN;}
function impactHomingPierces(e){return ["impactFace","impactSeam","impactMole","impactBrace","impactArmor","impactSpring"].includes(e.type);}
function impactDamage(e,n,source,rapid=false,wave=false){
  if(e.type==="impactForge")return forgeCoreDamage(e,shipDamage(n),source,rapid);
  if(!e.alive||(!rapid&&e.hitTimer>0)||n<=0)return 0;
  const weak=e.turn<=0&&e.face===0;
  const valid=e.type==="impactFace"||e.type==="impactSeam"?source==="stomp"&&weak:
    e.type==="impactMole"||e.type==="impactBrace"?e.open>0&&["stomp","bullet","shield","reflected"].includes(source):
    e.type==="impactArmor"?source==="stomp"&&e.armor===0:
    e.type==="impactSpring"?source==="bullet"&&e.lifted:
    e.type==="impactChime"?source==="resonance":e.type==="impactBud"?source==="bud":
    false;
  const piercing=rapid&&source==="bullet"&&impactHomingPierces(e);
  if(!valid&&!piercing)return 0;
  if(!valid)loseReplayBadge("legit");
  const lost=Math.min(e.hp,["bud","resonance"].includes(source)?1:shipDamage(rapid||wave?n:1));
  e.hp=Math.max(0,Number((e.hp-lost).toFixed(6)));e.hitTimer=rapid?.075:.22;
  createHitEffect(impactCenter(e),e.y+e.h/2);
  if(e.hp<=0){
    if(e.type==="impactChime")e.chimeOutro=.95;
    else finishEnemy(e);
  }
  else if(!piercing&&(e.type==="impactFace"||e.type==="impactSeam"))impactRoll(e,2);
  else if(e.type==="impactMole"&&!rapid){
    e.open=0;e.tell=0;e.wait=.54;e.molePhase++;if(source==="stomp")e.moleStomps++;
    impactRespawnDecoys(e);impactRing(impactCenter(e),floor.y,46,.33,"#9fd183");
  }
  return lost;
}
function impactAcceptWave(e,w){
  if(e.turn>0)return;
  const cx=impactCenter(e),dir=w.x<cx?1:-1;
  switch(e.type){
    case "impactForge":
      if(e.phase==="cube"&&e.cube.last?.stage==="down")forgeLastImpact(e);
      else if(e.phase==="cube"&&Math.abs(cx-w.x)>=19)forgeCubeTurn(e,dir);
      break;
    case "impactFace":
    case "impactSeam":
      impactRoll(e,dir);if(e.face===0)playSfx("chargeHigh");break;
    case "impactDice":
      impactDiceRoll(e);break;
    case "impactMole":
      e.open=3.9;e.tell=0;e.wait=.75;playSfx("chargeHigh");break;
    case "impactArmor":
      if(!e.armor)break;
      if(w.heavy){
        impactCrackArmor(e,e.armor-1);
        createHitEffect(cx,e.y+e.h/2);impactRing(cx,e.y+e.h/2,64,.42,"#fff4ac");
        playSfx(e.armor?"reflect":"chargeHigh");
      }else if(e.facing===-dir){
        const x=e.facing<0?e.x:e.x+e.w;
        impactGroundWave(x,e.facing,285,.21,"#83e5ff",2.35);
        createReflectEffect(x,floor.y-12,false);playSfx("enemyReflect");
      }break;
    case "impactBrace":
      if(e.open>0||e.elapsed%2.5>=1.68){e.open=3.5;impactRoll(e,dir);playSfx("chargeHigh");}break;
    case "impactSpring":
      if(!e.lifted){e.lifted=true;e.jumpV=-520;e.turn=.24;e.turnDir=dir;playSfx("chargeMid");}break;
    case "impactChime":
      if(e.hp>0&&!e.recover){
        impactResonate(e);
        impactDamage(e,1,"resonance");
        e.recover=.24;
      }break;
  }
}
function updateImpactEnemy(e,dt){
  e.elapsed+=dt;
  for(const k of ["turn","open","recover","action","hitTimer","swing"])e[k]=Math.max(0,e[k]-dt);
  if(e.type==="impactForge"){updateForgeBoss(e,dt);return;}
  updateImpactSpecialEnemy(e,dt);
  if(!e.alive)return;
  if(e.type==="impactDice"){updateImpactDice(e,dt);if(!e.alive)return;}
  if(e.type==="impactChime"){
    if(e.chimeOutro!==undefined){
      e.chimeOutro-=dt;
      if(e.chimeOutro<=0){finishEnemy(e);return;}
    }else{
      e.bellTimer-=dt;
      if(e.bellTimer<=0){
        e.bellTimer+=IMPACT_BELL_PERIOD;
        if(e.chimeFirst){
          e.chimeFirst=false;
          const side=impactPlayerX()<WORLD.width/2?0:1;
          const bell=IMPACT_CORNERS[(Math.abs(impactPlayerX()-IMPACT_CORNERS[side][0])<85?0:2)+side];
          const aim=Math.atan2(player.y+player.h/2-bell[1],impactPlayerX()-bell[0]);
          impact.hazards.push({kind:"bell",x:bell[0],y:bell[1],practice:true,aim,t:-.44});
        }else impactQueueBells(e,false);
      }
    }
  }
  if(e.shower>0){
    e.shower=Math.max(0,e.shower-dt);
    if(!e.shower){
      impactOpenCanopy(e);
    }
  }
  if(e.lifted){
    e.jumpV+=(e.type==="impactSpring"?680:990)*dt;
    e.y+=e.jumpV*dt;
    if(e.y>=floor.y-e.h){
      e.y=floor.y-e.h;e.lifted=false;e.jumpV=0;
      if(e.type==="impactSpring"){
        for(const dir of [-1,1])impactGroundWave(impactCenter(e),dir,235,.27,"#f4a8a0",2.85);
        triggerStompShake();playSfx("stomp");
      }
    }
  }
  const patrol=["impactFace","impactDice","impactMole","impactSpring","impactSeam","impactArmor"].includes(e.type);
  if(patrol&&!e.diceClock&&!e.turn&&!e.recover&&!e.windup&&!e.swing&&!e.lifted&&!(e.type==="impactMole"&&(e.open||e.tell))){
    if(e.type==="impactDice"&&!e.action)e.vx=Math.sign(e.vx||1)*e.speed;
    const min=16,max=WORLD.width-e.w-18;
    e.x=impactClamp(e.x+e.vx*dt,min,max);
    if(e.x<=min||e.x>=max)e.vx*=-1;
  }
}
function updateImpact(dt){
  if(activeStage!==2)return;
  impact.cooldown=Math.max(0,impact.cooldown-dt);impact.landing=Math.max(0,impact.landing-dt);
  const e=enemies.find(x=>x.alive);
  if(!e)return;
  for(const w of impact.waves){
    w.last=w.dist;w.dist=Math.min(w.range,w.dist+IMPACT_SPEED*dt);
    const reached=(cx,r)=>Math.abs(cx-w.x)-r<=w.dist&&Math.abs(cx-w.x)+r>=w.last;
    if(e.type==="impactMole"){
      if(w.molePhase!==e.molePhase)continue;
      const cx=impactCenter(e);
      const encounters=impact.decoys.filter(d=>!d.dead&&reached(d.x,18))
        .map(d=>({decoy:d,dist:Math.max(0,Math.abs(d.x-w.x)-18)}));
      if(!w.hit&&reached(cx,e.w/2))encounters.push({dist:Math.max(0,Math.abs(cx-w.x)-e.w/2)});
      encounters.sort((a,b)=>a.dist-b.dist||Number(!!b.decoy)-Number(!!a.decoy));
      for(const pair of encounters){
        const d=pair.decoy;
        if(d){
          d.dead=true;w.moleBlocked=true;impactSpearChain(d.x,impactPlayerX());
          createHitEffect(d.x,floor.y-2);playSfx("enemyReflect");
        }else{
          w.hit=true;
          if(!w.moleBlocked)impactAcceptWave(e,w);
        }
      }
      continue;
    }
    const cx=impactCenter(e),blocked=e.type==="impactSeam"&&(w.x<w.wall)!==(cx<w.wall);
    if(e.type!=="impactChime"&&!w.hit&&!blocked&&reached(cx,e.w/2)&&!(e.type==="impactSpring"&&e.lifted)){
      w.hit=true;impactAcceptWave(e,w);
      if(!e.alive)return;
    }
  }
  impact.waves=impact.waves.filter(w=>w.dist<w.range);
  if(impact.bellWall){
    impact.bellWall.time-=dt;
    if(impact.bellWall.time<=0)impact.bellWall=null;
  }
  updateImpactHazards(e,dt);

}

const IMPACT_CORNERS=[[43,46],[597,46],[43,272],[597,272]];
function impactRing(x,y,reach,life,color){impact.rings.push({x,y,reach,life,color,t:0});}
function impactSpear(x,delay=.38){impact.hazards.push({kind:"spear",x,y:floor.y,t:-delay,spent:false});}
function impactSpearChain(x,target){
  let dir=Math.sign(target-x)||1;
  if(x+dir*53<20||x+dir*53>WORLD.width-20)dir*=-1;
  for(let i=0;i<7;i++){
    const p=x+dir*i*53;if(p<18||p>WORLD.width-18)break;
    impactSpear(p,.57+i*.18);
  }
}
function impactGroundWave(x,dir,speed,delay,color,life,bounds=null){
  impact.hazards.push({kind:"ground",x,dir,speed,t:-delay,life,color,bounds});
}
function impactStartTrap(x){
  const left=x<impact.seam;
  // Freeze the wall position for a readable escape test. Only jump timing matters inside.
  const bounds=left?[0,impact.seam]:[impact.seam,WORLD.width];
  impact.trap={bounds,wall:impact.seam,left,time:4.4};
  const dir=left?-1:1;
  impactGroundWave(impact.seam,dir,262,.54,"#ff9bcd",3.86,bounds);
  impactGroundWave(impact.seam,dir,262,1.56,"#ffb5da",2.84,bounds);
  playSfx("chargeLow");
}
function impactBoundPlayer(){
  if(activeStage!==2||!impact.trap)return;
  const [lo,hi]=impact.trap.bounds;
  player.x=impactClamp(player.x,lo,hi-player.w);
}

const IMPACT_CHAIN_HP=10, IMPACT_CHAIN_ROOTS=[[105,157],[320,125],[535,157]], IMPACT_CHAIN_RADIUS=13;
function impactCrackArmor(e,remaining){
  e.armor=Math.max(0,remaining);
  e.recover=.48;e.windup=0;
  if(e.armor===0){
    for(const root of e.chains){
      if(root.hp>0){root.hp=0;impactRing(root.x,root.y,54,.46,"#affff3");}
    }
  }
}
function impactTryChainShot(b){
  if(b.owner!=="player"||b.wasHostile)return false;
  const e=enemies.find(e=>e.alive&&e.type==="impactArmor"&&e.armor>0);
  const r=IMPACT_CHAIN_RADIUS;
  const root=e?.chains.find(k=>k.hp>0&&aabb(b,{x:k.x-r,y:k.y-r,w:r*2,h:r*2}));
  if(!root)return false;
  b.alive=false;root.hp--;root.flash=.10;
  createHitEffect(b.x+b.w/2,b.y+b.h/2);
  if(root.hp<=0){
    impactRing(root.x,root.y,54,.46,"#affff3");
    if(e.chains.every(k=>k.hp===0)){
      impactCrackArmor(e,0);
      impactRing(impactCenter(e),e.y+e.h/2,72,.42,"#fff4ac");
      playSfx("chargeHigh");
    }else playSfx("reflect");
  }
  return true;
}
function impactArmorShield(e){
  const x=e.facing<0?e.x-8:e.x+e.w-6;
  return {x,y:e.y+8,w:14,h:e.h-12};
}
function impactTryArmorReflect(b){
  const e=enemies.find(k=>k.alive&&k.type==="impactArmor"&&k.armor>0);
  if(!e||b.owner!=="player"||(b.shipHoming&&!b.wasHostile)||!aabb(b,impactArmorShield(e))||
      (b.lastEnemy>0&&b.lastEnemyId===e.id)||b.vx*e.facing>=0)return false;
  const shield=impactArmorShield(e);
  const a=Math.atan2(player.y+player.h/2-b.y-b.h/2,impactPlayerX()-b.x-b.w/2);
  const dx=Math.cos(a),dy=Math.sin(a);
  Object.assign(b,{owner:"enemy",ownerId:e.id,returnedByShield:false,wasHostile:true,
    vx:dx*330,vy:dy*330,lastEnemy:.15,lastEnemyId:e.id,lastShield:0,isBouncing:false,travelDistance:0});
  moveBulletOutside(b,shield,dx,dy);
  createReflectEffect(b.x+b.w/2,b.y+b.h/2,false);playSfx("enemyReflect");return true;
}
const IMPACT_BELL_START=2.2, IMPACT_BELL_PERIOD=3.0, IMPACT_BELL_WALL_DURATION=3.0;
const IMPACT_LESSONS=[
  ["弱い衝撃波","低い位置から S / ↓ で急降下して着地"],
  ["強い衝撃波","二段ジャンプの高い位置から S / ↓ で急降下"],
  ["追尾チャクラムを撃つ","ピンクの刃に照準を合わせてクリック"],
  ["紫弾を撃って壁を作る","反射できない紫弾をショットで壊す"],
  ["低速移動","細かく動いて弾のすき間を抜ける"]
];
function advanceImpactLesson(e){
  e.lesson++;
  if(e.lesson===2){
    impact.hazards.push({kind:"disc",lesson:true,x:impactClamp(impactPlayerX()<320?impactPlayerX()+125:impactPlayerX()-125,25,615),y:floor.y-54,a:0,t:0});
  }else if(e.lesson===3){
    const x=impactClamp(impactPlayerX()<320?impactPlayerX()+125:impactPlayerX()-125,25,615);
    const b=impactBellBullet(e,x,floor.y-50,0,false);
    Object.assign(b,{vx:0,vy:0,impactLesson:true});
  }else if(e.lesson===5)e.lessonOutro=1.25;
  playSfx("chargeHigh");
}
function impactTryShootHazard(b){
  if(b.owner!=="player"||b.wasHostile)return false;
  const h=impact.hazards.find(h=>h.kind==="disc"&&!h.dead&&aabb(b,{x:h.x-10,y:h.y-10,w:20,h:20}));
  if(!h)return false;
  h.dead=true;b.alive=false;createHitEffect(h.x,h.y);playSfx("reflect");
  if(h.lesson){
    const e=enemies.find(e=>e.alive&&e.type==="impactLesson"&&e.lesson===2);
    if(e)advanceImpactLesson(e);
  }
  return true;
}
function impactBellWallRect(w){return {x:w.x-7,y:0,w:14,h:floor.y};}
function impactInterceptBellBullet(b){
  if(b.owner==="enemy"){
    if(!b.forgeKey&&impact.bellWall&&aabb(b,impactBellWallRect(impact.bellWall))){
      b.alive=false;createReflectEffect(b.x+b.w/2,b.y+b.h/2,true);return true;
    }
    return false;
  }
  if(b.wasHostile)return false;
  const target=bullets.find(h=>h.alive&&h.owner==="enemy"&&h.impactStyle==="bell"&&aabb(h,b));
  if(!target)return false;
  const x=target.x+target.w/2,y=target.y+target.h/2;
  target.alive=false;b.alive=false;
  impact.bellWall={x:impactClamp(x,7,WORLD.width-7),time:IMPACT_BELL_WALL_DURATION};
  const chime=enemies.find(e=>e.alive&&e.type==="impactChime");
  if(chime)chime.chimeWallMade=true;
  impactRing(x,y,61,.38,"#a7fff4");
  createReflectEffect(x,y,true);playSfx("reflect");
  const lesson=enemies.find(e=>e.alive&&e.type==="impactLesson"&&e.lesson===3);
  if(target.impactLesson&&lesson)advanceImpactLesson(lesson);
  return true;
}
function impactBellBullet(e,x,y,a,extra){
  const b=createBullet(x,y,a,{owner:"enemy",ownerId:e.id,speed:extra?166:142});
  const size=extra?13:11;
  Object.assign(b,{x:x-size/2,y:y-size/2,w:size,h:size,isBouncing:true,bouncesLeft:1,
    lifeTimer:extra?2.35:2.15,impactNoReflect:true,impactStyle:"bell"});
  bullets.push(b);return b;
}
function impactQueueBells(e,extra){
  const x=impactCenter(e),y=e.y+e.h/2;
  for(const [i,[cx,cy]] of IMPACT_CORNERS.entries()){
    impact.hazards.push({kind:"bell",x:cx,y:cy,extra,t:extra?-Math.hypot(cx-x,cy-y)/795:-.12-i*.14});
  }
}
function impactResonate(e){
  const x=impactCenter(e),y=e.y+e.h/2;
  impactRing(x,y,Math.hypot(x,y)+96,.48,"#ffe3a4");
  impactQueueBells(e,true);playSfx("wave",{volume:.7});
}
function updateImpactSpecialEnemy(e,dt){
  if(e.type==="impactLesson"&&e.lesson===4){
    if(practiceFocusMove(e,dt))advanceImpactLesson(e);
    return;
  }
  if(e.type==="impactLesson"&&e.lesson===5){
    e.lessonOutro-=dt;
    if(e.lessonOutro<=0){e.hp=0;finishEnemy(e);}
    return;
  }
  e.wait=Math.max(0,e.wait-dt);
  if(e.type==="impactMole"&&!e.open){
    if(e.tell>0){
      e.tell=Math.max(0,e.tell-dt);
      if(!e.tell){impactSpear(e.spearX,0);e.wait=.96;playSfx("wave");}
    }else if(!e.wait&&Math.abs(impactPlayerX()-impactCenter(e))<70){
      e.tell=.36;e.spearX=impactClamp(impactPlayerX(),20,WORLD.width-20);playSfx("chargeLow");
    }
  }
  if(e.type==="impactArmor"){
    for(const root of e.chains)root.flash=Math.max(0,root.flash-dt);
    e.facing=Math.sign(impactPlayerX()-impactCenter(e))||e.facing;
    if(e.windup>0){
      e.windup=Math.max(0,e.windup-dt);
      if(!e.windup){
        e.swing=.24;e.wait=1.12+Math.random()*.52;
        const dir=e.swingDir,cx=impactCenter(e),y=e.y+24;
        const blade={x:dir<0?cx-83:cx,y:e.y-24,w:83,h:68};
        if(aabb(blade,player))damagePlayer(1);
        if(e.throwSlash)impact.hazards.push({kind:"slash",x:cx+dir*29,y,dir,vy:e.slashVy,t:0});

        playSfx("wave");
      }
    }else if(!e.wait&&!e.recover&&!e.swing){
      e.windup=.59;e.swingDir=e.facing;e.throwSlash=Math.random()<.5;
      e.slashVy=impactClamp((player.y+player.h/2-(e.y+24))*.54-20,-105,0);playSfx("chargeLow");
    }
  }
  if(e.type==="impactBrace"){
    e.nextDisc-=dt;
    if(e.nextDisc<=0){
      e.nextDisc=.82;
      if(impact.hazards.filter(h=>h.kind==="disc"&&!h.dead).length<5){
        const a=-Math.PI/2+(Math.random()-.5)*1.5;
        impact.hazards.push({kind:"disc",x:impactCenter(e),y:e.y-12,a,t:0});
        playSfx("wave");
      }
    }
  }
  if(e.type==="impactBud"){
    e.x=impactBudX(e,e.elapsed)-e.w/2;
    e.y=floor.y-e.h-25*Math.max(0,Math.sin(e.elapsed*3.1))**2;
  }
  if(e.type==="impactSeam"){
    if(e.seamOrbs<IMPACT_SEAM_ORB_MAX&&e.elapsed>=e.nextOrb){
      const x=impactCenter(e),y=e.y+e.h/2,dir=Math.sign(impactPlayerX()-x)||-1;
      const vx=dir*(166+e.seamOrbs*9),vy=-117-e.seamOrbs*13;
      const orb={kind:"seamOrb",x,y,t:0,vx,vy,side:x<impact.seam?-1:1};
      impactQueueOrb(orb,x,y,vx,vy,.52);
      impact.hazards.push(orb);e.seamOrbs++;e.nextOrb+=IMPACT_SEAM_ORB_INTERVAL;
    }
    if(impact.trap)impact.seam=impact.trap.wall;
    else{
      const dst=320+Math.sin(e.elapsed*.8+impactCenter(e)/155)*113;
      impact.seam+=impactClamp(dst-impact.seam,-88*dt,88*dt);
    }
  }
}
function updateImpactHazards(e,dt){
  if(impact.trap){impact.trap.time-=dt;if(impact.trap.time<=0)impact.trap=null;}
  for(const d of impact.decoys){
    if(d.dead)continue;
    d.x=impactClamp(d.x+d.vx*dt,24,WORLD.width-24);
    if(d.x<=24||d.x>=WORLD.width-24)d.vx*=-1;
    d.wait=Math.max(0,d.wait-dt);
    if(!d.wait&&Math.abs(impactPlayerX()-d.x)<72){
      impactSpear(impactClamp(impactPlayerX(),20,WORLD.width-20),.38);d.wait=1.24;playSfx("chargeLow");
    }
  }
  for(const p of impact.diceFx)p.t+=dt;
  impact.diceFx=impact.diceFx.filter(p=>p.t<p.fx.life);
  for(const ring of impact.rings)ring.t+=dt;
  impact.rings=impact.rings.filter(ring=>ring.t<ring.life);
  for(const h of impact.hazards){
    if(h.dead)continue;
    const prev=h.t;h.t+=dt;if(h.t<0)continue;
    const step=h.t-Math.max(0,prev); if(!h.sounded&&["seamOrb","spear","ground","slash","disc"].includes(h.kind)){h.sounded=true;queueStage2Shot(h.kind==="spear"||h.kind==="slash"?"sweep":"quiet");}
    if(h.kind==="seamOrb"){
      updateImpactSeamOrb(h,step);
    }else if(h.kind==="spear"){

      const py=h.y;h.y-=575*step;
      if(!h.spent&&aabb(player,{x:h.x-6,y:h.y,w:12,h:py-h.y+39})&&damagePlayer(1)>0)h.spent=true;
      if(h.y<-43)h.dead=true;
    }else if(h.kind==="ground"){
      if(h.t>=h.life){h.dead=true;continue;}
      const px=h.x;h.x+=h.dir*h.speed*step;
      if(h.bounds){
        const [lo,hi]=h.bounds;
        if(h.x<lo){h.x=lo+(lo-h.x);h.dir=1;}
        if(h.x>hi){h.x=hi-(h.x-hi);h.dir=-1;}
      }else if(h.x<-30||h.x>WORLD.width+30)h.dead=true;
      if(aabb(player,{x:Math.min(px,h.x)-11,y:floor.y-17,w:Math.abs(px-h.x)+22,h:17}))damagePlayer(1);
    }else if(h.kind==="slash"){
      const px=h.x;
      h.x+=h.dir*Math.min(620,71+225*h.t*h.t)*step;h.y+=h.vy*step;
      h.r=Math.min(118,14+32*h.t+18*h.t*h.t);
      if(!h.spent&&aabb(player,{x:Math.min(px,h.x)-8,y:h.y-h.r,w:Math.abs(px-h.x)+16,h:h.r*2})&&damagePlayer(1)>0)h.spent=true;
      if(h.x<-45||h.x>WORLD.width+45||h.t>4)h.dead=true;
    }else if(h.kind==="disc"){
      if(h.lesson)continue;
      const aim=Math.atan2(player.y+player.h/2-h.y,impactPlayerX()-h.x);
      const diff=Math.atan2(Math.sin(aim-h.a),Math.cos(aim-h.a));
      h.a+=impactClamp(diff,-1.9*step,1.9*step);
      h.x+=Math.cos(h.a)*128*step;h.y+=Math.sin(h.a)*128*step;
      if(h.x<9||h.x>WORLD.width-9){h.x=impactClamp(h.x,9,WORLD.width-9);h.a=Math.PI-h.a;}
      if(h.y<9||h.y>floor.y-9){h.y=impactClamp(h.y,9,floor.y-9);h.a=-h.a;}
      const disc={x:h.x-10,y:h.y-10,w:20,h:20};
      if(activeShields.some(orb=>aabb(orb,disc))){
        h.dead=true;createReflectEffect(h.x,h.y,true);playSfx("reflect");
      }else if(h.t>3.8||(aabb(player,disc)&&damagePlayer(1)>0))h.dead=true;
    }else if(h.kind==="bell"){
      if(h.practice){
        const b=impactBellBullet(e,h.x,h.y,h.aim,false);
        const size=17,speed=108;
        Object.assign(b,{x:h.x-size/2,y:h.y-size/2,w:size,h:size,vx:Math.cos(h.aim)*speed,
          vy:Math.sin(h.aim)*speed,lifeTimer:2.7});
        impactRing(h.x,h.y,38,.36,"#e6beff");h.dead=true;playSfx("chargeMid",{volume:.42});
        continue;
      }
      // Fire inward from each corner, avoiding many redundant offscreen bounces.
      const center=Math.atan2(floor.y*.50-h.y,WORLD.width*.50-h.x);
      const count=h.extra?7:4, spread=h.extra?1.46:1.04;
      for(let i=0;i<count;i++){
        impactBellBullet(e,h.x,h.y,center+(i/(count-1)-.5)*spread+(h.extra?.09:-.08),h.extra);
      }
      impactRing(h.x,h.y,61,.38,"#d3a5ff");h.dead=true;playSfx("chargeMid",{volume:.42});
    }
  }
  impact.hazards=impact.hazards.filter(h=>!h.dead);
}
function drawImpactWorld(){
  if(activeStage!==2)return;
  const e=enemies.find(x=>x.alive);
  ctx.save();
  ctx.fillStyle="#85deac18";ctx.fillRect(0,0,WORLD.width,floor.y);
  ctx.fillStyle="#8fe9b4";ctx.fillRect(0,floor.y,WORLD.width,2);
  if(e?.type==="impactSeam"){
    ctx.fillStyle="#101a23";ctx.fillRect(impact.seam-6,floor.y-2,12,40);
    ctx.strokeStyle="#89bcdf";ctx.setLineDash([5,6]);ctx.beginPath();ctx.moveTo(impact.seam,floor.y-64);ctx.lineTo(impact.seam,floor.y+33);ctx.stroke();ctx.setLineDash([]);
  }
  drawImpactHazards(e);
  if(e?.type==="impactArmor"&&e.armor>0)drawImpactChains(e);
  if(e?.type==="impactChime")drawImpactChimeGuide(e);
  if(e?.type==="impactForge")drawForgeArena(e);
  if(impact.bellWall){
    const {x,y,w,h}=impactBellWallRect(impact.bellWall);
    ctx.globalAlpha=Math.min(1,impact.bellWall.time/.30);
    ctx.fillStyle="#7effee44";ctx.fillRect(x,y,w,h);
    ctx.fillStyle="#aafff5";ctx.fillRect(x+w/2-1,y,2,h);
    ctx.font="bold 11px system-ui";ctx.textAlign="center";
    ctx.fillText(impact.bellWall.time.toFixed(1)+"s",impactClamp(x+w/2,20,WORLD.width-20),16);
    ctx.globalAlpha=1;
  }
  if(e?.diceClock)drawImpactDiceClock(e.diceClock);
  if(e?.diceWeave)drawImpactDiceWeave(e.diceWeave);
  drawImpactDiceFx();
  if(e?.type==="impactBud")drawImpactCanopy(e);
  for(const w of impact.waves){
    const alpha=1-w.dist/w.range;
    for(const dir of [-1,1]){
      const x=w.x+w.dist*dir;
      if(e?.type==="impactSeam"&&(x<w.wall)!==(w.x<w.wall))continue;
      ctx.globalAlpha=.2+.8*alpha;
      ctx.fillStyle=w.heavy?"#fff2ac":"#b5ffe1";ctx.fillRect(x-1,floor.y-4,15,4);
      ctx.strokeStyle=w.heavy?"#ffdb6f":"#7ff9be";ctx.lineWidth=w.heavy?4:2;
      ctx.beginPath();ctx.moveTo(x-dir*24,floor.y-2);ctx.lineTo(x-dir*10,floor.y-8-10*alpha);ctx.lineTo(x,floor.y-2);ctx.stroke();
    }
  }
  ctx.restore();
}
function impactChimeGuide(e){
  const bellShot=bullets.some(b=>b.alive&&b.owner==="enemy"&&b.impactStyle==="bell");
  if(e.hp<=0)return ["3 / 3  共鳴完了","撃破まで残りの弾に注意。"];
  if(impact.bellWall)return ["急降下で共鳴", "壁が弾を消している間に、ジャンプ → S / ↓"];
  if(bellShot&&!e.chimeWallMade)return ["紫弾を撃つと壁が出る","紫は盾で返せない。狙ってクリック。"];
  return ["ジャンプ → S / ↓ で共鳴","どこで着地してもOK。衝撃波3回で突破。"];
}
function drawImpactChimeGuide(e){
  const [title,tip]=impactChimeGuide(e), done=e.maxHp-e.hp;
  ctx.save();
  ctx.fillStyle="#101a2aeb";ctx.fillRect(179,13,282,49);
  ctx.strokeStyle="#eeb67d";ctx.strokeRect(179.5,13.5,281,48);
  for(let i=0;i<e.maxHp;i++){
    ctx.fillStyle=i<done?"#ffdc9d":"#705c59";
    ctx.fillRect(294+18*i,20,15,4);
  }
  ctx.fillStyle="#fff2cf";ctx.textAlign="center";ctx.font="bold 13px system-ui";
  ctx.fillText(title,320,39);
  ctx.fillStyle="#e0d9f8";ctx.font="11px system-ui";ctx.fillText(tip,320,53);
  if(!e.chimeWallMade){
    const pc=impactPlayerX(), py=player.y+player.h/2;
    const target=bullets.filter(b=>b.alive&&b.owner==="enemy"&&b.impactStyle==="bell")
      .reduce((best,b)=>{
        const dist=Math.hypot(b.x+b.w/2-pc,b.y+b.h/2-py);
        return dist<(best?.dist??285)?{b,dist}:best;
      },null)?.b;
    if(target){
      const x=target.x+target.w/2,y=target.y+target.h/2,s=target.w/2+5;
      ctx.strokeStyle="#f7deff";ctx.lineWidth=1.5;ctx.setLineDash([4,4]);
      ctx.strokeRect(x-s,y-s,s*2,s*2);ctx.setLineDash([]);
    }
  }
  ctx.restore();
}
function drawImpactEnemy(e){
  if(e.type==="impactForge"){drawForgeBoss(e);return;}
  const x=e.x+e.w/2;
  if(e.type==="impactMole"&&e.open===0){
    drawImpactMound(x);
    return;
  }
  const spin=e.turn/IMPACT_TURN;
  const faceUnit=Math.PI/2;
  ctx.save();
  ctx.translate(x,e.y+e.h/2-Math.sin(spin*Math.PI)*e.h*.18);
  const hasFace=["impactFace","impactSeam","impactDice"].includes(e.type);
  const angle=(hasFace?e.face*faceUnit:0)-e.turnDir*faceUnit*spin;
  ctx.rotate(angle);
  ctx.fillStyle=e.hitTimer>0?"#f3ffea":e.color;
  ctx.fillRect(-e.w/2,-e.h/2,e.w,e.h);
  ctx.strokeStyle="#ffffff8e";ctx.lineWidth=2;ctx.strokeRect(-e.w/2+1,-e.h/2+1,e.w-2,e.h-2);
  if(hasFace){
    if(e.type==="impactDice"){
      const d=["#b0f6ce","#ffb5bd","#a6cfff","#ffd989"];
      for(let i=0;i<4;i++){
        ctx.save();ctx.rotate(i*faceUnit);ctx.fillStyle=d[i];ctx.fillRect(-e.w/2+5,-e.h/2+3,e.w-10,5);
        ctx.restore();
      }
    }else{
      ctx.fillStyle="#fff0a2";ctx.fillRect(-e.w*.29,-e.h/2-3,e.w*.58,9);
      ctx.fillStyle="#281e0d";ctx.fillRect(-4,-e.h/2-2,8,5);
    }
  }
  ctx.rotate(-angle);
  ctx.fillStyle="#0f1928";
  if(e.type==="impactDice"){
    const pipSet=[[],[[0,0]],[[-1,-1],[1,1]],[[-1,-1],[0,0],[1,1]],[[-1,-1],[1,-1],[-1,1],[1,1]],[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]];
    for(const [px,py] of pipSet[e.turn>0?1+Math.floor(e.turn*65)%6:e.diceFace])ctx.fillRect(px*10-2,py*10-2,5,5);
  }else{ctx.fillRect(-11,-4,5,6);ctx.fillRect(6,-4,5,6);}
  if(e.type==="impactBrace"&&e.open===0){
    const ready=e.elapsed%2.5>=1.68;
    ctx.fillStyle=ready?"#fff0a2":"#5a2931";ctx.fillRect(-21,ready?10:20,12,6);ctx.fillRect(9,ready?10:20,12,6);
  }
  if(e.type==="impactChime"&&e.recover>0){
    ctx.strokeStyle="#fff5ce";ctx.lineWidth=2;ctx.strokeRect(-e.w/2-6,-e.h/2-6,e.w+12,e.h+12);
  }
  ctx.restore();
  if(e.type==="impactArmor")drawImpactArmor(e);
  if(e.type!=="impactDice")drawEnemyHp(e);
  const ready=(hasFace&&e.type!=="impactDice"&&e.face===0&&e.turn===0)||((e.type==="impactMole"||e.type==="impactBrace")&&e.open>0)||(e.type==="impactArmor"&&e.armor===0);
  ctx.save();ctx.textAlign="center";ctx.font="bold 12px system-ui";
  if(ready||e.type==="impactDice"||e.type==="impactBrace"||e.type==="impactSpring"){
    ctx.fillStyle=ready?"#fff1a3":"#e0f6ef";
    ctx.fillText(ready?"▼ 踏み時":e.type==="impactDice"?e.rolls+" / "+shipRequirement(5)+(e.turn===0&&e.diceFace?"　"+e.diceFace+": "+(e.diceFace===2&&e.diceWeaveResult?"目替わり・縫い目":IMPACT_DICE_LABELS[e.diceFace-1]):""):e.type==="impactBrace"?(e.elapsed%2.5>=1.68?"今：床衝撃":"足を上げるまで待つ"):"浮いたらショット",x,e.y-(e.type==="impactDice"?19:34));
  }
  ctx.restore();
}

function drawImpactMound(x){
  ctx.fillStyle="#a4d486";ctx.beginPath();ctx.moveTo(x-24,floor.y);ctx.lineTo(x-13,floor.y-6);
  ctx.lineTo(x-4,floor.y-12);ctx.lineTo(x+9,floor.y-11);ctx.lineTo(x+23,floor.y);ctx.fill();
}

function drawImpactChains(e){
  ctx.save();
  for(const [i,k] of e.chains.entries()){
    if(k.hp===0)continue;
    const endX=impactCenter(e)+(i-1)*13,endY=e.y+9;
    const dx=endX-k.x,dy=endY-k.y,dist=Math.hypot(dx,dy);
    const links=Math.max(2,Math.round(dist/12));
    ctx.strokeStyle="#adb8cd";ctx.lineWidth=1.4;
    for(let n=1;n<=links;n++){
      const t=n/(links+1);
      ctx.beginPath();ctx.ellipse(k.x+dx*t,k.y+dy*t+13*Math.sin(Math.PI*t),6,n%2?3:1.5,Math.atan2(dy,dx),0,Math.PI*2);ctx.stroke();
    }
    ctx.fillStyle=k.flash?"#e7ffff":"#1a3852";
    ctx.strokeStyle="#93f1ff";ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(k.x,k.y,IMPACT_CHAIN_RADIUS,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle=k.flash?"#1a3852":"#e6fdff";ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText(k.hp,k.x,k.y);
  }
  ctx.restore();
}
function drawImpactArmor(e){
  ctx.save();
  const cx=impactCenter(e),sy=e.y+e.h*.58,dir=e.windup||e.swing?e.swingDir:e.facing;
  if(e.armor){
    ctx.strokeStyle="#cfdcf9";ctx.lineWidth=4;
    ctx.strokeRect(e.x+1,e.y+1,e.w-2,e.h-2);
    for(let i=0;i<e.armor;i++){ctx.fillStyle="#ffe8ab";ctx.fillRect(e.x+6+i*13,e.y+5,9,4);}
    const s=impactArmorShield(e);
    ctx.fillStyle="#1e526d";ctx.fillRect(s.x,s.y,s.w,s.h);
    ctx.strokeStyle="#a1eeff";ctx.lineWidth=2;ctx.strokeRect(s.x,s.y,s.w,s.h);
  }
  ctx.translate(cx+dir*13,sy);
  if(e.swing){
    ctx.strokeStyle="#fff0b3";ctx.lineWidth=5;ctx.beginPath();
    ctx.ellipse(0,0,62,38,0,dir>0?-1.17:Math.PI-1.17,dir>0?1.17:Math.PI+1.17);ctx.stroke();
  }
  const pull=e.windup?.98*(1-e.windup/.59):0;
  ctx.scale(dir,1);ctx.rotate(e.swing?.85-e.swing*6:-.4-pull);
  ctx.fillStyle=e.windup?"#fff3a9":"#e6ecff";
  ctx.beginPath();ctx.moveTo(5,-3);ctx.lineTo(40,-3);ctx.lineTo(48,0);ctx.lineTo(40,3);ctx.lineTo(5,3);ctx.fill();
  ctx.fillStyle="#e9ac61";ctx.fillRect(5,-7,4,14);ctx.fillRect(-3,-2,8,4);
  ctx.restore();
}
function drawImpactHazards(e){
  ctx.save();
  if(e?.type==="impactSeam"&&impact.trap){
    const {wall,left,time}=impact.trap;
    ctx.fillStyle="#e2569818";ctx.fillRect(left?0:wall,0,left?wall:WORLD.width-wall,floor.y);
    ctx.fillStyle="#ff9bcf";ctx.fillRect(wall-2,0,4,floor.y);
    ctx.textAlign="center";ctx.font="bold 13px system-ui";ctx.fillText("封鎖  "+time.toFixed(1)+"s",left?wall*.5:(WORLD.width+wall)*.5,39);
  }
  if(e?.type==="impactMole"){
    for(const d of impact.decoys)if(!d.dead)drawImpactMound(d.x);
    if(!e.open&&e.tell>0)drawImpactSpearTell(e.spearX,e.tell);
  }
  if(e?.type==="impactChime")for(const [x,y] of IMPACT_CORNERS){
    const queued=impact.hazards.some(h=>h.kind==="bell"&&h.x===x&&h.y===y);
    ctx.fillStyle=queued?"#dfb2ff":"#8a679c";
    ctx.beginPath();ctx.moveTo(x-6,y-11);ctx.lineTo(x+6,y-11);ctx.lineTo(x+12,y+7);ctx.lineTo(x-12,y+7);ctx.closePath();ctx.fill();
    ctx.fillRect(x-3,y+8,6,4);
  }
  for(const r of impact.rings){
    ctx.globalAlpha=1-r.t/r.life;ctx.strokeStyle=r.color;ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(r.x,r.y,1+r.reach*r.t/r.life,0,Math.PI*2);ctx.stroke();
  }
  ctx.globalAlpha=1;
  for(const h of impact.hazards){
    if(h.kind==="seamOrb"){
      drawImpactSeamOrb(h);
    }else if(h.kind==="spear"){
      if(h.t<0){drawImpactSpearTell(h.x,-h.t);continue;}
      ctx.fillStyle="#ffb3bf";ctx.beginPath();ctx.moveTo(h.x,h.y);ctx.lineTo(h.x+6,h.y+15);
      ctx.lineTo(h.x+2,h.y+18);ctx.lineTo(h.x+2,h.y+39);ctx.lineTo(h.x-2,h.y+39);
      ctx.lineTo(h.x-2,h.y+18);ctx.lineTo(h.x-6,h.y+15);ctx.closePath();ctx.fill();
    }else if(h.kind==="ground"){
      ctx.strokeStyle=h.color;ctx.globalAlpha=h.t<0?.35:1;ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(h.x-13,floor.y);ctx.lineTo(h.x-4,floor.y-14);
      ctx.lineTo(h.x+2,floor.y-9);ctx.lineTo(h.x+12,floor.y);ctx.stroke();ctx.globalAlpha=1;
    }else if(h.kind==="disc"){
      ctx.save();ctx.translate(h.x,h.y);ctx.rotate(h.t*11);
      ctx.strokeStyle="#ffb695";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle="#fff1ce";ctx.fillRect(-12,-2,7,4);ctx.fillRect(5,-2,7,4);ctx.restore();
    }else if(h.kind==="slash"){
      ctx.strokeStyle="#c7f4ff";ctx.lineWidth=4;ctx.beginPath();
      ctx.moveTo(h.x-h.dir*8,h.y-h.r);ctx.quadraticCurveTo(h.x+h.dir*16,h.y,h.x-h.dir*8,h.y+h.r);ctx.stroke();
    }
  }
  ctx.restore();
}
const IMPACT_SEAM_ORB_R=16, IMPACT_SEAM_ORB_INTERVAL=5.5, IMPACT_SEAM_ORB_MAX=5;
function impactQueueOrb(h,x,y,vx,vy,delay=.37){
  h.portal={x,y,vx,vy,time:delay,total:delay};
  impactRing(h.x,h.y,44,.28,"#80adff");
  playSfx("chargeMid",{volume:.38});
}
function updateImpactSeamOrb(h,dt){
  const r=IMPACT_SEAM_ORB_R, w=WORLD.width;
  if(h.portal){
    const q=h.portal;q.time-=dt;
    if(q.time>1e-8)return;
    Object.assign(h,{x:q.x,y:q.y,vx:q.vx,vy:q.vy,side:q.x<impact.seam?-1:1,portal:null});
    impactRing(h.x,h.y,46,.31,"#acdcff");playSfx("wave",{volume:.48});
    return;
  }
  h.x+=h.vx*dt;h.y+=h.vy*dt;
  if(h.y>=floor.y-r&&h.vy>0){
    h.y=2*(floor.y-r)-h.y;h.vy=-Math.abs(h.vy);
    impactRing(h.x,floor.y,43,.26,"#a9c7ff");
  }
  if(h.y<=r&&h.vy<0){
    const options=[.10,.23,.37,.50,.63,.77,.90].map(k=>k*w).filter(x=>Math.abs(x-impactPlayerX())>53);
    const dst=options[Math.floor(Math.random()*options.length)];
    impactQueueOrb(h,dst,r+2,(dst<w/2?1:-1)*Math.abs(h.vx),Math.abs(h.vy),.47);
    return;
  }
  const crossed=(h.x<impact.seam?-1:1)!==h.side;
  if(crossed||(h.x<=r&&h.vx<0)||(h.x>=w-r&&h.vx>0)){
    const other=-h.side;
    impactQueueOrb(h,other<0?r+2:w-r-2,impactClamp(h.y,r+2,floor.y-r-2),-other*Math.abs(h.vx),h.vy);
    return;
  }
  const cx=impactClamp(h.x,player.x,player.x+player.w),cy=impactClamp(h.y,player.y,player.y+player.h);
  if((cx-h.x)**2+(cy-h.y)**2<r*r)damagePlayer(1);
}
function drawImpactSeamOrb(h){
  const r=IMPACT_SEAM_ORB_R;
  ctx.save();
  if(h.portal){
    const q=h.portal, phase=1-q.time/q.total;
    ctx.strokeStyle="#9fddff";ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(q.x,q.y,r+6,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle="#d8f4ff";ctx.lineWidth=4;
    ctx.beginPath();ctx.arc(q.x,q.y,r+6,-Math.PI/2,-Math.PI/2+Math.PI*2*phase);ctx.stroke();
  }else{
    ctx.fillStyle="#8ba5ff";ctx.strokeStyle="#e5f6ff";ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(h.x,h.y,r,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.strokeStyle="#466acb";ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(h.x,h.y,r*.67,r*.31,h.t*3.8,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore();
}
function drawImpactSpearTell(x,remaining){
  ctx.save();ctx.globalAlpha=.24+.42*Math.max(0,1-remaining/.38);ctx.fillStyle="#ff96ac";
  ctx.fillRect(x-6,0,12,floor.y);ctx.fillRect(x-8,floor.y-4,16,4);ctx.restore();
}

const IMPACT_BUD_COUNT=15, IMPACT_BUD_LEFT=26, IMPACT_BUD_SPACING=42;
const IMPACT_GOLD_SLOT=Math.floor(IMPACT_BUD_COUNT/2);
const IMPACT_ACTIVE_BUDS=[0,2,4,10,12,14];
const IMPACT_GOLD_SPEED=1320, IMPACT_GOLD_DELAY=.12;
function impactBudX(e,t){
  return impactClamp(WORLD.width/2+224*Math.sin(t*.81)+43*Math.sin(t*1.77),13+e.w/2,WORLD.width-13-e.w/2);
}
const IMPACT_BUD_COLORS={vertical:"#b2efff",fan:"#f9a1bb",radial:"#c8a5ff",gold:"#ffe88b"};
function impactBudKind(e,i){
  if(i===IMPACT_GOLD_SLOT)return "gold";
  const index=IMPACT_ACTIVE_BUDS.indexOf(i);
  return index<0?"idle":["vertical","fan","radial"][(index+e.budPattern)%3];
}
function impactOpenCanopy(e){
  const add=(x,y,vx,vy,r,kind,delay=0,burst=0)=>impact.drops.push({x,y,vx,vy,r,kind,t:-delay,burst});
  for(let i=0;i<IMPACT_BUD_COUNT;i++){
    const x=IMPACT_BUD_LEFT+i*IMPACT_BUD_SPACING,kind=impactBudKind(e,i);
    if(kind==="gold"){add(x,31,0,IMPACT_GOLD_SPEED,10,kind);continue;}
    if(kind==="idle")continue;
    const lag=.28+IMPACT_ACTIVE_BUDS.indexOf(i)%3*.16;
    if(kind==="vertical")add(x,31,0,159,4,kind,lag);
    else if(kind==="fan"){
      for(const vx of [-32,32])add(x,31,vx,168,3,kind,lag);
    }else add(x,31,0,126,4,kind,lag,.53);
  }
  playSfx("wave");
}
function updateImpactCanopy(e,dt){
  const next=[];
  for(const d of impact.drops){
    const prev=d.t;
    d.t+=dt;if(d.t<0){next.push(d);continue;}
    if(d.life!==undefined&&d.t>=d.life)continue; if(!d.sounded){d.sounded=true;queueStage2Shot(d.kind==="gold"?"sweep":"quiet");}
    const step=d.t-Math.max(0,prev),oldX=d.x,oldY=d.y;d.x+=d.vx*step;d.y+=d.vy*step;
    const rect={x:Math.min(d.x,oldX)-d.r,y:Math.min(d.y,oldY)-d.r,
      w:Math.abs(d.x-oldX)+d.r*2,h:Math.abs(d.y-oldY)+d.r*2};
    if(d.kind==="gold"&&d.vx===0&&aabb(rect,e)){impactDamage(e,1,"bud");if(!e.alive)return;continue;}
    if(activeShields.some(orb=>aabb(rect,orb.sweep||orb))){
      createReflectEffect(d.x,d.y,true);playSfx("reflect");continue;
    }
    if(d.burst&&d.t>=d.burst){
      for(let i=0;i<6;i++){
        const a=(i+.25)*Math.PI/3;
        next.push({x:d.x,y:d.y,vx:Math.cos(a)*70,vy:Math.sin(a)*70,r:3,kind:"radial",t:0,burst:0,life:.85});
      }
      impactRing(d.x,d.y,31,.29,"#c8a5ff");
      continue;
    }
    if(aabb(rect,player)&&damagePlayer(1)>0)continue;
    if(d.x>=-16&&d.x<=WORLD.width+16&&d.y>=-16&&d.y<floor.y+12&&d.t<3.2)next.push(d);
  }
  if(impact.drops.length&&!next.length)e.budPattern++;
  impact.drops=next;
}
function drawImpactCanopy(e){
  ctx.save();
  ctx.fillStyle="#5e627d";ctx.fillRect(0,14,WORLD.width,3);
  for(let i=0;i<IMPACT_BUD_COUNT;i++){
    const x=IMPACT_BUD_LEFT+i*IMPACT_BUD_SPACING,kind=impactBudKind(e,i),color=IMPACT_BUD_COLORS[kind]??"#545c75";
    if(kind==="gold"){
      const ready=!impact.drops.length;
      if(ready&&e.shower>0){
        ctx.fillStyle="#ffdc6145";ctx.fillRect(x-7,31,14,floor.y-31);
      }
      ctx.strokeStyle=e.shower>0?"#ffdf8c":ready?"#ffd97877":"#ffd97830";
      ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(x,36);ctx.lineTo(x,floor.y);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle="#ffe88b";ctx.fillRect(x-10,floor.y-4,20,3);
    }
    ctx.save();
    ctx.translate(x,25);ctx.rotate(Math.sin(e.elapsed*5+i)*(e.shower>0?.42:.12));
    ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(0,-4);ctx.stroke();
    if(kind==="radial"){ctx.beginPath();ctx.arc(0,1,6,0,Math.PI*2);ctx.stroke();}
    else if(kind==="fan"){ctx.beginPath();ctx.moveTo(-7,-4);ctx.lineTo(7,-4);ctx.lineTo(0,7);ctx.closePath();ctx.fill();}
    else{
      const r=kind==="gold"?9:kind==="idle"?3:5;
      ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r,0);ctx.lineTo(0,r);ctx.lineTo(-r,0);ctx.closePath();ctx.fill();
    }
    ctx.restore();
  }
  for(const d of impact.drops){
    if(d.t<0)continue;
    ctx.strokeStyle=IMPACT_BUD_COLORS[d.kind];ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=d.kind==="gold"?3:1.5;
    ctx.beginPath();ctx.moveTo(d.x-d.vx*.065,d.y-d.vy*(d.kind==="gold"?.032:.065));ctx.lineTo(d.x,d.y);ctx.stroke();
    ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,Math.PI*2);ctx.fill();
    if(d.kind==="gold"){ctx.fillStyle="#fffbe3";ctx.fillRect(d.x-3,d.y-3,6,6);}
  }
  ctx.restore();
}
