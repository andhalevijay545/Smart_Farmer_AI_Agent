/* ============================================================
   KisanMitra — planner.js
   Handles: Crop planning form, loading steps, plan output
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('plannerForm');
  if (form) form.addEventListener('submit', generatePlan);
});

// ── Generate Crop Plan ─────────────────────────────────────
async function generatePlan(e) {
  e.preventDefault();

  const state     = document.getElementById('pState')?.value;
  const soil      = document.getElementById('pSoil')?.value || 'Not specified';
  const acres     = document.getElementById('pAcres')?.value || 1;
  const season    = document.getElementById('pSeason')?.value;
  const irrigation= document.getElementById('pIrrigation')?.value;
  const goals     = document.getElementById('pGoals')?.value;
  const budgetEl  = document.querySelector('input[name="budget"]:checked');
  const budget    = budgetEl ? budgetEl.value : 'medium';

  if (!state) { showToast('Please select your state.', 'error'); return; }

  showPlanState('loading');
  animateLoadingSteps();

  try {
    const resp = await fetch('/api/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state, soil_type: soil, land_acres: parseFloat(acres),
        season, irrigation, goals, budget }),
    });
    const data = await resp.json();
    showPlanState('result', data.plan, `${state} · ${soil} · ${acres} acres`);
  } catch {
    showPlanState('error');
  }
}

// ── UI State Management ────────────────────────────────────
function showPlanState(state, content = '', meta = '') {
  const empty   = document.getElementById('planEmptyState');
  const loading = document.getElementById('planLoading');
  const result  = document.getElementById('planResult');
  const output  = document.getElementById('planOutput');
  const metaEl  = document.getElementById('planMeta');

  [empty, loading, result].forEach(el => { if (el) el.classList.add('d-none'); });

  if (state === 'loading' && loading) {
    loading.classList.remove('d-none');
  } else if (state === 'result' && result) {
    result.classList.remove('d-none');
    if (output) output.innerHTML = window.renderMarkdown(content);
    if (metaEl) metaEl.textContent = `IBM Granite AI · ${meta}`;
    // Store for copy
    window._lastPlan = content;
  } else if (state === 'error' && empty) {
    empty.classList.remove('d-none');
    empty.querySelector('h5').textContent = '⚠️ Error generating plan. Please try again.';
  } else if (empty) {
    empty.classList.remove('d-none');
  }
}

// ── Animate loading steps ──────────────────────────────────
function animateLoadingSteps() {
  const steps = document.querySelectorAll('.loading-step');
  let i = 0;
  steps.forEach(s => s.classList.remove('active'));
  const interval = setInterval(() => {
    if (i > 0) steps[i - 1]?.classList.remove('active');
    if (i < steps.length) {
      steps[i]?.classList.add('active');
      i++;
    } else {
      clearInterval(interval);
    }
  }, 900);
}

// ── Copy plan to clipboard ─────────────────────────────────
window.copyPlan = function () {
  const text = window._lastPlan || document.getElementById('planOutput')?.innerText || '';
  navigator.clipboard.writeText(text).then(() => showToast('Plan copied!', 'success'));
};
