document.getElementById('year').textContent = new Date().getFullYear();

const chatEl = document.getElementById('chat');
const formEl = document.getElementById('chat-form');
const inputEl = document.getElementById('chat-input');
const buttonEl = formEl.querySelector('button');

const history = [];

function renderEmpty() {
  if (history.length === 0) {
    chatEl.innerHTML = '<div class="empty">Hi! Ask me anything about Rroba — fabrics, fit, shipping, or styling.</div>';
  }
}

function appendMessage(role, text, opts = {}) {
  if (history.length === 0) chatEl.innerHTML = '';
  const div = document.createElement('div');
  div.className = 'msg ' + role + (opts.error ? ' error' : '');
  div.textContent = text;
  chatEl.appendChild(div);
  chatEl.scrollTop = chatEl.scrollHeight;
  return div;
}

renderEmpty();

formEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  const message = inputEl.value.trim();
  if (!message) return;

  appendMessage('user', message);
  history.push({ role: 'user', text: message });
  inputEl.value = '';
  inputEl.disabled = true;
  buttonEl.disabled = true;

  const thinking = appendMessage('ai', 'Thinking…');

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history: history.slice(0, -1) }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Request failed');
    }

    const data = await res.json();
    thinking.textContent = data.reply;
    history.push({ role: 'ai', text: data.reply });
  } catch (err) {
    thinking.textContent = 'Sorry — something went wrong. ' + err.message;
    thinking.classList.add('error');
  } finally {
    inputEl.disabled = false;
    buttonEl.disabled = false;
    inputEl.focus();
  }
});
