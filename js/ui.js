function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
function show(id) {
  ['login', 'forgot', 'recovery', 'app'].forEach(x => {
    const el = document.getElementById(x);
    if (el) el.style.display = (x === id ? '' : 'none');
  });
}
function updateClock() {
  const hourHand = document.getElementById('hour-hand');
  const minHand = document.getElementById('min-hand');
  if (!hourHand || !minHand) return;
  const now = new Date();
  const h = now.getHours();
  const m = now.getMinutes();
  hourHand.style.transform = `rotate(${(h % 12) * 30 + (m / 60) * 30}deg)`;
  minHand.style.transform = `rotate(${m * 6}deg)`;
}
function dateToStr(d) {
  return d.getFullYear()
    + '-' + String(d.getMonth() + 1).padStart(2, '0')
    + '-' + String(d.getDate()).padStart(2, '0');
}
function say(msg) { console.log('[Jannick]', msg); }

// --- Accordion: alle öffnen / alle schließen ---
function initAccordion() {
  const openAll = document.getElementById('acc-open-all');
  const closeAll = document.getElementById('acc-close-all');
  if (openAll) openAll.addEventListener('click', () => {
    document.querySelectorAll('details.accordion').forEach(d => d.open = true);
  });
  if (closeAll) closeAll.addEventListener('click', () => {
    document.querySelectorAll('details.accordion').forEach(d => d.open = false);
  });
}

// --- Breitbild-Toggle (Auto / Breit / Schmal) ---
function applyViewMode() {
  const mode = localStorage.getItem('jr99_view_mode') || 'auto';
  document.body.classList.remove('view-auto', 'view-wide', 'view-narrow');
  document.body.classList.add('view-' + mode);
  const btn = document.getElementById('view-toggle');
  if (btn) {
    btn.textContent = mode === 'wide' ? '⛶' : (mode === 'narrow' ? '📱' : '🔄');
    btn.title = 'Ansicht: ' + (mode === 'wide' ? 'Breit' : (mode === 'narrow' ? 'Schmal' : 'Automatik'));
  }
}
function initViewToggle() {
  const btn = document.getElementById('view-toggle');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const order = ['auto', 'wide', 'narrow'];
    const current = localStorage.getItem('jr99_view_mode') || 'auto';
    const next = order[(order.indexOf(current) + 1) % order.length];
    localStorage.setItem('jr99_view_mode', next);
    applyViewMode();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  updateClock();
  setInterval(updateClock, 1000);
  initAccordion();
  initViewToggle();
  applyViewMode();
});
