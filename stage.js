// ステージの描画のみ。床の判定座標は初代と同じ。
const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const WORLD = Object.freeze({width:640,height:360});
const floor = { x: 0, y: 320, w: 640, h: 40 };

const backdrop = document.createElement("canvas");
let dirtyRenderSize=true,lastDpr=0;
new ResizeObserver(()=>{dirtyRenderSize=true;}).observe(canvas);
function syncRenderSize(){
  const dpr=Math.min(3,window.devicePixelRatio||1);
  if(!dirtyRenderSize&&lastDpr===dpr)return;
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  dirtyRenderSize=false;lastDpr=dpr;
  const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
  if(w===canvas.width&&h===canvas.height&&backdrop.width===w&&backdrop.height===h)return;
  canvas.width=w;canvas.height=h;
  ctx.setTransform(w/WORLD.width,0,0,h/WORLD.height,0,0);
  ctx.imageSmoothingEnabled=false;
  backdrop.width=w;backdrop.height=h;
  paintBackdrop(w/WORLD.width,h/WORLD.height);
}
function paintBackdrop(sx,sy){
  const bg = backdrop.getContext("2d");
  bg.setTransform(sx,0,0,sy,0,0);
  const shade = bg.createLinearGradient(0,0,0,floor.y);
  shade.addColorStop(0,"#0f192a");
  shade.addColorStop(1,"#192b41");
  bg.fillStyle=shade;
  bg.fillRect(0,0,640,360);
  bg.strokeStyle="#253751";
  bg.lineWidth=1;
  bg.beginPath();
  for(let x=20;x<640;x+=40){bg.moveTo(x+.5,0);bg.lineTo(x+.5,320);}
  for(let y=24;y<320;y+=32){bg.moveTo(0,y+.5);bg.lineTo(640,y+.5);}
  bg.stroke();
  bg.fillStyle="#131e2f";bg.fillRect(0,320,640,40);
  bg.fillStyle="#567d8d";bg.fillRect(0,320,640,2);
  bg.fillStyle="#1f3249";
  for(let i=0;i<16;i++){bg.fillRect(i*40+1,325,38,26);}
  bg.fillStyle="#51677f";
  for(let i=0;i<16;i++){bg.fillRect(i*40+5,344,3,3);}
  bg.strokeStyle="#78adac49";bg.strokeRect(5.5,5.5,629,308);
}
function drawStage() {
  ctx.drawImage(backdrop,0,0,WORLD.width,WORLD.height);
}
