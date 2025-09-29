const socket = io();
const messagesEl = document.getElementById('messages');
const inputEl = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const toggleAnon = document.getElementById('toggleAnon');

let isAnonymous = toggleAnon.checked;
let username = 'Abhay Shukla';
let avatar = 'https://i.pravatar.cc/44?img=12';

function formatTime(dtStr){
  const d = new Date(dtStr);
  return d.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
}

function addMessage(msg, own = false){
  const row = document.createElement('div');
  row.className = 'msg-row' + (own ? ' own' : '');
  const avatarEl = document.createElement('img');
  avatarEl.className = 'avatar';
  avatarEl.src = msg.avatar || 'https://i.pravatar.cc/44?img=5';
  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';
  const meta = document.createElement('div');
  meta.className = 'meta';
  meta.textContent = msg.anonymous ? 'Anonymous' : (msg.username || 'User');
  const text = document.createElement('div');
  text.className = 'text';
  text.textContent = msg.text;
  const time = document.createElement('div');
  time.className = 'msg-time';
  time.textContent = formatTime(msg.created_at || new Date().toISOString());
  bubble.appendChild(meta);
  bubble.appendChild(text);
  bubble.appendChild(time);
  if (own) { row.appendChild(bubble); } else { row.appendChild(avatarEl); row.appendChild(bubble); }
  messagesEl.appendChild(row);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

fetch('/messages').then(r => r.json()).then(data => {
  messagesEl.innerHTML = '';
  data.forEach(m => addMessage(m, m.username === username && !m.anonymous));
});

socket.on('new_message', (msg) => {
  const own = msg.username === username && !msg.anonymous;
  addMessage(msg, own);
});

sendBtn.addEventListener('click', sendMessage);
inputEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendMessage(); });

function sendMessage(){
  const text = inputEl.value.trim();
  if (!text) return;
  const payload = { username, anonymous: isAnonymous, text, avatar };
  socket.emit('send_message', payload);
  inputEl.value = '';
}

toggleAnon.addEventListener('change', () => { isAnonymous = toggleAnon.checked; });