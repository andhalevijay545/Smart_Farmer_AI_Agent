/* ============================================================
   KisanMitra — dashboard.js  (index.html)
   Handles: Weather fetch, quick-ask, daily tip
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  fetchWeather();
  loadDailyTip();
});

// ── Fetch live weather ─────────────────────────────────────
function fetchWeather(lat = 20.5937, lon = 78.9629) {
  fetch(`/api/weather?lat=${lat}&lon=${lon}`)
    .then(r => r.json())
    .then(data => {
      if (data.temperature !== undefined) {
        setEl('statTemp', `${data.temperature}°C`);
        setEl('statHumid', `${data.humidity}%`);
        setEl('statRain', `${data.precipitation} mm`);
      }
    })
    .catch(() => {/* silent */});

  fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: '_ping_season' }),
  }).then(r => r.json()).then(data => {
    if (data.season) setEl('statSeason', data.season.split('—')[0].trim());
  }).catch(() => {});
}

// ── Load a random daily farming tip ───────────────────────
function loadDailyTip() {
  fetch('/api/quick-tip')
    .then(r => r.json())
    .then(data => {
      const tipEl = document.getElementById('dailyTip');
      if (tipEl && data.tip) {
        tipEl.querySelector('.tip-text').textContent = data.tip;
      }
    })
    .catch(() => {});
}

// ── Quick Ask from hero ────────────────────────────────────
window.quickAsk = function () {
  const input = document.getElementById('quickAskInput');
  const resultDiv = document.getElementById('quickAskResult');
  const responseBox = resultDiv ? resultDiv.querySelector('.ai-response-box') : null;
  const query = input ? input.value.trim() : '';

  if (!query) { showToast('Please enter a question first!', 'info'); return; }
  if (!resultDiv || !responseBox) return;

  resultDiv.classList.remove('d-none');
  responseBox.innerHTML = '<div style="display:flex;align-items:center;gap:8px;color:var(--text-muted)"><div style="width:18px;height:18px;border:2px solid currentColor;border-top-color:transparent;border-radius:50%;animation:spin 0.8s linear infinite;"></div> KisanMitra is thinking...</div>';

  fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: query }),
  })
    .then(r => r.json())
    .then(data => {
      responseBox.innerHTML = window.renderMarkdown(data.response || 'Sorry, I could not answer that right now.');
    })
    .catch(() => {
      responseBox.innerHTML = '<span style="color:var(--text-muted)">Network error. Please try again.</span>';
    });
};

window.setQuickAsk = function (text) {
  const input = document.getElementById('quickAskInput');
  if (input) {
    input.value = text;
    input.focus();
  }
};

// ── Try to use geolocation for better weather ──────────────
if (navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(
    pos => fetchWeather(pos.coords.latitude, pos.coords.longitude),
    () => {/* use default coords */},
    { timeout: 5000 }
  );
}

function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}
