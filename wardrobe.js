
const SR2_ACC_SLOTS=[["head","頭"],["face","顔"],["back","背中"]];
const SR2_ACCESSORIES=[
  {id:"wagahaiEars",slot:"head",name:"吾輩の猫耳",icon:"▲▲",color:"#ffa5cb",trophy:true,desc:"アナザー突破の証。赤紫の猫耳。見た目のみ。"},
  {id:"rushRibbon",slot:"head",name:"ラッシュ鉢巻",icon:"▰",color:"#ff837d",cost:1,desc:"赤い鉢巻。結び目が後ろになびく。"},
  {id:"brassCrown",slot:"head",name:"スクエア王冠",icon:"♛",color:"#ffce77",cost:2,desc:"四角い山が並ぶ、真鍮色の王冠。"},
  {id:"neonVisor",slot:"face",name:"ネオンバイザー",icon:"◈",color:"#bb8eff",cost:1,desc:"紫のバイザーに水色の光が走る。"},
  {id:"nightScarf",slot:"back",name:"ミッドナイトマフラー",icon:"▸",color:"#73bafc",cost:1,desc:"紺と水色のマフラー。進行方向と逆になびく。"}
];
// Cosmetics paint only. Geometry is 32 units wide; collision and gameplay never read this data.
function drawSr2Accessories(c,x,y,w,h,facing,loadout,behind=false){
  if(!loadout||(!loadout.head&&!loadout.face&&!loadout.back))return;
  c.save();
  c.translate(x+(facing<0?w:0),y);c.scale((facing<0?-1:1)*w/32,h/32);
  const box=(style,bx,by,bw,bh)=>{c.fillStyle=style;c.fillRect(bx,by,bw,bh);};
  const poly=(style,coords)=>{
    c.fillStyle=style;c.beginPath();c.moveTo(...coords[0]);
    for(const p of coords.slice(1))c.lineTo(...p);c.closePath();c.fill();
  };
  if(behind&&loadout.back==="nightScarf"){
    poly("#21476d",[[5,18],[-6,19],[-12,14],[-23,17],[-23,24],[-13,21],[-4,25],[6,24]]);
    poly("#6bb6ff",[[-23,17],[-12,14],[-6,19],[3,18],[3,21],[-6,22],[-13,18],[-23,20]]);
  }
  if(!behind){
    if(loadout.back==="nightScarf"){
      box("#174471",0,19,32,6);box("#88d6ff",1,18,29,2);box("#386596",1,24,27,1);
    }
    if(loadout.head==="rushRibbon"){
      poly("#e46c66",[[2,4],[-5,4],[-12,1],[-11,7],[-5,9],[2,8]]);
      poly("#fd9784",[[1,6],[-5,8],[-13,10],[-8,13],[-1,10],[3,9]]);
      box("#b64148",0,1,32,7);box("#ffb08e",1,1,31,2);box("#f58070",1,3,31,2);
    }else if(loadout.head==="brassCrown"){
      poly("#87603d",[[3,1],[1,-11],[7,-11],[7,-7],[12,-7],[12,-14],[19,-14],[19,-7],[24,-7],[24,-11],[31,-11],[29,1]]);
      poly("#ffe393",[[4,-2],[3,-10],[6,-10],[6,-6],[13,-6],[13,-13],[18,-13],[18,-6],[25,-6],[25,-10],[29,-10],[28,-2]]);
      box("#be7443",4,-3,24,3);box("#fff0c0",14,-10,3,3);
    }
    if(loadout.head==="wagahaiEars"){
      for(const dx of [3,19]){
        poly("#422447",[[dx-2,2],[dx-1,-15],[dx+4,-16],[dx+13,-3],[dx+12,3]]);
        poly("#dd668f",[[dx,1],[dx,-13],[dx+3,-13],[dx+10,-2],[dx+10,1]]);
        poly("#ffc5d6",[[dx+2,0],[dx+2,-9],[dx+8,-1]]);
      }
    }
    if(loadout.face==="neonVisor"){
      box("#201736",3,7,29,9);box("#8a63cc",5,8,25,6);
      box("#bbfaff",19,9,10,3);box("#f0c5ff",6,8,11,1);box("#5688ac",1,9,3,4);
    }
  }
  c.restore();
}
function paintSr2WardrobePreview(canvas,loadout){
  const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
  c.clearRect(0,0,w,h);c.fillStyle="#101f33";c.fillRect(0,0,w,h);
  c.strokeStyle="#284257";c.lineWidth=1;
  for(let x=0;x<w;x+=24){c.beginPath();c.moveTo(x+.5,0);c.lineTo(x+.5,h);c.stroke();}
  for(let y=0;y<h;y+=24){c.beginPath();c.moveTo(0,y+.5);c.lineTo(w,y+.5);c.stroke();}
  c.fillStyle="#4c7489";c.fillRect(25,h-25,w-50,1);
  const size=80,x=(w-size)/2,y=h-26-size;
  drawSr2Accessories(c,x,y,size,size,1,loadout,true);
  c.fillStyle="#7ef5e1";c.fillRect(x,y,size,size);
  c.fillStyle="#0b1020";c.fillRect(x+size*23/32,y+size/4,size*5/32,size*5/32);
  drawSr2Accessories(c,x,y,size,size,1,loadout);
}
