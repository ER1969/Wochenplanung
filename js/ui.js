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
document.addEventListener('DOMContentLoaded', () => {
  updateClock();
  setInterval(updateClock, 1000);
});