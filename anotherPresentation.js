/* Shared typewriter and the rift collapse. */
const ANOTHER_CLEAR_COINS=10, ANOTHER_CLEAR_XP=1000, ANOTHER_COLLAPSE_TIME=2.85;
function anotherTypewriter(line,onChange=()=>{}){
  const letters=Array.from(line);
  let count=0, carry=0;
  const text=()=>letters.slice(0,count).join("");
  const done=()=>count>=letters.length;
  function tick(dt){
    if(done())return;
    carry+=dt;
    while(!done()&&carry>=.045){
      carry-=.045;count++;
      playSfx(count%3===0?"anotherLetterHigh":"anotherLetter");
    }
    onChange(text(),done());
  }
  function reveal(){if(done())return false;count=letters.length;onChange(text(),true);return true;}
  return {tick,text,done,reveal};
}
function drawAnotherCollapse(ctx,remaining){
  const w=WORLD.width,h=WORLD.height;
  const p=Math.min(1,Math.max(0,1-remaining/ANOTHER_COLLAPSE_TIME));
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const shake=reduced?0:Math.sin(p*104)*p*8;
  const cx=w*.5+shake,cy=h*.42, tau=Math.PI*2;
  ctx.save();
  const dark=ctx.createRadialGradient(cx,cy,1,cx,cy,w*.55);
  dark.addColorStop(0,"#f2b6ff");dark.addColorStop(.20,"#593d86");dark.addColorStop(1,"#110820");
  ctx.globalAlpha=.25+p*.72;ctx.fillStyle=dark;ctx.fillRect(0,0,w,h);
  const seed=i=>(Math.sin(i*71+23)*7159)%1;
  ctx.globalAlpha=Math.max(0,.9-p*.39);
  for(let i=0;i<18;i++){
    const a=i/18*tau+seed(i)*.24;
    const extent=174+(i%6)*30, r=p*p*extent, slip=reduced?0:Math.sin(p*27+i)*p;
    ctx.beginPath();ctx.moveTo(cx,cy);
    for(let n=1;n<=5;n++){
      const k=n/5,ang=a+(seed(i*7+n)*.28+slip*.10)*k;
      ctx.lineTo(cx+Math.cos(ang)*r*k,cy+Math.sin(ang)*r*k*.74);
    }
    ctx.lineWidth=1+p*2.5;ctx.strokeStyle=i%3===0?"#f0d5ff":i%3===1?"#99efff":"#ff9dc6";ctx.stroke();
    if(i%2===0&&p>.26){
      const f=(p-.26)/.74,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.74;
      ctx.fillStyle=i%3===0?"#f1dcff":"#d9efff";ctx.beginPath();
      ctx.moveTo(x-9*f,y);ctx.lineTo(x+21*f,y-10);ctx.lineTo(x+7*f,y+17);ctx.closePath();ctx.fill();
    }
  }
  const white=Math.max(0,(p-.58)/.37);
  ctx.globalAlpha=Math.min(1,white**1.32);ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);
  ctx.restore();
}
