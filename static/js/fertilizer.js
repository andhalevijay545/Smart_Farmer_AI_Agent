/* ============================================================
   KisanMitra — fertilizer.js
   Handles: Fertilizer calculator form & result rendering
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('fertForm');
  if (form) form.addEventListener('submit', calculateFertilizer);
});

// ── Calculate Fertilizer ───────────────────────────────────
async function calculateFertilizer(e) {
  e.preventDefault();

  const cropSelect = document.getElementById('fCrop')?.value;
  const cropCustom = document.getElementById('fCropCustom')?.value?.trim();
  const crop       = cropCustom || cropSelect;
  const area       = document.getElementById('fArea')?.value || 1;
  const areaUnit   = document.getElementById('fAreaUnit')?.value || 'acres';
  const soil       = document.getElementById('fSoil')?.value || 'Alluvial';
  const stage      = document.getElementById('fStage')?.value || 'full season';
  const organic    = document.getElementById('fOrganic')?.checked || false;

  if (!crop) { showToast('Please select or enter a crop.', 'error'); return; }

  showFertState('loading');

  try {
    const resp = await fetch('/api/fertilizer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        crop,
        area: parseFloat(area),
        area_unit: areaUnit,
        soil_type: soil,
        growth_stage: stage,
        organic_preference: organic,
      }),
    });
    const data = await resp.json();
    showFertState('result', data.recommendation, `${crop} · ${area} ${areaUnit}`);
  } catch {
    showFertState('error');
  }
}

// ── UI State ───────────────────────────────────────────────
function showFertState(state, content = '', meta = '') {
  const empty   = document.getElementById('fertEmptyState');
  const loading = document.getElementById('fertLoading');
  const result  = document.getElementById('fertResult');
  const output  = document.getElementById('fertOutput');
  const metaEl  = document.getElementById('fertMeta');

  [empty, loading, result].forEach(el => { if (el) el.classList.add('d-none'); });

  if (state === 'loading' && loading) {
    loading.classList.remove('d-none');
  } else if (state === 'result' && result) {
    result.classList.remove('d-none');
    if (output) output.innerHTML = window.renderMarkdown(content);
    if (metaEl) metaEl.textContent = `IBM Granite AI · ${meta}`;
    window._lastFert = content;
  } else if (state === 'error' && empty) {
    empty.classList.remove('d-none');
    if (empty.querySelector('h5'))
      empty.querySelector('h5').textContent = '⚠️ Error. Please try again.';
  } else if (empty) {
    empty.classList.remove('d-none');
  }
}

// ── Copy result ────────────────────────────────────────────
window.copyFert = function () {
  const text = window._lastFert || document.getElementById('fertOutput')?.innerText || '';
  navigator.clipboard.writeText(text).then(() => showToast('Copied!', 'success'));
};
