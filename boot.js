
/* A fresh launch opens the power gate once; returning from battle does not. */
(() => {
  const button=document.getElementById("bootStart"),gate=document.getElementById("bootGate"),
    cabinet=document.querySelector(".cabinet"),body=document.body;
  button.addEventListener("click",()=>{
    if(body.dataset.boot!=="pending")return;
    body.dataset.boot="starting";
    // Keep media play in the click stack, without waiting for the animation.
    unlockGameAudio();
    playMenuCue("boot");
    const finish=()=>{
      gate.hidden=true;
      body.dataset.boot="ready";
      cabinet.inert=false;
      document.querySelector('.front [tabindex="-1"]').focus({preventScroll:true});
    };
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)finish();
    else setTimeout(finish,1090);
  });
})();
