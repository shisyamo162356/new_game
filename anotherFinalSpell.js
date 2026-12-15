/* ANOTHER LAST SPELL: reflected tails and drifting mirror fragments. */
const ANOTHER_LAST_TIME=180;
function makeAnotherLastSpell(width,floorY){
  const TAU=2*Math.PI, mirrorsAt=[45,105], line=floorY*.55;
  const fragments=[
    {id:1,start:45,side:-1,x:.29,sy:.53,phase:.6,tint:"#ffe0b9"},
    {id:2,start:45,side:1,x:.73,sy:.58,phase:2.2,tint:"#ffd5ec"},
    {id:3,start:105,side:-1,x:.42,sy:.64,phase:4.1,tint:"#f0c1ff"},
    {id:4,start:105,side:1,x:.59,sy:.48,phase:5.4,tint:"#fff2b7"}
  ];
  const tail=makeAnotherSpellTail();
  let age=0, active=[], flashes=[];
  const gold="#ffe064";
  const clamp=n=>Math.max(0,Math.min(1,n));
  const intensity=hp=>clamp(Math.max(age/ANOTHER_LAST_TIME,1-hp));
  const rumble=hp=>age>0?.32+4.85*intensity(hp)**1.48:0;
  const left=()=>Math.max(0,ANOTHER_LAST_TIME-age);
  const time=()=>age;
  const tier=()=>age<45?0:age<80?1:age<105?2:3;
  function boss(){
    return {x:width*.5+width*.255*Math.sin(age*.69)+width*.069*Math.sin(age*1.71),
      y:78+20*Math.sin(age*1.15)+13*Math.sin(age*2.16)};
  }
  function pose(f){
    const span=118, half=span*.5, elapsed=age-f.start;
    const p=Math.max(0,Math.min(1,(elapsed+2.15)/4.7)),e=p*p*(3-2*p);
    const drift=53*Math.sin(age*.64+f.phase)+26*Math.sin(age*1.27+f.phase*1.6);
    const anchor=width*f.x+drift;
    const x=(f.side<0?-71:width+71)*(1-e)+anchor*e;
    const y=floorY*.57*f.sy+23*Math.sin(age*.92+f.phase)+19*Math.sin(age*.46+f.phase*2);
    const tilt=.25*Math.sin(age*.82+f.phase)+.14*Math.sin(age*1.58);
    return {...f,x,y,half,tilt,ready:elapsed>=0};
  }
  function tick(dt,emit,sfx,clockDt=dt){
    const previous=age;age=Math.min(ANOTHER_LAST_TIME,age+clockDt);
    if(mirrorsAt.some(n=>previous<n-2.15&&age>=n-2.15))sfx("survivalAlarm");
    if(mirrorsAt.some(n=>previous<n&&age>=n))sfx("chargeHigh");
    active=fragments.filter(f=>age>=f.start-2.15).map(pose);
    flashes=flashes.filter(f=>age-f.age<.20);
    if(left()>1e-8)tail.tick(dt,boss(),tier(),emit);
  }
  function note(x,y,tint){
    if(flashes.length<72)flashes.push({x,y,tint,age});
  }
  function cross(b,fromX,fromY){
    if(!b.alive||b.owner!=="enemy"||!b.anotherFinalMirror)return;
    const px=fromX+b.w/2,py=fromY+b.h/2,x=b.x+b.w/2,y=b.y+b.h/2;
    let hit=null,fraction=Infinity;
    // First intersection along this motion substep wins. Each fragment can be hit
    // again later, but not repeatedly while a grain is inside its surface.
    const scan=(f)=>{
      const prior=py-(f.y+(px-f.x)*f.tilt);
      const end=y-(f.y+(x-f.x)*f.tilt);
      if(Math.abs(end-prior)<1e-7||prior*end>0||b.lastFinalMirror===f.id&&age<(b.finalMirrorReady??0))return;
      const t=prior/(prior-end);
      if(t<0||t>1||t>=fraction||Math.abs(px+(x-px)*t-f.x)>f.half)return;
      hit=f;fraction=t;
    };
    if(!b.finalCenterFlip)scan({id:0,x:width*.5,y:line,tilt:0,half:width*.5,tint:"#d8bcff"});
    for(const f of active)if(f.ready)scan(f);
    if(!hit)return;
    const entryX=px+(x-px)*fraction,entryY=py+(y-py)*fraction;
    note(entryX,entryY,hit.tint);
    if(hit.id===0){
      b.finalCenterFlip=true;
      // Ofuda enter the reflected position with the very same velocity.
      // Tail grains reflect both their position and their horizontal motion.
      b.x=width-(b.anotherOfuda?entryX: x)-b.w/2+(b.anotherOfuda?x-entryX:0);
      if(!b.anotherOfuda){
        b.vx=-b.vx;
        const m=b.tailMotion;if(m){m.curl=-m.curl;m.swing=-m.swing;}
      }
      if(b.finalGold)b.forgeTint=gold;
      else if(!b.anotherOfuda)b.forgeTint="#9fd9ff";
      note(width-entryX,entryY,b.forgeTint);
    }else{
      const speed=Math.max(45,Math.hypot(b.vx,b.vy));
      const horizontal=Math.max(-.91,Math.min(.91,-b.vx/speed+Math.sign(entryX-hit.x||1)*.13));
      b.vx=horizontal*speed;b.vy=Math.sqrt(1-horizontal*horizontal)*speed;
      // Put the grain just below the glass so any approach reflects downward.
      const exit=hit.x*2-entryX;
      b.x=exit-b.w/2;
      b.y=hit.y+(exit-hit.x)*hit.tilt+2.4-b.h/2;
      if(b.tailMotion){b.tailMotion.curl=0;b.tailMotion.swing=0;}
      b.finalGold=true;b.forgeTint=gold;
      note(exit,b.y+b.h/2,b.forgeTint);
    }
    b.lastFinalMirror=hit.id;b.finalMirrorReady=age+.18;
  }
  function draw(ctx,reduced,hp){
    ctx.save();
    ctx.beginPath();ctx.rect(-8,-8,width+16,floorY+8);ctx.clip();
    backdrop(ctx,reduced,hp);
    ctx.fillStyle="#44235a43";ctx.fillRect(0,0,width,line);
    ctx.fillStyle="#16464639";ctx.fillRect(0,line,width,floorY-line);
    ctx.fillStyle="#e8d6ffae";ctx.fillRect(0,line-.7,width,1.4);
    ctx.fillStyle="#c69cff4b";ctx.fillRect(0,line-3,width,6);
    const shimmer=reduced?0:age*1.2;
    for(let i=0;i<10;i++){
      const x=(i*67+width+(shimmer*33)%width)%width;
      ctx.fillStyle="#f4eaff65";ctx.fillRect(x,line-1.5,8+(i%4)*3,3);
    }
    for(const f of active){
      ctx.save();ctx.translate(f.x,f.y);ctx.rotate(Math.atan(f.tilt));
      ctx.strokeStyle=f.tint;ctx.lineWidth=f.ready?1.65:1.2;
      ctx.globalAlpha=f.ready?.82:.44;
      if(!f.ready)ctx.setLineDash([4,5]);
      ctx.fillStyle="#7252969b";
      ctx.beginPath();ctx.moveTo(-f.half+5,-5);ctx.lineTo(f.half-9,-4);ctx.lineTo(f.half,0);
      ctx.lineTo(f.half-13,6);ctx.lineTo(-f.half+9,5);ctx.lineTo(-f.half,0);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.setLineDash([]);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-f.half,0);ctx.lineTo(f.half,0);ctx.stroke();
      ctx.fillStyle=f.tint;
      for(const mark of [-30,0,30]){
        ctx.beginPath();ctx.moveTo(mark-3,7);ctx.lineTo(mark,12);ctx.lineTo(mark+3,7);ctx.fill();
      }
      ctx.restore();
    }
    if(!reduced)for(const f of flashes){
      const k=1-(age-f.age)/.20;
      ctx.globalAlpha=k*.75;ctx.strokeStyle=f.tint;ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(f.x-4,f.y);ctx.lineTo(f.x+4,f.y);ctx.moveTo(f.x,f.y-3);ctx.lineTo(f.x,f.y+3);ctx.stroke();
    }
    ctx.restore();
  }
  // Deterministic visual effects: never affect collision or consume gameplay RNG.
  const seed=n=>((Math.sin(n*91.37+53.21)*9173.748)%1+1)%1;
  function backdrop(ctx,reduced,hp){
    const h=floorY,k=intensity(hp),t=reduced?0:age*(1+k*1.6);
    ctx.fillStyle="#0e0a21";ctx.fillRect(-8,-8,width+16,h+8);
    const light=ctx.createRadialGradient(width/2,h*.42,12,width/2,h*.48,width*.59);
    light.addColorStop(0,"hsla("+((282+t*6)%360)+",76%,36%,"+(.30+.32*k)+")");
    light.addColorStop(1,"rgba(12,7,25,0)");
    ctx.fillStyle=light;ctx.fillRect(0,0,width,h);
    for(let i=0;i<38;i++){
      const x=seed(i)*width,y=(seed(i+70)*h+t*(3+i%5))%h;
      ctx.fillStyle="hsla("+((190+i*13+t*8)%360)+",80%,76%,"+(.15+.30*k)+")";
      ctx.fillRect(x,y,1+(i%7===0),1+(i%7===0));
    }
    for(let i=0;i<11;i++){
      const x=seed(i+25)*width,y=seed(i+45)*h,side=i%2?1:-1;
      const drift=Math.sin(t*.7+i)*(5+8*k), l=20+i%5*8+85*k;
      ctx.beginPath();ctx.moveTo(x+drift,y-8);ctx.lineTo(x+side*l*.53,y+12);ctx.lineTo(x+side*l,y+5+k*30);
      ctx.lineTo(x+side*l*.48,y+16+k*16);ctx.closePath();
      const hue=(240+i*26+t*9)%360;
      ctx.fillStyle="hsla("+hue+",72%,54%,"+(.10+.27*k)+")";ctx.fill();
      ctx.strokeStyle="hsla("+hue+",90%,77%,"+(.15+.47*k)+")";ctx.stroke();
    }
  }
  function flames(ctx,x,y,hp,reduced){
    const k=intensity(hp),t=reduced?0:age*(1+1.75*k);
    ctx.save();ctx.translate(x,y);
    for(let i=0;i<9;i++){
      const a=i/9*TAU+t*.45,waver=Math.sin(t*2+i*.9),reach=25+23*k+7*waver;
      const x2=Math.cos(a)*reach,y2=Math.sin(a)*reach*.62-9,hue=(i*47+t*22)%360;
      const glow=ctx.createRadialGradient(x2,y2,1,x2,y2,21+13*k);
      glow.addColorStop(0,"hsla("+hue+",100%,73%,"+(.42+.35*k)+")");
      glow.addColorStop(1,"hsla("+hue+",87%,60%,0)");
      ctx.fillStyle=glow;ctx.fillRect(x2-36,y2-36,72,72);
      ctx.strokeStyle="hsla("+hue+",100%,74%,"+(.44+.38*k)+")";ctx.lineWidth=1.5+2*k;
      ctx.beginPath();ctx.moveTo(x2*.50,y2*.56);
      ctx.quadraticCurveTo(x2-9*waver,y2+8,x2+6*waver,y2-14-10*k);ctx.stroke();
    }
    ctx.restore();
  }
  function glitch(ctx,hp){
    if(age<=0||(left()>30+1e-8&&hp>1/3+1e-8))return;
    const k=intensity(hp),beat=Math.floor(age/1.16),p=age/1.16-beat;
    if(p>=.24)return;
    ctx.save();
    const alpha=(1-p/.24)*(.16+.23*k);
    for(let i=0;i<16;i++){
      const id=beat*43+i,h=floorY+18,y=seed(id)*h;
      ctx.globalAlpha=alpha*(.43+seed(id+24)*.57);
      ctx.fillStyle=i%3===0?"#ff69bd":i%3===1?"#5be8ff":"#b497ff";
      ctx.fillRect(0,y,width,1+i%3);
      ctx.fillRect(width*.68*seed(id+134),y+2,55+width*.20*seed(id+334),2+(i%4));
    }
    ctx.restore();
  }
  return {tick,left,time,tier,boss,cross,draw,rumble,flames,glitch,fragments:()=>active.filter(f=>f.ready).length};
}
