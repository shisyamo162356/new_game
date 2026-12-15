/* ANOTHER / NORMAL 06–07: the odd-eyed bell duet. */
const ANOTHER_ORBIT_TIME=30;
function makeAnotherOddEyes(width,orbitCenter=null) {
  const TAU=2*Math.PI, HALF=3.35, RATE=.17;
  const style=[
    {rim:"#ff667e",light:"#ffe0df",shade:"#722a42",trail:"#ef5267"},
    {rim:"#ffda56",light:"#fff6bd",shade:"#74501c",trail:"#ffc742"}
  ];
  let age=0,next=.5,lastBeat=-1,jingleAt=.18,tap=0;
  const progressAt=t=>Math.max(0,Math.min(1,t/ANOTHER_ORBIT_TIME));
  const left=()=>Math.max(0,ANOTHER_ORBIT_TIME-age);
  function sample(t,side){
    if(orbitCenter){
      const center=orbitCenter(),sign=side===0?1:-1;
      // Integral of rising angular speed; positive angles turn clockwise on canvas.
      const lift=t*t/(2*ANOTHER_ORBIT_TIME),orbit=.95*t+1.48*lift;
      const ring=(side===0?Math.PI:0)+sign*orbit;
      const aim=side*Math.PI/6+sign*(1.55*t+2.7*lift);
      return {x:center.x+Math.cos(ring)*(side===0?108:86),
        y:center.y+Math.sin(ring)*(side===0?55:39),a:aim,inward:sign>0,u:orbit%TAU/TAU};
    }
    const leg=Math.floor(t/HALF),u=(t-leg*HALF)/HALF;
    const inward=leg%2===0,progress=inward?u:1-u;
    const ease=(1-Math.cos(progress*Math.PI))*.5;
    const near=31+(width/2-67)*ease;
    return {x:side===0?near:width-near,y:131-19*Math.sin(ease*Math.PI),
      a:progress*Math.PI*1.25+side*Math.PI/6,inward,u};
  }
  function tick(dt,emit,sfx){
    age=orbitCenter?Math.min(ANOTHER_ORBIT_TIME,age+dt):age+dt;
    const beat=orbitCenter?Math.floor((.95*age+.74*age*age/ANOTHER_ORBIT_TIME)/TAU):Math.floor(age/HALF);
    if(beat!==lastBeat){lastBeat=beat;sfx("pawBell",{volume:.52});}
    if(age>=jingleAt){
      const gain=.64+.22*progressAt(age);
      sfx("anotherBellShangLow",{volume:gain});
      sfx("anotherBellShangHigh",{volume:gain,delay:.024});
      jingleAt=age+(tap++%2===0?.12:orbitCenter?.5-.19*progressAt(age):.56);
    }
    while(age+1e-8>=next){
      const ramp=orbitCenter?progressAt(next):0;
      for(let side=0;side<2;side++){
        const b=sample(next,side),palette=style[side];
        for(let spoke=0;spoke<6;spoke++){
          const a=b.a+spoke*TAU/6, heavy=spoke%3===0;
          emit(b.x+13*Math.cos(a),b.y+13*Math.sin(a),a,(heavy?144:120)*(1+.47*ramp),heavy?6.6:4.9,palette.rim);
        }
      }
      next+=orbitCenter?.22-.105*ramp:RATE;
    }
  }
  function draw(ctx,reduced){
    if(orbitCenter){
      const {x,y}=orbitCenter();ctx.save();ctx.lineWidth=1;ctx.globalAlpha=.23;ctx.setLineDash([2,5]);
      for(const [i,[rx,ry]] of [[108,55],[86,39]].entries()){
        ctx.strokeStyle=style[i].rim;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.stroke();
      }
      ctx.restore();
    }
    for(let side=0;side<2;side++){
      const b=sample(age,side),p=style[side];
      ctx.save();
      if(!reduced){
        ctx.strokeStyle=p.trail;ctx.lineWidth=1.4;ctx.globalAlpha=.42;
        ctx.beginPath();ctx.moveTo(b.x,b.y);
        for(let i=1;i<=9;i++){
          const prior=sample(Math.max(0,age-i*.057),side);ctx.lineTo(prior.x,prior.y);
        }
        ctx.stroke();
      }
      ctx.translate(b.x,b.y);ctx.globalAlpha=1;
      const turn=age>0&&b.u<.13?1-b.u/.13:0;
      if(turn>0){
        ctx.globalAlpha=.48*turn;ctx.strokeStyle=p.light;ctx.lineWidth=1;
        ctx.beginPath();ctx.arc(0,0,17+22*(1-turn),0,TAU);ctx.stroke();ctx.globalAlpha=1;
      }
      ctx.save();ctx.rotate(b.a);
      ctx.strokeStyle=p.rim;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,16,-1.95,.22);ctx.stroke();
      const arrow=.22,dir=b.inward?1:-1,angle=dir>0?arrow:-1.95;
      const x=16*Math.cos(angle),y=16*Math.sin(angle);
      ctx.translate(x,y);ctx.rotate(angle+dir*Math.PI/2);
      ctx.fillStyle=p.light;ctx.beginPath();ctx.moveTo(3,0);ctx.lineTo(-2,-2.6);ctx.lineTo(-2,2.6);ctx.closePath();ctx.fill();
      ctx.restore();
      ctx.fillStyle=p.shade;ctx.strokeStyle=p.rim;ctx.lineWidth=1.35;
      ctx.beginPath();ctx.moveTo(-10,6);ctx.quadraticCurveTo(-7,4,-7,-2);
      ctx.quadraticCurveTo(-7,-10,0,-10);ctx.quadraticCurveTo(7,-10,7,-2);
      ctx.quadraticCurveTo(7,4,10,6);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle=p.light;ctx.beginPath();ctx.arc(0,8.5,2.4,0,TAU);ctx.fill();
      ctx.strokeStyle=p.light;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,-10,3,Math.PI,TAU);ctx.stroke();
      ctx.restore();
    }
  }
  return {tick,draw,left};
}
