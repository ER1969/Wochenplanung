function startApp() {
  show('app');
  updateClock();
  globalIsBetreuer = isBetreuer(currentUser);
  document.getElementById('user-info').textContent =
    currentUser.email + (globalIsBetreuer ? ' (Betreuer)' : '');
  if (globalIsBetreuer) {
    document.getElementById('report-card').style.display = 'block';
    document.getElementById('private-card').style.display = 'block';
    document.getElementById('i-btn').style.display = 'block';
  }
  loadBudget();
  if (typeof updateDayHeader === 'function') updateDayHeader();
  if (typeof loadPlan === 'function') loadPlan();
  if (typeof loadPublicNotes === 'function') loadPublicNotes();
  if (typeof loadGoals === 'function') loadGoals();
  if (typeof loadShoppingTrips === 'function') loadShoppingTrips();
}
document.addEventListener('DOMContentLoaded', async () => {
  const s = await getSession();
  if (s) { session = s; currentUser = s.user; startApp(); }
});
