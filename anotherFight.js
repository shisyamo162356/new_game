/* ANOTHER / opening, survival and spell cards. No numbered-stage rewards. */
const ANOTHER_STAGE=99;
const ANOTHER_BOSS_LIST=[{type:"anotherCat",name:"アナザーの門番",size:44,speed:0,color:"#d57394",hint:"時間いっぱい弾幕を避ける。"}];
const anotherFight=(()=>{
  const OPEN=10, HOLD=30, TAU=2*Math.PI;
  const LINE_INTERVAL=.075, LINE_SPEED=320, CENTER_INTERVAL=.16, ORB_INTERVAL=.46;
  const center=[320,160,"#ffc077"], SPELL="猫又ごっこ「二本目は影に聞け」", SPELL_HP=40, SPELL_INTRO=1.28;
  const PAW_HP=30, PAW_INTRO=.95, PAW_NAME="小弾で描く肉球";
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
  const canBomb=()=>activeStage===ANOTHER_STAGE&&!!state&&!["reward","clear"].includes(state.phase);
  const bombsEarned=()=>state?.bombsEarned??0;
  const inSpell=()=>activeStage===ANOTHER_STAGE&&state?.phase==="spell";
  const inPaw=()=>activeStage===ANOTHER_STAGE&&state?.phase==="paw";
  const inLeaf=()=>activeStage===ANOTHER_STAGE&&state?.phase==="leaf";
  const inBelly=()=>activeStage===ANOTHER_STAGE&&state?.phase==="belly";
  const inThird=()=>activeStage===ANOTHER_STAGE&&state?.phase==="third";
  const inGold=()=>activeStage===ANOTHER_STAGE&&state?.phase==="gold";
  const inMirror=()=>activeStage===ANOTHER_STAGE&&state?.phase==="mirror";
  const inLate=()=>activeStage===ANOTHER_STAGE&&state?.phase==="latePaws", inCloak=()=>activeStage===ANOTHER_STAGE&&state?.phase==="cloak";
  const maxPhaseHp=()=>inSpell()?SPELL_HP:inLeaf()?LEAF_HP:inPaw()?PAW_HP:inThird()?THIRD_HP:inGold()?GOLD_HP:inLate()?LATE_HP:CLOAK_HP;
  const leafTier=(hp=state.hp)=>Math.min(9,Math.floor((LEAF_HP-hp+1e-8)/10));
  const pawTier=()=>state.hp<=10?2:state.hp<=20?1:0;
  const tier=()=>Math.min(3,Math.floor((SPELL_HP-(state?.hp??SPELL_HP)+1e-6)/10));
  function attackTarget(){
    if((!inSpell()||state.spellAge<SPELL_INTRO)&&(!inPaw()||state.pawAge<PAW_INTRO)&&(!inLeaf()||state.leafAge<LEAF_INTRO)&&(!inThird()||state.thirdAge<THIRD_INTRO)&&!inGold()&&!inLate()&&(!inCloak()||state.cloak.entering()))return null;
    if(state.hp<=0)return null;
    const r=inCloak()?2.5:24;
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
    return damageAttack(shipDamage(b.damage*multiplier));
  }
  function goldRipple(reaches){
    if(inGold()&&!state.ending)state.gold.hitRipple(reaches,playSfx);
  }
  function wallBlocks(b){return inGold()&&!state.ending&&state.gold.blocks(b);}
  function crossMirror(b,oldX,oldY){if(inMirror())state.mirror.cross(b,oldX,oldY);}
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
  function reset(practice=false){state={practice,practiceHits:0,time:0,phase:"opening",nextLine:0,nextCenter:.24,centerShot:0,nextSpin:0,nextOrb:.52,
    lineShot:0,spinShot:0,bombsEarned:0,ending:false,returns:[],rewards:[]};}
  function practiceHits(){return activeStage===ANOTHER_STAGE&&state?.practice?state.practiceHits:null;}
  function recordPracticeHit(){
    if(practiceHits()===null)return false;
    state.practiceHits++;return true;
  }
  function shot(x,y,a,speed,size,tint,kind="gap",attack="edgeGap"){
    const b=createBullet(x,y,a,{owner:"enemy",ownerId:-99,speed,danmaku:kind,stageShot:false});
    Object.assign(b,{x:x-size/2,y:y-size/2,w:size,h:size,forgeDot:true,forgeTint:tint,anotherAttack:attack,impactNoReflect:true,shieldErases:true});
    bullets.push(b);return b;
  }
  const aim=(x,y)=>Math.atan2(player.y+player.h/2-y,player.x+player.w/2-x);
  const bossX=()=>inBelly()?state.belly.view().x:320+(state.phase==="cloak"?192*Math.sin(state.cloakAge*.93):state.phase==="latePaws"?74*Math.sin(state.lateAge*.85):state.phase==="gold"?64*Math.sin(state.goldAge*.89):state.phase==="third"?62*Math.sin(state.thirdAge*.91):state.phase==="leaf"?73*Math.sin(state.leafAge*.82):state.phase==="paw"?58*Math.sin(state.pawAge*1.15):state.tail?46*Math.sin(state.spellAge*.96):state.phase==="survival"?50*Math.sin((state.time-OPEN)*1.12):0);
  const bossY=()=>inBelly()?state.belly.view().y:inCloak()?71+18*Math.sin(state.cloakAge*1.51):93+4*Math.sin(state.time*2);
  function returnTail(b){
    if(!inSpell()||state.ending||!b.alive||!b.tailMotion||b.owner!=="enemy")return false;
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
    state.returns.push({x:sx,y:sy,angle,tint:b.forgeTint,speed:104+tier()*7+(n%4)*8,at:state.spellAge+.30+(n%5)*.042});
    b.alive=false;
    return true;
  }
  function launchOfuda(z){
    z.returns=z.returns.filter(p=>{
      if(p.at>z.spellAge)return true;
      const b=shot(p.x,p.y,p.angle,p.speed,11,p.tint,"bloom","tailOfuda");
      b.anotherOfuda=true;
      return false;
    });
  }
  function beforeProjectiles(dt){
    const z=state;if(!z||z.ending||z.phase==="reward"||z.phase==="outro"||z.phase==="clear")return;
    z.time+=dt;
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
          b.tailLane=extra.tailLane;
          b.tailIndex=extra.tailIndex;
          b.tailMotion={curl:extra.tailCurl||0,swing:extra.tailSwing||0,freq:extra.tailFreq||0,offset:extra.tailPhase||0,age:0};
        });
      }
      return;
    }
    if(z.phase==="opening"&&z.time+1e-8>=OPEN){
      z.time=OPEN;clearRoundBullets();z.phase="survival";
      // Let the empty arena read for one beat before the second pattern opens.
      z.nextSpin=.2;playSfx("chargeHigh");return;
    }
    if(z.phase==="opening"){
      while(z.time>=z.nextLine){
        for(const [x,y,color] of sources){
          const a=aim(x,y);
          for(const offset of lines)shot(x,y,a+offset,LINE_SPEED,4.4,color);
        }
        if(z.lineShot++%6===0)playSfx("wave");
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
      clearRoundBullets();z.phase="spell";z.time=OPEN+HOLD;z.spellAge=0;z.hp=SPELL_HP;z.hitFlash=0;z.tail=makeAnotherSpellTail();
      playSfx("survivalAlarm");return;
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
  function dropSpellBomb(next){
    const x=bossX()-10,y=bossY()-10;
    clearRoundBullets();
    state.ending=false;
    state.returns=[];
    state.rewards.push({x,y,w:20,h:20,age:0,vy:30});
    playSfx("chargeHigh");next();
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
      else if(inCloak())dropSpellBomb(()=>{state.phase="outro";state.outro=2.8;});
      return;
    }
    state.rewards=state.rewards.filter(b=>{
      b.age+=dt;b.vy=Math.min(245,b.vy+340*dt);b.y=Math.min(floor.y-b.h,b.y+b.vy*dt);
      if(!aabb(b,player))return true;
      state.bombsEarned++;power.bombsLeft++;
      createReflectEffect(b.x+b.w/2,b.y+b.h/2,true);playSfx("chargeMid");return false;
    });
    if(state.phase==="outro"&&(state.outro-=dt)<=0){
      state.phase="clear";score=9;gameState="win";canvas.focus({preventScroll:true});
    }
  }
  function drawSpellBomb(b){
    const x=b.x+b.w/2,y=b.y+b.h/2;
    ctx.save();ctx.translate(x,y);
    ctx.strokeStyle="#ffda87";ctx.fillStyle="#392747";
    ctx.rotate(Math.PI/4);ctx.lineWidth=1.5;ctx.fillRect(-8,-8,16,16);ctx.strokeRect(-8,-8,16,16);
    ctx.rotate(-Math.PI/4);
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillStyle="#ffe49d";ctx.font="900 13px monospace";ctx.fillText("B",0,.5);
    const pulse=reduced.matches?0:Math.sin(b.age*7)*2;
    ctx.strokeStyle="#ffda879a";ctx.beginPath();ctx.arc(0,0,16+pulse,0,TAU);ctx.stroke();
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
    ctx.fillStyle=inLeaf()?"#2150395e":"#61334827";ctx.fillRect(0,0,WORLD.width,floor.y);
    if(inLeaf())state.leaf.draw(ctx,leafTier(),floor.y);
    if(inGold())state.gold.draw(ctx);
    if(inLate())state.late.draw(ctx);
    if(inMirror())state.mirror.draw(ctx);
    const emit=state.phase==="opening"?[...sources,center]:[];
    for(const [x,y,hue] of emit){
      ctx.strokeStyle=hue;ctx.globalAlpha=.58;ctx.beginPath();ctx.arc(x,y,7,0,TAU);ctx.stroke();
      ctx.globalAlpha=.9;ctx.fillStyle=hue;ctx.beginPath();ctx.arc(x,y,2.4,0,TAU);ctx.fill();
    }
    ctx.globalAlpha=1;
    if(inPaw())drawPawBells();
    if(inThird())state.third.draw(ctx);
    if(inBelly()){state.belly.drawFx(ctx);state.belly.drawBoss(ctx,sprite,aura);ctx.restore();return;}
    const s=.58,x=bossX(),y=bossY();
    if(aura.complete&&aura.naturalWidth){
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
    if(inSpell()||inPaw()||inLeaf()||inThird()||inGold()||inLate()){
      const target=attackTarget();
      // A readable weak point, not an invisible hurtbox around the aura or tails.
      if(target){
        ctx.lineWidth=state.hitFlash>0?2:1;ctx.strokeStyle=state.hitFlash>0?"#fff6b4":"#ffc19f70";
        ctx.strokeRect(target.x,target.y,target.w,target.h);
      }
    }
    if(inSpell())for(const p of state.returns){
      const x=Math.max(3,Math.min(WORLD.width-3,p.x)), y=Math.max(3,p.y);
      ctx.globalAlpha=.18+.48*Math.max(0,1-(p.at-state.spellAge)/.47);
      ctx.strokeStyle=p.tint;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(p.angle)*10,y+Math.sin(p.angle)*10);ctx.stroke();
    }
    ctx.globalAlpha=1;
    ctx.restore();
  }
  function spellHud(){
    if(!inSpell()&&!inPaw()&&!inLeaf()&&!inThird()&&!inGold()&&!inLate())return;
    if(inGold()||inPaw()||inThird()||inLate()){
      const max=maxPhaseHp();
      ctx.save();ctx.fillStyle="#21182dea";ctx.fillRect(189,8,262,25);
      ctx.fillStyle="#4f3457";ctx.fillRect(203,15,234,4);
      ctx.fillStyle="#ffe0af";ctx.fillRect(203,15,234*state.hp/max,4);
      ctx.font="800 9px monospace";ctx.textAlign="center";
      ctx.fillText("HP "+Number(state.hp.toFixed(2))+" / "+max,320,28);ctx.restore();return;
    }
    const paw=inPaw(),leaf=inLeaf(),third=inThird(), maxHP=paw?PAW_HP:leaf?LEAF_HP:third?THIRD_HP:SPELL_HP;
    const name=paw?PAW_NAME:leaf?LEAF_NAME:third?THIRD_NAME:SPELL;
    const intro=paw?state.pawAge<PAW_INTRO:leaf?state.leafAge<LEAF_INTRO:third?state.thirdAge<THIRD_INTRO:state.spellAge<SPELL_INTRO, x=intro?118:137, w=intro?404:366, y=intro?127:8;
    ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillStyle=leaf?"#122d24ed":intro?"#24142af5":"#1d1426eb";ctx.fillRect(x,y,w,intro?73:42);
    ctx.strokeStyle=leaf?"#a6db7a":tier()===3?"#f9a0ff":"#ea8eaf";ctx.strokeRect(x+.5,y+.5,w-1,intro?72:41);
    ctx.font=intro?"800 10px monospace":"800 12px system-ui";ctx.fillStyle=leaf?"#e2ffc3":"#ffd4dd";
    if(intro){ctx.fillText(paw?"NORMAL / 02":leaf?"SPELL CARD / 02":third?"NORMAL / 03":"SPELL CARD / 01",320,y+17);ctx.font="900 18px system-ui";ctx.fillText(name,320,y+39);ctx.font="bold 11px system-ui";ctx.fillText(shipIs("parry")?"パリィの波紋・バーストで攻撃":"ショットで攻撃",320,y+59);}
    else{
      ctx.fillText(name,320,y+11);
      const bx=x+12, bw=w-24;
      ctx.fillStyle="#382744";ctx.fillRect(bx,y+23,bw,5);
      ctx.fillStyle=leaf?"#a0e184":tier()===3?"#e790ff":"#ff93a9";ctx.fillRect(bx,y+23,bw*state.hp/maxHP,5);
      ctx.fillStyle="#e6bddd"; for(let i=third?25:10;i<maxHP;i+=third?25:10)ctx.fillRect(bx+bw*i/maxHP,y+22,1,7);
      ctx.font="800 9px monospace";ctx.fillText("HP "+Number(state.hp.toFixed(2))+" / "+maxHP,320,y+35);
    }
    ctx.restore();
  }
  function bellyHud(){
    const b=state.belly.view(),open=b.state==="exposed",intro=b.state==="intro";
    const x=intro?126:152,y=intro?129:7,w=intro?388:336,h=intro?67:50;
    ctx.save();ctx.fillStyle="#2a1830ed";ctx.fillRect(x,y,w,h);
    ctx.strokeStyle=open?"#ffebb3":"#ffc29f";ctx.strokeRect(x+.5,y+.5,w-1,h-1);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#ffe4cf";
    ctx.font="800 10px monospace";ctx.fillText("SPELL CARD / 03",320,y+10);
    ctx.font="900 14px system-ui";ctx.fillText(BELLY_NAME,320,y+26);
    ctx.font="800 11px system-ui";
    ctx.fillText(intro?"衝撃波でひっくり返し、お腹を踏む":open?"お腹を踏め！ "+b.left.toFixed(1)+"秒 ｜ HP "+b.hp+" / 3":"HP "+b.hp+" / 3 ｜ 衝撃波 "+b.hits+"回 ｜ 腹見せ "+b.odds+"％",320,y+42);
    ctx.restore();
  }
  function mirrorHud(){
    const m=state.mirror, intro=m.entering(), left=m.left();
    const x=intro?133:178, y=intro?126:8, w=640-2*x, h=intro?68:47;
    ctx.save();ctx.fillStyle="#242039f3";ctx.fillRect(x,y,w,h);
    ctx.strokeStyle="#ddc1ff";ctx.strokeRect(x+.5,y+.5,w-1,h-1);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#efe1ff";
    ctx.font=intro?"800 10px monospace":"800 11px system-ui";
    ctx.fillText(intro?"SPELL CARD / 04":MIRROR_NAME,320,y+12);
    ctx.font=intro?"900 18px system-ui":"900 13px monospace";
    ctx.fillText(intro?MIRROR_NAME:left.toFixed(1)+" s",320,y+(intro?35:28));
    if(intro){
      ctx.font="800 10px system-ui";ctx.fillText("鏡をまたいだ弾が左右反転する",320,y+54);
    }else{
      ctx.fillStyle="#bd8ddb";ctx.fillRect(x+9,y+40,(w-18)*left/40,2);
    }
    ctx.restore();
  }
  function hud(){
    if(!state||gameState==="win")return;
    state.rewards.forEach(drawSpellBomb);
    if(inBelly()){bellyHud();return;}
    if(inMirror()){mirrorHud();return;}
    if(inCloak()){
      const intro=state.cloak.entering(),x=intro?123:159,y=intro?131:8,w=640-2*x;
      ctx.save();ctx.fillStyle="#242039f3";ctx.fillRect(x,y,w,intro?61:44);
      ctx.strokeStyle="#dfc9ff";ctx.strokeRect(x+.5,y+.5,w-1,intro?60:43);
      ctx.fillStyle="#fff0e9";ctx.textAlign="center";ctx.font="800 10px monospace";
      ctx.fillText("SPELL CARD / 05",320,y+12);
      ctx.font=intro?"900 17px system-ui":"900 12px system-ui";ctx.fillText(CLOAK_NAME,320,y+(intro?35:26));
      if(intro){ctx.font="800 10px system-ui";ctx.fillText("大玉は見かけより小さい。吾輩の中心を狙え。",320,y+51);}
      else{ctx.fillStyle="#604d79";ctx.fillRect(x+10,y+33,w-20,5);ctx.fillStyle="#ffd2aa";ctx.fillRect(x+10,y+33,(w-20)*state.hp/CLOAK_HP,5);}
      ctx.restore();return;
    }
    if(state.phase==="outro")return;
    if(inSpell()||inPaw()||inLeaf()||inThird()||inGold()||inLate()){spellHud();return;}
    if(state.phase==="reward"){
      ctx.save();ctx.fillStyle="#241731ed";ctx.fillRect(202,11,236,42);
      ctx.strokeStyle="#ffdc8f";ctx.strokeRect(202.5,11.5,235,41);
      ctx.textAlign="center";ctx.fillStyle="#ffe49d";ctx.font="900 12px system-ui";ctx.fillText("スペルカード突破",320,28);
      ctx.font="bold 10px system-ui";ctx.fillText("落ちた B に触れてボムを回収",320,44);ctx.restore();return;
    }
    const open=state.phase==="opening", left=Math.max(0,(open?OPEN:OPEN+HOLD)-state.time);
    ctx.save();
    ctx.fillStyle="#17152ce8";ctx.fillRect(237,11,166,31);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 13px monospace";
    ctx.fillStyle=open?"#b6f9ff":"#ffd0eb";ctx.fillText((open?"01 / ":"02 / ")+left.toFixed(1)+"s",320,25);
    ctx.fillRect(242,39,156*left/(open?OPEN:HOLD),1);
    ctx.restore();
  }
  function cue(){
    if(gameState==="win")return ["ANOTHER / CLEAR","第五スペルを突破","着込みの見誤りを突破。","#ffc6ec","result"];
    if(gameState==="gameover")return ["ANOTHER / RETRY","もう一度挑戦","「もう一度挑戦」で開幕から。","#ff9691","result"];
    if(gameState==="pause")return ["PAUSE","一時停止","「つづける」で再開。","#ffc978","pause"];
    if(state?.phase==="reward")return ["SPELL CLEAR","ボムが落ちた！","Bマークを拾うとボム＋1。キーボードはQで発動。","#ffda87","result"];
    if(state?.phase==="opening")return ["ANOTHER / 01","通常弾幕","左右と四隅の高速弾に、中央の回転放射が重なる。","#9ff5ff","hazard"];
    if(inSpell())return ["SKILL CARD 01",SPELL,shipIs("parry")?"パリィの波紋とバーストが有効。画面端から戻る札にも注意。":tier()===3?"尾が四本。端から札が戻る前にショットを当てる。":"赤い尾と遅れてくる紫の影。画面外に抜けた尾は札になって戻る。","#ffb3de","hazard"];
    if(inBelly())return ["SKILL CARD 03",BELLY_NAME,state.belly.view().state==="exposed"?"今だけお腹を上から踏める。":"ジャンプ → "+controlLabel("dive")+" で衝撃波。"+state.belly.view().zeroHits+"回までは0％、その先は1回につき＋5％。","#ffc8a9","hazard"];
    if(inLate())return ["NORMAL 05","通常弾幕",state.late.needsGuide()?"ジャンプ → "+controlLabel("dive")+"。桃色の肉球を衝撃波で止める。":"","#ffd4ac","hazard"];
    if(inCloak())return ["SKILL CARD 05",CLOAK_NAME,"大玉の淡い縁には当たり判定なし。吾輩の中心が急所。","#ddc6ff","hazard"];
    if(state.phase==="outro")return ["SPELL CLEAR","スペルカード突破","落ちた B は拾っても拾わなくてもクリア。","#ffd49b","result"];
    if(inGold())return ["NORMAL 04","通常弾幕",shipIs("parry")?"パリィの波紋を金弾へ。壁の内側でも扇はチョン避け。":"金弾を撃つと約5秒の壁。壁の内側でも扇はチョン避け。","#ffe19b","hazard"];
    if(inMirror())return ["SKILL CARD 04",MIRROR_NAME,"鏡を越える粒だけ左右反転。残り20秒からは肉球も落ちてくる。","#bfe8ed","hazard"];
    if(inThird())return ["NORMAL 03","通常弾幕",state.hp<=25?"残像狩り：水色は今の位置、桃色は少し前の位置を狙う。":"止まった金弾が分裂。時間差で咲く緑の輪には切れ目がある。","#fac6e1","hazard"];
    if(inLeaf())return ["SKILL CARD 02",LEAF_NAME,leafTier()>=5?"風が強まった。斜めに流れる落ち葉の先を読む。":"木漏れ日の筋と、上で光った葉の落下に注意。","#c9f49c","hazard"];
    if(inPaw())return ["NORMAL 02","通常弾幕","攻撃を当てるほど肉球が増える。左右の鈴が鳴ったら黄色い輪にも注意。","#ffd196","hazard"];
    return ["ANOTHER / 02","通常弾幕","渦の流れを読みながら、大玉の隙間を縫う。","#ffb3de","hazard"];
  }
  return {reset,beforeProjectiles,complete,draw,hud,cue,inSpell,attackTarget,hitShot,damageAttack,returnTail,canBomb,bombsEarned,practiceHits,recordPracticeHit,inBelly,canImpact,bellyStomp,bellyLanding,goldRipple,wallBlocks,crossMirror};
})();
