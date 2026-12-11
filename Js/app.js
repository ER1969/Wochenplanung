// ====== App-Initialisierung ======
// Wird von auth.js aufgerufen, sobald ein Nutzer eingeloggt ist.

function startApp() {
  show('app');
  updateClock();

  // Rolle bestimmen
  globalIsBetreuer = isBetreuer(currentUser);
  document.getElementById('user-info').textContent =
    currentUser.email + (globalIsBetreuer ? ' (Betreuer)' : '');

  // Betreuer-spezifische Karten einblenden
  if (globalIsBetreuer) {
    document.getElementById('report-card').style.display = 'block';
    document.getElementById('private-card').style.display = 'block';
    document.getElementById('i-btn').style.display = 'block';
  }

  // Feature-Module laden (Reihenfolge: Budget zuerst, weil calculateBudget
  // von shopping_items abhängt; die anderen Module sind in Runde 2 noch leer)
  loadBudget();
  if (typeof updateDayHeader === 'function') updateDayHeader();
  if (typeof loadPlan === 'function') loadPlan();
  if (typeof loadShopping === 'function') loadShopping();
  if (typeof loadPublicNotes === 'function') loadPublicNotes();
  if (typeof loadGoals === 'function') loadGoals();
}

// ====== Auto-Login beim Laden der Seite ======
// Wenn eine Session existiert, direkt in die App springen.
document.addEventListener('DOMContentLoaded', async () => {
  const s = await getSession();
  if (s) {
    session = s;
    currentUser = s.user;
    startApp();
  }
});