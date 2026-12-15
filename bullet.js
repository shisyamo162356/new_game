// 弾：生成、共通の移動と当たり判定、所有権の切り替え、描画。
const BULLET_SPEED = 205;
const BULLET_MAX_DISTANCE = 300;
const BULLET_SIZE = 8;
const ENEMY_REFLECT_SPEED = 650;
const BOUNCE_LIFE = 3;
const REFLECT_COOLDOWN = 0.15;
const REFLECT_JITTER = Math.PI / 18;
const BULLET_STEP_PX = 4;
const BULLET_EDGE_MARGIN = 20;
const BULLET_STYLES = {
  normal: { color: "#ff6666", damage: 1 },
  petrify: { color: "#a78bfa", damage: 0 },
  drain: { color: "#4ade80", damage: 1 }
};

const SHOT_SPEED = 500;
const SHOT_INTERVAL = 0.25;
let bullets = [];
let shotCooldown = 0;

function firePlayerShot() {
  if(anotherFight.spaceLifting())return false;
  const move=findFinalBoss()?.move;
  if(impactBuried())return false;
  if (gameState !== "play" || (inBombPhase() && !forgeWallShotMode() && !forgeLastBombMode()) || move==="warning" || move?.startsWith("finish") || player.hp <= 0 ||
      isPetrified(player) || shotCooldown > 1e-9) return false;
  const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
  const a = controls.aim() ?? (mouse.active && Math.hypot(mouse.x - cx, mouse.y - cy) > 1
    ? Math.atan2(mouse.y - cy, mouse.x - cx)
    : (player.facing < 0 ? Math.PI : 0));
  if(shipIs("parry"))return false;
  if(shipFire(a))return true;
  const offsets=shipIs("standard")&&shipMilestone("lv10")?[-7,7]:[0];
  for(const n of offsets)bullets.push(createBullet(cx+Math.cos(a)*28-Math.sin(a)*n,cy+Math.sin(a)*28+Math.cos(a)*n,a,{speed:SHOT_SPEED}));
  shotCooldown = SHOT_INTERVAL;
  playSfx("shot");
  return true;
}

function createBullet(cx, cy, angle, options = {}) {
  const { owner = "player", ownerId = PLAYER_ID, type = "normal", speed = BULLET_SPEED } = options;
  if(owner==="enemy"&&options.stageShot!==false)queueStage2Shot(options.stageShot??(type==="normal"?"danmaku":"quiet"));
  return {
    x: cx - BULLET_SIZE / 2, y: cy - BULLET_SIZE / 2,
    w: BULLET_SIZE, h: BULLET_SIZE,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    alive: true, owner, ownerId, type, wasHostile: owner === "enemy", damage: BULLET_STYLES[type].damage,
    travelDistance: 0, lifeTimer: Infinity, isBouncing: false,
    danmaku: options.danmaku ?? null,
    returnedByShield: false,
    splitUsed: false, bouncesLeft: Infinity,
    reflectCooldown: 0, lastShield: 0, lastEnemy: 0, lastEnemyId: null
  };
}

function resetBullets() {
  bullets = [];
  shotCooldown = 0;
}

function clearRoundBullets() {
  // 反射や衝突でループ中でも、残りの弾が同じフレームで当たらない。
  for (const bullet of bullets) bullet.alive = false;
  bullets = [];
}

function moveBulletOutside(b, target, dx, dy) {
  const tx = (target.w + b.w) / 2;
  const ty = (target.h + b.h) / 2;
  const exit = Math.min(tx / Math.abs(dx), ty / Math.abs(dy)) + 1;
  b.x = target.x + target.w / 2 + dx * exit - b.w / 2;
  b.y = target.y + target.h / 2 + dy * exit - b.h / 2;
}

function reflectFromEnemy(b, enemy) {
  const angle = Math.atan2(-b.vy, -b.vx) + (Math.random() * 2 - 1) * REFLECT_JITTER;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  b.owner = "enemy";
  b.wasHostile = true;
  b.returnedByShield = false;
  b.ownerId = enemy.id;
  b.vx = dx * ENEMY_REFLECT_SPEED;
  b.vy = dy * ENEMY_REFLECT_SPEED;
  b.lifeTimer = BOUNCE_LIFE;
  b.isBouncing = true;
  b.travelDistance = 0;
  b.lastEnemy = REFLECT_COOLDOWN;
  b.lastEnemyId = enemy.id;
  b.reflectCooldown = REFLECT_COOLDOWN;
  createReflectEffect(b.x + b.w / 2, b.y + b.h / 2, false);
  playSfx("enemyReflect");
  moveBulletOutside(b, enemy, dx, dy);
}

function reflectFromShield(b, orb = shield) {
  const nx = Math.cos(orb.angle);
  const ny = Math.sin(orb.angle);
  const speed = Math.hypot(b.vx, b.vy);
  const dot = (b.vx * nx + b.vy * ny) / speed;
  // 盾表面で反射。真横や裏から当たる場合は外へ押し出す。
  let dx = dot < -0.15 ? b.vx / speed - 2 * dot * nx : nx;
  let dy = dot < -0.15 ? b.vy / speed - 2 * dot * ny : ny;
  const mirror = enemies.find(e => e.alive && e.type === "mirrorBoss");
  // 反鏡戦での技術課題は「まず盾に当てる」。跳ね返す角度はボス側へ補助。
  const reboundTarget=mirror&&b.ownerId===mirror.id?mirror:null;
  if (reboundTarget) {
    const x = reboundTarget.x + reboundTarget.w / 2 - (orb.x + orb.w / 2);
    const y = reboundTarget.y + reboundTarget.h / 2 - (orb.y + orb.h / 2);
    const d = Math.hypot(x,y) || 1;
    dx = x / d;
    dy = y / d;
    if (!Math.hypot(dx,dy)) {dx = nx; dy = ny;}
  }
  b.owner = "player";
  b.ownerId = PLAYER_ID;
  b.returnedByShield = true;
  b.vx = dx * speed;
  b.vy = dy * speed;
  if (!b.isBouncing) b.travelDistance = 0;
  b.lastShield = REFLECT_COOLDOWN;
  b.reflectCooldown = REFLECT_COOLDOWN;
  createReflectEffect(b.x + b.w / 2, b.y + b.h / 2, true);
  playSfx("reflect");
  moveBulletOutside(b, orb, dx, dy);
  if ((impactCharged() || power.splitTimer > 0) && !b.splitUsed) {
    b.splitUsed = true;
    const angle = Math.atan2(dy, dx);
    // 元の直進弾も残す。左右の子弾は短寿命＋壁バウンド3回で、一度しか分裂しない。
    for (const offset of [-SPLIT_SPREAD, SPLIT_SPREAD]) {
      const a = angle + offset;
      const child = { ...b, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        isBouncing: impactCharged()?b.isBouncing:true, lifeTimer: impactCharged()?b.lifeTimer:SPLIT_BULLET_LIFE,
        bouncesLeft: impactCharged()?b.bouncesLeft:SPLIT_BOUNCES };
      moveBulletOutside(child, orb, Math.cos(a), Math.sin(a));
      bullets.push(child);
    }
  }
}

function healBulletOwner(b, lostHp) {
  if (b.type !== "drain" || lostHp <= 0) return;
  const actor = b.owner === "player"
    ? (b.ownerId === PLAYER_ID ? player : null)
    : enemies.find((enemy) => enemy.id === b.ownerId && enemy.alive);
  if (!actor || actor.hp <= 0) return;
  const limit = actor === player ? shipMaxHp() : actor.maxHp;
  const restored = Math.min(lostHp, limit - actor.hp);
  if (restored <= 0) return;
  actor.hp += restored;
  createHealEffect(actor.x + actor.w / 2, actor.y + actor.h / 2, restored);
  if(actor===player){loseReplayBadge("noHeal");playMenuCue("siphon");}
}

// trueなら反射。以後の判定は次のフレームに回して二重判定を防ぐ。
function collideBullet(b) {
  if(activeStage===2&&forgeInterceptBullet(b))return !!b.forgeReturn&&b.alive;
  if(activeStage===2&&impactInterceptBellBullet(b))return false;
  if(b.impactLesson)return false;
  if(activeStage===ANOTHER_STAGE&&anotherFight.wallBlocks(b)){b.alive=false;return false;}
  if(shipMirrorShot(b))return false;
  if (b.owner === "enemy") {
    if (isBombActive() && !b.forgeKey && activeShields.some(orb => aabb(b, orb.sweep || orb))) {
      b.alive = false;
      return false;
    }
    if (impactBuried())return false;
    if (!b.forgeKey && !b.forgeSweep && !b.forgeRain && (!b.impactNoReflect || b.shieldErases || impactCharged()) && b.lastShield <= 0 && player.hp > 0 && !isBombActive()) {
      const orb = activeShields.find(orb => aabb(b, orb));
      if (orb) {
        if(b.impactNoReflect){
          b.alive=false;createReflectEffect(b.x+b.w/2,b.y+b.h/2,true);playSfx("reflect");return false;
        }
        reflectFromShield(b, orb);
        return true;
      }
    }
    if(b.forgeKey||player.hp<=0)return false;
    const body=b.forgeOfuda||b.danmaku?endurancePlayerHitbox():player;
    if(b.anotherNearMiss&&aabb(b,endurancePlayerHitbox(20)))return shipParryCatch(b,body)&&b.alive&&b.owner==="player";
    if(!aabb(b,body)){
      if(shipParryCatch(b,body))return b.alive&&b.owner==="player";
      observeGraze(b,body);return false;
    }
    b.nearGraze=false;
    if(shipIncoming(b))return b.alive&&b.owner==="player";
    b.alive = false;
    if (b.type === "petrify") applyPetrify(player);
    else healBulletOwner(b, damagePlayer(b.damage,true));
    return false;
  }

  if(activeStage===ANOTHER_STAGE&&anotherFight.hitShot(b))return false;
  if(activeStage===2){
    if(impactTryChainShot(b))return false;
    if(impactTryArmorReflect(b))return true;
    if(impactTryClockShot(b)||impactTryShootHazard(b))return false;
  }
  for (const enemy of enemies) {
    if (!enemy.alive || !aabb(b, enemy) ||
        (b.lastEnemy > 0 && b.lastEnemyId === enemy.id)) continue;
    if(enemy.type.startsWith("impact")&&!impactHitboxOpen(enemy)&&!(b.shipHoming&&!b.wasHostile&&impactHomingPierces(enemy)))continue;
    if (enemy.type==="finalBoss"){
      if(finalIsSurvival(enemy)||enemy.move.startsWith("finish"))continue;
      b.alive=false;
      if(finalAcceptHit(enemy,b.returnedByShield?"reflected":"bullet",b))healBulletOwner(b,1);
      break;
    }
    if (enemy.type === "enduranceBoss") {
      b.alive = false;
      break;
    }
    if (resistanceOf(enemy).blocks === "bullet" && !(b.shipHoming&&!b.wasHostile&&!isGimmickBoss(enemy))) {
      reflectFromEnemy(b, enemy);
      return true;
    }

    b.alive = false;
    if (b.type === "petrify") {
      if ((!isGimmickBoss(enemy) || canDamageEnemy(enemy, b.returnedByShield ? "reflected" : "bullet")) && applyPetrify(enemy)) createHitEffect(b.x + b.w / 2, b.y + b.h / 2);
    } else {
      const lost = damageEnemy(enemy, b.damage, b.returnedByShield ? "reflected" : "bullet",b.shipHoming&&!b.wasHostile);
      if (lost > 0) {
        const hitX = (Math.max(b.x, enemy.x) + Math.min(b.x + b.w, enemy.x + enemy.w)) / 2;
        const hitY = (Math.max(b.y, enemy.y) + Math.min(b.y + b.h, enemy.y + enemy.h)) / 2;
        createHitEffect(hitX, hitY);
        healBulletOwner(b, lost);
      }
    }
    break;
  }
  return false;
}

function bounceAtWalls(b) {
  const maxX = WORLD.width - b.w;
  const maxY = floor.y - b.h;
  const horizontal = b.x < 0 && b.vx < 0 || b.x > maxX && b.vx > 0;
  const vertical = b.y < 0 && b.vy < 0 || b.y > maxY && b.vy > 0;
  if ((horizontal || vertical) && Number.isFinite(b.bouncesLeft)) {
    if (b.bouncesLeft <= 0) { b.alive = false; return; }
    b.bouncesLeft--;
  }
  if (b.x < 0 && b.vx < 0) { b.x = -b.x; b.vx *= -1; }
  else if (b.x > maxX && b.vx > 0) { b.x = 2 * maxX - b.x; b.vx *= -1; }
  if (b.y < 0 && b.vy < 0) { b.y = -b.y; b.vy *= -1; }
  else if (b.y > maxY && b.vy > 0) { b.y = 2 * maxY - b.y; b.vy *= -1; }
  b.x = Math.max(0, Math.min(maxX, b.x));
  b.y = Math.max(0, Math.min(maxY, b.y));
}

function updateBullets(dt,realDt=dt) {
  shotCooldown = shipIs("shooter")?Math.max(-.033,shotCooldown-realDt):Math.max(0,shotCooldown-realDt);
  for (const b of [...bullets]) {
    if (!b.alive||!shipBulletStep(b,dt)) continue;
    if(b.forgeReturn){updateForgeReturn(b,dt);if(!b.alive)continue;}
    if(b.tailMotion&&b.owner==="enemy"){
      const m=b.tailMotion;m.age+=dt;
      if(m.age>=(b.anotherFinalMirror?6:4.3)){b.alive=false;continue;}
      // The tails unfurl then detach into flight, rather than orbiting indefinitely.
      const release=Math.max(0,Math.min(1,(1.95-m.age)/.62));
      const a=(m.curl+m.swing*Math.sin(m.age*m.freq+m.offset))*release*dt,c=Math.cos(a),s=Math.sin(a),vx=b.vx;
      b.vx=vx*c-b.vy*s;b.vy=vx*s+b.vy*c;
    }
    if(b.anotherLeaf&&b.owner==="enemy"){
      const m=b.anotherLeaf;m.age+=dt;
      const drift=m.wind*(.48+.52*Math.min(1,m.age*1.6));
      b.vx=drift+Math.sin(m.age*m.freq+m.phase)*m.swing;
    }
    const speed = Math.hypot(b.vx, b.vy);
    const edge=b.pageGlyph?ANOTHER_PAGE_EDGE:b.forgeWideEntry?187:b.forgeDot?96:BULLET_EDGE_MARGIN;
    if(speed===0){
      if(b.pageBookmark||b.anotherAttack==="latePawGrain"||b.anotherAttack==="latePawMark")collideBullet(b);
      continue;
    }
    if (b.isBouncing) {
      b.x = Math.max(0, Math.min(WORLD.width - b.w, b.x));
      b.y = Math.max(0, Math.min(floor.y - b.h, b.y));
    }
    const steps = Math.max(1, Math.ceil(speed * dt / BULLET_STEP_PX));
    const step = dt / steps;
    for (let i = 0; i < steps && b.alive; i++) {
      b.lastShield = Math.max(0, b.lastShield - step);
      b.lastEnemy = Math.max(0, b.lastEnemy - step);
      b.reflectCooldown = Math.max(b.lastShield, b.lastEnemy);

      let elapsed = step;
      const limited = !b.isBouncing && b.owner === "player" && !b.forgeReturn;
      if (limited) elapsed = Math.min(elapsed, Math.max(0, (BULLET_MAX_DISTANCE - b.travelDistance) / speed));
      if (b.isBouncing) elapsed = Math.min(elapsed, b.lifeTimer);

      // 静止位置から始まる重なりも拾い、盾 → プレイヤー → 敵の順で処理。
      if (collideBullet(b) || !b.alive) break;
      const fromX=b.x,fromY=b.y;
      b.x += b.vx * elapsed;
      b.y += b.vy * elapsed;
      if(b.anotherFinalMirror||(b.anotherMirror&&!b.mirrorFlipped))anotherFight.crossMirror(b,fromX,fromY);
      if(b.anotherNearMiss&&b.owner==="enemy"){
        // Skim a live 20x20 square around the player, not a saved aim coordinate.
        const x=player.x+player.w/2,y=player.y+player.h/2;
        const dx=b.x+b.w/2-x,dy=b.y+b.h/2-y,pad=10+Math.max(b.w,b.h)/2;
        if(Math.abs(dx)<pad&&Math.abs(dy)<pad){
          const axisX=Math.abs(dx)>=Math.abs(dy),out=(axisX?dx:dy)<0?-1:1;
          if(axisX){
            b.x=x+out*pad-b.w/2;
            b.vy=Math.sign(b.vy||dy||1)*speed*.985;b.vx=out*speed*.173;
          }else{
            b.y=y+out*pad-b.h/2;
            b.vx=Math.sign(b.vx||dx||1)*speed*.985;b.vy=out*speed*.173;
          }
        }
      }
      b.travelDistance += speed * elapsed;

      if (b.isBouncing) {
        bounceAtWalls(b);
        b.lifeTimer -= elapsed;
        if (b.lifeTimer <= 1e-9) b.alive = false;
      } else if (b.tailMotion&&anotherFight.returnTail(b)) {
        break;
      } else if (b.x + b.w < -edge || b.x > WORLD.width + edge ||
                 b.y + b.h < -(b.pageGlyph?ANOTHER_PAGE_EDGE:b.forgeWideEntry?38:BULLET_EDGE_MARGIN) || b.y > WORLD.height + (b.pageGlyph?ANOTHER_PAGE_EDGE:BULLET_EDGE_MARGIN)) {
        b.alive = false;
      }
      if (b.alive && collideBullet(b)) break;
      if (limited && b.travelDistance >= BULLET_MAX_DISTANCE - 1e-9) b.alive = false;
    }
  }
  bullets = bullets.filter((b) => b.alive);
}

function drawForgeGrains(){
  for(let i=0;i<3;i++){
    ctx.fillStyle=FORGE_LINE_COLORS[i];
    for(const r of [2.6,1.05]){
      if(r<2)ctx.fillStyle="#efffff";
      ctx.beginPath();
      for(const b of bullets){
        if(!b.alive||b.forgeBeam!==i)continue;
        const x=b.x+b.w/2,y=b.y+b.h/2;
        ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2);
      }
      ctx.fill();
    }
  }
}
function drawBullets() {
  ctx.save();
  if(activeStage===2&&bullets.some(b=>b.forgeBeam!==undefined))drawForgeGrains();
  // Layered only in this pattern; the combat array stays in its original order.
  const order=bullets.some(b=>b.anotherPawLayer)?
    [...bullets.filter(b=>b.anotherPawLayer===23),
     ...bullets.filter(b=>b.anotherPawLayer===24),
     ...bullets.filter(b=>!b.anotherPawLayer)]:bullets;
  for (const b of order) {
    if (!b.alive || b.forgeBeam!==undefined) continue;
    const x = b.x + b.w / 2, y = b.y + b.h / 2;
    const color = b.type === "normal" && !b.wasHostile
      ? "#ffd166" : BULLET_STYLES[b.type].color;
    if (b.isBouncing) {
      ctx.strokeStyle = "#f472b6";
      ctx.lineWidth = 3;
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#f472b6";
      ctx.beginPath();
      ctx.moveTo(x - b.vx * 0.026, y - b.vy * 0.026);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.fillStyle = color;
    if(b.anotherLeaf){
      const m=b.anotherLeaf;
      drawAnotherLeaf(ctx,x,y,b.w*.81,Math.atan2(b.vy,b.vx)+.58*Math.sin(m.age*m.freq+m.phase),b.forgeTint,true);
    }else if(b.forgeOfuda||b.anotherOfuda){
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(b.vy,b.vx)-Math.PI/2);
      ctx.fillStyle=b.forgeTint;ctx.fillRect(-4,-7,8,14);
      ctx.strokeStyle="#fff2df";ctx.lineWidth=1;ctx.strokeRect(-3.5,-6.5,7,13);
      ctx.fillStyle="#55294e";ctx.fillRect(-1,-3,2,7);ctx.fillRect(-2,3,4,1);
      ctx.restore();
    }else if(b.forgeReturn){
      ctx.strokeStyle="#63fff6ae";ctx.lineWidth=2.5;
      ctx.beginPath();ctx.moveTo(x-b.vx*.023,y-b.vy*.023);ctx.lineTo(x,y);ctx.stroke();
      ctx.fillStyle="#d8fffa";ctx.beginPath();ctx.arc(x,y,2.8,0,2*Math.PI);ctx.fill();
    }else if(b.forgeKey){
      ctx.save();ctx.translate(x,y);
      ctx.shadowColor="#ffc76b";ctx.shadowBlur=17;
      ctx.fillStyle="#ffe291";ctx.strokeStyle="#fff5d0";ctx.lineWidth=2.2;
      ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(13,0);ctx.lineTo(0,13);ctx.lineTo(-13,0);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.shadowBlur=0;ctx.strokeStyle="#d48b35";ctx.beginPath();ctx.arc(0,0,17,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle="#643e26";ctx.textAlign="center";ctx.font="bold 16px system-ui";ctx.fillText(b.forgeKeyMark||"撃",0,5.5);ctx.restore();
    }else if(b.shipHoming&&!b.wasHostile){
      ctx.fillStyle="#bba7ff9e";ctx.beginPath();ctx.arc(x,y,4.4,0,2*Math.PI);ctx.fill();
      ctx.strokeStyle="#eadeff99";ctx.lineWidth=1;ctx.stroke();
    }else if(b.shipSeed){
      ctx.strokeStyle="#a1f3be";ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(x,y,6+(1-b.seedTime/SHIP_BEGINNER_POP)*5,0,2*Math.PI);ctx.stroke();
      ctx.fillStyle="#d4ffb8";ctx.fillRect(x-2,y-2,4,4);
    }else if(b.shipBloom&&!b.wasHostile){
      ctx.fillStyle="#a4eeb9";ctx.beginPath();ctx.arc(x,y,3.4,0,2*Math.PI);ctx.fill();
    }else if(b.anotherCoat){
      const r=b.anotherCoat;
      ctx.globalAlpha=.20;ctx.fillStyle=b.forgeTint;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
      ctx.globalAlpha=.73;ctx.strokeStyle=b.forgeTint;ctx.lineWidth=1.1;ctx.stroke();
      ctx.globalAlpha=1;ctx.fillStyle=b.forgeTint;ctx.beginPath();ctx.arc(x,y,b.w/2,0,2*Math.PI);ctx.fill();
      ctx.fillStyle="#fff5e9";ctx.beginPath();ctx.arc(x,y,b.w*.17,0,2*Math.PI);ctx.fill();
    }else if(b.anotherPawInk){
      ctx.fillStyle=b.forgeTint;
      const s=b.w/9;
      for(const [dx,dy,r] of [[0,1.35,3.15],[-3.5,-1.05,1.25],[-1.35,-3.3,1.25],[1.35,-3.3,1.25],[3.5,-1.05,1.25]]){
        ctx.beginPath();ctx.arc(x+dx*s,y+dy*s,r*s,0,2*Math.PI);ctx.fill();
      }
    }else if(b.pageGlyph&&b.owner==="enemy"){
      ctx.fillStyle=b.forgeTint;
      ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="700 "+b.pageFont+"px system-ui";
      ctx.strokeStyle="#151229";ctx.lineWidth=1.8;ctx.lineJoin="round";ctx.strokeText(b.pageGlyph,x,y+.2);
      ctx.fillText(b.pageGlyph,x,y+.2);
    }else if(b.forgeDot){
      ctx.fillStyle=b.forgeTint||(b.danmaku==="aim"?"#ff8db6":"#81edff");
      ctx.beginPath();ctx.arc(x,y,b.w*.58,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#fff6f9";ctx.beginPath();ctx.arc(x,y,b.w*.23,0,Math.PI*2);ctx.fill();
    }else if(b.impactStyle){
      ctx.fillStyle=b.owner==="player"?"#9ff8ff":b.impactStyle==="bell"?"#d3a5ff":"#ffe09b";
      ctx.beginPath();ctx.arc(x,y,b.w/2,0,Math.PI*2);ctx.fill();
      if(b.impactStyle==="bell"){ctx.strokeStyle="#331346";ctx.lineWidth=1;ctx.stroke();}
    }else if (b.danmaku) {
      drawDanmakuBullet(b, x, y);
    } else if (b.type === "petrify") {
      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x + 4, y);
      ctx.lineTo(x, y + 6);
      ctx.lineTo(x - 4, y);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(b.x, b.y, b.w, b.h);
      if (b.type === "drain") {
        ctx.fillStyle = "#153923";
        ctx.fillRect(x - 3, y - 1, 6, 2);
        ctx.fillRect(x - 1, y - 3, 2, 6);
      }
    }
    ctx.shadowBlur = 0;
  }
  ctx.fillStyle = "#e8eeff";
  ctx.font = "12px monospace";
  ctx.textAlign = "left";
  ctx.restore();
}
