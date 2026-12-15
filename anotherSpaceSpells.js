/* ANOTHER: Space Cat flight backdrop and the overlapping pages of reference 22. */
function makeAnotherSpace(width,height,reduced){
  let age=0;
  const stars=Array.from({length:125},(_,i)=>({
    x:((i*173+i*i*7)%997)/997*width,y:((i*103+i*i*11)%991)/991*height,
    r:i%19===0?1.3:i%4===0?.85:.52, layer:i%3+1, glow:i%7===0
  }));
  let nebula;
  function draw(ctx){
    ctx.save();
    if(!nebula){
      nebula=ctx.createLinearGradient(0,height,width,0);
      nebula.addColorStop(0,"#090a21");nebula.addColorStop(.48,"#221345");nebula.addColorStop(1,"#0a1835");
    }
    ctx.fillStyle=nebula;ctx.fillRect(0,0,width,height);
    const t=reduced()?0:age;
    ctx.save();ctx.translate(width*.64,height*.42);
    ctx.rotate(-.36);
    const mist=ctx.createRadialGradient(0,0,4,0,0,195);
    mist.addColorStop(0,"#966aff42");mist.addColorStop(.48,"#6d68ce25");mist.addColorStop(1,"#654dc000");
    ctx.scale(1.85,.48);ctx.fillStyle=mist;ctx.fillRect(-195,-195,390,390);
    ctx.restore();
    for(const s of stars){
      const x=(s.x+width-(t*s.layer*1.75)%width)%width;
      const y=(s.y+t*s.layer*.45)%height;
      ctx.globalAlpha=.24+s.layer*.15+(s.glow?.12*Math.sin(t*2+x):0);
      ctx.fillStyle=s.glow?"#dcbcff":"#c3e9ff";
      ctx.fillRect(x,y,s.r,s.r);
      if(s.glow&&s.r>1){ctx.fillRect(x-2,y+.4,5,.55);ctx.fillRect(x+.4,y-2,.55,5);}
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle="#a99eff48";ctx.strokeRect(1.5,1.5,width-3,height-3);
    ctx.restore();
  }
  return {tick:dt=>{age+=dt;},draw};
}

function drawAnotherLift(ctx,player,ground,p,reduced){
  const x=player.x+player.w/2,y=player.y+player.h;
  const path=Math.max(0,ground-y),fade=1-p*p;
  ctx.save();
  ctx.strokeStyle="#aaa1e6";ctx.globalAlpha=.53*fade;
  ctx.beginPath();ctx.moveTo(0,ground+.5);ctx.lineTo(WORLD.width,ground+.5);ctx.stroke();
  ctx.strokeStyle="#dbc3ff";ctx.globalAlpha=.61*fade;ctx.lineWidth=1.25;
  ctx.beginPath();ctx.ellipse(x,ground,22+p*15,4.2+p*5,0,0,Math.PI*2);ctx.stroke();
  if(!reduced&&path>0){
    for(let i=0;i<12;i++){
      const f=(i/12+p*1.32)%1;
      const dx=Math.sin(i*2.4+p*4)*(.34+.66*f)*19;
      ctx.globalAlpha=fade*(.22+.42*f);
      ctx.fillStyle=i%3===0?"#ffe8c5":"#d5b8ff";
      ctx.fillRect(x+dx,ground-path*f,1.6+i%2*.6,1.6+i%2*.6);
    }
  }
  ctx.restore();
}

const ANOTHER_PAGE_TIME=60;
const ANOTHER_PAGE_EDGE=240;
function makeAnotherPages(width,height,duration=ANOTHER_PAGE_TIME){
  const tau=2*Math.PI;
  const textRows=["月の裏で頁をめくる","窓をすぎる星の足音","猫は行間に息をひそめ","栞だけが覚えている","夜の余白を拾い集め","星図の隙間を渡る"];
  const marks=Array.from("＊・：◇※＋†○⋆×◈");
  const colors=["#d5c8ff","#a9d4fc","#efd2f6","#c5bcf3"];
  let age=0, next=.55, page=0, rows=[], bookmark=[], marked=null, retainUntil=0, lastTurn=-10;
  const left=()=>Math.max(0,duration-age);
  const progress=()=>Math.min(1,age/duration);
  const interval=()=>3.45-1.57*progress();
  function turn(emit,sfx){
    for(const b of bookmark){if(b.owner==="enemy")b.alive=false;}
    bookmark=[];
    for(const row of rows)for(const b of row.dots){
      if(!b.alive||b.owner!=="enemy")continue;
      const x=b.x+b.w/2,y=b.y+b.h/2;
      if(row===marked&&x>3&&x<width-3&&y>3&&y<height-3){
        b.vx=b.vy=0;b.pageBookmark=true;b.forgeTint="#ffcd83";bookmark.push(b);
      }else b.alive=false;
    }
    rows=[];marked=null;
    retainUntil=age+Math.max(.88,interval()*.48);
    lastTurn=age;
    // An open book alternates horizontal sentences, vertical columns and note marks.
    const kind=page%6, vertical=kind===1||kind===3||kind===4;
    const flip=kind===2||kind===3;
    const speed=113+47*progress();
    const ratio=progress();
    const rowCount=ratio<.37?3:ratio<.63?4:ratio<.85?5:6;
    const leading=43-4*progress();
    const across=vertical?height:width, along=vertical?width:height;
    for(let r=0;r<rowCount;r++){
      const row={dots:[],vertical};rows.push(row);
      const main=flip?along+12+r*leading:-12-r*leading;
      const stagger=((page*61+r*43)%111)-55;
      const gap=across*(.25+((page*13+r*17)%53)/100);
      const spacing=vertical?28:29, gapHalf=vertical?48:58;
      const letters=Array.from(textRows[(page+r)%textRows.length]);
      let i=0;
      const spawn=(cross,glyph,size)=>{
        const v=flip?-speed:speed;
        const b=emit(vertical?main:cross,vertical?cross:main,vertical?(flip?Math.PI:0):(flip?-Math.PI/2:Math.PI/2),
          Math.abs(v),size,colors[(r+page)%colors.length]);
        b.pageGlyph=glyph;b.pageFont=14;row.dots.push(b);
      };
      for(let s=12+stagger*.2;s<across-5;s+=spacing,i++){
        if(Math.abs(s-gap)<gapHalf||((i+r*2+page)%12===8))continue;
        const useSymbol=kind===5||(progress()>.32&&(i+page+r)%7===0);
        const cross=s+(kind===5?8*Math.sin(i*.77+page):0);
        spawn(cross,useSymbol?marks[(i+r+page)%marks.length]:letters[i%letters.length],useSymbol?8.1:8.6);
      }
    }
    page++;next=age+interval();sfx("chargeMid",{volume:.48});
  }
  function chooseBookmark(){
    let best=null,nearest=Infinity;
    for(const row of rows){
      const live=row.dots.find(b=>b.alive&&b.owner==="enemy");
      if(!live)continue;
      const axis=row.vertical?live.x+live.w/2:live.y+live.h/2,extent=row.vertical?width:height;
      if(axis<extent*.18||axis>extent*.79)continue;
      const distance=Math.abs(axis-extent*(.34+(page%3)*.13));
      if(distance<nearest){best=row;nearest=distance;}
    }
    if(!best)return;
    marked=best;
    for(const b of marked.dots){if(b.owner==="enemy"){b.pageMarked=true;b.forgeTint="#ffcd83";}}
  }
  function tick(dt,emit,sfx){
    age=Math.min(duration,age+dt);
    if(age>=retainUntil&&bookmark.length){
      for(const b of bookmark)if(b.owner==="enemy")b.alive=false;
      bookmark=[];
    }
    if(!marked&&next-age<=.51)chooseBookmark();
    if(age+1e-8>=next&&left()>.68)turn(emit,sfx);
  }
  function draw(ctx,reduced){
    ctx.save();
    const inset=10, gather=Math.min(1,age*2);
    ctx.globalAlpha=gather;
    ctx.fillStyle="#42315d64";ctx.fillRect(inset,inset,width/2-inset-2,height-2*inset);
    ctx.fillStyle="#69609943";ctx.fillRect(width/2+2,inset,width/2-inset-2,height-2*inset);
    ctx.strokeStyle="#bdaee865";ctx.strokeRect(inset+.5,inset+.5,width-2*inset-1,height-2*inset-1);
    ctx.fillStyle="#cbb8f559";ctx.fillRect(width/2-.6,inset,1.2,height-2*inset);
    const fold=(age-lastTurn)/.54;
    if(!reduced&&fold>=0&&fold<1){
      const x=inset+(width-2*inset)*fold;
      ctx.fillStyle="#f0c5ff2a";ctx.fillRect(x-12,inset,24,height-2*inset);
      ctx.fillStyle="#f1d7ff91";ctx.fillRect(x-1,inset,2,height-2*inset);
    }
    const line=bookmark.length?bookmark:marked?.dots;
    const live=line?.filter(b=>b.alive&&b.owner==="enemy"&&b.x>=0&&b.x<width&&b.y>=0&&b.y<height);
    if(live?.length){
      const a=live[0],b=live[live.length-1],x=a.x+a.w/2,y=a.y+a.h/2;
      ctx.strokeStyle="#f9b96a79";ctx.lineWidth=1;ctx.setLineDash([2,7]);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(b.x+b.w/2,b.y+b.h/2);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle="#ffba75";ctx.beginPath();ctx.arc(x,y,3.2,0,tau);ctx.fill();
    }
    ctx.restore();
  }
  return {tick,draw,left,page:()=>page};
}
