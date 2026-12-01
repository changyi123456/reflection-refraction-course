(function(){
  'use strict';
  if(window.parent!==window&&new URLSearchParams(location.search).get('embedded')==='1')document.documentElement.classList.add('home-embedded');
  window.lucide?.createIcons();
  let ready=false;
  function revealHash(){
    if(!ready)return;
    let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}
    const target=document.getElementById(id||'top');
    if(target)window.CoursePager?.reveal(target);
  }
  window.addEventListener('hashchange',revealHash);
  window.addEventListener('coursepagerready',()=>{ready=true;revealHash();});
  window.addEventListener('message',e=>{if(e.source===window.parent&&e.data?.type==='optics-shell-route')requestAnimationFrame(revealHash);});
})();
