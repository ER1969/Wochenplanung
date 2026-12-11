// ====== UI-Hilfsfunktionen ======

/**
 * Maskiert HTML-Sonderzeichen, um XSS zu verhindern.
 */
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

/**
 * Zeigt genau eine der vier Hauptansichten.
 */
function show(id) {
  ['login', 'forgot', 'recovery', 'app'].forEach(x => {
    const el = document.getElementById(x);
    if (el) el.style.display = (x === id ? '' : 'none');
  });
}

/**
 * Aktualisiert die analoge Uhr im Header.
 */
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

/**
 * Formatiert ein Date-Objekt als YYYY-MM-DD (lokal, nicht UTC).
 */
function dateToStr(d) {
  return d.getFullYear()
    + '-' + String(d.getMonth() + 1).padStart(2, '0')
    + '-' + String(d.getDate()).padStart(2, '0');
}

/**
 * Gibt eine kurze Meldung in der Konsole aus (Platzhalter für spätere UI-Meldungen).
 */
function say(msg) {
  console.log('[Jannick]', msg);
}

// Uhr sofort und dann jede Sekunde starten
document.addEventListener('DOMContentLoaded', () => {
  updateClock();
  setInterval(updateClock, 1000);
});