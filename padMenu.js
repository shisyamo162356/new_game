
/* Standard-layout Gamepad navigation, separate from combat bindings. */
const padMenu=(()=>{
  let scopeBefore=null, direction="", next=0;
  const selector="button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),summary,video[controls]";
  function scope(){
    if(document.body.dataset.boot!=="ready")return document.getElementById("bootGate");
    if(gameState==="pause")return document.getElementById("pauseActions");
    if(gameState==="win"||gameState==="gameover")return document.getElementById("resultActions");
    if(gameState==="title")return document.querySelector("#campaignDeck [data-screen]:not([hidden])");
    return null;
  }
  function nodes(box){return [...box.querySelectorAll(selector)].filter(n=>!n.closest("[hidden],[inert]")&&n.getClientRects().length);}
  function focus(el,reveal=true){
    if(!el)return;
    el.focus({preventScroll:true});
    if(reveal)el.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});
  }
  function move(box,dx,dy){
    const list=nodes(box), cur=document.activeElement;
    if(!list.includes(cur)){focus(list[0]);return;}
    if(dx&&cur.matches('input[type=range]')){
      if(dx>0)cur.stepUp(5);else cur.stepDown(5);
      cur.dispatchEvent(new Event("input",{bubbles:true}));cur.dispatchEvent(new Event("change",{bubbles:true}));
      return;
    }
    if(dx&&cur.matches("select")){
      const at=cur.selectedIndex+dx;
      if(at>=0&&at<cur.options.length){cur.selectedIndex=at;cur.dispatchEvent(new Event("change",{bubbles:true}));}
      return;
    }
    if(dx&&box.dataset.screen==="ships"&&cur.closest(".ship-rail,.ship-rail-controls")){
      campaignUI.shiftShip(dx);return;
    }
    const place=n=>{const r=n.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];};
    const [x,y]=place(cur);
    let best=null, score=Infinity;
    for(const n of list){
      if(n===cur)continue;
      const [a,b]=place(n), primary=dx?(a-x)*dx:(b-y)*dy, off=dx?Math.abs(b-y):Math.abs(a-x);
      if(primary<3)continue;
      const s=primary+off*2.45+(off>primary*2.6?80:0);
      if(s<score){best=n;score=s;}
    }
    if(!best&&dy){
      const i=list.indexOf(cur), j=i+dy;
      if(j>=0&&j<list.length)best=list[j];
    }
    if(!best&&dx&&box.dataset.screen==="stages"){
      const button=document.getElementById(dx<0?"stagePrev":"stageNext");
      if(!button.disabled){button.click();return;}
    }
    focus(best);
  }
  function accept(box){
    const list=nodes(box), cur=document.activeElement;
    if(box.id==="bootGate"){list[0]?.click();return;}
    if(!list.includes(cur)){focus(list[0]);return;}
    if(cur.matches("video")){if(cur.paused)cur.play().catch(()=>{});else cur.pause();return;}
    if(cur.matches('select,input[type=range],input:not([type=checkbox])'))return;
    cur.click();
  }
  function back(box){
    if(box.id==="bootGate")return;
    if(gameState==="pause"){toggleGamePause();return;}
    if(gameState==="win"||gameState==="gameover"){document.getElementById("resultStages")?.click();return;}
    document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",code:"Escape",bubbles:true}));
  }
  function reset(){
    direction="";next=0;scopeBefore=null;delete document.body.dataset.padUi;
  }
  function update({x=0,y=0,held=[],pressed=[]}={}){
    const box=scope();
    if(!box||document.body.dataset.boot==="starting"){reset();return false;}
    const h=new Set(held), p=new Set(pressed);
    let dx=(h.has(15)||p.has(15)?1:0)-(h.has(14)||p.has(14)?1:0);
    let dy=(h.has(13)||p.has(13)?1:0)-(h.has(12)||p.has(12)?1:0);
    if(!dx&&!dy&&Math.max(Math.abs(x),Math.abs(y))>=.53){
      if(Math.abs(x)>Math.abs(y))dx=Math.sign(x);else dy=Math.sign(y);
    }
    if(dx&&dy){if(Math.abs(x)>Math.abs(y))dy=0;else dx=0;}
    const key=dx?"x"+dx:dy?"y"+dy:"", now=performance.now();
    const changed=scopeBefore!==box;
    if(changed&&scopeBefore&&key&&direction===key)next=now+310;
    scopeBefore=box;
    const action=Boolean(key||p.has(0)||p.has(1)||p.has(4)||p.has(5)||(box.id==="bootGate"&&p.has(9)));
    if(!action){direction="";return false;}
    document.body.dataset.padUi="active";
    if(p.has(1)){back(box);return true;}
    if(p.has(0)||(box.id==="bootGate"&&p.has(9))){
      accept(box);
      const after=scope();
      if(after&&after!==box)focus(nodes(after)[0],false);
      return true;
    }
    if((p.has(4)||p.has(5))&&box.dataset.screen==="stages"){
      const button=document.getElementById(p.has(4)?"stagePrev":"stageNext");
      if(!button.disabled)button.click();
      return true;
    }
    if(p.has(4)||p.has(5)){move(box,p.has(4)?-1:1,0);return true;}
    if(key&&(key!==direction||now>=next)){
      const repeat=key===direction;
      direction=key;next=now+(repeat?105:310);
      move(box,dx,dy);
    }
    return true;
  }
  document.addEventListener("pointerdown",reset,true);
  document.addEventListener("keydown",e=>{if(e.isTrusted)reset();},true);
  return {update,reset};
})();
