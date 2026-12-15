
/* Another: "Ask the Shadow About the Second Tail".
   The mantle is independent: these silhouettes consist only of live round bullets. */
function makeAnotherSpellTail(){
  const intervals=[3.20,2.72,2.28,1.86];
  const lanes=[2,2,2,4];
  const palette=["#ff5c85","#b97bf6","#ff90ae","#867cf7"];
  let t=0,nextVolley=.38,serial=0,lastVolley=null,previousTier=0;
  let streams=[];
  function begin(time,tier){
    const side=serial++%2===0?1:-1;
    for(let i=0;i<lanes[tier];i++){
      const mirror=i%2===0?side:-side, second=i>=2;
      // The shadow goes to the other side after a short beat. Secondary pairs stay wider.
      const lag=[0,.27,.14,.42][i], interval=i%2===0?.058:.066;
      const count=second?15:20;
      streams.push({i,n:0,next:time+lag,mirror,interval,count,serial});
    }
  }
  function tick(dt,origin,tier,emit){
    if(!(dt>0)||!origin||!Number.isFinite(origin.x)||!Number.isFinite(origin.y))return;
    tier=Math.max(0,Math.min(3,Math.floor(tier)||0));
    t+=Math.min(dt,.12);
    if(tier!==previousTier){
      if(lastVolley!==null)nextVolley=Math.min(nextVolley,Math.max(t,lastVolley+intervals[tier]));
      previousTier=tier;
    }
    if(t>=nextVolley){
      lastVolley=nextVolley;
      begin(nextVolley,tier);
      nextVolley+=intervals[tier];
    }
    for(const s of streams){
      while(s.n<s.count&&t+1e-8>=s.next){
        const {i,mirror,n}=s, ghost=i%2!==0, outer=i>=2;
        const offset=(n%4===0?.014:-.005)+.017*Math.sin(s.serial*1.9);
        const bend=(ghost?.43:.51)+(outer?-.20:0)+offset;
        const angle=mirror>0?bend:Math.PI-bend;
        const velocity=(ghost?218:232)+(outer?44:0);
        const curl=mirror*((ghost?1.63:1.83)-(outer?.36:0));
        const swing=mirror*(outer?.23:.35);
        emit(
          origin.x+mirror*(outer?9:6),origin.y+5,angle,velocity,palette[i],
          n%5===0?(outer?3.25:3.55):(outer?2.7:3.0),
          {tailLane:i,tailIndex:n,tailCurl:curl,tailSwing:swing,tailFreq:2.85,tailPhase:ghost?.75:0}
        );
        s.n++;s.next+=s.interval;
      }
    }
    streams=streams.filter(s=>s.n<s.count);
  }
  return {tick};
}
