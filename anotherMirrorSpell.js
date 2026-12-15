/* ANOTHER NORMAL 04 / #03 fan spread + #09 gold shot and wall. */
function makeAnotherGoldNormal(width,floorY,clearVisible=()=>{}){
  const WINDOW=5, WALL_HALF=88, WALL_Y=204;
  const spots=[320,147,472,231,518,108,393];
  let key, wall, time=0,turn=-1,next=0,fanAt=.86,curtainAt=.78,fanSerial=0,curtainSerial=0;
  function tick(dt,player,emit,play,boss={x:width/2,y:93}){
    time+=dt;
    if(time+1e-8>=next){
      if(wall)clearVisible();
      turn++;
      const x=spots[turn%spots.length];
      key={x:x-12,y:WALL_Y-12,w:24,h:24};
      wall=null;next=time+WINDOW;curtainAt=time+.55;
      play("chargeLow",{volume:.45});
    }
    if(time>=curtainAt){
      const offset=curtainSerial++%2===0?0:8;
      for(let x=4+offset;x<width;x+=14){
        emit(x,1,Math.PI/2+Math.sin(x*.021+curtainSerial*.36)*.035,202,7.4,"#ff657f","goldCurtain");
      }
      curtainAt+=.39;play("wave",{volume:.38});
    }
    if(time>=fanAt){
      const a=Math.atan2(player.y-boss.y,player.x-boss.x)+(fanSerial%4<2?-.041:.041);
      for(let i=-3;i<=3;i++)emit(boss.x,boss.y,a+i*.164,166,5.6,i===0?"#fff1b4":"#c7aeff","goldFan");
      fanSerial++;fanAt+=.86;play("anotherSpin",{volume:.5});
    }
  }
  function open(play){
    if(!key)return false;
    wall={x:key.x+key.w/2};key=null;next=time+WINDOW;play("chargeHigh");
    return true;
  }
  function hitShot(b,play){
    return key&&b.alive&&b.owner==="player"&&!b.wasHostile&&b.damage>0&&aabb(b,key)
      ? (b.alive=false,open(play)) : false;
  }
  function hitRipple(reaches,play){
    return key&&reaches(key.x+key.w/2,key.y+key.h/2,12)?open(play):false;
  }
  function blocks(b){
    return !!wall&&b.alive&&b.owner==="enemy"&&b.anotherAttack==="goldCurtain"&&
      b.x+b.w>=wall.x-WALL_HALF&&b.x<=wall.x+WALL_HALF&&b.y+b.h>=WALL_Y-5&&b.y<=WALL_Y+5;
  }
  function draw(ctx){
    if(!key&&!wall)return;
    const x=wall?wall.x:key.x+key.w/2, left=Math.max(0,next-time);
    ctx.save();
    if(wall){
      const glow=ctx.createLinearGradient(0,WALL_Y,0,floorY);
      glow.addColorStop(0,"#eac37225");glow.addColorStop(1,"#eac37205");
      ctx.fillStyle=glow;ctx.fillRect(x-WALL_HALF,WALL_Y,2*WALL_HALF,floorY-WALL_Y);
      ctx.strokeStyle="#ffe49f";ctx.lineWidth=2.2;
      ctx.beginPath();ctx.moveTo(x-WALL_HALF,WALL_Y);ctx.lineTo(x+WALL_HALF,WALL_Y);ctx.stroke();
      ctx.strokeStyle="#ffe49f6c";ctx.lineWidth=1;
      for(const dir of [-1,1]){const edge=x+dir*WALL_HALF;ctx.beginPath();ctx.moveTo(edge,WALL_Y);ctx.lineTo(edge,WALL_Y+9);ctx.stroke();}
    }else{
      ctx.translate(x,WALL_Y);
      ctx.strokeStyle="#fff4c9";ctx.fillStyle="#ffc66e";ctx.lineWidth=1.7;
      ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(11,0);ctx.lineTo(0,11);ctx.lineTo(-11,0);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#704720";ctx.fillRect(-2,-2,4,4);ctx.translate(-x,-WALL_Y);
    }
    ctx.fillStyle=left<1?"#ffae88":"#fff2ae";
    ctx.fillRect(x-26,WALL_Y-18,52*left/WINDOW,2);
    ctx.restore();
  }
  return {tick,hitShot,hitRipple,blocks,draw};
}

/* ANOTHER SPELL 04 / #14: horizontal mirror plane, left/right inversion per particle. */
function makeAnotherMirrorSpell(width,floorY){
  const DURATION=40, INTRO=1.2, LINE=floorY/2, PERIODS=[2.95,2.13,1.38,.74];
  const TAU=2*Math.PI;
  let age=0,next=0,wave=0,rains=[],glints=[],pawAt=20,pawWave=0;
  const paws=anotherPawPoints();
  const elapsed=()=>Math.max(0,age-INTRO);
  const left=()=>Math.max(0,DURATION-elapsed());
  const tier=()=>Math.min(3,Math.floor(elapsed()/10));
  const entering=()=>age<INTRO;
  function tick(dt,emit,play){
    const previous=tier();
    age+=dt;
    if(entering()||left()<=1e-8)return;
    const t=elapsed(),level=tier();
    if(level>previous){next=Math.min(next,t+.10);play("chargeHigh");}
    if(t+1e-8>=next){
      const n=wave++, side=n%2===0?1:-1;
      const lane=[.11,.89,.29,.71,.5,.05,.95,.42,.58][n%9];
      const x=width*lane,y=44+(n%3)*8;
      const count=25;
      for(let i=0;i<count;i++){
        const a=i*TAU/count+n*.16,c=Math.cos(a),s=Math.sin(a);
        emit(x+13*c,y+13*s,(x<width/2?-1:1)*13+c*57,67+s*48,5.5,"#ff91b8","mirrorBurst");
      }
      rains.push({side,x:Math.max(55,Math.min(width-55,width-x)),at:t+.49,rows:0});
      next=t+PERIODS[level];
      play("wave",{volume:.65});
    }
    if(t>=pawAt){
      for(const lane of (level===3?[.14,.5,.86]:[.20,.80])){
        const x=width*lane+24*Math.sin(pawWave*1.76+lane*8);
        for(const [dx,dy] of paws)emit(x+dx,25+dy,22*Math.cos(pawWave+lane*8),112+lane*12,4.6,"#ff94df","mirrorPaw");
      }
      pawWave++;pawAt=t+(level===3?1.30:2.45);play("anotherOrb",{volume:.65});
    }
    for(const r of rains){
      if(t+1e-8<r.at)continue;
      for(let i=-2;i<=2;i++)emit(r.x+i*17+r.rows*3*r.side,2,-37*r.side,135,4.8,"#ffd484","mirrorRain");
      r.rows++;r.at+=.115;
    }
    rains=rains.filter(r=>r.rows<6);
    glints=glints.filter(g=>t-g.at<.20);
  }
  function cross(b,oldX,oldY){
    const cy=b.y+b.h/2, y=oldY+b.h/2;
    if(b.mirrorFlipped||b.owner!=="enemy"||!b.anotherMirror||!(y<LINE&&cy>=LINE))return false;
    const ratio=(LINE-y)/(cy-y);
    const atX=oldX+b.w/2+(b.x-oldX)*ratio;
    b.x=width-b.x-b.w;b.vx=-b.vx;b.mirrorFlipped=true;b.forgeTint="#74ead6";
    if(glints.length<140){
      glints.push({x:atX,at:elapsed(),entry:true},{x:width-atX,at:elapsed(),entry:false});
    }
    return true;
  }
  function draw(ctx){
    ctx.save();
    ctx.fillStyle="#4b275f32";ctx.fillRect(0,0,width,LINE);
    ctx.fillStyle="#19575b3d";ctx.fillRect(0,LINE,width,floorY-LINE);
    ctx.fillStyle="#efd1f677";ctx.fillRect(0,LINE-2,width,4);
    ctx.fillStyle="#f2defa";ctx.fillRect(0,LINE-.5,width,1);
    ctx.strokeStyle="#f2defaa0";ctx.lineWidth=1;
    for(const x of [width/2,width*.25,width*.75]){
      ctx.beginPath();ctx.moveTo(x,LINE-4);ctx.lineTo(x+6,LINE);ctx.lineTo(x,LINE+4);ctx.lineTo(x-6,LINE);ctx.closePath();ctx.stroke();
    }
    for(const g of glints){
      const f=Math.max(0,1-(elapsed()-g.at)/.20);
      ctx.globalAlpha=f*.8;ctx.fillStyle=g.entry?"#ffc4d5":"#a0fff0";
      ctx.fillRect(g.x-1,LINE-4,2,8);
    }
    ctx.restore();
  }
  return {tick,draw,cross,left,tier,entering};
}
