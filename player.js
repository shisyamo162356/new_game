// プレイヤー：移動・ジャンプ・状態・描画

const GRAVITY = 2000;
const JUMP_SPEED = 750;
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
  player.facing = 1;
  player.hp = MAX_HP;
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
const keys = {};

// キー入力
document.addEventListener("keydown", (e) => {
  if (gameState !== "play" || e.target?.closest?.("button,input,select,textarea,a,summary")) return;
  if (["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "KeyW", "KeyA", "KeyS", "KeyD", "Space"].includes(e.code)) {
    e.preventDefault();
  }

  if (
    gameState === "play" &&
    ["Space", "KeyW", "ArrowUp"].includes(e.code) &&
    !keys.Space && !keys.KeyW && !keys.ArrowUp &&
    player.jumpsLeft > 0 &&
    !isPetrified(player)
  ) {
    if(impactBuried()){
      impactExitBurrow();
      keys[e.code]=true;
      return;
    }
    player.impactDive=false;
    player.vy = -JUMP_SPEED;
    player.jumpsLeft--;
    player.isGrounded = false;
  }

  keys[e.code] = true;
});

document.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

window.addEventListener("blur", () => {
  for (const key in keys) {
    keys[key] = false;
  }
});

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

// プレイヤーを動かす
function updatePlayer(dt) {
  player.vx = 0;

  if (!isPetrified(player) && (keys.ArrowRight || keys.KeyD)) {
    player.vx += MOVE_SPEED;
  }

  if (!isPetrified(player) && (keys.ArrowLeft || keys.KeyA)) {
    player.vx -= MOVE_SPEED;
  }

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

  if (!player.isGrounded && !isPetrified(player) && (keys.KeyS || keys.ArrowDown)) {
    player.vy = Math.max(player.vy, FAST_FALL_SPEED);
    if(activeStage===2&&!player.impactDive){
      player.impactDive=true;
      player.impactDiveHeight=Math.max(0,floor.y-prevBottom);
    }
  }

  const g = player.vy > 0
    ? GRAVITY * FALL_GRAVITY_RATE
    : GRAVITY;

  player.vy += g * dt;
  player.y += player.vy * dt;

  collideWithFloor(prevBottom);
  if(activeStage===2){
    if(!wasGrounded && player.isGrounded){
      if(impactPerks.emerge){
        impactPerks.emerge=false;
        onImpactLanding(player.x+player.w/2,0);
      }else if(player.impactDive&&!isPetrified(player)){
        onImpactLanding(player.x+player.w/2,player.impactDiveHeight);
        if(player.impactDiveHeight>=IMPACT_HEAVY_HEIGHT&&(keys.KeyS||keys.ArrowDown))impactEnterBurrow();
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
function damagePlayer(damage) {
  if (player.hp <= 0 || player.hitTimer > 0 || isBombActive() || impactBuried() || damage <= 0) return 0;
  if(impactAbsorbHit()){player.hitTimer=HIT_TIME;return 0;}
  const lost = Math.min(player.hp, damage);
  player.hp -= lost;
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
