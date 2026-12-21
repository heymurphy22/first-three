/* FIRST THREE — quick, kinetic editorial loading screen */
(function(){
  "use strict";
  const screen=document.getElementById("ft-loading-screen");
  if(!screen)return;
  const progress=document.getElementById("ft-loader-progress");
  const percent=document.getElementById("ft-loader-percent");
  const started=Date.now();
  const minimumDuration=1200;
  let loaded=document.readyState==="complete";
  let current=0;
  let finished=false;
  const flight=document.createElement("div");
  flight.className="ft-loader-flight";
  flight.setAttribute("aria-hidden","true");
  flight.innerHTML="<i></i><i></i><i></i><b>LIVE • DAILY BRIEFING</b><b>THE STORIES THAT MATTER</b>";
  screen.appendChild(flight);
  function paint(value){
    current=Math.max(current,Math.min(100,value));
    if(progress)progress.style.width=current+"%";
    if(percent)percent.textContent=Math.round(current)+"%";
  }
  const ticker=setInterval(function(){
    if(finished)return;
    const elapsed=Date.now()-started;
    const target=loaded?96:Math.min(88,18+elapsed/22);
    paint(Math.min(target,current+5));
  },55);
  function complete(){
    if(finished||!loaded||Date.now()-started<minimumDuration)return;
    finished=true;
    clearInterval(ticker);
    paint(100);
    screen.classList.add("ft-loading-exit");
    document.body.classList.remove("ft-loading-active");
    setTimeout(function(){screen.remove();},450);
  }
  function markLoaded(){loaded=true;paint(Math.max(current,94));complete();}
  if(loaded){setTimeout(markLoaded,0);}else{window.addEventListener("load",markLoaded,{once:true});}
  setTimeout(complete,minimumDuration);
  // External fonts or images must not block the site indefinitely.
  setTimeout(function(){if(!finished){loaded=true;complete();}},8000);
})();