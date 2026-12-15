/* Another late patterns: independent paw patterns and the oversized false-hitbox spell. */
function anotherPawPoints(){
  const pts=[];
  for(let i=0;i<20;i++){const a=i*Math.PI/10;pts.push([17*Math.cos(a),11*Math.sin(a)+8]);}
  for(const [x,y] of [[-18,-4],[-8,-13],[8,-13],[18,-4]]){
    for(let i=0;i<7;i++){const a=i*2*Math.PI/7;pts.push([x+4.6*Math.cos(a),y+5*Math.sin(a)]);}
  }
  return pts;
}
function makeAnotherLatePaws(width,floorY){
  const points=[...anotherPawPoints(),[-8,6],[8,6],[0,4],[0,12]],groups=[];
  const knobs={ring:{period:1.04,next:.18,serial:0},grain:{period:1.19,next:.42,serial:0}};
  let guided=false,wave=null;
  function landing(x,heavy){
    wave={x,r:0,max:heavy?420:310};return true;
  }
  function emitRing(boss,emit,n,lane,fast){
    // Ref 23: the whole ring travels, while its individual paw bullets spread radially.
    const base=lane===0?[.68,.33,1.15][n%3]:[2.48,2.87,1.98][n%3];
    const angle=base+(Math.random()-.5)*.25;
    const dx=Math.cos(angle),dy=Math.sin(angle),speed=(fast?164:95)+Math.random()*(fast?64:41);
    const cx=boss.x+dx*39,cy=boss.y+dy*39,radius=19+(n%3)*3;
    const colors=["#ffa6c5","#c3acff","#ffd38c"],tint=colors[n%3];
    for(let k=0;k<12;k++){
      const a=(k+n*.44)*Math.PI/6,ux=Math.cos(a),uy=Math.sin(a);
      const gold=n%5===2&&k%3===0;
      const b=emit(cx+ux*radius,cy+uy*radius,dx*speed+ux*25,dy*speed+uy*25,
        gold?14:9,gold?"#ffc66c":tint,"latePawMark");
      b.anotherPawInk=true;b.anotherPawLayer=23;b.anotherPawGroup=n*2+lane;
    }
  }
  function emitSilhouette(boss,emit,n){
    // Ref 24: multiple small round bullets hold a single traveling paw silhouette.
    const candidates=[[.39,1.25,2.17],[.91,1.66,2.64],[.61,1.39,2.30],[.42,1.78,2.83],[.23,1.53,2.44]];
    const speedOffset=Math.floor(Math.random()*3);
    for(const [lane,base] of candidates[n%5].entries()){
      const angle=base+(Math.random()-.5)*.24,c=Math.cos(angle),s=Math.sin(angle);
      const scale=1.08+Math.random()*.22, tilt=(angle-Math.PI/2)*.35+(Math.random()-.5)*.18;
      const tx=Math.cos(tilt),ty=Math.sin(tilt);
      const cx=boss.x+c*(37+lane*9),cy=boss.y+s*(37+lane*9);
      const speed=[103,150,203][(lane+speedOffset)%3]+Math.random()*37,vx=speed*c,vy=speed*s;
      const fixed=(n+lane)%3===2,tint=fixed?"#c5b1ff":lane===0?"#ff9cbc":"#ffc785";
      const g={parts:[],suspend:0,cx,cy,vx,vy,fixed};
      for(const [dx,dy] of points){
        const b=emit(cx+scale*(dx*tx-dy*ty),cy+scale*(dx*ty+dy*tx),vx,vy,3.8,tint,"latePawGrain");
        b.anotherPawLayer=24;b.anotherPawGroup=n*3+lane;g.parts.push(b);
      }
      groups.push(g);
    }
  }
  function tick(dt,boss,emit,play,hp=100){
    const tier=Math.min(9,Math.max(0,Math.floor((100-hp+1e-8)/10)));
    const rate=1-.062*tier;
    const fire=(clock,launch,sfx)=>{
      clock.next-=dt/rate;
      if(clock.next>1e-8)return;
      launch(boss,emit,clock.serial++);clock.next+=clock.period;play(sfx,{volume:.52});
    };
    fire(knobs.ring,(boss,emit,n)=>{
      const flip=Math.random()<.5;
      emitRing(boss,emit,n,0,flip);emitRing(boss,emit,n,1,!flip);
    },"anotherOrb");
    fire(knobs.grain,emitSilhouette,"anotherSpin");
    if(wave)wave.r=Math.min(wave.max,wave.r+560*dt);
    for(const g of groups){
      if(!g.parts.some(b=>b.alive))continue;
      if(g.suspend>0){
        g.suspend-=dt;
        if(g.suspend<=0){
          for(const [i,b] of g.parts.entries()){
            if(!b.alive)continue;
            const a=i*2.39996+(Math.random()-.5)*.78,s=170+Math.random()*178;
            b.vx=Math.cos(a)*s;b.vy=Math.sin(a)*s;b.anotherNearMiss=true;b.forgeTint=i%2?"#ffbc90":"#ffa5dd";
          }
          g.fixed=true;play("wave");
        }
        continue;
      }
      if(wave&&!g.fixed&&g.cy>floorY-196&&Math.abs(g.cx-wave.x)<=wave.r+36){
        g.suspend=3;guided=true;
        for(const b of g.parts){b.vx=0;b.vy=0;}
        play("chargeHigh");continue;
      }
      g.cx+=g.vx*dt;g.cy+=g.vy*dt;
      if(g.cy>floorY+32){
        for(const b of g.parts)b.alive=false;
      }
    }
    if(wave&&wave.r>=wave.max)wave=null;
    for(let i=groups.length-1;i>=0;i--)if(!groups[i].parts.some(b=>b.alive))groups.splice(i,1);
  }
  function draw(ctx){
    ctx.save();
    if(wave){
      ctx.strokeStyle="#ffe398";ctx.lineWidth=2;
      for(const d of [-1,1]){
        const x=wave.x+d*wave.r;
        ctx.beginPath();ctx.moveTo(x-d*29,floorY-2);ctx.lineTo(x-d*10,floorY-20);ctx.lineTo(x,floorY-2);ctx.stroke();
      }
    }
    for(const g of groups)if(g.suspend>0){
      ctx.globalAlpha=.7;ctx.strokeStyle="#ffdbb2";ctx.lineWidth=1.3;
      ctx.beginPath();ctx.arc(g.cx,g.cy,32,-Math.PI/2,-Math.PI/2+2*Math.PI*g.suspend/3);ctx.stroke();
    }
    ctx.restore();
  }
  return {tick,landing,draw,needsGuide:()=>!guided};
}

function makeAnotherClothing(){
  const TAU=2*Math.PI;
  let age=0,next=1.2,count=0,fast=null;
  function tick(dt,boss,emit,play){
    age+=dt;
    const ring=(r,gap,n,speed,tint)=>{
      for(let i=0;i<n;i++){
        const a=i*TAU/n+count*.11,off=Math.atan2(Math.sin(a-gap),Math.cos(a-gap));
        if(Math.abs(off)<.28)continue;
        const b=emit(boss.x+Math.cos(a)*r,boss.y+Math.sin(a)*r,Math.cos(a)*speed,Math.sin(a)*speed,
          17+(i%3)*3,tint,"clothing");
        b.anotherCoat=32+(i%3)*10;
      }
    };
    if(fast&&age>=fast.at){ring(21,fast.gap,13,151,"#ffc78b");fast=null;play("anotherOrb");}
    if(age>=next){
      const gap=.51+(count%4)*.62;
      ring(58,gap,15,71,"#a2c6ff");
      fast={at:age+.68,gap};next=age+1.76;count++;play("anotherSpin");
    }
  }
  return {tick,entering:()=>age<1.2};
}
