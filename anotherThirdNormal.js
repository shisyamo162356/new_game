/* Reference 10 (stop and split), 11 (bloom corridor), and 07 (echo hunt). */
function makeAnotherThirdNormal(){
  const TAU=Math.PI*2;
  let seeds=[], echoes=[], history=[], shapes=[], nextSeed=.18,nextBloom=.74,nextHunt=null, wave=0, bloom=0, time=0;
  const fan=(boss,target,n,step,speed,color,kind,emit)=>{
    const dir=Math.atan2(target.y-boss.y,target.x-boss.x);
    for(let i=0;i<n;i++){
      const a=dir+(i-(n-1)/2)*step;
      emit(boss.x,boss.y,a,speed,5.6,color,kind);
    }
  };
  const position=(s,t)=>{
    const k=Math.max(0,Math.min(1,(t-s.launch)/s.travel)), ease=s.kind==="thirdSplit"?1-(1-k)**2:k;
    return {x:s.x+(s.tx-s.x)*ease,y:s.y+(s.ty-s.y)*ease};
  };
  function tick(t,boss,player,half,emit,play){
    time=t;history.push({x:player.x,y:player.y,t});
    while(history.length>1&&history[1].t<t-.48)history.shift();
    if(t>=nextSeed){
      for(let i=0;i<3;i++){
        const launch=t+i*.12, travel=.43+.05*i;
        seeds.push({x:boss.x,y:boss.y,tx:[153,320,487][i]+31*Math.sin(wave*.91+i*1.6),
          ty:[130,172,117][(i+wave)%3],launch,travel,open:launch+travel+.63+.17*i,
          phase:wave*.37+i*.19,kind:"thirdSplit"});
      }
      nextSeed=t+3.35;wave++;
    }
    if(t>=nextBloom){
      for(let i=0;i<3;i++){
        const launch=t+i*.24,travel=.39;
        seeds.push({x:[104,320,536][i],y:38,tx:[112,320,528][i]+26*Math.sin(bloom+i*1.7),
          ty:[110,144,112][i],launch,travel,open:launch+travel+.36,
          phase:Math.PI/2+[-.40,-.04,.36][i]+.11*Math.sin(bloom),kind:"thirdBloom"});
      }
      nextBloom=t+2.72;bloom++;
    }
    seeds=seeds.filter(s=>{
      if(t+1e-8<s.open)return true;
      const pink=s.kind==="thirdSplit",n=pink?16:14;
      for(let i=0;i<n;i++){
        const a=pink?s.phase+i*TAU/n:s.phase+(i+1)*TAU/(n+2);
        emit(s.tx,s.ty,a,pink?126:102,pink?5.6:6.2,pink?"#ffa0d5":"#a8eaa9",s.kind);
      }
      shapes.push({x:s.tx,y:s.ty,die:t+.28,pink});
      play(pink?"anotherSpin":"wave");return false;
    });
    if(half){
      if(nextHunt===null)nextHunt=t+.20;
      if(t>=nextHunt){
        const past=history[0];
        fan(boss,player,5,.145,177,"#85eafa","thirdHuntNow",emit);
        echoes.push({x:past.x,y:past.y,at:t+.37,die:t+.62,fired:false});
        nextHunt=t+2.14;play("anotherSpin");
      }
    }
    for(const mark of echoes)if(!mark.fired&&t>=mark.at){
      mark.fired=true;
      fan(boss,mark,7,.127,212,"#ff79ad","thirdHuntPast",emit);
      play("chargeMid");
    }
    echoes=echoes.filter(m=>t<m.die);
    shapes=shapes.filter(m=>t<m.die);
  }
  function draw(ctx){
    ctx.save();
    for(const s of seeds){
      if(time<s.launch)continue;
      const p=position(s,time), pink=s.kind==="thirdSplit", tint=pink?"#ffd47e":"#a8eaa9";
      const charge=Math.max(0,Math.min(1,(s.open-time)/(s.open-s.launch-s.travel)));
      if(time>=s.launch+s.travel){
        ctx.strokeStyle=tint;ctx.globalAlpha=.58;
        ctx.beginPath();
        if(pink)ctx.arc(p.x,p.y,7+charge*26,0,TAU);
        else ctx.arc(p.x,p.y,9+charge*22,s.phase+.34,s.phase+TAU-.34);
        ctx.stroke();
        ctx.globalAlpha=1;
      }
      ctx.fillStyle=tint;ctx.beginPath();ctx.arc(p.x,p.y,4.5,0,TAU);ctx.fill();
      ctx.fillStyle="#fffaeb";ctx.beginPath();ctx.arc(p.x,p.y,1.8,0,TAU);ctx.fill();
    }
    for(const m of shapes){
      ctx.strokeStyle=m.pink?"#ffc6eb":"#b8f3ae";ctx.globalAlpha=.55*(m.die-time)/.28;
      ctx.beginPath();ctx.arc(m.x,m.y,8+(.28-m.die+time)*53,0,TAU);ctx.stroke();
    }
    for(const m of echoes){
      ctx.save();ctx.globalAlpha=m.fired?.27:.72;ctx.strokeStyle="#ff8ebc";ctx.setLineDash([3,3]);
      ctx.strokeRect(m.x-13,m.y-13,26,26);ctx.beginPath();ctx.arc(m.x,m.y,17,0,TAU);ctx.stroke();ctx.restore();
    }
    ctx.restore();
  }
  return {tick,draw};
}
