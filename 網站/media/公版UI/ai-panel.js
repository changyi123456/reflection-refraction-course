/* The shell supplies page metadata. A transport is optional and never configured by default. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const form = $('#ai-form'), input = $('#ai-question'), send = $('.ai-send');
  const clear = $('#ai-clear'), reference = $('#ai-reference'), prompts = $('.ai-suggest');
  const log = $('#ai-log'), pane = $('.ai-messages');
  const threads = new Map();
  let context, thread, transport = null;

  function suggestions({route,pageId,bookPage}){
  if(route.includes('/articles/'))return ['這一頁的重點是什麼？','怎麼看這一頁的圖？','我該留意哪些觀察結果？'];
  const topics=["垂直入射方向不變，波速與波長也不變嗎？", "如何由波前的兩個直角三角形建立司乃耳定律？", "水中物體未移動，所見位置為何改變？"], cues={"q4": "看 Q4 的條件 C。兩區的傳播方向和波前間距各有什麼異同？", "q8": "如何由波前的兩個直角三角形建立司乃耳定律？", "q9": "在 Q9 的圖中指出物點、水面和眼睛。實線上的箭頭指向哪裡？"};
  return [...new Set([cues[pageId]||topics[bookPage?Math.min(2,Math.floor((bookPage-1)/3)):0],...topics])].slice(0,3)
 }
 function buttons() {
    send.disabled = !thread || thread.pending || !input.value.trim();
    clear.disabled = !thread || (!thread.messages.length && !input.value);
    send.title = transport ? '送出' : '暫存提問';
    send.setAttribute('aria-label', send.title);
    $('#ai-note').textContent = transport ? '回答可能有誤，請跟教材與老師的說明對照。'
      : 'AI 尚未連線。提問只暫存在此分頁，重新整理後清除。';
  }
  function draft() {
    if (thread) thread.draft = input.value;
    input.style.height = 'auto';
    input.style.height = input.scrollHeight + 2 + 'px';
    buttons();
  }
  function renderMessages() {
    log.replaceChildren();
    for (const {role, text} of thread.messages) {
      const row = document.createElement('div');
      row.className = 'msg ' + role;
      const bubble = document.createElement('div');
      bubble.className = 'bubble';
      bubble.textContent = text;
      row.append(bubble);
      log.append(row);
    }
    if (thread.pending || thread.status) {
      const note = document.createElement('p');
      note.className = 'ai-status';
      note.textContent = thread.pending ? '正在回覆…' : thread.status;
      log.append(note);
    }
    pane.scrollTop = thread.messages.length ? pane.scrollHeight : 0;
    buttons();
  }
  function update({detail}) {
    const {route, bookPage, pageId, position, label, unit} = detail;
    if (!label) return;
    const key = JSON.stringify([route, bookPage, pageId, label]);
    context = Object.freeze({...detail});
    const suffix = position && position !== '1 / 1' && route !== '/course/index.html' ? '（' + position + '）' : '';
    let display = label;
    if (unit && !detail.section && route.includes('lesson-')) display = unit + ' · ' + label;
    const caption = '正在參考：' + display + suffix;
    if (reference.textContent !== caption) reference.textContent = caption;
    if (threads.get(key) === thread && thread) return;
    if (!threads.has(key)) threads.set(key, {messages:[], draft:'', pending:false, status:''});
    thread = threads.get(key);
    prompts.replaceChildren(...suggestions(context).map(text => {
      const button = document.createElement('button');
      button.type = 'button';
      const icon = document.createElement('i');
      icon.dataset.lucide = 'message-circle-question-mark';
      button.append(icon, document.createTextNode(text));
      button.onclick = () => {
        input.value = text;
        draft();
        input.focus();
      };
      return button;
    }));
    window.lucide?.createIcons({root:prompts});
    input.value = thread.draft;
    draft();
    renderMessages();
  }
  input.addEventListener('input',draft);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      if (!send.disabled) form.requestSubmit();
    }
  });
  clear.onclick = () => {
    if (!thread) return;
    thread.request?.abort();
    thread.request = null;
    thread.pending = false;
    thread.messages = [];
    thread.status = '';
    input.value = '';
    draft();
    renderMessages();
    input.focus();
  };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!thread || thread.pending || !input.value.trim()) return;
    const active = thread, question = input.value.trim(), page = context;
    active.messages.push({role:'user',text:question});
    active.status = transport ? '' : '已暫存，尚未送出。';
    input.value = '';
    draft();
    if (!transport) {renderMessages();return;}
    const request = active.request = new AbortController();
    active.pending = true;
    renderMessages();
    try {
      const reply = await transport({question, context:page, signal:request.signal});
      if (request.signal.aborted) return;
      if (typeof reply !== 'string' || !reply.trim()) throw new Error('empty response');
      active.messages.push({role:'assistant',text:reply});
    } catch {
      if (!request.signal.aborted) {
        active.status = '未取得回覆，請稍後再試。';
        active.messages.pop();
        if (!active.draft) active.draft = question;
        if (active === thread) {input.value = active.draft;draft();}
      }
    } finally {
      if (active.request === request) {
        active.pending = false;
        active.request = null;
        if (active === thread) renderMessages();
      }
    }
  });
  window.CourseAssistant = Object.freeze({
    connect(handler) {
      if (handler !== null && typeof handler !== 'function') throw new TypeError('Expected a function or null');
      transport = handler;
      buttons();
    },
    getContext: () => context
  });
  window.addEventListener('course-context',update);
  // Reflow multi-line drafts after a width change, outside the resize notification.
  let formWidth = 0, resizeFrame;
  new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width;
    if (width === formWidth) return;
    formWidth = width;
    cancelAnimationFrame(resizeFrame);
    if (width) resizeFrame = requestAnimationFrame(draft);
  }).observe(form);
  buttons();
})();
