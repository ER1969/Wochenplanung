// ====== Budget-Karte (Haushaltsgeld + Taschengeld) ======
// Zustand: currentBudget (aus Supabase-Tabelle monthly_budget)

let currentBudget = null;

/**
 * Liefert den aktuellen Monat als "YYYY-MM".
 */
function getMonthStr() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

/**
 * Lädt das Budget für den aktuellen Monat.
 * Falls keins existiert, wird eins mit 0 angelegt.
 */
async function loadBudget() {
  const month = getMonthStr();
  const { data, error } = await sb.from('monthly_budget')
    .select('*').eq('user_id', currentUser.id).eq('month_str', month).single();

  if (error && error.code !== 'PGRST116') {
    console.warn('Budget laden fehlgeschlagen:', error.message);
    return;
  }

  if (data) {
    currentBudget = data;
  } else {
    const newBudget = { user_id: currentUser.id, month_str: month, budget_haushalt: 0, budget_taschengeld: 0 };
    const { data: inserted } = await sb.from('monthly_budget').insert(newBudget).select().single();
    if (inserted) currentBudget = inserted;
  }

  if (currentBudget) {
    document.getElementById('b-h-start').value = currentBudget.budget_haushalt || 0;
    document.getElementById('b-t-start').value = currentBudget.budget_taschengeld || 0;
    document.getElementById('b-h-actual').value = currentBudget.actual_haushalt !== null ? currentBudget.actual_haushalt : '';
    document.getElementById('b-t-actual').value = currentBudget.actual_taschengeld !== null ? currentBudget.actual_taschengeld : '';
    calculateBudget();
  }
}

/**
 * Speichert die eingegebenen Budget-Werte.
 */
async function saveBudget() {
  if (!currentBudget) return;
  const hStart = parseFloat(document.getElementById('b-h-start').value) || 0;
  const tStart = parseFloat(document.getElementById('b-t-start').value) || 0;
  const hActualRaw = document.getElementById('b-h-actual').value;
  const tActualRaw = document.getElementById('b-t-actual').value;

  currentBudget.budget_haushalt = hStart;
  currentBudget.budget_taschengeld = tStart;
  currentBudget.actual_haushalt = hActualRaw === '' ? null : parseFloat(hActualRaw);
  currentBudget.actual_taschengeld = tActualRaw === '' ? null : parseFloat(tActualRaw);

  await sb.from('monthly_budget').update({
    budget_haushalt: hStart,
    budget_taschengeld: tStart,
    actual_haushalt: currentBudget.actual_haushalt,
    actual_taschengeld: currentBudget.actual_taschengeld
  }).eq('id', currentBudget.id);

  calculateBudget();
}

/**
 * Berechnet die ausgabenbasierten Restwerte und aktualisiert die Anzeige.
 */
async function calculateBudget() {
  if (!currentBudget) return;
  const { data: shops } = await sb.from('shopping_items').select('*');
  let spentH = 0, spentT = 0;

  if (shops) {
    shops.forEach(s => {
      const price = s.done
        ? (s.actual_price !== null ? s.actual_price : (s.estimated_price || 0))
        : (s.estimated_price || 0);
      if ((s.category || 'h') === 'h') spentH += price;
      if (s.category === 't') spentT += price;
    });
  }

  updateBudgetDisplay('h', currentBudget.budget_haushalt, currentBudget.actual_haushalt, spentH);
  updateBudgetDisplay('t', currentBudget.budget_taschengeld, currentBudget.actual_taschengeld, spentT);
}

/**
 * Zeigt einen einzelnen Budget-Topf (h oder t) an.
 */
function updateBudgetDisplay(type, start, actualOverride, spent) {
  const restCalc = start - spent;
  const rest = actualOverride !== null ? actualOverride : restCalc;
  const percent = start > 0 ? Math.min(100, Math.max(0, ((start - rest) / start) * 100)) : 0;

  let color = 'var(--green)';
  if (percent > 70) color = 'var(--yellow)';
  if (percent > 90) color = 'var(--red)';

  const bar = document.getElementById('bar-' + type);
  bar.style.width = percent + '%';
  bar.style.backgroundColor = color;

  const today = new Date();
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const daysLeft = lastDay - today.getDate() + 1;
  const perDay = daysLeft > 0 ? (rest / daysLeft).toFixed(2) : 0;

  document.getElementById('text-' + type).innerHTML =
    `Noch <b>${rest.toFixed(2)} €</b> übrig (${perDay} € / Tag für ${daysLeft} Tage)`;
}

/**
 * Bucht Geld zwischen Haushalt und Taschengeld um.
 */
document.getElementById('transfer-btn').addEventListener('click', async () => {
  if (!currentBudget) return;
  const from = document.getElementById('transfer-from').value;
  const amount = parseFloat(document.getElementById('transfer-amount').value);
  if (isNaN(amount) || amount <= 0) return;

  let hStart = currentBudget.budget_haushalt;
  let tStart = currentBudget.budget_taschengeld;

  if (from === 't') {
    if (tStart < amount) return alert('Nicht genug Taschengeld.');
    tStart -= amount; hStart += amount;
  } else {
    if (hStart < amount) return alert('Nicht genug Haushaltsgeld.');
    hStart -= amount; tStart += amount;
  }

  currentBudget.budget_haushalt = hStart;
  currentBudget.budget_taschengeld = tStart;
  currentBudget.actual_haushalt = null;
  currentBudget.actual_taschengeld = null;

  document.getElementById('b-h-start').value = hStart;
  document.getElementById('b-t-start').value = tStart;
  document.getElementById('b-h-actual').value = '';
  document.getElementById('b-t-actual').value = '';

  await sb.from('monthly_budget').update({
    budget_haushalt: hStart,
    budget_taschengeld: tStart,
    actual_haushalt: null,
    actual_taschengeld: null
  }).eq('id', currentBudget.id);

  document.getElementById('transfer-amount').value = '';
  calculateBudget();
});

// Änderungen an den Eingabefeldern speichern
document.getElementById('b-h-start').addEventListener('change', saveBudget);
document.getElementById('b-t-start').addEventListener('change', saveBudget);
document.getElementById('b-h-actual').addEventListener('change', saveBudget);
document.getElementById('b-t-actual').addEventListener('change', saveBudget);