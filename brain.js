// BRAIN: builds the prompt and talks to the model
function buildSystem(text) {
  return [cfg.personality, data.style,
    data.memory.length && 'Remember:\n' + data.memory.join('\n'),
    'Reference notes:\n' + find(text, data.knowledge).join('\n---\n'),
    'Answers the user liked before:\n' + find(text, liked()).join('\n\n')].filter(Boolean).join('\n\n');
}

async function askAI(system, history, signal, onText) {
    const r = await fetch(cfg.ollama + '/api/chat', { method: 'POST', signal,
      body: JSON.stringify({ model: cfg.model, messages: [{ role: 'system', content: system }, ...history] }) });
    if (!r.ok) throw new Error((await r.json()).error);
    const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      const lines = (buffer + value).split('\n');
      buffer = lines.pop();
      for (const line of lines.filter(Boolean)) {
        const j = JSON.parse(line);
        if (j.error) throw new Error(j.error);
        onText(j.message?.content || '');
      }
    }
}
