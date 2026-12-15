/* Reference 20: the canopy is the source of both visible sunlight and falling leaves. */
function drawAnotherLeaf(ctx,x,y,size,angle,tint,bright=false){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.fillStyle=tint;
  ctx.beginPath();ctx.moveTo(-size,0);
  ctx.quadraticCurveTo(-size*.1,-size*.92,size,0);
  ctx.quadraticCurveTo(size*.04,size*.88,-size,0);ctx.fill();
  ctx.strokeStyle=bright?"#efffd2":"#defaaf9a";ctx.lineWidth=bright?1:.65;
  ctx.beginPath();ctx.moveTo(-size*.59,0);ctx.lineTo(size*.68,0);ctx.stroke();
  ctx.restore();
}
function makeAnotherLeafSpell(){
  const colors=["#4bba80","#81d479","#54c49a","#a8db68","#2d9e75","#b6e794"];
  const counts=[7,9,11,13,15,17,19,21,23,25];
  const interval=[1.85,1.77,1.69,1.61,1.53,1.45,1.37,1.29,1.21,1.13];
  const windSize=[22,37,53,69,86,103,121,139,157,174], sway=[8,12,17,22,27,32,37,42,47,51];
  const random=(a,b)=>a+(b-a)*Math.random();
  const canopy=Array.from({length:60},(_,i)=>({
    x:12+i*(616/59)+random(-7,7), y:31+15*Math.sin(i*.43)+random(-7,11),
    color:colors[i%colors.length],r:random(6,11), tilt:random(-.9,.9), phase:random(0,6),
    mark:0, regrow:0
  }));
  const beams=[{x:87,s:.24},{x:190,s:-.16},{x:300,s:.13},{x:419,s:-.16},{x:539,s:.22}];
  let nextLeaf=.71,nextLight=.16,drop=[],gust=0,lightWave=0,age=0;
  const locate=(p,t)=>({x:p.x+4.5*Math.sin(t*1.7+p.phase),y:p.y+3.1*Math.sin(t*1.2+p.phase)});
  function tick(t,tier,emit,play){
    age=t;
    if(t+1e-8>=nextLeaf){
      const side=gust++%2===0?1:-1;
      const ready=canopy.filter(p=>p.regrow<=t&&!p.mark);
      // Evenly spread at full HP; stronger wind breaks the spacing into ragged groups.
      for(let i=0,n=Math.min(counts[tier],ready.length);i<n;i++){
        const j=tier===0?Math.min(ready.length-1,Math.floor(((i+.27)/(n||1))*ready.length)):Math.floor(Math.random()*ready.length);
        const p=ready.splice(j,1)[0];
        p.mark=t+random(.26,.37)+i*random(.006,.012);
        const wx=side*windSize[tier]*random(.54,1.04)+random(-9-tier*4.8,9+tier*4.8);
        drop.push({p,wx,fall:random(92-tier*5,133),swing:sway[tier]*random(.63,1.16),frequency:random(3.8,6.5)});
      }
      nextLeaf=t+interval[tier]+random(-.05-tier*.017,.05+tier*.017);
    }
    let released=0;
    drop=drop.filter(d=>{
      if(t<d.p.mark)return true;
      const p=d.p,{x,y}=locate(p,t);
      emit(x,y,d.wx*.5,d.fall,9.5,p.color,{age:0,wind:d.wx,swing:d.swing,freq:d.frequency,phase:p.phase});
      p.mark=0;p.regrow=t+random(.40,.93);released++;
      return false;
    });
    if(released&&released%2===1)play("wave");
    if(t+1e-8>=nextLight){
      for(let i=0;i<3;i++){
        const b=beams[(lightWave+i*2)%beams.length];
        const vy=106+i*7;
        for(let k=0;k<3;k++)emit(b.x+b.s*k*12,39+k*12,b.s*vy,vy,4.6+(k%2)*1.5,k===1?"#ffeab1":"#f4d772",null);
      }
      lightWave++;nextLight=t+.48;
    }
  }
  function draw(ctx,tier,floorY){
    ctx.save();
    for(const [i,b] of beams.entries()){
      const x2=b.x+b.s*(floorY-36);
      const g=ctx.createLinearGradient(0,35,0,floorY);
      g.addColorStop(0,"#c5e5952a");g.addColorStop(.68,"#dfe39b13");g.addColorStop(1,"#ffc97100");
      ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(b.x-5,35);ctx.lineTo(b.x+5,35);ctx.lineTo(x2+20,floorY);ctx.lineTo(x2-20,floorY);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#cdf29a20";ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(b.x,36);ctx.lineTo(x2,floorY-4);ctx.stroke();
    }
    ctx.lineCap="round";ctx.strokeStyle="#395d51a8";ctx.lineWidth=4;
    for(let i=0;i<5;i++){
      const x=-18+i*156;
      ctx.beginPath();ctx.moveTo(x,-3);ctx.quadraticCurveTo(x+38,45,x+141,18+i%2*12);ctx.stroke();
      ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(x+48,30);ctx.lineTo(x+88,56);ctx.stroke();ctx.lineWidth=4;
    }
    for(const p of canopy){
      if(age<p.regrow)continue;
      const {x,y}=locate(p,age),blink=p.mark>0;
      ctx.globalAlpha=blink?1:.65+.16*Math.sin(age*1.3+p.phase);
      drawAnotherLeaf(ctx,x,y,p.r,p.tilt,p.color,blink);
      if(blink){
        ctx.strokeStyle="#e6ffaa";ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(x,y+8);ctx.lineTo(x,y+12+tier/3);ctx.stroke();
      }
    }
    ctx.restore();
  }
  return {tick,draw};
}
