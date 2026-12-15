/* ANOTHER / opening, survival and spell cards. No numbered-stage rewards. */
const ANOTHER_STAGE=99;
const ANOTHER_BOSS_LIST=[{type:"anotherCat",name:"アナザーの門番",size:44,speed:0,color:"#d57394",hint:"時間いっぱい弾幕を避ける。"}];
const anotherFight=(()=>{
  const OPEN=10, HOLD=30, TAU=2*Math.PI;
  const SPACE_LIFT_TIME=3;
  const SPACE_NAME="宇宙ネコは何を見る", PAGE_NAME="栞のある頁";
  const LINE_INTERVAL=.075, LINE_SPEED=320, CENTER_INTERVAL=.16, ORB_INTERVAL=.46;
  const center=[320,160,"#ffc077"], SPELL="猫又ごっこ「二本目は影に聞け」", SPELL_HP=40, SPELL_INTRO=1.28;
  const PAW_HP=30, PAW_INTRO=.95, PAW_NAME="小弾で描く肉球";
  const ODD_EYES_HP=50;
  const LAST_HP=300, LAST_NAME="長寿「威厳の二又。誠の一筋」";
  const LAST_LINES=["まだ生きているなんて、お前は人生でいくら徳を積んだんだ？","まあ、そんな貯蓄は今この時をもって無にかえったがな","お前はあといくら耐えられる？","最後の運試しと行こうじゃないか！！！"];
  const LAST_PAPER_COLORS=["#ff97b8","#8ad8ff","#a6fbc1","#c6a9ff","#ffad7a","#f6aafb","#93f1e9"];
  const LATE_HP=100, CLOAK_HP=100, CLOAK_NAME="着込みの見誤り";
  const GOLD_HP=100, MIRROR_NAME="逆さ鏡のねこだまし";
  const BELLY_NAME="腹見せは信頼の証";
  const THIRD_HP=50, THIRD_INTRO=1.05, THIRD_NAME="時限分裂と遅咲きの回廊";
  const LEAF_HP=100, LEAF_INTRO=1.25, LEAF_NAME="木漏れ日の昼寝猫";
  const PAW_BELL_INTERVALS=[2,1.55,1.15], PAW_BELLS=[[31,142],[609,142]];
  const lines=[-.65,-.48,-.35,-.23,-.105,.105,.23,.35,.48,.65];
  const sources=[
    [7,148,"#9ff5ff"],[633,148,"#9ff5ff"],
    [7,10,"#b3a2ff"],[633,10,"#b3a2ff"],
    [7,310,"#97ebd2"],[633,310,"#97ebd2"]
  ];
  const sprite=new Image();sprite.src="art/another-cat.svg?v=2";
  const aura=new Image();aura.src="art/another-aura.svg";
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let state;
  // Built-in spell windups own their timing; other cards get a short, safe reveal.
  const cards={
    opening:{time:OPEN},
    survival:{time:HOLD},
    spell:{name:SPELL,hp:SPELL_HP,built:SPELL_INTRO},
    paw:{hp:PAW_HP,built:PAW_INTRO},
    leaf:{name:LEAF_NAME,hp:LEAF_HP,built:LEAF_INTRO},
    third:{hp:THIRD_HP,built:THIRD_INTRO},
    belly:{name:BELLY_NAME,hp:3,built:1.26},
    gold:{hp:GOLD_HP},
    mirror:{name:MIRROR_NAME,time:40,built:1.2},
    latePaws:{hp:LATE_HP},
    cloak:{name:CLOAK_NAME,hp:CLOAK_HP,built:1.2},
    spaceLift:{name:SPACE_NAME,time:OPEN,built:1.65},
    spaceOpening:{name:SPACE_NAME,time:OPEN},
    spaceSpin:{name:SPACE_NAME,time:HOLD},
    pages:{name:PAGE_NAME,time:ANOTHER_PAGE_TIME},
    oddEyes:{hp:ODD_EYES_HP},
    bellOrbit:{time:ANOTHER_ORBIT_TIME},
    lastSpell:{name:LAST_NAME,hp:LAST_HP,time:ANOTHER_LAST_TIME}
  };
  function cardReveal(z,dt){
    const data=cards[z.phase];
    if(!data)return true;
    if(z.preview?.phase!==z.phase)z.preview={phase:z.phase,age:0,duration:data.built??1.38};
    z.preview.age=Math.min(z.preview.duration,z.preview.age+dt);
    return !!data.built||z.preview.age+1e-8>=z.preview.duration;
  }
  function revealPending(){
    if(dialogueActive())return true;
    const data=cards[state?.phase];
    if(!data||data.built)return false;
    const p=state.preview;
    return p?.phase!==state.phase||p.age+1e-8<p.duration;
  }
  const missingFireSounds={
    edgeGap:"anotherGapPulse",tailSpell:"anotherTailShot",tailOfuda:"anotherPaperShot",
    leafLight:"anotherLightShot",leafFall:"anotherLeafShot",mirrorRain:"anotherPaperShot",
    pages:"anotherGlyphShot",bellyPunch:"anotherPawPunch"
  };
  function volleySound(attack,tint){
    const key=attack==="oddEyes"||attack==="bellOrbit"?
      (tint==="#ffda56"?"anotherGoldShot":"anotherRedShot"):missingFireSounds[attack];
    if(!key)return;
    const heard=state.fireCue??=Object.create(null);
    if(heard[key]===state.time)return;
    heard[key]=state.time;playSfx(key);
  }
  const canBomb=()=>activeStage===ANOTHER_STAGE&&!!state&&!["reward","clear"].includes(state.phase);
  const bombsEarned=()=>state?.bombsEarned??0;
  const healsEarned=()=>activeStage===ANOTHER_STAGE?(state?.healsEarned??0):0;
  const isOpening=z=>z.phase==="opening"||z.phase==="spaceOpening";
  const inSpace=()=>activeStage===ANOTHER_STAGE&&!!state?.space;
  const spaceLifting=()=>inSpace()&&state.phase==="spaceLift";
  const drawSpace=()=>state?.space?.draw(ctx);
  const inSpell=()=>activeStage===ANOTHER_STAGE&&state?.phase==="spell";
  const inPaw=()=>activeStage===ANOTHER_STAGE&&state?.phase==="paw";
  const inLeaf=()=>activeStage===ANOTHER_STAGE&&state?.phase==="leaf";
  const inBelly=()=>activeStage===ANOTHER_STAGE&&state?.phase==="belly";
  const inThird=()=>activeStage===ANOTHER_STAGE&&state?.phase==="third";
  const inGold=()=>activeStage===ANOTHER_STAGE&&state?.phase==="gold";
  const inMirror=()=>activeStage===ANOTHER_STAGE&&state?.phase==="mirror";
  const inLate=()=>activeStage===ANOTHER_STAGE&&state?.phase==="latePaws", inCloak=()=>activeStage===ANOTHER_STAGE&&state?.phase==="cloak";
  const inOddEyes=()=>activeStage===ANOTHER_STAGE&&state?.phase==="oddEyes";
  const inBellOrbit=()=>activeStage===ANOTHER_STAGE&&state?.phase==="bellOrbit";
  const inLast=()=>activeStage===ANOTHER_STAGE&&state?.phase==="lastSpell";
  const dialogueActive=()=>inLast()&&state.lastLine<LAST_LINES.length;
  const collapsing=()=>activeStage===ANOTHER_STAGE&&state?.phase==="outro";
  function tickDialogue(dt){if(dialogueActive())state.lastTyping.tick(dt);}
  function drawCollapse(){if(collapsing())drawAnotherCollapse(ctx,state.outro);}
  const lastAge=()=>inLast()?state.lastSpell.time():0;
  const lastRumble=()=>inLast()&&!dialogueActive()?state.lastSpell.rumble(state.hp/LAST_HP):0;
  const drawLastGlitch=(ctx)=>{if(inLast()&&!dialogueActive())state.lastSpell.glitch(ctx,state.hp/LAST_HP);};
  function advanceDialogue(){
    if(!dialogueActive())return false;
    if(state.lastTyping.reveal())return true;
    state.lastLine++;
    if(state.lastLine<LAST_LINES.length)state.lastTyping=anotherTypewriter(LAST_LINES[state.lastLine]);
    else playSfx("survivalAlarm");
    return true;
  }
  const maxPhaseHp=()=>inLast()?LAST_HP:inOddEyes()?ODD_EYES_HP:inSpell()?SPELL_HP:inLeaf()?LEAF_HP:inPaw()?PAW_HP:inThird()?THIRD_HP:inGold()?GOLD_HP:inLate()?LATE_HP:CLOAK_HP;
  const leafTier=(hp=state.hp)=>Math.min(9,Math.floor((LEAF_HP-hp+1e-8)/10));
  const pawTier=()=>state.hp<=10?2:state.hp<=20?1:0;
  const tier=()=>Math.min(3,Math.floor((SPELL_HP-(state?.hp??SPELL_HP)+1e-6)/10));
  function attackTarget(){
    if(activeStage!==ANOTHER_STAGE||revealPending())return null;
    if((!inSpell()||state.spellAge<SPELL_INTRO)&&(!inPaw()||state.pawAge<PAW_INTRO)&&(!inLeaf()||state.leafAge<LEAF_INTRO)&&(!inThird()||state.thirdAge<THIRD_INTRO)&&!inGold()&&!inLate()&&!inOddEyes()&&!inLast()&&(!inCloak()||state.cloak.entering()))return null;
    if(state.hp<=0)return null;
    const r=inCloak()?6.5:24;
    return {x:bossX()-r,y:bossY()-r,w:2*r,h:2*r};
  }
  function hitShot(b){
    if(inGold()&&!state.ending&&state.gold.hitShot(b,playSfx))return true;
    const target=attackTarget();
    if(!target||!b.alive||b.owner!=="player"||b.wasHostile||b.returnedByShield||!(b.damage>0)||!aabb(b,target))return false;
    b.alive=false;
    const progress=1-state.hp/maxPhaseHp();
    // Each option keeps its level-up output; compare equal-level nominal DPS against Standard.
    const multiplier=b.shipHoming?(1/SHOT_INTERVAL)/(2/SHIP_OPTION_INTERVAL*SHIP_SHOT_DAMAGE)*(.58+.67*progress):1;
    const hit=damageAttack(shipDamage(b.damage*multiplier));
    if(hit&&anotherRules()?.hitstop)state.hitstop=ANOTHER_HITSTOP_SECONDS;
    return hit;
  }
  function goldRipple(reaches){
    if(inGold()&&!state.ending)state.gold.hitRipple(reaches,playSfx);
  }
  function wallBlocks(b){return inGold()&&!state.ending&&state.gold.blocks(b);}
  function crossMirror(b,oldX,oldY){
    if(inLast()&&b.anotherFinalMirror)state.lastSpell.cross(b,oldX,oldY);
    else if(inMirror())state.mirror.cross(b,oldX,oldY);
  }
  function damageAttack(amount){
    if(!attackTarget()||!(amount>0))return false;
    const old=tier(),before=state.hp;state.hp=Math.max(0,Number((state.hp-amount).toFixed(6)));
    state.hitFlash=.13;
    if(state.hp===0)state.ending=true;
    else if(inSpell()&&tier()>old)playSfx(tier()===3?"survivalAlarm":"chargeMid");
    else if(inPaw()){
      const points=Math.floor(PAW_HP-state.hp+1e-8)-Math.floor(PAW_HP-before+1e-8);
      if(points>0)state.paw.retaliate(points);
    }else if(inLeaf()&&leafTier()>leafTier(before))playSfx("chargeMid");
    else if(inThird()&&before>25&&state.hp<=25)playSfx("survivalAlarm");
    return true;
  }
  function reset(practice=false,start=""){state={practice,practiceHits:0,time:0,phase:"opening",nextLine:0,nextCenter:.24,centerShot:0,nextSpin:0,nextOrb:.52,
    lineShot:0,spinShot:0,bombsEarned:0,healsEarned:0,ending:false,returns:[],rewards:[]};
    if(practice&&validPracticePhase(start))practicePhases.find(entry=>entry[0]===start)[2]();
  }
  function practiceHits(){return activeStage===ANOTHER_STAGE&&state?.practice?state.practiceHits:null;}
  function recordPracticeHit(){
    if(practiceHits()===null)return false;
    state.practiceHits++;return true;
  }
  function shot(x,y,a,speed,size,tint,kind="gap",attack="edgeGap"){
    const b=createBullet(x,y,a,{owner:"enemy",ownerId:-99,speed,danmaku:kind,stageShot:false});
    Object.assign(b,{x:x-size/2,y:y-size/2,w:size,h:size,forgeDot:true,forgeTint:tint,anotherAttack:attack,impactNoReflect:true,shieldErases:true});
    bullets.push(b);volleySound(attack,tint);return b;
  }
  const aim=(x,y)=>Math.atan2(player.y+player.h/2-y,player.x+player.w/2-x);
  const bossX=()=>inLast()?state.lastSpell.boss().x:inBelly()?state.belly.view().x:320+(state.phase==="cloak"?192*Math.sin(state.cloakAge*.93):state.phase==="latePaws"?74*Math.sin(state.lateAge*.85):state.phase==="gold"?64*Math.sin(state.goldAge*.89):state.phase==="third"?62*Math.sin(state.thirdAge*.91):state.phase==="leaf"?73*Math.sin(state.leafAge*.82):state.phase==="paw"?58*Math.sin(state.pawAge*1.15):state.tail?46*Math.sin(state.spellAge*.96):(state.phase==="survival"||state.phase==="spaceSpin")?50*Math.sin((state.time-OPEN)*1.12):0);
  const bossY=()=>inLast()?state.lastSpell.boss().y:inBelly()?state.belly.view().y:inCloak()?71+18*Math.sin(state.cloakAge*1.51):93+4*Math.sin(state.time*2);
  function returnTail(b){
    if((!inSpell()&&!inLast())||state.ending||!b.alive||!b.tailMotion||b.owner!=="enemy")return false;
    const x=b.x+b.w/2,y=b.y+b.h/2;
    const left=b.x+b.w<0,right=b.x>WORLD.width,top=b.y+b.h<0,low=b.y>floor.y;
    if(!left&&!right&&!top&&!low)return false;
    // The floor is solid: tails that disappear below it return from the nearer side.
    const onLeft=left||(low&&!right&&x<WORLD.width/2);
    const n=b.tailIndex??0, lane=b.tailLane??0;
    const order=n%9-4, base=onLeft?0:Math.PI;
    const sx=top?Math.max(72,Math.min(WORLD.width-72,x)):(onLeft?-13:WORLD.width+13);
    const spreadY=low?93+((n*37+lane*41)%135):y+(order*11);
    const sy=top?-12:Math.max(66,Math.min(floor.y-55,spreadY));
    const angle=top?Math.PI/2+order*.106:base+(onLeft?1:-1)*(.09+order*.15);
    const isLast=inLast(), time=isLast?state.lastSpell.time():state.spellAge;
    const tint=!isLast?b.forgeTint:b.finalGold?"#ffe064":LAST_PAPER_COLORS[(state.paperIndex++)%LAST_PAPER_COLORS.length];
    state.returns.push({x:sx,y:sy,angle,tint,finalGold:!!b.finalGold,speed:104+(isLast?state.lastSpell.tier():tier())*7+(n%4)*8,at:time+.30+(n%5)*.042});
    b.alive=false;
    return true;
  }
  function launchOfuda(z){
    const isLast=inLast(),time=isLast?z.lastSpell.time():z.spellAge;
    z.returns=z.returns.filter(p=>{
      if(p.at>time)return true;
      const b=shot(p.x,p.y,p.angle,p.speed,11,p.tint,"bloom","tailOfuda");
      b.anotherOfuda=true;b.anotherFinalMirror=isLast;b.finalGold=p.finalGold;
      return false;
    });
  }
  function setTailMotion(b,extra={}){
    b.tailLane=extra.tailLane;b.tailIndex=extra.tailIndex;
    b.tailMotion={curl:extra.tailCurl||0,swing:extra.tailSwing||0,freq:extra.tailFreq||0,offset:extra.tailPhase||0,age:0};
  }
  function beforeProjectiles(dt){
    const z=state;if(!z||dialogueActive()||z.ending||z.phase==="reward"||z.phase==="outro"||z.phase==="clear")return;
    if(!cardReveal(z,dt))return;
    const frameDt=dt, stop=Math.min(dt,z.hitstop||0);
    z.hitstop=Math.max(0,(z.hitstop||0)-dt);
    dt=dt-stop*(1-ANOTHER_HITSTOP_RATE);
    z.time+=dt;
    if(inSpace())z.space.tick(dt);
    if(z.phase==="spaceLift"){
      const {ground,land,startY,top}=z.lift;
      const ease=t=>t*t*(3-2*t);
      if(z.time<land)player.y=startY+(ground-startY)*ease(z.time/land);
      else player.y=ground+(top-ground)*ease(Math.max(0,Math.min(1,(z.time-land)/(SPACE_LIFT_TIME-land))));
      if(z.time+1e-8<SPACE_LIFT_TIME)return;
      z.phase="spaceOpening";z.time=0;
      // The lift already showed this card; preserve the three-second attack cue.
      z.preview={phase:z.phase,age:0,duration:0};
      playSfx("anotherSpin");
      // Fall through to the first attack on the frame the lift finishes.
    }
    if(z.phase==="pages"){
      z.pages.tick(dt,(x,y,a,speed,size,color)=>shot(x,y,a,speed,size,color,"bloom","pages"),playSfx);
      if(z.pages.left()<=1e-8)z.ending=true;
      return;
    }
    if(inLast()){
      z.hitFlash=Math.max(0,z.hitFlash-dt);
      z.lastSpell.tick(dt,(x,y,a,speed,color,radius,extra)=>{
        const b=shot(x,y,a,speed,radius*2,color,"bloom","tailSpell");
        setTailMotion(b,extra);b.anotherFinalMirror=true;
      },playSfx,frameDt);
      if(z.lastSpell.left()<=1e-8)z.ending=true;
      else launchOfuda(z);
      return;
    }
    if(inOddEyes()||inBellOrbit()){
      const orbit=inBellOrbit();
      z.hitFlash=Math.max(0,z.hitFlash-dt);
      z.oddEyes.tick(dt,(x,y,a,speed,size,color)=>shot(x,y,a,speed,size,color,"bloom",orbit?"bellOrbit":"oddEyes"),playSfx);
      if(orbit&&z.oddEyes.left()<=1e-8)z.ending=true;
      return;
    }
    if(inLate()||inCloak()){
      const late=inLate();
      if(late)z.lateAge+=dt;else z.cloakAge+=dt;
      z.hitFlash=Math.max(0,z.hitFlash-dt);
      (late?z.late:z.cloak).tick(dt,{x:bossX(),y:bossY()},(x,y,vx,vy,size,color,kind)=>
        shot(x,y,Math.atan2(vy,vx),Math.hypot(vx,vy),size,color,"bloom",kind),playSfx,z.hp);
      return;
    }
    if(z.phase==="gold"){
      z.goldAge+=dt;z.hitFlash=Math.max(0,z.hitFlash-dt);
      z.gold.tick(dt,{x:player.x+player.w/2,y:player.y+player.h/2},
        (x,y,a,speed,size,color,kind)=>shot(x,y,a,speed,size,color,"bloom",kind),playSfx,{x:bossX(),y:bossY()});
      return;
    }
    if(z.phase==="mirror"){
      z.mirror.tick(dt,(x,y,vx,vy,size,color,kind)=>{
        const b=shot(x,y,Math.atan2(vy,vx),Math.hypot(vx,vy),size,color,"bloom",kind);
        b.anotherMirror=true;
      },playSfx);
      if(z.mirror.left()<=1e-8)z.ending=true;
      return;
    }
    if(z.phase==="belly"){
      z.belly.tick(dt,(x,y,a,speed,size,color,kind)=>shot(x,y,a,speed,size,color,"bloom",kind),playSfx,()=>{
        for(const b of bullets)if(b.owner==="enemy")b.alive=false;
      });
      return;
    }
    if(z.phase==="third"){
      z.thirdAge+=dt;z.hitFlash=Math.max(0,z.hitFlash-dt);
      if(z.thirdAge>=THIRD_INTRO)z.third.tick(z.thirdAge-THIRD_INTRO,{x:bossX(),y:bossY()},
        {x:player.x+player.w/2,y:player.y+player.h/2},z.hp<=25,
        (x,y,a,speed,size,color,kind)=>shot(x,y,a,speed,size,color,"bloom",kind),playSfx);
      return;
    }
    if(z.phase==="leaf"){
      z.leafAge+=dt;z.hitFlash=Math.max(0,z.hitFlash-dt);
      if(z.leafAge>=LEAF_INTRO)z.leaf.tick(z.leafAge-LEAF_INTRO,leafTier(),(x,y,vx,vy,size,color,motion)=>{
        const b=shot(x,y,Math.atan2(vy,vx),Math.hypot(vx,vy),size,color,"bloom",motion?"leafFall":"leafLight");
        if(motion)b.anotherLeaf=motion;
      },playSfx);
      return;
    }
    if(z.phase==="paw"){
      z.pawAge+=dt;z.hitFlash=Math.max(0,z.hitFlash-dt);
      if(z.pawAge>=PAW_INTRO){
        z.paw.tick(z.pawAge-PAW_INTRO,bossX(),bossY(),(x,y,a,speed,size,color,id,counter)=>{
          const b=shot(x,y,a,speed,size,color,"bloom","pawNormal");
          b.anotherPaw=id;b.pawCounter=counter;
        },()=>playSfx("wave",{volume:.55}),pawTier());
        if(z.pawAge+1e-8>=z.pawBellAt+PAW_BELL_INTERVALS[pawTier()]){
          z.pawBellAt=z.pawAge;
          z.pawBellWave++;
          for(const [side,[x,y]] of PAW_BELLS.entries()){
            for(let i=0;i<20;i++){
              const a=(i+.5)*(TAU/20)+(side===0?1:-1)*z.pawBellWave*.12;
              shot(x+Math.cos(a)*17,y+Math.sin(a)*17,a,125,5.7,"#ffe45b","bloom","pawBell");
            }
          }
          playSfx("pawBell");playSfx("pawBellOvertone");
        }
      }
      return;
    }
    if(z.phase==="spell"){
      z.spellAge+=dt;z.hitFlash=Math.max(0,z.hitFlash-dt);
      launchOfuda(z);
      if(z.spellAge>=SPELL_INTRO){
        z.tail.tick(dt,{x:bossX(),y:bossY()},tier(),(x,y,a,speed,color,radius,extra={})=>{
          const b=shot(x,y,a,speed,radius*2,color,"bloom","tailSpell");
          setTailMotion(b,extra);
        });
      }
      return;
    }
    if(isOpening(z)&&z.time+1e-8>=OPEN){
      beginSpin(inSpace());return;
    }
    if(isOpening(z)){
      while(z.time>=z.nextLine){
        for(const [x,y,color] of sources){
          const a=aim(x,y);
          for(const offset of lines)shot(x,y,a+offset,LINE_SPEED,4.4,color);
        }
        z.lineShot++;
        z.nextLine+=LINE_INTERVAL;
      }
      if(z.time>=z.nextCenter){
        const [x,y,color]=center,target=aim(x,y),rotation=z.centerShot++*.21;
        for(let i=0;i<12;i++){
          const a=rotation+i*TAU/12;
          // Keep a gap around the launch-time aim while the other rays turn.
          if(Math.abs(Math.atan2(Math.sin(a-target),Math.cos(a-target)))<.21)continue;
          const sx=x+14*Math.cos(a),sy=y+14*Math.sin(a);
          if(Math.hypot(sx-player.x-player.w/2,sy-player.y-player.h/2)<17)continue;
          shot(sx,sy,a,245,5.2,color,"gap","centerGap");
        }
        playSfx("anotherSpin");z.nextCenter+=CENTER_INTERVAL;
      }
      return;
    }
    const t=z.time-OPEN;
    if(t+1e-8>=HOLD){
      if(player.hp<=0)return;
      if(inSpace())beginPages();else beginTailSpell();
      return;
    }
    if(t>=z.nextSpin){
      const shade=["#c8a0ff","#73f5d7","#fcb0de"];
      for(let i=0;i<10;i++)shot(bossX(),bossY(),z.spinShot*.23+i*TAU/10,128,6,shade[i%3],"bloom","spin");
      z.spinShot++;z.nextSpin+=.12;
      playSfx("anotherSpin");
    }
    if(t>=z.nextOrb){
      const a=.20+Math.random()*(Math.PI-.40);
      shot(bossX(),bossY(),a,85+Math.random()*37,18+Math.random()*5,"#ffd08c","bloom","orb");
      playSfx("anotherOrb");z.nextOrb+=ORB_INTERVAL;
    }
  }
  function dropSpellBomb(next,healDrops=0){
    const x=bossX()-10,y=bossY()-10;
    clearRoundBullets();
    state.ending=false;
    state.returns=[];
    state.rewards.push({x,y,w:20,h:20,age:0,vy:30,kind:"bomb"});
    for(let i=0;i<healDrops;i++){
      const offset=i%2===0?-40:40;
      state.rewards.push({x:Math.max(12,Math.min(WORLD.width-32,x+offset)),y:y-15,w:20,h:20,
        age:0,vy:15,kind:"heal"});
    }
    playSfx("chargeHigh");next();
  }
  function beginSpin(space){
    clearRoundBullets();
    Object.assign(state,{phase:space?"spaceSpin":"survival",time:OPEN,nextSpin:.2,nextOrb:.52,spinShot:0});
    playSfx("chargeHigh");
  }
  function beginTailSpell(){
    clearRoundBullets();
    Object.assign(state,{phase:"spell",time:OPEN+HOLD,spellAge:0,hp:SPELL_HP,hitFlash:0,tail:makeAnotherSpellTail()});
    playSfx("survivalAlarm");
  }
  function beginPages(){
    clearRoundBullets();state.phase="pages";state.pages=makeAnotherPages(WORLD.width,WORLD.height);
    playSfx("survivalAlarm");
  }
  function beginPawNormal(){
    state.tail=null;state.phase="paw";state.pawAge=0;state.hp=PAW_HP;state.hitFlash=0;state.paw=makeAnotherPawNormal();
    state.pawBellAt=PAW_INTRO;state.pawBellWave=0;
    playSfx("chargeHigh");
  }
  function beginLeafSpell(){
    clearRoundBullets();
    state.ending=false;state.paw=null;state.phase="leaf";state.leafAge=0;state.hp=LEAF_HP;state.hitFlash=0;state.leaf=makeAnotherLeafSpell();
    playSfx("survivalAlarm");
  }
  function beginThirdNormal(){
    state.leaf=null;state.phase="third";state.thirdAge=0;state.hp=THIRD_HP;state.hitFlash=0;state.third=makeAnotherThirdNormal();
    playSfx("chargeHigh");
  }
  function beginBellySpell(){
    clearRoundBullets();state.ending=false;state.third=null;state.phase="belly";state.belly=makeAnotherBellySpell(floor.y,WORLD.width);
    playSfx("survivalAlarm");
  }
  function beginGoldNormal(){
    state.belly=null;state.phase="gold";state.goldAge=0;state.hp=GOLD_HP;state.hitFlash=0;
    state.gold=makeAnotherGoldNormal(WORLD.width,floor.y,()=>{
      for(const b of bullets)if(b.alive&&b.anotherAttack==="goldCurtain"&&
        b.x>=0&&b.x+b.w<=WORLD.width&&b.y+b.h/2>=0&&b.y+b.h/2<floor.y)b.alive=false;
      createReflectEffect(bossX(),bossY(),true);
    });
  }
  function beginMirrorSpell(){
    clearRoundBullets();state.gold=null;state.phase="mirror";state.ending=false;
    state.mirror=makeAnotherMirrorSpell(WORLD.width,floor.y);playSfx("survivalAlarm");
  }
  function canImpact(){return inBelly()||inLate();}
  function bellyLanding(x,height){
    const attack=inBelly()?state.belly:inLate()?state.late:null;
    if(!attack?.landing(x,height>=IMPACT_HEAVY_HEIGHT))return;
    triggerStompShake();playSfx("stomp");
  }
  function bellyStomp(prev){
    if(!inBelly()||player.hp<=0||!state.belly.stomp(prev,player))return;
    triggerStompShake();playSfx("stomp");
    const b=state.belly.view();createHitEffect(b.x,floor.y-34);
    if(b.hp<=0)state.ending=true;
  }
  function beginLatePaws(){
    state.mirror=null;state.phase="latePaws";state.lateAge=0;state.hp=LATE_HP;state.hitFlash=0;
    state.late=makeAnotherLatePaws(WORLD.width,floor.y);
  }
  function beginClothing(){
    clearRoundBullets();state.late=null;state.phase="cloak";state.cloakAge=0;state.hp=CLOAK_HP;
    state.hitFlash=0;state.ending=false;state.cloak=makeAnotherClothing();playSfx("survivalAlarm");
  }
  function beginSpace(){
    const ground=floor.y-player.h;
    const lift={ground,startY:player.y,land:Math.abs(ground-player.y)>3?.55:0,top:ground-81};
    Object.assign(state,{phase:"spaceLift",time:0,nextLine:0,nextCenter:.22,centerShot:0,lineShot:0,lift,
      nextOrb:.52,nextSpin:0,spinShot:0,cloak:null,space:makeAnotherSpace(WORLD.width,WORLD.height,()=>reduced.matches)});
    player.vx=0;player.vy=0;player.isGrounded=false;player.impactDive=false;
    playSfx("survivalAlarm");
  }
  function prepareSpacePractice(){
    beginSpace();
    state.phase="spaceOpening";
    player.y=state.lift.top;
  }
  const practicePhases=[
    ["opening","01｜開幕・自機外し",()=>{}],
    ["survival","02｜開幕・回転放射＋大玉",()=>beginSpin(false)],
    ["spell",SPELL,beginTailSpell],
    ["paw","通常 02｜肉球と鈴",beginPawNormal],
    ["leaf",LEAF_NAME,beginLeafSpell],
    ["third","通常 03｜時限分裂・遅咲き・残像狩り",beginThirdNormal],
    ["belly",BELLY_NAME,beginBellySpell],
    ["gold","通常 04｜金壁と扇形",beginGoldNormal],
    ["mirror",MIRROR_NAME,beginMirrorSpell],
    ["latePaws","通常 05｜肉球 #23・#24",beginLatePaws],
    ["cloak",CLOAK_NAME,beginClothing],
    ["spaceLift",SPACE_NAME+"｜浮上から",beginSpace],
    ["spaceOpening",SPACE_NAME+"｜自機外し",prepareSpacePractice],
    ["spaceSpin",SPACE_NAME+"｜回転放射＋大玉",()=>{prepareSpacePractice();beginSpin(true);}],
    ["pages",PAGE_NAME,()=>{prepareSpacePractice();beginPages();}],
    ["oddEyes","通常 06｜赤と黄の鈴",beginOddEyes],
    ["bellOrbit","通常 07｜双鈴の周回耐久",beginBellOrbit],
    ["lastSpell",LAST_NAME,beginLastSpell]
  ];
  const practiceOptions=()=>practicePhases.map(([key,title])=>[key,title]);
  const validPracticePhase=key=>practicePhases.some(entry=>entry[0]===key);
  function beginOddEyes(){
    state.space=null;state.pages=null;state.phase="oddEyes";
    state.hp=ODD_EYES_HP;state.hitFlash=0;state.oddEyes=makeAnotherOddEyes(WORLD.width);
    player.y=Math.min(player.y,floor.y-player.h);
    player.vx=player.vy=0;player.isGrounded=player.y+player.h>=floor.y;
    player.jumpsLeft=MAX_JUMPS;player.impactDive=false;
  }
  function beginBellOrbit(){
    clearRoundBullets();state.ending=false;state.phase="bellOrbit";state.hitFlash=0;
    state.oddEyes=makeAnotherOddEyes(WORLD.width,()=>({x:bossX(),y:bossY()}));
    playSfx("chargeHigh");
  }
  function beginLastSpell(){
    clearRoundBullets();
    Object.assign(state,{phase:"lastSpell",ending:false,hp:LAST_HP,hitFlash:0,oddEyes:null,
      lastSpell:makeAnotherLastSpell(WORLD.width,floor.y),returns:[],lastLine:0,lastTyping:anotherTypewriter(LAST_LINES[0]),paperIndex:0});
    shipState.held=false;
    playSfx("chargeHigh");
  }
  function clearMethod(){return state?.clearMethod==="defeat"?"撃破で突破":"3分耐久で突破";}
  function complete(dt){
    if(!state||player.hp<=0)return;
    if(state.ending){
      if(inSpell())dropSpellBomb(beginPawNormal);
      else if(inPaw())beginLeafSpell();
      else if(inLeaf())dropSpellBomb(beginThirdNormal);
      else if(inThird())beginBellySpell();
      else if(inBelly())dropSpellBomb(beginGoldNormal);
      else if(inGold())beginMirrorSpell();
      else if(inMirror())dropSpellBomb(beginLatePaws);
      else if(inLate())beginClothing();
      else if(inCloak())dropSpellBomb(beginSpace,2);
      else if(state.phase==="pages")dropSpellBomb(beginOddEyes);
      else if(inOddEyes())beginBellOrbit();
      else if(inBellOrbit())beginLastSpell();
      else if(inLast()){
        clearRoundBullets();state.ending=false;state.returns=[];
        state.clearMethod=state.hp<=0?"defeat":"survive";
        state.phase="outro";state.outro=ANOTHER_COLLAPSE_TIME;shipState.held=false;
        state.rewards=[];playSfx("anotherCollapse");
      }
      return;
    }
    state.rewards=state.rewards.filter(b=>{
      b.age+=dt;b.vy=Math.min(245,b.vy+340*dt);b.y=Math.min(floor.y-b.h,b.y+b.vy*dt);
      if(!aabb(b,player))return true;
      if(b.kind==="heal"){
        state.healsEarned++;healsLeft++;playMenuCue("siphon");
      }else{
        state.bombsEarned++;power.bombsLeft++;playSfx("chargeMid");
      }
      createReflectEffect(b.x+b.w/2,b.y+b.h/2,true);return false;
    });
    if(state.phase==="outro"&&(state.outro-=dt)<=0){
      state.phase="clear";score=9;gameState="win";
      campaignUI.clear();shipProgress.finish(true);playSfx("anotherClear");canvas.focus({preventScroll:true});
    }
  }
  function drawSpellBomb(b){
    const x=b.x+b.w/2,y=b.y+b.h/2;
    ctx.save();ctx.translate(x,y);
    const isHeal=b.kind==="heal";
    ctx.strokeStyle=isHeal?"#8df5b7":"#ffda87";ctx.fillStyle=isHeal?"#164135":"#392747";
    ctx.rotate(Math.PI/4);ctx.lineWidth=1.5;ctx.fillRect(-8,-8,16,16);ctx.strokeRect(-8,-8,16,16);
    ctx.rotate(-Math.PI/4);
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillStyle=isHeal?"#b8ffcd":"#ffe49d";ctx.font="900 13px monospace";ctx.fillText(isHeal?"+":"B",0,.5);
    const pulse=reduced.matches?0:Math.sin(b.age*7)*2;
    ctx.strokeStyle=isHeal?"#8df5b79a":"#ffda879a";ctx.beginPath();ctx.arc(0,0,16+pulse,0,TAU);ctx.stroke();
    ctx.restore();
  }
  function drawPawBells(){
    const age=state.pawAge-state.pawBellAt, lit=state.pawBellWave>0&&age<.43;
    const pre=age>=0&&PAW_BELL_INTERVALS[pawTier()]-age<.22;
    for(const [i,[x,y]] of PAW_BELLS.entries()){
      ctx.save();ctx.translate(x,y);
      if(lit){
        ctx.strokeStyle="#ffdf60";ctx.lineWidth=1;ctx.globalAlpha=.65*(1-age/.43);
        ctx.beginPath();ctx.arc(0,0,16+age*125,0,TAU);ctx.stroke();ctx.globalAlpha=1;
        if(!reduced.matches)ctx.rotate((i===0?1:-1)*Math.sin(age*27)*(.43-age));
      }
      ctx.fillStyle=lit||pre?"#ffe875":"#c8a044";
      ctx.strokeStyle="#fff2a2";ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(-9,5);ctx.quadraticCurveTo(-5,2,-5,-4);
      ctx.quadraticCurveTo(-5,-10,0,-10);ctx.quadraticCurveTo(5,-10,5,-4);
      ctx.quadraticCurveTo(5,2,9,5);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.arc(0,8,2,0,TAU);ctx.fill();
      ctx.restore();
    }
  }
  function draw(){
    if(!state)return;
    ctx.save();
    if(!inSpace()){ctx.fillStyle=inLeaf()?"#2150395e":"#61334827";ctx.fillRect(0,0,WORLD.width,floor.y);}
    if(spaceLifting())drawAnotherLift(ctx,player,floor.y,state.time/SPACE_LIFT_TIME,reduced.matches);
    if(state.phase==="pages")state.pages.draw(ctx,reduced.matches);
    if(inLeaf())state.leaf.draw(ctx,leafTier(),floor.y);
    if(inGold())state.gold.draw(ctx);
    if(inLate())state.late.draw(ctx);
    if(inMirror())state.mirror.draw(ctx);
    if(inLast())state.lastSpell.draw(ctx,reduced.matches,state.hp/LAST_HP);
    const emit=isOpening(state)?[...sources,center]:[];
    for(const [x,y,hue] of emit){
      ctx.strokeStyle=hue;ctx.globalAlpha=.58;ctx.beginPath();ctx.arc(x,y,7,0,TAU);ctx.stroke();
      ctx.globalAlpha=.9;ctx.fillStyle=hue;ctx.beginPath();ctx.arc(x,y,2.4,0,TAU);ctx.fill();
    }
    ctx.globalAlpha=1;
    if(inPaw())drawPawBells();
    if(inOddEyes()||inBellOrbit())state.oddEyes.draw(ctx,reduced.matches);
    if(inThird())state.third.draw(ctx);
    if(inBelly()){state.belly.drawFx(ctx);state.belly.drawBoss(ctx,sprite,aura);ctx.restore();drawCard(false);return;}
    const s=.58,x=bossX(),y=bossY();
    if(inLast())state.lastSpell.flames(ctx,x,y,state.hp/LAST_HP,reduced.matches);
    else if(aura.complete&&aura.naturalWidth){
      const t=reduced.matches?0:state.time;
      ctx.save();ctx.translate(x+2.5*Math.sin(t*1.8),y+2*Math.sin(t*2.2));
      ctx.rotate(.065*Math.sin(t*1.9));ctx.scale(1+.06*Math.sin(t*2),1+.07*Math.sin(t*2.55));
      ctx.drawImage(aura,-100*s,-73*s,200*s,128*s);ctx.restore();
    }
    if(sprite.complete&&sprite.naturalWidth)ctx.drawImage(sprite,x-100*s,y-73*s,200*s,128*s);
    else{ctx.fillStyle="#b65e78";ctx.fillRect(x-23,y-23,46,46);ctx.fillStyle="#ff424d";ctx.fillRect(x-12,y-5,5,5);ctx.fillStyle="#ffe272";ctx.fillRect(x+7,y-5,5,5);}
    if(inCloak()&&!state.cloak.entering()){
      ctx.fillStyle=state.hitFlash>0?"#fff0bf":"#fff6f383";ctx.fillRect(x-1.5,y-1.5,3,3);
    }
    if(inSpell()||inPaw()||inLeaf()||inThird()||inGold()||inLate()||inOddEyes()||inLast()){
      const target=attackTarget();
      // A readable weak point, not an invisible hurtbox around the aura or tails.
      if(target){
        ctx.lineWidth=state.hitFlash>0?2:1;ctx.strokeStyle=state.hitFlash>0?"#fff6b4":"#ffc19f70";
        ctx.strokeRect(target.x,target.y,target.w,target.h);
      }
    }
    if(inSpell()||inLast())for(const p of state.returns){
      const x=Math.max(3,Math.min(WORLD.width-3,p.x)), y=Math.max(3,p.y);
      ctx.globalAlpha=.18+.48*Math.max(0,1-(p.at-(inLast()?state.lastSpell.time():state.spellAge))/.47);
      ctx.strokeStyle=p.tint;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(p.angle)*10,y+Math.sin(p.angle)*10);ctx.stroke();
    }
    ctx.globalAlpha=1;
    ctx.restore();
    // The compact card sits under the pilot and projectiles.
    drawCard(false);
  }
  function cardValues(d){
    if(inLast()){
      const left=Math.ceil(state.lastSpell.left()),stamp=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
      return {tag:"撃破 または 耐久",meter:"HP "+Number(state.hp.toFixed(2))+" / "+LAST_HP,ratio:state.hp/LAST_HP,detail:stamp};
    }
    if(d.hp!=null){
      const belly=inBelly()?state.belly.view():null;
      const n=belly?.hp??state.hp??d.hp;
      return {tag:"HP制",meter:"HP "+Number(n.toFixed(2))+" / "+d.hp,ratio:n/d.hp,
        detail:belly?(belly.state==="exposed"?"お腹を踏める "+belly.left.toFixed(1)+"秒":"腹見せ "+belly.odds+"％"):""};
    }
    const phase=state.phase;
    const left=phase==="pages"?state.pages.left():inBellOrbit()?state.oddEyes.left():
      inMirror()?state.mirror.left():spaceLifting()?d.time:
      Math.max(0,(isOpening(state)?OPEN:OPEN+HOLD)-state.time);
    return {tag:"耐久",meter:left.toFixed(1)+" 秒",ratio:left/d.time,
      detail:spaceLifting()?"浮遊操作へ":phase==="pages"?"PAGE "+String(state.pages.page()).padStart(2,"0"):""};
  }
  function drawCard(preview){
    if(!state||gameState==="win"||gameState==="gameover")return;
    const d=cards[state.phase];if(!d)return;
    const p=state.preview?.phase===state.phase?state.preview:{age:0,duration:d.built??1.38};
    const showLarge=p.age+1e-8<p.duration;
    if(preview!==showLarge)return;
    const progress=p.duration?Math.min(1,p.age/p.duration):1;
    const t=showLarge?(reduced.matches?0:Math.max(0,(progress-.61)/.39)):1,k=t*t*(3-2*t);
    const move=(a,b)=>a+(b-a)*k;
    const v=cardValues(d),name=d.name||"通常弾幕",c=d.hp!=null?"#ffafba":"#adeaff";
    const w=move(430,292),h=move(104,41),y=move(120,7),x=(WORLD.width-w)*.5;
    ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillStyle=showLarge?"#161124f6":"#171629ca";ctx.fillRect(x,y,w,h);
    ctx.strokeStyle=c;ctx.globalAlpha=showLarge?.82:.62;
    ctx.strokeRect(x+.5,y+.5,w-1,h-1);ctx.globalAlpha=1;
    ctx.fillStyle=c;ctx.fillRect(x,y,3,h);
    ctx.font="900 "+move(23,9)+"px system-ui";ctx.fillText(v.tag,320,y+move(22,8));
    ctx.font="900 "+move(20,d.name?13:11)+"px system-ui";ctx.fillStyle="#fff2ef";
    ctx.fillText(name,320,y+move(57,21),w-22);
    ctx.font="800 "+move(13,9)+"px system-ui";ctx.fillStyle=c;
    ctx.fillText(v.meter+(v.detail?"   /   "+v.detail:""),320,y+move(83,32),w-22);
    ctx.fillRect(x+8,y+h-2,(w-16)*Math.max(0,Math.min(1,v.ratio)),1);
    ctx.restore();
  }
  function drawLastDialogue(){
    const w=WORLD.width, py=218;
    ctx.save();ctx.fillStyle="#0c07197a";ctx.fillRect(0,0,w,WORLD.height);
    ctx.fillStyle="#150c27f4";ctx.fillRect(26,py,w-52,93);
    ctx.strokeStyle="#d4adf6";ctx.lineWidth=1;ctx.strokeRect(26.5,py+.5,w-53,92);
    ctx.fillStyle="#ffa6cb";ctx.fillRect(26,py,4,93);
    ctx.textAlign="left";ctx.textBaseline="middle";
    ctx.font="800 13px system-ui";ctx.fillStyle="#ffbad2";ctx.fillText("吾輩",46,py+19);
    ctx.font="700 17px system-ui";ctx.fillStyle="#fff6ef";ctx.fillText(state.lastTyping.text(),46,py+47,w-92);
    ctx.textAlign="right";ctx.font="600 10px system-ui";ctx.fillStyle="#dbc9e7";ctx.fillText((state.lastLine+1)+" / "+LAST_LINES.length+"   クリック / Enter / 決定で進む   ▸",w-45,py+74);
    ctx.restore();
  }
  function hud(){
    if(!state||gameState==="win")return;
    state.rewards.forEach(drawSpellBomb);
    if(dialogueActive()){if(gameState==="play")drawLastDialogue();return;}
    drawCard(true);
  }
  function cue(){
    if(gameState==="win")return ["ANOTHER / CLEAR",LAST_NAME,clearMethod()+"。アナザークリア。","#ffc6ec","result"];
    if(gameState==="gameover")return ["ANOTHER / RETRY","もう一度挑戦","「もう一度挑戦」で開幕から。","#ff9691","result"];
    if(gameState==="pause")return ["PAUSE","一時停止","「つづける」で再開。","#ffc978","pause"];
    if(state?.phase==="reward")return ["SPELL CLEAR","ボムが落ちた！","Bマークを拾うとボム＋1。キーボードはQで発動。","#ffda87","result"];
    if(state?.phase==="opening")return ["ANOTHER / 01","通常弾幕","左右と四隅の高速弾に、中央の回転放射が重なる。","#9ff5ff","hazard"];
    if(inSpell())return ["SKILL CARD 01",SPELL,shipIs("parry")?"パリィの波紋とバーストが有効。画面端から戻る札にも注意。":tier()===3?"尾が四本。端から札が戻る前にショットを当てる。":"赤い尾と遅れてくる紫の影。画面外に抜けた尾は札になって戻る。","#ffb3de","hazard"];
    if(inBelly())return ["SKILL CARD 03",BELLY_NAME,state.belly.view().state==="exposed"?"今だけお腹を上から踏める。":"ジャンプ → "+controlLabel("dive")+" で衝撃波。"+state.belly.view().zeroHits+"回までは0％、その先は1回につき＋5％。","#ffc8a9","hazard"];
    if(inLate())return ["NORMAL 05","通常弾幕",state.late.needsGuide()?"ジャンプ → "+controlLabel("dive")+"。桃色の肉球を衝撃波で止める。":"","#ffd4ac","hazard"];
    if(inCloak())return ["SKILL CARD 05",CLOAK_NAME,"大玉の淡い縁には当たり判定なし。吾輩の中心が急所。","#ddc6ff","hazard"];
    if(state?.phase==="pages")return ["SPELL CARD / 07",PAGE_NAME,"前の頁の橙の一行が残る。縦書きと記号の間を抜けて60秒耐久。","#ffd59e","hazard"];
    if(spaceLifting())return ["SPELL CARD / 06",SPACE_NAME,"足元が離れる。まもなく浮遊操作へ。","#c6c8ff","hazard"];
    if(inSpace())return ["SPELL CARD / 06",SPACE_NAME,isOpening(state)?controlLabel("jump")+" / "+controlLabel("dive")+" で上下、左右に浮遊移動。"+controlLabel("focus")+" で低速。":"浮遊したまま、回転する小弾と大玉の隙間へ。","#c6c8ff","hazard"];
    if(inOddEyes())return ["NORMAL 06","通常弾幕","鈴の進行方向が変わると、赤と黄の回転も反転。","#c7beff","hazard"];
    if(inBellOrbit())return ["NORMAL 07","通常弾幕","赤は時計回り、黄は反時計回り。加速する回転放射を30秒しのぐ。","#ffdf8d","hazard"];
    if(inLast())return ["LAST SPELL",LAST_NAME,"HP300を削るか3分耐える。浮遊する鏡の欠片は弾を下へ返す。","#e7c1ff","hazard"];
    if(state.phase==="outro")return ["LAST SPELL CLEAR",LAST_NAME,clearMethod()+"。","#ffd49b","result"];
    if(inGold())return ["NORMAL 04","通常弾幕",shipIs("parry")?"パリィの波紋を金弾へ。壁の内側でも扇はチョン避け。":"金弾を撃つと約5秒の壁。壁の内側でも扇はチョン避け。","#ffe19b","hazard"];
    if(inMirror())return ["SKILL CARD 04",MIRROR_NAME,"鏡を越える粒だけ左右反転。残り20秒からは肉球も落ちてくる。","#bfe8ed","hazard"];
    if(inThird())return ["NORMAL 03","通常弾幕",state.hp<=25?"残像狩り：水色は今の位置、桃色は少し前の位置を狙う。":"止まった金弾が分裂。時間差で咲く緑の輪には切れ目がある。","#fac6e1","hazard"];
    if(inLeaf())return ["SKILL CARD 02",LEAF_NAME,leafTier()>=5?"風が強まった。斜めに流れる落ち葉の先を読む。":"木漏れ日の筋と、上で光った葉の落下に注意。","#c9f49c","hazard"];
    if(inPaw())return ["NORMAL 02","通常弾幕","攻撃を当てるほど肉球が増える。左右の鈴が鳴ったら黄色い輪にも注意。","#ffd196","hazard"];
    return ["ANOTHER / 02","通常弾幕","渦の流れを読みながら、大玉の隙間を縫う。","#ffb3de","hazard"];
  }
  return {reset,clearMethod,inLast,dialogueActive,advanceDialogue,tickDialogue,collapsing,drawCollapse,lastAge,lastRumble,drawLastGlitch,practiceOptions,validPracticePhase,beforeProjectiles,complete,draw,drawSpace,inSpace,spaceLifting,hud,cue,inSpell,attackTarget,hitShot,damageAttack,returnTail,canBomb,bombsEarned,healsEarned,practiceHits,recordPracticeHit,inBelly,canImpact,bellyStomp,bellyLanding,goldRipple,wallBlocks,crossMirror};
})();
