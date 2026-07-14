/* ============================================================
   KisanMitra — chat.js
   Handles: AI chat, typing indicators, auto-resize textarea,
            location sharing, sidebar quick prompts
   ============================================================ */

const chatMessages  = document.getElementById('chatMessages');
const chatInput     = document.getElementById('chatInput');
const sendBtn       = document.getElementById('sendBtn');
const typingIndi    = document.getElementById('typingIndicator');
const clearBtnTop   = document.getElementById('clearChatBtnTop');
const clearBtnSide  = document.getElementById('clearChatBtn');
const charCount     = document.getElementById('charCount');
const locationBtn   = document.getElementById('locationBtn');

let userLat = 20.5937;
let userLon = 78.9629;
let isProcessing = false;

// ── Init ───────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  autoResize();
  fetchSidebarWeather();
  bindQuickPrompts();
  checkForPrefilledQuery();
});

// ── Auto-resize textarea ───────────────────────────────────
function autoResize() {
  if (!chatInput) return;
  chatInput.addEventListener('input', () => {
    chatInput.style.height = 'auto';
    chatInput.style.height = Math.min(chatInput.scrollHeight, 140) + 'px';
    if (charCount) charCount.textContent = `${chatInput.value.length}/1000`;
  });
}

// ── Send on Enter (not Shift+Enter) ───────────────────────
if (chatInput) {
  chatInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
}
if (sendBtn) sendBtn.addEventListener('click', sendMessage);

// ── Send Message ───────────────────────────────────────────
function sendMessage() {
  if (isProcessing || !chatInput) return;
  const text = chatInput.value.trim();
  if (!text) return;

  appendUserMessage(text);
  chatInput.value = '';
  chatInput.style.height = 'auto';
  if (charCount) charCount.textContent = '0/1000';
  showTyping(true);
  isProcessing = true;
  if (sendBtn) sendBtn.disabled = true;

  fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: text, lat: userLat, lon: userLon }),
  })
    .then(r => r.json())
    .then(data => {
      showTyping(false);
      appendBotMessage(data.response || 'Sorry, I could not get a response.');
    })
    .catch(() => {
      showTyping(false);
      appendBotMessage('⚠️ Network error. Please check your connection and try again.');
    })
    .finally(() => {
      isProcessing = false;
      if (sendBtn) sendBtn.disabled = false;
      chatInput.focus();
    });
}

// ── Append messages ────────────────────────────────────────
function appendUserMessage(text) {
  const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const wrapper = document.createElement('div');
  wrapper.className = 'message-wrapper user-message';
  wrapper.innerHTML = `
    <div class="message-avatar">👨‍🌾</div>
    <div class="message-bubble">
      <div class="message-text">${escapeHtml(text)}</div>
      <div class="message-time">${now}</div>
    </div>`;
  chatMessages.appendChild(wrapper);
  scrollToBottom();
}

function appendBotMessage(text) {
  const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const wrapper = document.createElement('div');
  wrapper.className = 'message-wrapper bot-message';
  wrapper.innerHTML = `
    <div class="message-avatar">🌾</div>
    <div class="message-bubble">
      <div class="message-text">${window.renderMarkdown(text)}</div>
      <div class="message-time">${now} · IBM Granite AI</div>
    </div>`;
  chatMessages.appendChild(wrapper);
  scrollToBottom();
}

// ── Typing indicator ───────────────────────────────────────
function showTyping(show) {
  if (!typingIndi) return;
  typingIndi.classList.toggle('d-none', !show);
  if (show) scrollToBottom();
}

// ── Scroll to latest ──────────────────────────────────────
function scrollToBottom() {
  if (chatMessages) {
    setTimeout(() => {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }, 50);
  }
}

// ── Clear chat ─────────────────────────────────────────────
function clearChat() {
  if (!confirm('Clear this conversation?')) return;
  fetch('/api/clear', { method: 'POST' });
  if (chatMessages) {
    // Keep only the first welcome message
    const msgs = chatMessages.querySelectorAll('.message-wrapper');
    msgs.forEach((m, i) => { if (i > 0) m.remove(); });
  }
  showToast('Conversation cleared.', 'info');
}
if (clearBtnTop) clearBtnTop.addEventListener('click', clearChat);
if (clearBtnSide) clearBtnSide.addEventListener('click', clearChat);

// ── Location button ────────────────────────────────────────
if (locationBtn) {
  locationBtn.addEventListener('click', () => {
    if (!navigator.geolocation) { showToast('Geolocation not supported.', 'error'); return; }
    navigator.geolocation.getCurrentPosition(
      pos => {
        userLat = pos.coords.latitude;
        userLon = pos.coords.longitude;
        locationBtn.style.color = 'var(--accent)';
        showToast('📍 Location shared for better weather advice!', 'success');
        fetchSidebarWeather(userLat, userLon);
      },
      () => showToast('Could not access location.', 'error'),
      { timeout: 8000 }
    );
  });
}

// ── Sidebar weather ────────────────────────────────────────
function fetchSidebarWeather(lat = 20.5937, lon = 78.9629) {
  fetch(`/api/weather?lat=${lat}&lon=${lon}`)
    .then(r => r.json())
    .then(d => {
      setEl('sw-temp', `${d.temperature ?? '--'}°C`);
      setEl('sw-humid', `${d.humidity ?? '--'}%`);
      setEl('sw-rain', `${d.precipitation ?? '--'} mm`);
      setEl('sw-wind', `${d.wind_speed ?? '--'} km/h`);
    })
    .catch(() => {});
}

// ── Bind quick prompt buttons ──────────────────────────────
function bindQuickPrompts() {
  document.querySelectorAll('.quick-prompt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const msg = btn.getAttribute('data-msg');
      if (msg && chatInput) {
        chatInput.value = msg;
        chatInput.dispatchEvent(new Event('input'));
        // Close offcanvas if open
        const oc = document.getElementById('mobileSidebar');
        if (oc) {
          const bsOC = bootstrap.Offcanvas.getInstance(oc);
          if (bsOC) bsOC.hide();
        }
        chatInput.focus();
      }
    });
  });
}

// ── Pre-filled query from URL (?q=...) ─────────────────────
function checkForPrefilledQuery() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q');
  if (q && chatInput) {
    chatInput.value = decodeURIComponent(q);
    chatInput.dispatchEvent(new Event('input'));
    setTimeout(sendMessage, 500);
  }
}

// ── Helpers ────────────────────────────────────────────────
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\n/g, '<br>');
}

function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}
