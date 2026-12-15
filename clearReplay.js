
/* Local clear replays of the fight, with a game-only audio track when supported. */
const clearReplay=(()=>{
  const byId=id=>document.getElementById(id);
  const save=byId("replaySave"),status=byId("replayStatus");
  const playerVideo=byId("replayVideo"),list=byId("replayList");
  const hint=byId("replayArchiveStatus"),download=byId("replayDownload");
  const limit=192*1024*1024;
  let run=null,latest=null,saving=false,currentUrl=null,revision=0,generation=0;
  let dbPromise;
  function db(){
    if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
      const request=indexedDB.open("stompRush2.clearReplays.v1",1);
      request.onupgradeneeded=()=>request.result.createObjectStore("clears",{keyPath:"stage"});
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(Error("blocked"));
    }).catch(err=>{dbPromise=null;throw err;});
    return dbPromise;
  }
  async function records(mode,action){
    const d=await db();
    return new Promise((resolve,reject)=>{
      const tx=d.transaction("clears",mode);let request;
      try{request=action(tx.objectStore("clears"));}catch(err){reject(err);return;}
      tx.oncomplete=()=>resolve(request.result);
      tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error("aborted"));
    });
  }
  function closeArchive(){
    revision++;
    replayBadgeUI.renderPreview(false);
    playerVideo.pause();playerVideo.removeAttribute("src");playerVideo.load();playerVideo.hidden=true;
    download.hidden=true;download.removeAttribute("href");
    if(currentUrl)URL.revokeObjectURL(currentUrl);
    currentUrl=null;
  }
  function watch(record){
    if(currentUrl)URL.revokeObjectURL(currentUrl);
    currentUrl=URL.createObjectURL(record.blob);
    playerVideo.src=currentUrl;playerVideo.hidden=false;
    download.href=currentUrl;download.download=fileName(record);download.hidden=false;
  }
  const modeName=level=>ANOTHER_MODES[level]?.title||ANOTHER_MODES.contrary.title;
  const stageName=n=>n===2?"踏圧試験区":"原点の連戦";
  const fileName=r=>"STOMP_RUSH_2_"+(r.another?"ANOTHER_"+r.level:"STAGE"+r.stage)+"_"+new Date(r.at).toISOString().replace(/[:.]/g,"-")+"."+(r.blob.type.includes("mp4")?"mp4":"webm");
  function exportFile(r){
    const url=URL.createObjectURL(r.blob);
    const link=document.createElement("a");link.href=url;link.download=fileName(r);link.click();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  async function openArchive(developer=false){
    closeArchive();const token=revision;
    replayBadgeUI.renderPreview(developer);
    list.replaceChildren();hint.textContent="読み込み中…";
    try{
      const rows=await records("readonly",s=>s.getAll());
      if(token!==revision)return;
      hint.textContent=rows.length?"各ステージ・アナザーは難易度別に最新1本。対応ブラウザではゲーム音付き。":"保存済みリプレイはありません。クリア画面から保存できます。";
      for(const r of rows){
        const b=document.createElement("button");b.type="button";
        const level={easy:"イージー",normal:"ノーマル",hard:"ハード"}[r.level]||"";
        b.textContent=(r.another?"▶ ANOTHER":"▶ STAGE "+r.stage+" "+stageName(r.stage)+" / "+level)+" / "+new Date(r.at).toLocaleString("ja-JP");
        const audioLabel=typeof r.badges!=="object"||r.badges===null?"旧録画・バッジ未記録 / 無音":r.hasAudio?"ゲーム音付き":"無音";
        b.textContent+=" / "+audioLabel;
        b.setAttribute("aria-pressed","false");
        if(r.badges)replayBadgeUI.decorate(b,r.badges);
        if(r.another){
          const badge=document.createElement("span");badge.className="replay-badge another-difficulty-badge";
          badge.dataset.mode=r.level;badge.textContent=modeName(r.level);b.append(badge);
        }
        b.addEventListener("click",()=>{
          for(const item of list.querySelectorAll("button"))item.setAttribute("aria-pressed",String(item===b));
          watch(r);
        });
        list.append(b);
      }
    }catch{if(token===revision)hint.textContent="このブラウザでは保存済みリプレイを読み出せません。";}
  }
  function tell(message,allowed=false){status.textContent=message;save.disabled=!allowed;}
  function stop(r,keep){
    if(!r||r.done)return;
    clearTimeout(r.timer);r.done=true;r.keep=keep;
    if(run===r)run=null;
    if(r.rec.state!=="inactive")r.rec.stop();
    else r.stream.getTracks().forEach(t=>t.stop());
  }
  function begin(stage,level,test){
    leave();const token=++generation;latest=null;saving=false;save.hidden=test;
    tell("");
    if(test)return;
    let stream;
    try{
      const board=document.createElement("canvas");board.width=640;board.height=360;
      const boardCtx=board.getContext("2d",{alpha:false});
      stream=board.captureStream(30);
      const options={videoBitsPerSecond:850000};
      const audio=typeof gameReplayAudioTrack==="function"?gameReplayAudioTrack():null;
      const mimeFor=withAudio=> (withAudio?["video/webm;codecs=vp8,opus","video/webm","video/mp4"]:
        ["video/webm;codecs=vp8","video/webm","video/mp4"]).find(m=>MediaRecorder.isTypeSupported(m));
      if(audio)stream.addTrack(audio);
      let rec;
      try{
        const mime=mimeFor(!!audio);
        rec=new MediaRecorder(stream,{...options,...(audio?{audioBitsPerSecond:96000}:{}),...(mime?{mimeType:mime}:{})});
      }catch(err){
        if(!audio)throw err;
        stream.removeTrack(audio);audio.stop();
        const mime=mimeFor(false);
        rec=new MediaRecorder(stream,{...options,...(mime?{mimeType:mime}:{})});
      }
      const another=stage===ANOTHER_STAGE;
      const r={stage:another?"another:"+level:stage,another,level,board,boardCtx,stream,rec,chunks:[],bytes:0,at:0,lastFrame:-Infinity,done:false,keep:false};
      rec.ondataavailable=e=>{
        if(!e.data.size||(r.done&&!r.keep))return;
        r.bytes+=e.data.size;
        if(r.bytes>limit){r.chunks.length=0;r.keep=false;stop(r,false);if(token===generation)tell("録画の上限に達しました。");return;}
        r.chunks.push(e.data);
      };
      rec.onstop=()=>{
        r.stream.getTracks().forEach(t=>t.stop());
        if(r.keep&&r.chunks.length&&(r.another||token===generation)){
          const clip={stage:r.stage,another:r.another,level:r.level,at:r.at,badges:r.badges,hasAudio:r.stream.getAudioTracks().length>0,blob:new Blob(r.chunks,{type:rec.mimeType||"video/webm"})};
          if(token===generation)latest=clip;
          if(r.another){
            if(latest===clip)tell("難易度バッジ付きリプレイを保存中…");
            records("readwrite",s=>s.put(clip)).then(()=>{
              if(latest!==clip)return;
              save.dataset.export="yes";save.textContent="リプレイをダウンロード";
              tell("保存済み：クリアリプレイ → "+modeName(r.level),true);
            },()=>{
              if(latest!==clip)return;
              save.dataset.export="yes";save.textContent="リプレイをダウンロード";
              tell("ブラウザ内に保存できません。動画をダウンロードできます。",true);
            });
          }else tell("保存すると、このステージの前のリプレイを置き換えます。",true);
        }else if(r.keep&&token===generation){tell("リプレイ動画を作れませんでした。");}
        r.chunks.length=0;
      };
      rec.onerror=()=>{stop(r,false);if(token===generation)tell("録画に失敗しました。");};
      rec.start(1000);run=r;
    }catch{
      stream?.getTracks().forEach(t=>t.stop());
      tell("このブラウザでは録画を開始できません。");
    }
  }
  function leave(){
    if(run)stop(run,!!run.at);
  }
  function frame(source,state,badges){
    const r=run;if(!r)return;
    if(state==="title"||state==="gameover"){leave();return;}
    if(state==="pause"){if(r.rec.state==="recording")r.rec.pause();return;}
    if(r.rec.state==="paused")r.rec.resume();
    const now=performance.now();
    if(now-r.lastFrame>=31||(state==="win"&&!r.at)){
      r.boardCtx.drawImage(source,0,0,r.board.width,r.board.height);r.lastFrame=now;
      if(r.another){
        const c=r.boardCtx,name=modeName(r.level);
        c.save();c.textBaseline="middle";c.font="bold 12px sans-serif";
        const w=c.measureText(name).width+26;
        c.fillStyle="#160e2b";c.fillRect(8,8,w,24);
        c.strokeStyle="#f2b5ff";c.strokeRect(8.5,8.5,w-1,23);
        c.fillStyle="#ffe0ff";c.fillText("✦ "+name,15,20);c.restore();
      }
    }
    if(state==="win"&&!r.at){
      if(!badges){stop(r,false);return;}
      r.badges={noHeal:badges.noHeal===true,legit:badges.legit===true,noDamage:badges.noDamage===true};
      r.at=Date.now();tell("リプレイを準備中…");
      r.timer=setTimeout(()=>stop(r,true),450);
    }
  }
  save.addEventListener("click",async()=>{
    if(!latest||saving)return;
    const r=latest;saving=true;
    if(save.dataset.export==="yes"){
      exportFile(r);saving=false;return;
    }
    tell("保存中…");
    try{
      await records("readwrite",s=>s.put(r));
      if(latest===r)tell("保存しました。ステージ選択の「クリアリプレイ」から再生できます。");
    }catch{
      if(latest===r){
        save.dataset.export="yes";save.textContent="動画をダウンロード";
        tell("ブラウザ内に保存できません。動画ファイルをダウンロードできます。",true);
      }
    }finally{if(latest===r)saving=false;}
  });
  return {begin(stage,level,test){save.textContent="リプレイを保存";delete save.dataset.export;begin(stage,level,test);},frame,leave,openArchive,closeArchive};
})();
