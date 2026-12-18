(()=>{"use strict";
const $=id=>document.getElementById(id), ink=$("ink"),ctx=ink.getContext("2d"),paper=$("paper"),pctx=paper.getContext("2d");
let frames=[blank()],active=0,tool="brush",drawing=false,last=null,onion=false,playing=false,timer=null,undoStack=[],redoStack=[];
function blank(){return {data:null};}
function snapshot(){return ink.toDataURL("image/png")}
function loadFrame(i){active=Math.max(0,Math.min(i,frames.length-1));ctx.clearRect(0,0,ink.width,ink.height);if(frames[active].data){let im=new Image();im.onload=()=>ctx.drawImage(im,0,0);im.src=frames[active].data;}renderOnion();renderFrames();$("frameLabel").textContent="Frame "+(active+1);$("hint").style.display=frames[active].data?"none":"block";}
function saveActive(){frames[active].data=snapshot();}
function renderOnion(){pctx.clearRect(0,0,paper.width,paper.height);if(onion&&active>0&&frames[active-1].data){let im=new Image();im.onload=()=>{pctx.clearRect(0,0,paper.width,paper.height);pctx.globalAlpha=.22;pctx.drawImage(im,0,0);pctx.globalAlpha=1};im.src=frames[active-1].data;}}
function renderFrames(){const box=$("frames");box.innerHTML="";frames.forEach((f,i)=>{let el=document.createElement("div");el.className="frame"+(i===active?" selected":"");let c=document.createElement("canvas");c.width=160;c.height=90;let x=c.getContext("2d");x.fillStyle="#e4e8ef";x.fillRect(0,0,160,90);if(f.data){let im=new Image();im.onload=()=>x.drawImage(im,0,0,160,90);im.src=f.data;}el.append(c);let sm=document.createElement("small");sm.textContent="Frame "+(i+1);el.append(sm);el.onclick=()=>{saveActive();loadFrame(i)};box.append(el)});$("frameCount").textContent=frames.length+" frame"+(frames.length===1?"":"s");}
function point(e){let r=ink.getBoundingClientRect();return {x:(e.clientX-r.left)*ink.width/r.width,y:(e.clientY-r.top)*ink.height/r.height}}
function begin(e){if(playing)return;e.preventDefault();saveUndo();drawing=true;last=point(e);ink.setPointerCapture?.(e.pointerId);ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=+$("size").value;ctx.strokeStyle=tool==="eraser"?"#000000":$("color").value;ctx.globalCompositeOperation=tool==="eraser"?"destination-out":"source-over";ctx.lineTo(last.x+.01,last.y+.01);ctx.stroke();}
function move(e){if(!drawing)return;e.preventDefault();let q=point(e);ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(q.x,q.y);ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=+$("size").value;ctx.strokeStyle=tool==="eraser"?"#000000":$("color").value;ctx.globalCompositeOperation=tool==="eraser"?"destination-out":"source-over";ctx.stroke();last=q;$("hint").style.display="none";}
function end(){if(!drawing)return;drawing=false;ctx.globalCompositeOperation="source-over";saveActive();renderFrames();}
function saveUndo(){undoStack.push(snapshot());if(undoStack.length>30)undoStack.shift();redoStack=[]}
function restore(data){ctx.clearRect(0,0,ink.width,ink.height);let im=new Image();im.onload=()=>{ctx.drawImage(im,0,0);saveActive();renderFrames()};im.src=data}
ink.addEventListener("pointerdown",begin);ink.addEventListener("pointermove",move);ink.addEventListener("pointerup",end);ink.addEventListener("pointercancel",end);ink.addEventListener("pointerleave",end);
document.querySelectorAll(".tool[data-tool]").forEach(b=>b.onclick=()=>{tool=b.dataset.tool;document.querySelectorAll(".tool[data-tool]").forEach(x=>x.classList.toggle("active",x===b))});
$("size").oninput=e=>$("sizeVal").textContent=e.target.value;
$("undoBtn").onclick=()=>{if(!undoStack.length)return;redoStack.push(snapshot());restore(undoStack.pop())};
$("redoBtn").onclick=()=>{if(!redoStack.length)return;undoStack.push(snapshot());restore(redoStack.pop())};
$("onionBtn").onclick=()=>{onion=!onion;$("onionBtn").classList.toggle("on",onion);$("onionBtn").textContent="◉ Onion skin: "+(onion?"On":"Off");renderOnion()};
$("addFrame").onclick=()=>{saveActive();frames.splice(active+1,0,blank());loadFrame(active+1);toast("New frame added")};
$("duplicateFrame").onclick=()=>{saveActive();frames.splice(active+1,0,{data:frames[active].data});loadFrame(active+1);toast("Frame duplicated")};
$("deleteFrame").onclick=()=>{if(frames.length===1){ctx.clearRect(0,0,ink.width,ink.height);saveActive();renderFrames();return}frames.splice(active,1);loadFrame(Math.min(active,frames.length-1));toast("Frame deleted")};
$("clearBtn").onclick=()=>{saveUndo();ctx.clearRect(0,0,ink.width,ink.height);saveActive();renderFrames();$("hint").style.display="block"};
$("playBtn").onclick=()=>{if(playing){stop();return}saveActive();playing=true;$("playBtn").textContent="Ⅱ Pause";$("playStatus").textContent="Playing";let idx=active;timer=setInterval(()=>{idx=(idx+1)%frames.length;loadFrame(idx)},1000/Math.max(1,Math.min(24,+$("fps").value||12)))};
function stop(){playing=false;clearInterval(timer);$("playBtn").textContent="▶ Play";$("playStatus").textContent="Stopped"}
$("fps").onchange=()=>{if(playing){stop();$("playBtn").click()}};
$("saveBtn").onclick=()=>{saveActive();let project={app:"AniStudio",version:1,width:960,height:540,fps:+$("fps").value||12,frames};let blob=new Blob([JSON.stringify(project)],{type:"application/json"});download(blob,"my-animation.anistudio");toast("Project saved")};
$("openBtn").onclick=()=>$("fileInput").click();
$("fileInput").onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let p=JSON.parse(await f.text());if(p.app!=="AniStudio"||!Array.isArray(p.frames))throw Error();stop();frames=p.frames;active=0;$("fps").value=p.fps||12;loadFrame(0);toast("Project opened")}catch{toast("Could not open this project file")}e.target.value=""};
$("newBtn").onclick=()=>{if(confirm("Start a new animation? Unsaved work will be lost.")){stop();frames=[blank()];active=0;undoStack=[];redoStack=[];loadFrame(0);toast("New project created")}};
$("exportBtn").onclick=()=>{saveActive();let c=document.createElement("canvas");c.width=960;c.height=540;let x=c.getContext("2d");x.fillStyle="#ffffff";x.fillRect(0,0,960,540);let im=new Image();im.onload=()=>{x.drawImage(im,0,0);c.toBlob(b=>download(b,"anistudio-frame-"+(active+1)+".png"))};im.src=frames[active].data||snapshot();toast("Exporting PNG…")};
$("fitBtn").onclick=()=>{ink.style.width="min(100%,960px)";toast("Canvas fitted")};
function download(blob,name){let a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}
let toastTimer;function toast(msg){let t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2200)}
loadFrame(0);
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
})();