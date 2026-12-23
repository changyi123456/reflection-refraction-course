/* Same navigation categories and fixed visual shell as the supplied authenticated reference. Local-only: no login, analytics, or AI API calls. */
(()=>{'use strict';
const $=s=>document.querySelector(s), shell=$('#shell'),frame=$('#frame'),tree=$('#tree');
const C='/course/',HOME=C+'index.html',root=new URL('./',location.href);root.hash='';root.search='';
const NAV=[{"group": "開始"}, {"label": "教材首頁", "href": "/course/index.html", "icon": "house"}, {"group": "整合教科書"}, {"label": "光與波的折射", "children": [{"label": "封面", "href": "/course/library/textbook/index.html#p=0", "icon": "file-text", "page": 0, "kind": "textbook"}, {"label": "波前與折射", "href": "/course/library/textbook/index.html#p=1", "icon": "file-text", "page": 1, "kind": "textbook"}, {"label": "波速與波長", "href": "/course/library/textbook/index.html#p=2", "icon": "file-text", "page": 2, "kind": "textbook"}, {"label": "折射率", "href": "/course/library/textbook/index.html#p=3", "icon": "file-text", "page": 3, "kind": "textbook"}, {"label": "波前幾何", "href": "/course/library/textbook/index.html#p=4", "icon": "file-text", "page": 4, "kind": "textbook"}, {"label": "司乃耳定律", "href": "/course/library/textbook/index.html#p=5", "icon": "file-text", "page": 5, "kind": "textbook"}, {"label": "視深與虛像", "href": "/course/library/textbook/index.html#p=6", "icon": "file-text", "page": 6, "kind": "textbook"}, {"label": "近軸條件", "href": "/course/library/textbook/index.html#p=7", "icon": "file-text", "page": 7, "kind": "textbook"}, {"label": "波的反射", "href": "/course/library/textbook/index.html#p=8", "icon": "file-text", "page": 8, "kind": "textbook"}, {"label": "自主學習", "href": "/course/library/textbook/index.html#p=9", "icon": "file-text", "page": 9, "kind": "textbook"}], "icon": "book-open", "open": true}, {"group": "探究學習"}, {"label": "光與波的折射", "children": [{"label": "學生探究", "href": "/course/library/lesson-1/student.html", "icon": "notebook-pen"}, {"label": "教師投影", "href": "/course/library/lesson-1/teacher-projection.html", "icon": "presentation"}, {"label": "課後核心練習", "href": "/course/library/lesson-1/practice.html", "icon": "list-checks"}, {"label": "自主學習", "href": "/course/library/supplements/study.html", "icon": "compass"}], "icon": "notebook", "open": true}, {"label": "延伸文本", "children": [{"label": "延伸文本", "href": "/course/library/articles/index.html", "icon": "library-big", "badge": "5"}, {"label": "泳池與水族箱 為何所見位置會改變", "href": "/course/library/articles/pool.html", "icon": "file-text"}, {"label": "熱路面的積水幻影 海市蜃樓如何形成", "href": "/course/library/articles/mirage.html", "icon": "file-text"}, {"label": "糖度計 如何用光來估飲料濃度", "href": "/course/library/articles/sugar.html", "icon": "file-text"}, {"label": "光纖傳訊 光為何能沿彎曲路徑傳送", "href": "/course/library/articles/fiber.html", "icon": "file-text"}, {"label": "彩虹 雨滴如何把陽光分成不同顏色", "href": "/course/library/articles/rainbow.html", "icon": "file-text"}], "icon": "book-open-text", "open": true}, {"label": "教師資源", "children": [{"label": "教師教學指引", "href": "/course/library/lesson-1/teacher-guide.html", "icon": "presentation"}], "icon": "folder"}];
let seq=0;const nodes=[];
function render(items,depth=0,parents=[]){const ul=document.createElement('ul');if(depth)ul.className='depth-'+depth;for(const it of items){if(it.group){const label=document.createElement('span');label.className='group-label';label.textContent=it.group;ul.append(label);continue;}it.id='nav-'+seq++;it.parents=parents;nodes.push(it);const li=document.createElement('li'),row=document.createElement(it.href?'a':'button');row.className='row';row.dataset.node=it.id;row.title=it.label;if(it.href)row.href='#'+it.href;else row.type='button';const icon=document.createElement('i');icon.dataset.lucide=it.icon||'file';const label=document.createElement('span');label.className='label';label.textContent=it.label;row.append(icon,label);if(it.badge){const badge=document.createElement('span');badge.className='badge';badge.textContent=it.badge;row.append(badge);}if(it.children){const chev=document.createElement('i');chev.dataset.lucide='chevron-right';chev.className='chev';row.append(chev);row.setAttribute('aria-expanded',String(!!it.open));row.addEventListener('click',()=>{li.classList.toggle('is-open');row.setAttribute('aria-expanded',String(li.classList.contains('is-open')));});}else row.addEventListener('click',e=>{e.preventDefault();navigate(it.href);});li.append(row);if(it.children){li.append(render(it.children,depth+1,parents.concat(it)));if(it.open)li.classList.add('is-open');}ul.append(li);}return ul;}
tree.append(render(NAV));window.lucide?.createIcons();
let current='',position=0,furthest=0,bookSideBefore=null;const narrow=()=>matchMedia('(max-width:980px)').matches;
const compact = matchMedia('(max-width: 1399px)');
const assistant = $('#ai-panel'), toggle = $('#btn-ai'), sidebar = $('#sidebar');
let restoreSidebar = false;

function syncPanels() {
  const left = shell.dataset.sidebar === 'open', right = shell.dataset.ai === 'open';
  sidebar.inert = !left;
  assistant.inert = !right;
  sidebar.setAttribute('aria-hidden', String(!left));
  assistant.setAttribute('aria-hidden', String(!right));
  $('#btn-sidebar').setAttribute('aria-expanded', String(left));
  toggle.setAttribute('aria-pressed', String(right));
  toggle.setAttribute('aria-expanded', String(right));
  toggle.setAttribute('aria-label', (right ? '關閉' : '開啟') + ' AI 助教');
  $('.main').inert = narrow() && (left || right);
}
function side(open) {
  if (open && compact.matches && shell.dataset.ai === 'open') {
    shell.dataset.ai = 'closed';
    restoreSidebar = false;
  }
  shell.dataset.sidebar = open ? 'open' : 'closed';
  syncPanels();
}
function ai(open) {
  if (open && compact.matches && shell.dataset.sidebar === 'open') {
    restoreSidebar = !narrow();
    shell.dataset.sidebar = 'closed';
  }
  shell.dataset.ai = open ? 'open' : 'closed';
  if (!open && restoreSidebar) {
    shell.dataset.sidebar = !narrow() && shell.dataset.resource !== 'book' ? 'open' : 'closed';
    restoreSidebar = false;
  }
  syncPanels();
  if (open) {
    if (matchMedia('(pointer:fine)').matches) $('#ai-question').focus({preventScroll:true});
    else $('#ai-close').focus({preventScroll:true});
  } else toggle.focus({preventScroll:true});
}
function dismiss() {
  if (shell.dataset.ai === 'open') ai(false);
  else if (narrow()) {side(false); $('#btn-sidebar').focus();}
}
side(!narrow());
compact.addEventListener('change', e => {
  if (shell.dataset.ai !== 'open') return;
  if (e.matches) { restoreSidebar = shell.dataset.sidebar === 'open'; side(false); }
  else if (restoreSidebar && shell.dataset.resource !== 'book') { restoreSidebar = false; side(true); }
});
matchMedia('(max-width:980px)').addEventListener('change', () => {
  side(!narrow() && shell.dataset.resource !== 'book' && shell.dataset.ai !== 'open');
});
toggle.onclick = () => ai(shell.dataset.ai !== 'open');
$('#ai-close').onclick = () => ai(false);
$('#btn-sidebar').onclick = () => {
  side(shell.dataset.sidebar !== 'open');
  if (narrow()) $('#btn-sidebar-close').focus();
};
$('#btn-sidebar-close').onclick = () => {side(false); $('#btn-sidebar').focus();};
$('#scrim').onclick = dismiss;
document.addEventListener('keydown', e => {if(e.key === 'Escape') dismiss();});
function valid(route){return nodes.some(n=>n.href&&n.href===route)}
 function readRoute(){let r;try{r=decodeURIComponent(location.hash.slice(1));}catch(_){r='';}if(r==='/course/library/lesson-1/no-device.html')r='/course/library/lesson-1/teacher-guide.html';
 if(r==='/course/library/supplements/resources.html')r='/course/library/articles/index.html';
 if(['/course/library/supplements/doppler-wavefront.html','/course/library/supplements/sound-files.html'].includes(r))r='/course/library/supplements/study.html';
 if(r==='/course/library/textbook/index.html')r+='#p=0';return valid(r)?r:HOME;}
const articleVersion = '?v=20261223-licensed';
function source(route){
  let r=route.slice(C.length);
  if(r==='index.html')r='course-home.html';
  if(r.startsWith('library/articles/'))r+=articleVersion;
  return new URL(r,root).href;
}
function highlight(route){const node=nodes.find(x=>x.href===route)||nodes.find(x=>x.href?.split('#')[0]===route.split('#')[0]);tree.querySelectorAll('.row').forEach(row=>{row.classList.remove('is-active','is-open-parent');row.removeAttribute('aria-current');});if(!node)return;const row=tree.querySelector('[data-node="'+node.id+'"]');row.classList.add('is-active');row.setAttribute('aria-current','page');for(const p of node.parents){const r=tree.querySelector('[data-node="'+p.id+'"]');r.classList.add('is-open-parent');r.setAttribute('aria-expanded','true');r.parentElement.classList.add('is-open');}$('#crumb').textContent=node.parents.map(x=>x.label).join(' › ');$('#page-title').textContent=node.label;
  if(route.includes('/articles/')) row.scrollIntoView({block:'nearest'});
}
function buttons(){$('#btn-back').disabled=position===0;$('#btn-forward').disabled=position>=furthest;}
function show(route){const previous=current;current=route;const book=route.includes('/textbook/');shell.dataset.resource=book?'book':'course';if(book&&!previous.includes('/textbook/')){bookSideBefore=shell.dataset.sidebar==='open'||restoreSidebar;side(false);}else if(!book&&previous.includes('/textbook/')&&bookSideBefore!==null){if(compact.matches && shell.dataset.ai==='open')restoreSidebar=bookSideBefore;else side(bookSideBefore&&!narrow());bookSideBefore=null;}highlight(route);buttons();
  publishContext();
  if(previous.split('#')[0]===route.split('#')[0]&&route.includes('#p=')){frame.contentWindow.postMessage({type:'local-book-page',page:Number(route.split('#p=')[1])},'*');return;}if(!frame.dataset.started){frame.dataset.started='true';frame.src=source(route);}else frame.contentWindow.postMessage({type:'local-course-load',url:source(route)},'*');}
frame.addEventListener('load',()=>{if(current)frame.contentWindow.postMessage({type:'local-course-load',url:source(current)},'*');});
function navigate(route){if(!valid(route)||route===current)return;position++;furthest=position;history.pushState({localCourse:position},'','#'+route);show(route);if(narrow())side(false);}
$('#btn-home').onclick=()=>navigate(HOME);$('#btn-back').onclick=()=>{if(position>0)history.back();};$('#btn-forward').onclick=()=>{if(position<furthest)history.forward();};$('#btn-fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.();};
document.querySelectorAll('a[href="#/course/index.html"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();navigate(HOME);}));
window.addEventListener('popstate',e=>{position=e.state?.localCourse||0;show(readRoute());});
window.addEventListener('hashchange',()=>{const r=readRoute();if(r!==current)show(r);});
function publishContext(detail = {}) {
  const node = nodes.find(n => n.href === current);
  const unit = node?.parents.at(-1)?.label || '';
  const title = node?.label || $('#page-title').textContent;
  const page = detail.section || (/\/(student|teacher-projection|practice)\.html/.test(current) ? detail.title : '');
  const label = [title, page === title ? '' : page].filter(Boolean).join(' · ');
  const context = {route:current.split('#')[0], unit, title, section:page || '',
    pageId:detail.pageId || '', bookPage:node?.page ?? null, position:detail.position || '', label};
  window.dispatchEvent(new CustomEvent('course-context', {detail:context}));
}
window.addEventListener('message', e => {
  if(e.source !== frame.contentWindow || (e.origin !== location.origin && !(location.protocol==='file:' && e.origin==='null'))) return;
  const m = e.data || {};
  if(m.type === 'local-course-navigate') navigate(m.route);
  if(m.type !== 'local-course-state') return;
  const routePath = current.split('#')[0];
  if(m.path && m.path !== routePath && !(routePath.startsWith(C+'library/articles/') && m.path===routePath+articleVersion)) return;
  if(Number.isInteger(m.page) && current.includes('/textbook/')) {
    current = current.split('#')[0] + '#p=' + m.page;
    history.replaceState({localCourse:position}, '', '#'+current);
    highlight(current);
  } else if(m.title && !current.includes('/textbook/')) $('#page-title').textContent = m.title;
  publishContext(m);
});
history.replaceState({localCourse:0},'','#'+readRoute());show(readRoute());
})();
