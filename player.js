// プレイヤー：移動・ジャンプ・状態・描画

const GRAVITY = 2000;
const JUMP_SPEED = 750;
const SHORT_JUMP_SPEED = 310;
const MIN_JUMP_RISE = .055;
const LAST_SPELL_PILOT_SCALE = .78;
const MOVE_SPEED = 300;
const MAX_JUMPS = 2;
const FALL_GRAVITY_RATE = 2;
const FAST_FALL_SPEED = 540;

const MAX_HP = 5;
const PLAYER_ID = "player";
const HIT_TIME = 1;

const player = {
  x: 80,
  y: 20,
  w: 32,
  h: 32,
  vx: 0,
  vy: 0,
  isGrounded: false,
  jumpsLeft: MAX_JUMPS,
  state: "idle",
  frameIndex: 0,
  frameTimer: 0,
  facing: 1,
  hp: MAX_HP,
  hitTimer: 0
};

// プレイヤーの初期化
function resetPlayer() {
  player.x = 80;
  player.y = 20;
  player.vx = 0;
  player.vy = 0;
  player.isGrounded = false;
  player.jumpsLeft = MAX_JUMPS;
  player.state = "idle";
  player.impactDive=false;
  player.impactDiveHeight=0;
  player.frameIndex = 0;
  player.frameTimer = 0;
  player.jumpRise=null;
  player.facing = 1;
  player.hp = shipMaxHp();
  resetPetrify(player);
  player.hitTimer = 0;
}

// 状態ごとの色
const STATE_COLORS = {
  idle: "#7ef5e1",
  run: "#6dd3ff",
  jump: "#ffd166",
  fall: "#ff9999"
};

const ANIMS = {
  idle: { count: 2 },
  run: { count: 4 },
  jump: { count: 2 },
  fall: { count: 2 }
};

const FRAME_TIME = 0.12;
function jumpPlayer(){
  if(anotherFight.inSpace())return;
  if(gameState!=="play"||player.jumpsLeft<=0||isPetrified(player))return;
  if(impactBuried()){impactExitBurrow();return;}
  player.impactDive=false;player.vy=-JUMP_SPEED;player.jumpsLeft--;player.isGrounded=false;
  player.jumpRise={age:0,released:false};
}
function releaseJumpPlayer(){if(player.jumpRise)player.jumpRise.released=true;}
// 床との当たり判定
function collideWithFloor(prevBottom) {
  const bottom = player.y + player.h;

  if (
    player.vy >= 0 &&
    prevBottom <= floor.y &&
    bottom >= floor.y &&
    player.x + player.w > floor.x &&
    player.x < floor.x + floor.w
  ) {
    player.y = floor.y - player.h;
    player.vy = 0;
    player.isGrounded = true;
    player.jumpsLeft = MAX_JUMPS;
  } else {
    player.isGrounded = false;
  }
}

// 状態を決める
function decideState() {
  if (!player.isGrounded) {
    if (player.vy < 0) {
      return "jump";
    }

    return "fall";
  }

  if (player.vx !== 0) {
    return "run";
  }

  return "idle";
}

function updateSpacePlayer(dt){
  const frozen=isPetrified(player),reverse=controlsAreReversed()?-1:1;
  const x=frozen?0:controls.moving()*reverse,y=frozen?0:controls.flyingY()*reverse;
  const max=246*(controls.focused()?FOCUS_MOVE_RATE:1),scale=max/Math.max(1,Math.hypot(x,y));
  const decay=Math.exp(-(frozen?32:controls.focused()?22:x||y?15:10)*dt);
  const move=(position,velocity,target,limit)=>{
    const rate=-(Math.log(decay)/dt)||10;
    const next=Math.max(0,Math.min(limit,position+target*dt+(velocity-target)*(1-decay)/rate));
    return [next,next===0||next===limit?0:target+(velocity-target)*decay];
  };
  if(dt>0){
    [player.x,player.vx]=move(player.x,player.vx,x*scale,WORLD.width-player.w);
    [player.y,player.vy]=move(player.y,player.vy,y*scale,WORLD.height-player.h);
  }
  if(x)player.facing=Math.sign(x);
  player.state="fall";player.isGrounded=false;player.impactDive=false;
  player.hitTimer=Math.max(0,player.hitTimer-dt);tickPetrify(player,dt);
}

// プレイヤーを動かす
function updatePlayer(dt) {
  if(anotherFight.inSpace()){
    if(anotherFight.spaceLifting()){
      player.hitTimer=Math.max(0,player.hitTimer-dt);tickPetrify(player,dt);
      return;
    }
    updateSpacePlayer(dt);
    return;
  }
  player.vx=isPetrified(player)?0:controls.moving()*MOVE_SPEED*(controls.focused()?FOCUS_MOVE_RATE:1);
  if (controlsAreReversed() || impactReversed()) player.vx *= -1;
  player.x += player.vx * dt;

  player.x = Math.max(
    0,
    Math.min(player.x, WORLD.width - player.w)
  );

  if (player.vx > 0) {
    player.facing = 1;
  }

  if (player.vx < 0) {
    player.facing = -1;
  }

  if(activeStage===2)impactBoundPlayer();
  if(impactBuried()){
    player.y=floor.y-player.h;
    player.vy=0;
    impactPerks.under=Math.max(0,impactPerks.under-dt);
    player.hitTimer=Math.max(0,player.hitTimer-dt);tickPetrify(player,dt);
    if(!impactPerks.under)impactExitBurrow();
    return;
  }
  const prevBottom = player.y + player.h;
  const wasGrounded=player.isGrounded;
  const bellyDive=activeStage===ANOTHER_STAGE&&anotherFight.canImpact();

  if (!player.isGrounded && !isPetrified(player) && controls.down("dive")) {
    player.vy = Math.max(player.vy, FAST_FALL_SPEED);
    if((activeStage===2||bellyDive)&&!player.impactDive){
      player.impactDive=true;
      player.impactDiveHeight=Math.max(0,floor.y-prevBottom);
    }
  }

  const rise=player.jumpRise;
  if(rise){
    rise.age+=dt;
    if(player.vy>=0||isPetrified(player))player.jumpRise=null;
    else if(rise.released&&rise.age>=MIN_JUMP_RISE){
      player.vy=Math.max(player.vy,-SHORT_JUMP_SPEED);player.jumpRise=null;
    }
  }
  const g = player.vy > 0
    ? GRAVITY * FALL_GRAVITY_RATE
    : GRAVITY;

  player.vy += g * dt;
  player.y += player.vy * dt;

  collideWithFloor(prevBottom);
  if(bellyDive){
    if(!wasGrounded&&player.isGrounded&&player.impactDive&&!isPetrified(player))
      anotherFight.bellyLanding(player.x+player.w/2,player.impactDiveHeight);
    if(player.isGrounded||isPetrified(player))player.impactDive=false;
  }
  if(activeStage===2){
    if(!wasGrounded && player.isGrounded){
      if(impactPerks.emerge){
        impactPerks.emerge=false;
        onImpactLanding(player.x+player.w/2,0);
      }else if(player.impactDive&&!isPetrified(player)){
        onImpactLanding(player.x+player.w/2,player.impactDiveHeight);
        if(player.impactDiveHeight>=IMPACT_HEAVY_HEIGHT&&controls.down("dive"))impactEnterBurrow();
      }
    }
    if(player.isGrounded || isPetrified(player))player.impactDive=false;
  }

  const newState = decideState();

  if (newState !== player.state) {
    player.state = newState;
    player.frameIndex = 0;
    player.frameTimer = 0;
  }

  player.frameTimer += dt;

  if (player.frameTimer >= FRAME_TIME) {
    player.frameIndex =
      (player.frameIndex + 1) % ANIMS[player.state].count;

    player.frameTimer = 0;
  }

  if (player.hitTimer > 0) {
    player.hitTimer -= dt;
  }

  tickPetrify(player, dt);

}

// 被弾判定・無敵時間を接触、ファイアバー、弾で共用する。
function damagePlayer(damage,checkedShip=false) {
  if (player.hp <= 0 || player.hitTimer > 0 || isBombActive() || impactBuried() || damage <= 0) return 0;
  if(!checkedShip&&shipIs("parry")&&shipIncoming())return 0;
  if(shipParryInvulnerable())return 0;
  if(impactAbsorbHit()){player.hitTimer=HIT_TIME;return 0;}
  if(!checkedShip&&!shipIs("parry")&&shipIncoming())return 0;
  // Practice still takes the real collision path, including the usual hit timer.
  const hpFloor = anotherFight.recordPracticeHit() ? .25 : 0;
  const lost = Math.min(Math.max(0,player.hp-hpFloor), damage);
  player.hp -= lost;
  if(lost>0){loseReplayBadge("noDamage");playSfx("playerHit");}
  player.hitTimer = HIT_TIME;
  return lost;
}

// プレイヤーを描く
function drawPlayer() {
  if(impactBuried()){
    ctx.save();ctx.fillStyle="#83f3b8";ctx.fillRect(player.x-3,floor.y+2,player.w+6,3);
    ctx.strokeStyle="#b8ffe0";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(player.x+player.w/2,floor.y+9,10,4,0,0,Math.PI*2);ctx.stroke();ctx.restore();
    return;
  }
  ctx.save();

  if (player.hitTimer > 0) {
    ctx.globalAlpha = 0.4;
  }

  ctx.fillStyle = isPetrified(player) ? STONE_COLOR : STATE_COLORS[player.state];

  let offsetY = 0;

  if (player.state === "idle") {
    offsetY = player.frameIndex * 2;
  }

  if (player.state === "run") {
    offsetY = player.frameIndex % 2 === 0 ? 0 : -3;
  }

  if(activeStage===2 && (player.impactDive||impact.landing>0)){
    const land=player.impactDive?0:impact.landing/.29;
    const sx=player.impactDive ? .76 : 1+land*.42, sy=player.impactDive ? 1.29 : 1-land*.38;
    const bx=player.x+player.w/2,by=player.y+player.h;
    ctx.translate(bx,by);ctx.scale(sx,sy);ctx.translate(-bx,-by);
  }
  if(activeStage===2&&player.impactDive&&player.impactDiveHeight>=IMPACT_HEAVY_HEIGHT){
    ctx.save();ctx.shadowColor="#ffe087";ctx.shadowBlur=14;ctx.fillStyle="#fff3ba";
    ctx.fillRect(player.x-3,player.y-3,player.w+6,player.h+6);ctx.restore();
  }
  if(anotherFight.inLast()){
    const x=player.x+player.w/2,y=player.y+player.h/2;
    ctx.translate(x,y);ctx.scale(LAST_SPELL_PILOT_SCALE,LAST_SPELL_PILOT_SCALE);ctx.translate(-x,-y);
  }
  const cosmetics=campaignUI.cosmetics();
  drawSr2Accessories(ctx,player.x,player.y+offsetY,player.w,player.h,player.facing,cosmetics,true);
  ctx.fillRect(player.x,player.y+offsetY,player.w,player.h);

  ctx.fillStyle = "#0b1020";

  const eyeX = player.facing === 1
    ? player.x + player.w - 9
    : player.x + 5;

  ctx.fillRect(
    eyeX,
    player.y + offsetY + 8,
    5,
    5
  );
  drawSr2Accessories(ctx,player.x,player.y+offsetY,player.w,player.h,player.facing,cosmetics);

  ctx.restore();

  drawPetrifyLabel(player, player.y >= 16 ? player.y - 7 : player.y + player.h + 15);

}
