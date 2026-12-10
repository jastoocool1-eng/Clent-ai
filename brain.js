
// BRAIN: builds prompts and communicates with Clent AI

function buildSystem(text) {
  return [
    cfg.personality,
    data.style,

    data.memory.length &&
      'Remember:\n' + data.memory.join('\n'),

    'Reference notes:\n' +
      find(text, data.knowledge).join('\n---\n'),

    'Answers the user liked before:\n' +
      find(text, liked()).join('\n\n')
  ].filter(Boolean).join('\n\n');
}

async function askAI(system, history, signal, onText) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    signal,
    body: JSON.stringify({
      system,
      history
    })
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || 'AI server connection failed.');
  }

  if (!response.body) {
    throw new Error('No response stream received.');
  }

  const reader = response.body
    .pipeThrough(new TextDecoderStream())
    .getReader();

  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      const lines = (buffer + value).split('\n');
      buffer = lines.pop() || '';

      for (const line of lines.filter(Boolean)) {
        const item = JSON.parse(line);

        if (item.error) throw new Error(item.error);
        if (item.content) onText(item.content);
      }
    }

    if (buffer.trim()) {
      const item = JSON.parse(buffer);
      if (item.error) throw new Error(item.error);
      if (item.content) onText(item.content);
    }
  } finally {
    reader.releaseLock();
  }
}
