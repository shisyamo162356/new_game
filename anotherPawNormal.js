/* ANOTHER normal 02 · Reference 24: 52 individual round bullets per paw. */
function makeAnotherPawNormal(){
  const pad=[[-13,3],[-10,-.6],[-7,-4],[-3.5,-6.5],[0,-7.4],[3.5,-6.5],[7,-4],[10,-.6],[13,3],[14,7],[12.9,10.5],[10,13],[6,13],[2.5,12.3],[-2.5,12.3],[-6,13],[-10,13],[-12.9,10.5],[-14,7],[-8,4],[-4.3,2],[0,1],[4.3,2],[8,4],[-7,8],[-2.3,7],[2.3,7],[7,8]];
  const points=pad.slice(), colors=["#ff91b1","#beabff","#ffd18d"];
  for(const [x,y,tilt] of [[-17,-7,-.54],[-7,-16,-.2],[7,-16,.2],[17,-7,.54]]){
    const c=Math.cos(tilt),s=Math.sin(tilt);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3+.245, dx=4.1*Math.cos(a),dy=5.1*Math.sin(a);
      points.push([x+dx*c-dy*s,y+dx*s+dy*c]);
    }
  }
  const random=(min,max)=>min+Math.random()*(max-min);
  const extraBands=[[.54,.88],[2.25,2.57]];
  let pending=[],wave=0,id=0,next=.13,nextCounter=0,counterQueue=0;
  function addWave(age,bands,counter){
    const order=bands.map((_,i)=>i);
    if(Math.random()<.5)order.reverse();
    for(const [i,lane] of order.entries()){
      const a=random(...bands[lane]);
      pending.push({at:age+i*(counter?.085:.115),a,speed:random(205,280),size:random(1.25,1.65),counter,
        tilt:(a-Math.PI/2)*.32+random(-.17,.17),color:counter?"#ff85aa":colors[(wave+lane)%3],id:++id});
    }
  }
  function retaliate(points){counterQueue+=points;}
  function tick(age,x,y,emit,cue,tier){
    if(age>=next){
      const bands=wave++%2===0?[[-.17,.37],[.92,2.22],[2.77,3.31]]:[[.25,.78],[.9,2.24],[2.36,2.89]];
      const extra=tier===1?[extraBands[wave%2]]:extraBands.slice(0,tier);
      addWave(age,[...bands,...extra].sort((a,b)=>a[0]-b[0]),false);
      next=age+random(.66,.80);
    }
    if(counterQueue>0&&age>=nextCounter){
      addWave(age,[[.30,.65],[1.23,1.91],[2.49,2.84]],true);
      counterQueue--;nextCounter=age+.40;
    }
    pending=pending.filter(p=>{
      if(age<p.at)return true;
      const c=Math.cos(p.tilt),s=Math.sin(p.tilt),cx=x+Math.cos(p.a)*40,cy=y+Math.sin(p.a)*40;
      for(const [dx,dy] of points)
        emit(cx+p.size*(dx*c-dy*s),cy+p.size*(dx*s+dy*c),p.a,p.speed,4.1,p.color,p.id,p.counter);
      cue();return false;
    });
  }
  return {tick,retaliate};
}
