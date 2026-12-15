/* Dedicated run settings; numbered stages keep their existing settings. */
const ANOTHER_MODES=Object.freeze({
  relaxed:{title:"未熟者の娯楽",stock:1,hp:1,guard:.50,hitstop:true},
  brave:{title:"度胸だけは一人前",stock:2,hp:2,guard:0,hitstop:false},
  contrary:{title:"異次元の逆張り",stock:1,hp:1,guard:0,hitstop:false}
});
let anotherMode="contrary";
const anotherRules=()=>activeStage===ANOTHER_STAGE?ANOTHER_MODES[anotherMode]:null;
function setAnotherMode(id){if(Object.hasOwn(ANOTHER_MODES,id))anotherMode=id;}
function anotherStartBombs(){return anotherRules()?.stock===2?2*bombStock():0;}
const ANOTHER_HITSTOP_SECONDS=.48, ANOTHER_HITSTOP_RATE=.14;
const GRAZE_GOAL=100,GRAZE_MARGIN=12;
const grazeState={};
function resetGraze(){Object.assign(grazeState,{total:0,earned:0,drops:[],pulse:0,lastX:0,lastY:0});}
function observeGraze(b,box){
  if(!b.alive||b.owner!=="enemy"||b.grazed||!(b.damage>0))return;
  if(player.hitTimer>0||isBombActive()||shipParryInvulnerable()||player.hp<=0){
    b.nearGraze=false;return;
  }
  const dx=Math.max(0,box.x-b.x-b.w,b.x-box.x-box.w);
  const dy=Math.max(0,box.y-b.y-b.h,b.y-box.y-box.h);
  if(dx*dx+dy*dy<=GRAZE_MARGIN*GRAZE_MARGIN){b.nearGraze=true;return;}
  if(!b.nearGraze)return;
  b.grazed=true;b.nearGraze=false;
  grazeState.total++;
  grazeState.pulse=.22;grazeState.lastX=box.x+box.w/2;grazeState.lastY=box.y+box.h/2;
  playSfx("graze");
  if(grazeState.total%GRAZE_GOAL!==0)return;
  const x=Math.max(16,Math.min(WORLD.width-16,grazeState.lastX+(grazeState.lastX<WORLD.width/2?30:-30)));
  grazeState.drops.push({x,y:Math.max(14,grazeState.lastY-35),vy:-92,age:0});
  playSfx("chargeHigh");
}
function updateGraze(dt){
  grazeState.pulse=Math.max(0,grazeState.pulse-dt);
  grazeState.drops=grazeState.drops.filter(d=>{
    d.age+=dt;d.vy=Math.min(190,d.vy+370*dt);
    d.y=Math.max(10,Math.min(floor.y-10,d.y+d.vy*dt));
    if(d.age<.38||!aabb(player,{x:d.x-10,y:d.y-10,w:20,h:20}))return true;
    healsLeft++;grazeState.earned++;playMenuCue("siphon");return false;
  });
}
function drawGraze(){
  ctx.save();
  if(grazeState.pulse>0){
    const p=grazeState.pulse/.22;ctx.globalAlpha=p*.75;ctx.strokeStyle="#a6ffef";ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(grazeState.lastX,grazeState.lastY,7+(1-p)*10,0,Math.PI*2);ctx.stroke();
  }
  ctx.globalAlpha=1;
  for(const d of grazeState.drops){
    ctx.save();ctx.translate(d.x,d.y);ctx.rotate(Math.PI/4);
    ctx.fillStyle="#143b39";ctx.strokeStyle="#98ffd0";ctx.lineWidth=1.5;
    ctx.fillRect(-7,-7,14,14);ctx.strokeRect(-7,-7,14,14);ctx.rotate(-Math.PI/4);
    ctx.fillStyle="#d7ffdd";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="900 13px monospace";ctx.fillText("+",0,.6);
    ctx.restore();
  }
  ctx.restore();
}
function syncGraze(){
  const n=grazeState.total||0;
  const mode=anotherRules()?.title??"";
  const label="GRAZE "+(n%GRAZE_GOAL)+" / "+GRAZE_GOAL+(n>=GRAZE_GOAL?"  ·  累計 "+n:"");
  const text=document.getElementById("grazeLabel");
  if(text.textContent!==label)text.textContent=label;
  const meter=document.getElementById("grazeMeter");if(meter.value!==n%GRAZE_GOAL)meter.value=n%GRAZE_GOAL;
  const tag=document.getElementById("anotherModeLabel");
  if(tag.textContent!==mode)tag.textContent=mode;
  tag.hidden=!mode;
}
