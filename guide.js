const actionLabel = document.getElementById("primaryAction");
const bindingLabel = document.getElementById("primaryBinding");
const shieldStatus=document.getElementById("shieldStatus");
const chargesLabel = document.getElementById("bombCharges");
const aimCard = document.getElementById("guideAim");
const gapCard = document.getElementById("guideGap");
const stopCard = document.getElementById("guideStop");
const moveCard = document.getElementById("guideMove");
let guideStamp = "";
function renderResourcePips(box, title, left, max, training=false) {
  const label=training?title:title+" "+left+"/"+max;
  if(box.dataset.label===label)return;
  box.dataset.label=label;
  box.querySelector(".pip-label").textContent=label;
  box.querySelector(".resource-pips").replaceChildren(...Array.from({length:training?0:max},(_,i)=>{
    const pip=document.createElement("span");
    pip.textContent=i<left?"★":"☆";
    pip.classList.toggle("ready",i<left);
    pip.classList.toggle("pip-break",(i+1)%5===0&&i+1<max);
    return pip;
  }));
}
function updateArenaGuide() {
  const boss = enduranceBoss();
  const final = findFinalBoss();
  const laser = final ? finalWave(final) : null;
  const warning=final?.move==="warning";
  const rings=finalHasDanmaku(final)||!!forgeBoss();
  const finishing = final?.move==="finishCharge" || final?.move==="finishBurst";
  const bombMode = inBombPhase();
  const wallShoot = forgeWallShotMode() || forgeLastBombMode();
  const another=activeStage===ANOTHER_STAGE, anotherBombs=another?anotherFight.bombsEarned():0;
  const stolen=(final?.stolenTime??0)>0;
  const bombActive=isBombActive(), charge=impactCharged(), buried=impactBuried();
  const stamp = [bombMode,wallShoot,another,anotherBombs,power.bombsLeft,bombActive,boss?.bodyAimed,laser?.moveToLive,finishing,shieldEnabled,stolen,warning,rings,charge,buried,controls.inputDevice(),controls.version(),controls.focused(),selectedShip,shipState.pips,anotherFight.inSpell()].join("|");
  if (stamp === guideStamp) return;
  guideStamp = stamp;
  const pad=controls.inputDevice()==="gamepad";
  const shoot=pad?controlLabel("primary"):"左クリック / "+controlLabel("primary");
  const bomb=another&&!pad?"Q":controlLabel("bomb");
  actionLabel.textContent = warning ? "⚠ 耐久に備える" : finishing ? "✷ "+shoot+" 連打" : wallShoot ? "◎ ショット / ✷ ボム" : bombMode ? "✷ ボム" : "◎ ショット";
  shieldStatus.textContent=bombActive ? "盾ボム 発動中" : stolen ? "盾 奪取中" : buried ? "盾 停止中（潜行）" : charge ? "チャージ盾 発動中" : controlLabel("guard")+"：盾 "+(shieldEnabled?"ON":"OFF");
  shieldStatus.parentElement.dataset.guard=bombActive?"bomb":stolen?"stolen":buried?"buried":charge?"charged":shieldEnabled?"on":"off";
  bindingLabel.textContent = warning ? "攻撃は予告後" : finishing ? shoot : wallShoot ? shoot+"：撃つ / "+bomb+"：ボム" : bombMode ? shoot+" / "+bomb : shoot;
  if(shipIs("shooter"))shieldStatus.textContent="SHOOTER ｜ 盾なし";
  if(shipIs("beginner")&&!bombActive&&!stolen&&!buried&&!charge&&shieldEnabled)shieldStatus.textContent=controlLabel("guard")+"：盾 ON（3枚）";
  if(shipIs("parry")&&!finishing){actionLabel.textContent=shipState.pips===3?"✦ バースト準備完了":"◇ パリィ "+shipState.pips+" / 3";bindingLabel.textContent=shoot+(bombMode?" ｜ ボム "+bomb:"");}
  if(another)bindingLabel.textContent+=" ｜ ボム "+bomb;
  if(controls.focused())bindingLabel.textContent+=" ｜ 低速";
  actionLabel.classList.toggle("bomb-mode", bombMode);
  chargesLabel.hidden = !another && !bombMode && !bombActive;
  chargesLabel.classList.toggle("is-empty",power.bombsLeft===0);
  renderResourcePips(chargesLabel,"ボム",power.bombsLeft,another?Math.max(1,anotherStartBombs()+anotherBombs):bombStock());
  aimCard.classList.toggle("active-guide", !!boss || rings);
  gapCard.classList.toggle("active-guide", !!boss || rings);
  stopCard.classList.toggle("active-guide", !!laser && !laser.moveToLive);
  moveCard.classList.toggle("active-guide", !!laser && laser.moveToLive);
}
