/* ============================================================
   KisanMitra — main.js  (shared across all pages)
   Handles: Dark mode toggle, navbar scroll, quick tip
   ============================================================ */

// ── Theme (Dark / Light) ───────────────────────────────────
(function () {
  const THEME_KEY = 'kisan-theme';

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const isDark = theme === 'dark';
    const icon = isDark ? 'bi-sun-fill' : 'bi-moon-stars-fill';
    ['themeIcon', 'themeIconMobile'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.className = `bi ${icon}`; }
    });
    localStorage.setItem(THEME_KEY, theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  // Restore saved preference or system preference
  const saved = localStorage.getItem(THEME_KEY);
  const preferred = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(preferred);

  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('themeToggle');
    const btnMob = document.getElementById('themeToggleMobile');
    if (btn) btn.addEventListener('click', toggleTheme);
    if (btnMob) btnMob.addEventListener('click', toggleTheme);
  });
})();

// ── Navbar scroll effect ───────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const nav = document.getElementById('mainNavbar');
  if (!nav) return;
  const onScroll = () => {
    nav.classList.toggle('scrolled', window.scrollY > 20);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
});

// ── Markdown → HTML renderer (lightweight) ────────────────
window.renderMarkdown = function (text) {
  if (!text) return '';
  let html = text
    // Code blocks
    .replace(/```[\w]*\n?([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    // Bold
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    // Italic
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    // H3
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    // H2
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    // H1
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    // Blockquote
    .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
    // Unordered list items
    .replace(/^[\*\-] (.+)$/gm, '<li>$1</li>')
    // Ordered list items
    .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
    // HR
    .replace(/^---+$/gm, '<hr>')
    // Paragraphs / line breaks
    .replace(/\n\n+/g, '</p><p>')
    .replace(/\n/g, '<br>');

  // Wrap consecutive <li> in <ul>
  html = html.replace(/(<li>.*?<\/li>)(\s*<li>.*?<\/li>)*/gs, match => `<ul>${match}</ul>`);

  return `<p>${html}</p>`;
};

// ── Copy to clipboard helper ───────────────────────────────
window.copyText = function (text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    if (btn) {
      const orig = btn.innerHTML;
      btn.innerHTML = '<i class="bi bi-check-lg"></i>';
      setTimeout(() => { btn.innerHTML = orig; }, 1500);
    }
  });
};

// ── Toast notification (lightweight) ──────────────────────
window.showToast = function (msg, type = 'success') {
  const colours = { success: '#2d7a2d', error: '#c62828', info: '#1565c0' };
  const toast = document.createElement('div');
  toast.style.cssText = `
    position:fixed;bottom:80px;right:20px;z-index:9999;
    background:${colours[type] || colours.success};color:#fff;
    padding:0.6rem 1rem;border-radius:8px;font-size:0.85rem;
    box-shadow:0 4px 12px rgba(0,0,0,0.3);
    animation:fadeIn 0.3s ease;
    max-width:280px;word-break:break-word;
  `;
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => { toast.remove(); }, 3000);
};
