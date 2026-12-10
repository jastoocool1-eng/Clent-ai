// MEMORY AND LEARNING: what Clent saves and reuses
const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
let data = { chats: [], memory: [], knowledge: [], style: '', dark: false };
try { Object.assign(data, JSON.parse(localStorage.clent || '{}')); } catch {}
const save = () => { try { localStorage.clent = JSON.stringify(data); } catch { alert('Browser storage is full or blocked.'); } };
const words = t => t.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || [];
const liked = () => data.chats.flatMap(c => c.messages.flatMap((m, i) => m.liked ? [`Q: ${c.messages[i-1].content}\nA: ${m.content}`] : []));
function find(q, items) {
  const w = words(q);
  return items.map(t => [t, w.filter(x => t.toLowerCase().includes(x)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
}
const add = (key, question) => { const t = prompt(question); if (t?.trim()) { data[key].push(t.trim()); save(); } };
$('memory').onclick = () => add('memory', 'What should Clent remember?');
$('know').onclick = () => add('knowledge', 'Paste a fact or note:');
$('view').onclick = () => {
  const all = [...data.memory, ...data.knowledge];
  if (!all.length) return alert('Nothing saved yet.');
  if (confirm(all.join('\n\n').slice(0, 1500) + '\n\nPress OK to DELETE all memory and knowledge.')) { data.memory = []; data.knowledge = []; save(); }
};
$('export').onclick = () => {
  if (!liked().length) return alert('Mark an answer Helpful first.');
  if (!confirm('This file contains your liked chats. Share it only if you are happy to. Download?')) return;
  const a = el('a', '');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(liked(), null, 2)], { type: 'application/json' }));
  a.download = 'clent-learning.json';
  a.click();
};
