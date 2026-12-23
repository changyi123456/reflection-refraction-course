(()=>{
'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const doc=document.body, book=doc.classList.contains('book'),project=doc.classList.contains('project'),practice=doc.classList.contains('practice');
const prefix='physics-20261223-'+doc.dataset.unit+(project?'-teacher':practice?'-practice':'-student');
let memory={};
if(!project)try{memory=JSON.parse(localStorage.getItem(prefix))||{}}catch{}
function save(){
 if(project||!$('#saved'))return;
 try{localStorage.setItem(prefix,JSON.stringify(memory));$('#saved').textContent='已暫存'}
 catch{$('#saved').textContent='未儲存'}
}
const dialog=$('#view'),content=$('#content');
$('#close').onclick=()=>dialog.close();
dialog.onclose=()=>content.replaceChildren();
all('[data-model],[data-photo]').forEach(button=>button.onclick=()=>{
 const img=button.querySelector('img'),el=document.createElement(img?'img':'iframe');
 if(img){el.src=img.src;el.alt=img.alt;el.onclick=()=>el.classList.toggle('large')}
 else{el.title=button.textContent;el.src='../../media/source/'+button.dataset.model+'.html'}
 $('.view-bar b').textContent=img?img.alt:el.title;
 content.replaceChildren(el);dialog.showModal();
});
all('audio').forEach(a=>a.onplay=()=>all('audio').forEach(b=>{if(a!==b)b.pause()}));
const sections=all(book?'.book-page':'.lesson-stage');
if(!sections.length)return;
const main=$('main'),prev=$('#book-prev'),next=$('#book-next'),pick=$('.pager select');
let current=0;
function show(page){
 if(!(page>=0&&page<sections.length))return;
 all('audio').forEach(a=>a.pause());
 current=page;pick.value=page;
 sections.forEach((s,i)=>{s.hidden=i!==page;s.classList.toggle(book?'is-active':'is-visible',!s.hidden)});
 prev.disabled=page===0;next.disabled=page===sections.length-1;
 $('.pg-count').textContent=(page+1)+' / '+sections.length;
 if(book)history.replaceState(null,'','#p='+page);
 all('[data-recall]').forEach(p=>{let key=p.dataset.recall;p.textContent=($('[data-key="'+key+'"]')?.getAttribute('aria-label')||'')+'　'+(memory[key]||'—')});
 main.scrollTop=0;paintAll();
 document.dispatchEvent(new Event(book?'forest-page-changed':'light-reader-page'));
}
prev.onclick=()=>show(current-1);next.onclick=()=>show(current+1);pick.onchange=()=>show(+pick.value);
if($('#start'))$('#start').onclick=next.onclick;
document.addEventListener('keydown',e=>{
 if(dialog.open||e.target.closest('input,textarea,select,audio,[contenteditable]')||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='ArrowLeft')prev.click();if(e.key==='ArrowRight')next.click();
});
all('td').forEach(td=>td.dataset.title=td.closest('table').tHead.rows[0].cells[td.cellIndex].textContent);
all('[data-key]').forEach(el=>{
 const key=el.dataset.key,radio=el.type==='radio';
 if(radio)el.checked=memory[key]===el.value;else el.value=memory[key]||'';
 if(project){el.disabled=true;return}
 el.oninput=()=>{memory[key]=el.value;save()};
});
function lock(s){
 const button=s.querySelector('.savefirst');
 button.textContent='已保留首次作答';button.disabled=true;
 s.querySelectorAll('.initial [data-key]').forEach(el=>el.disabled=true);
 s.querySelector('.review').hidden=false;
 s.querySelectorAll('.pad').forEach(p=>p.dataset.rev='1');
 s.querySelector('.feedback').textContent='';
}
all('.savefirst').forEach(btn=>{
 const s=btn.closest('section'),key=s.id;
 if(memory[key+'saved'])lock(s);
 btn.onclick=()=>{
  if(!memory[key]?.trim()||[...s.querySelectorAll('.pad')].some(p=>!memory['ink'+p.dataset.pad+'0']?.length)){
   s.querySelector('.feedback').textContent='請先完成首次作答';return
  }
  memory[key+'saved']=true;lock(s);paintAll();save();
 };
});
const pads=[];
function paintAll(){pads.forEach(draw=>draw())}
function strokePaths(stroke,w,h){
 const list=Array.isArray(stroke)?stroke:stroke.points;
 if(!list.length)return [];
 if(list.length===1||stroke.tool==='dot'){
  const [x,y]=list[0];
  return [Array.from({length:13},(_,i)=>[x+.004*Math.cos(i*Math.PI/6),y+.004*w/h*Math.sin(i*Math.PI/6)])]
 }
 if(!stroke.tool||stroke.tool==='pen')return [list];
 const [a,b]=list[0],[c,d]=list.at(-1),dx=(c-a)*w,dy=(d-b)*h,dist=Math.hypot(dx,dy);
 if(stroke.tool==='arrow'){
  const theta=Math.atan2(dy,dx),length=Math.min(dist*.45,Math.max(10,w*.032));
  const wing=t=>[c-length*Math.cos(theta+t)/w,d-length*Math.sin(theta+t)/h];
  return [list,[wing(.46),[c,d],wing(-.46)]]
 }
 if(stroke.tool==='dash'){
  const count=Math.max(1,Math.round(dist/(w*.037)));
  const point=t=>[a+t*(c-a),b+t*(d-b)];
  return Array.from({length:count},(_,i)=>[point(i/count),point((i+.6)/count)])
 }
 return [list]
}
all('.pad').forEach(p=>{
 const canvas=p.querySelector('canvas'),ctx=canvas.getContext('2d'),key='ink'+p.dataset.pad,undo=p.querySelector('[data-undo]');
 const controls=document.createElement('div');controls.className='draw-tools';
 const holder=p.parentElement;
 const tool=document.createElement('select');tool.setAttribute('aria-label','作圖工具');
 for(const [id,name] of Object.entries({pen:'手寫',line:'實線',dash:'虛線',arrow:'箭頭',dot:'標點',erase:'橡皮擦'}))tool.add(new Option(name,id));
 const clear=document.createElement('button'),zoom=document.createElement('button');clear.textContent='清除本圖';zoom.textContent='放大作圖';
 controls.append(tool,undo,clear,zoom);p.querySelector('.padbar').after(controls);
 let stroke=null;const history=[[],[]];
 function strokes(){return memory[key+p.dataset.rev]??=[]}
 function remember(){const stack=history[+p.dataset.rev];stack.push(strokes().slice());if(stack.length>80)stack.shift()}
 function paint(){
  if(p.closest('section')?.hidden)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const scale=Math.min(3,devicePixelRatio||1);
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  ctx.scale(scale,scale);ctx.lineWidth=Math.max(2,w/240);ctx.lineJoin=ctx.lineCap='round';
  for(let layer=0;layer<=+p.dataset.rev;layer++){
   ctx.strokeStyle=layer?'#068641':'#2534ae';
   for(const item of memory[key+layer]||[])for(const path of strokePaths(item,w,h)){
    ctx.beginPath();for(const [x,y] of path)ctx.lineTo(x*w,y*h);ctx.stroke()
   }
  }
  undo.disabled=!strokes().length&&!history[+p.dataset.rev].length;clear.disabled=!strokes().length;
 }
 pads.push(paint);new ResizeObserver(paint).observe(canvas);
 function point(e){
  const r=canvas.getBoundingClientRect(),X=e.clientX-r.x,Y=e.clientY-r.y;
  const xy=[+(X/r.width).toFixed(4),+(Y/r.height).toFixed(4)];
  if(stroke.tool==='erase'){
   const hit=(a,b)=>{
    let x=a[0]*r.width,y=a[1]*r.height,u=b[0]*r.width-x,v=b[1]*r.height-y;
    const t=Math.max(0,Math.min(1,((X-x)*u+(Y-y)*v)/(u*u+v*v||1)));
    return Math.hypot(X-x-t*u,Y-y-t*v)<10
   };
   const list=strokes();let idx=list.findLastIndex(it=>strokePaths(it,r.width,r.height).some(path=>path.some((pt,i)=>hit(pt,path[i-1]||pt))));
   if(idx>=0)list.splice(idx,1)
  }else if(stroke.tool==='pen'||!stroke.points.length)stroke.points.push(xy);
  else if(stroke.tool!=='dot')stroke.points[1]=xy;
  paint()
 }
 canvas.onpointerdown=e=>{
  if(!e.isPrimary)return;canvas.setPointerCapture(e.pointerId);remember();stroke={tool:tool.value,points:[]};
  if(stroke.tool!=='erase')strokes().push(stroke);point(e)
 };
 canvas.onpointermove=e=>{if(stroke&&canvas.hasPointerCapture(e.pointerId))point(e)};
 canvas.onlostpointercapture=()=>{stroke=null;save()};
 undo.onclick=()=>{let stack=history[+p.dataset.rev];if(stack.length)memory[key+p.dataset.rev]=stack.pop();else strokes().pop();paint();save()};
 clear.onclick=()=>{remember();memory[key+p.dataset.rev]=[];paint();save()};
 zoom.onclick=()=>{
  const spot=document.createComment('作圖');p.before(spot);
  const img=p.querySelector('img');p.style.maxWidth=img?.naturalHeight?'min(100%, '+Math.floor((innerHeight-205)*img.naturalWidth/img.naturalHeight)+'px)':'100%';
  zoom.hidden=true;content.replaceChildren(p);$('.view-bar b').textContent=p.querySelector('strong').textContent;
  dialog.addEventListener('close',()=>{spot.replaceWith(p);p.style.maxWidth='';zoom.hidden=false;zoom.focus({preventScroll:true});paint()},{once:true});
  dialog.showModal();paint()
 };
});

if($('#export'))$('#export').onclick=()=>{
 $('.view-bar b').textContent='下載作答';
 content.innerHTML='<div class="choice"><button class="launch">HTML 作答紀錄</button> <button>JSON</button></div>';
 dialog.showModal();
 const [html,json]=content.querySelectorAll('button');
 html.onclick=()=>{downloadHtml();dialog.close()};
 json.onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify({unit:doc.dataset.unit,lesson:document.title,answers:memory},null,2)],{type:'application/json'}));
  a.download=(doc.dataset.unit==='d'?'都卜勒效應':'光與波的折射')+'_'+document.title+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);dialog.close()
 }
};
function downloadHtml(){
 const result=document.createElement('main');
 for(const s of sections){
  let item=s.cloneNode(true);item.hidden=false;
  item.querySelectorAll('.draw-tools,button,audio,a,iframe,.review[hidden],details:not(.memo):not(.observe),.feedback').forEach(n=>{if(!n.querySelector('img'))n.remove()});
  item.querySelectorAll('details').forEach(el=>el.open=true);item.querySelectorAll('input,textarea').forEach(e=>{const v=memory[e.dataset.key]||'';e.replaceWith(document.createTextNode(e.type==='radio'?(v===e.value?'☑ ':'□ '):'　'+v+'　'))});
  item.querySelectorAll('img').forEach(img=>{const source=all('img').find(x=>x.src===img.src);if(!source?.naturalWidth)return;
    const c=document.createElement('canvas');c.width=source.naturalWidth;c.height=source.naturalHeight;
    c.getContext('2d').drawImage(source,0,0);try{img.src=c.toDataURL()}catch{img.src=source.src}});
  item.querySelectorAll('.pad').forEach(pad=>{
   const key='ink'+pad.dataset.pad,svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox','0 0 1000 1000');svg.setAttribute('preserveAspectRatio','none');
   const im=all('img').find(x=>x.getAttribute('alt')===pad.querySelector('img')?.getAttribute('alt'));
   for(let i=0;i<=+pad.dataset.rev;i++)for(let stroke of memory[key+i]||[])for(let path of strokePaths(stroke,500,im?.naturalHeight?500*im.naturalHeight/im.naturalWidth:145)){
    const line=document.createElementNS(svg.namespaceURI,'polyline');line.setAttribute('points',path.map(([x,y])=>[x*1000,y*1000].join(',')).join(' '));line.setAttribute('stroke',i?'green':'blue');line.setAttribute('fill','none');line.setAttribute('stroke-width','5');svg.append(line)
   }
   pad.querySelector('canvas').replaceWith(svg)
  });
  item.querySelectorAll('.memo:not(.info)').forEach(n=>n.remove());result.append(item)
 }
 const html='<!doctype html><meta charset="utf-8"><title>'+document.title+'</title><style>body{max-width:860px;margin:auto;padding:2em;color:#143a35;font:17px/1.8 sans-serif;white-space:pre-wrap}section{break-after:page;border-bottom:1px solid #888;margin:2em 0}img{display:block;max-width:100%;max-height:28em}label{display:block}.surface{position:relative;max-width:700px}.surface img{width:100%;max-height:none}.surface svg{position:absolute;inset:0;width:100%;height:100%}.axes{height:160px;border-left:1px solid;border-bottom:1px solid}.axes span{position:absolute;right:0;bottom:0}td,th{border:1px solid #777;padding:6px}table{border-collapse:collapse}svg:not(.surface svg){display:none}</style>'+result.outerHTML;
 const url=URL.createObjectURL(new Blob([html],{type:'text/html'}));const a=document.createElement('a');a.download=(doc.dataset.unit==='d'?'都卜勒效應':'光與波的折射')+'_'+document.title+'.html';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
};
if(project){
 let t=0,start=0;const timer=$('#timer'),elapsed=()=>t+(start?Date.now()-start:0);
 function update(){const sec=Math.floor(elapsed()/1000);timer.textContent=[Math.floor(sec/60),sec%60].map(i=>String(i).padStart(2,'0')).join(':')}
 timer.onclick=()=>{if(start){t=elapsed();start=0}else start=Date.now();update()};
 $('#zero').onclick=()=>{t=start=0;update()};setInterval(update,350)
}
show(book?(Number(new URLSearchParams(location.hash.slice(1)).get('p'))||0):0);
})();
