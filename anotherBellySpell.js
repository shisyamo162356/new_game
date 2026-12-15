/* ANOTHER CARD 03: each stomp resets trust and makes the next flip harder. */
function makeAnotherBellySpell(floorY,width){
  const TAU=2*Math.PI,SIZE=46,INTRO=1.26,FLIP=.22,OPEN=4.25;
  const usedPaw=[];
  for(let i=0;i<19;i++){const a=i*TAU/19;usedPaw.push([19*Math.cos(a),12*Math.sin(a)+7]);}
  for(const [x,y] of [[-22,-5],[-9,-17],[9,-17],[22,-5]]){
    for(let i=0;i<7;i++){const a=i*TAU/7;usedPaw.push([x+5.8*Math.cos(a),y+6.5*Math.sin(a)]);}
  }
  let hp=3,x=width/2,y=93,t=0,direction=1,state="intro",until=INTRO,hits=0;
  let nextPunch=INTRO+1.50,nextSpin=INTRO+.56,waves=[],spin=0,punchSerial=0,flash=0,lastLand=-1;
  const zeroHits=()=>10+(3-hp)*5;
  const probability=()=>Math.min(100,Math.max(0,(hits-zeroHits())*5));
  const view=()=>({x,y,direction,hp,hits,zeroHits:zeroHits(),odds:probability(),state,left:Math.max(0,until-t)});
  const stompY=()=>floorY-33;
  const restUntil=()=>state==="exposed"||state==="flip"||state==="recover";
  function landing(origin,heavy){
    if(state==="intro"||!hp||t-lastLand<.22)return false;
    lastLand=t;waves.push({origin,rad:0,range:heavy?410:295,heavy,touched:state!=="walk"});
    return true;
  }
  function stomp(previousBottom,p){
    const bottom=p.y+p.h;
    if(state!=="exposed"||previousBottom>stompY()+.01||bottom<=previousBottom||bottom<stompY()||
       p.x+p.w<=x-17||p.x>=x+17)return false;
    hp--;hits=0;state="recover";until=t+.63;flash=.18;
    p.y=stompY()-p.h;p.vy=-330;p.isGrounded=false;p.jumpsLeft=MAX_JUMPS;p.impactDive=false;
    return true;
  }
  function punch(tell=false){
    const side=punchSerial%2===0?1:-1, py=[265,192,284,227][punchSerial%4];
    return {side,y:py,origin:side>0?-44:width+44,edge:side>0?0:width};
  }
  function tick(dt,emit,play,clearHostile=()=>{}){
    t+=dt;flash=Math.max(0,flash-dt);
    if(state==="intro"){
      y=93+(floorY-SIZE/2-93)*Math.min(1,(t/.82)**2);
      if(t>=INTRO)state="walk";else return;
    }
    if(state==="flip"&&t>=until){state="exposed";until=t+OPEN;}
    if((state==="exposed"||state==="recover")&&t>=until)state="walk";
    if(state==="walk"){
      x+=direction*116*dt;
      if(x>width-65){x=width-65;direction=-1;}
      if(x<65){x=65;direction=1;}
    }
    y=floorY-SIZE/2;
    for(const w of waves){
      const old=w.rad;w.rad=Math.min(w.range,w.rad+540*dt);
      const d=Math.abs(x-w.origin);
      if(!w.touched&&d-23<=w.rad&&d+23>=old){
        w.touched=true;
        if(state!=="walk")continue;
        hits++;flash=.10;
        const pct=probability();
        if(pct>0&&Math.random()*100<pct){
          state="flip";until=t+FLIP;clearHostile();play("chargeHigh");
        }else play("chargeLow");
      }
    }
    waves=waves.filter(w=>w.rad<w.range);
    if(state==="flip"||state==="exposed"){
      nextSpin=t+.42;nextPunch=t+.72;return;
    }
    if(t>=nextSpin){
      const rotation=spin++*.20;
      for(let i=0;i<7;i++){
        const a=rotation+i*TAU/7,c=Math.cos(a),s=Math.sin(a);
        for(const side of [-1,1]){
          const px=x+c*25-s*side*5.8,py=y+s*25+c*side*5.8;
          if(py<floorY-5)emit(px,py,a,136,4.9,side<0?"#ff9bc3":"#bfacff","bellySpin");
        }
      }
      nextSpin=t+.24;play("anotherSpin");
    }
    if(t>=nextPunch){
      const {side,y,origin}=punch();
      for(const [a,b] of usedPaw)emit(origin-side*b,y+side*a,side>0?0:Math.PI,271,5.0,
        side>0?"#ffc58a":"#ff9ec9","bellyPunch");
      nextPunch=t+1.28;punchSerial++;play("chargeHigh");
    }
  }
  function drawFx(ctx){
    ctx.save();
    for(const w of waves){
      ctx.globalAlpha=.26+.66*(1-w.rad/w.range);
      ctx.strokeStyle=w.heavy?"#ffe696":"#8ef1cd";ctx.lineWidth=w.heavy?3:2;
      for(const dir of [-1,1]){
        const a=w.origin+dir*w.rad;
        ctx.beginPath();ctx.moveTo(a-dir*31,floorY-2);ctx.lineTo(a-dir*10,floorY-17);ctx.lineTo(a,floorY-2);ctx.stroke();
      }
    }
    if(nextPunch-t<.50&&state!=="intro"){
      const p=punch(),dir=p.side;
      ctx.globalAlpha=.38+.46*(1-(nextPunch-t)/.50);
      ctx.strokeStyle=dir>0?"#ffc58a":"#ff9ec9";ctx.lineWidth=2;
      for(let i=-1;i<=1;i++){
        ctx.beginPath();ctx.moveTo(p.edge+dir*14,p.y+i*12);ctx.lineTo(p.edge+dir*54,p.y+i*12);ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawBoss(ctx,sprite,aura){
    ctx.save();ctx.translate(x,y);
    if(state==="flip"){
      const progress=Math.max(0,Math.min(1,1-(until-t)/FLIP));
      ctx.rotate(direction*Math.PI*progress);
    }
    if(state==="exposed"){
      // Belly is the only vulnerable surface; light outline matches the stompable hitbox.
      ctx.fillStyle="#b7617a";ctx.fillRect(-23,-6,46,27);
      ctx.fillStyle="#ffcbb5";ctx.beginPath();ctx.ellipse(0,-3,17,12,0,0,TAU);ctx.fill();
      ctx.strokeStyle="#fff0bb";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-17,-10);ctx.lineTo(17,-10);ctx.stroke();
      ctx.fillStyle="#ffe7c8";ctx.fillRect(-15,9,8,11);ctx.fillRect(7,9,8,11);
      const hy=-30-2*Math.sin(t*5);
      ctx.fillStyle="#fff1c4";ctx.beginPath();ctx.moveTo(-5,hy-4);ctx.lineTo(5,hy-4);ctx.lineTo(0,hy+2);ctx.closePath();ctx.fill();
    }else{
      ctx.scale(direction,1);
      if(aura.complete&&aura.naturalWidth){ctx.globalAlpha=.63;ctx.drawImage(aura,-52,-48,104,71);ctx.globalAlpha=1;}
      if(sprite.complete&&sprite.naturalWidth)ctx.drawImage(sprite,-53,-43,106,73);
      else{ctx.fillStyle="#b45e79";ctx.fillRect(-22,-22,44,44);}
      if(flash>0){ctx.strokeStyle="#ffd8a6";ctx.lineWidth=1.3;ctx.strokeRect(-24,-23,48,45);}
    }
    ctx.restore();
  }
  return {landing,stomp,tick,view,drawFx,drawBoss};
}
