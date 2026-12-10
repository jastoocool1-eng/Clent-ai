// CHAT: the screen and buttons
let cfg, chat = null, busy = null;
function draw() {
  document.documentElement.classList.toggle('dark', data.dark);
  $('chats').replaceChildren(...data.chats.map(c => {
    const row = el('div', '', 'row'), open = el('button', c.title), del = el('button', '×');
    open.onclick = () => { if (!busy) { chat = c; draw(); } };
    del.onclick = () => { if (!busy && confirm('Delete this chat?')) { data.chats = data.chats.filter(x => x !== c); if (chat === c) chat = null; save(); draw(); } };
    row.append(open, del);
    return row;
  }));
  $('log').replaceChildren(...(chat ? chat.messages.map(m => {
    const box = el('div', m.content || 'Thinking…', m.role);
    if (m.role === 'assistant' && !busy) {
      const b = el('button', m.liked ? 'Liked ✓' : 'Helpful');
      b.onclick = () => { m.liked = !m.liked; save(); draw(); };
      box.append(el('br', ''), b);
    }
    return box;
  }) : [el('h2', cfg.tagline)]));
  $('send').textContent = busy ? 'Stop' : 'Send';
}
$('form').onsubmit = async e => {
  e.preventDefault();
  if (busy) return busy.abort();
  const text = $('input').value.trim();
  if (!text) return;
  $('input').value = '';
  if (!chat) { chat = { title: text.slice(0, 30), messages: [] }; data.chats.unshift(chat); }
  chat.messages.push({ role: 'user', content: text });
  const history = chat.messages.slice(-20).map(({ role, content }) => ({ role, content }));
  const reply = { role: 'assistant', content: '' };
  chat.messages.push(reply);
  busy = new AbortController();
  draw();
  try {
    await askAI(buildSystem(text), history, busy.signal, piece => {
      reply.content += piece;
      draw();
      $('log').scrollTop = $('log').scrollHeight;
    });
  } catch (err) {
    if (err.name !== 'AbortError') { alert('Clent could not reply: ' + err.message + '\nCheck Ollama is running (see README).'); $('input').value = text; }
  }
  if (!reply.content) chat.messages.splice(-2);
  busy = null;
  save();
  draw();
};
$('input').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!busy) $('form').requestSubmit(); } };
$('new').onclick = () => { if (!busy) { chat = null; draw(); } };
$('style').onclick = () => { const t = prompt('How should Clent answer?', data.style); if (t !== null) { data.style = t; save(); } };
$('theme').onclick = () => { data.dark = !data.dark; save(); draw(); };
fetch('config.json').then(r => r.json()).then(c => {
  cfg = c;
  document.title = $('brand').textContent = c.name;
  document.documentElement.style.setProperty('--a', c.accent);
  draw();
}).catch(() => $('log').textContent = 'Could not load config.json. Open the deployed website, not the file itself.');
