/* ============================================================
   KisanMitra — agribusiness.js
   Handles: Business category cards, custom query, AI output
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  bindBizCards();
});

// ── Bind business category cards ──────────────────────────
function bindBizCards() {
  document.querySelectorAll('.biz-card').forEach(card => {
    card.addEventListener('click', () => {
      const category = card.getAttribute('data-category');
      const query    = card.getAttribute('data-query');

      // Visual selection
      document.querySelectorAll('.biz-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');

      // Scroll to result
      const resultCard = document.getElementById('bizResultCard');
      if (resultCard) {
        resultCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      fetchBizGuide(category, query);
    });
  });
}

// ── Custom query ───────────────────────────────────────────
window.customBizQuery = function () {
  const input = document.getElementById('bizQuery');
  const query = input ? input.value.trim() : '';
  if (!query) { showToast('Please enter a question.', 'info'); return; }
  fetchBizGuide('General Agri-Business', query);
};

// ── Fetch AI business guide ────────────────────────────────
async function fetchBizGuide(category, query) {
  const resultCard  = document.getElementById('bizResultCard');
  const loading     = document.getElementById('bizLoading');
  const result      = document.getElementById('bizResult');
  const output      = document.getElementById('bizOutput');
  const title       = document.getElementById('bizResultTitle');

  if (!resultCard) return;
  resultCard.classList.remove('d-none');

  // Show loading
  if (loading) loading.classList.remove('d-none');
  if (result) result.classList.add('d-none');

  try {
    const resp = await fetch('/api/agribusiness', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, query }),
    });
    const data = await resp.json();

    if (loading) loading.classList.add('d-none');
    if (result)  result.classList.remove('d-none');
    if (title)   title.textContent = category;
    if (output)  output.innerHTML = window.renderMarkdown(data.information || 'No information available.');

    window._lastBiz = data.information || '';
  } catch {
    if (loading) loading.classList.add('d-none');
    if (result)  result.classList.remove('d-none');
    if (output)  output.innerHTML = '<p style="color:var(--text-muted)">⚠️ Could not fetch business guide. Please try again.</p>';
  }
}

// ── Copy result ────────────────────────────────────────────
window.copyBiz = function () {
  const text = window._lastBiz || document.getElementById('bizOutput')?.innerText || '';
  navigator.clipboard.writeText(text).then(() => showToast('Copied to clipboard!', 'success'));
};
