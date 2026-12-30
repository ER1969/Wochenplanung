// ====== Einkauf (Einkauf-Objekt, Grundpreis, Begründung, Historie) ======

let currentTrip = null;
let tripItems = [];

// --- Einkauf-Modal öffnen/schließen ---
document.getElementById('open-shopping').addEventListener('click', () => {
  document.getElementById('shopping-modal').classList.add('show');
  loadShoppingTrips();
});
document.getElementById('shopping-close').addEventListener('click', () => {
  document.getElementById('shopping-modal').classList.remove('show');
});

// --- Einkauf starten ---
document.getElementById('trip-save').addEventListener('click', async () => {
  const date = document.getElementById('trip-date').value || dateToStr(new Date());
  const shopsRaw = document.getElementById('trip-shops').value.trim();
  const shops = shopsRaw ? shopsRaw.split(',').map(s => s.trim()).filter(Boolean) : [];

  const { data, error } = await sb.from('shopping_trips').insert({
    user_id: currentUser.id,
    trip_date: date,
    shops
  }).select().single();

  if (error) { alert('Fehler: ' + error.message); return; }
  currentTrip = data;
  loadTripItems();
});

// --- Einkauf laden (aktueller + Historie) ---
async function loadShoppingTrips() {
  const { data, error } = await sb.from('shopping_trips')
    .select('*').eq('user_id', currentUser.id)
    .order('trip_date', { ascending: false }).limit(20);

  if (error) { console.warn(error); return; }

  // Aktueller (nicht abgeschlossener) Einkauf
  const current = (data || []).find(t => !t.done);
  currentTrip = current || null;
  if (currentTrip) {
    document.getElementById('trip-date').value = currentTrip.trip_date;
    document.getElementById('trip-shops').value = (currentTrip.shops || []).join(', ');
    loadTripItems();
  } else {
    document.getElementById('trip-date').value = dateToStr(new Date());
    document.getElementById('trip-shops').value = '';
    tripItems = [];
    renderTripItems();
  }

  // Historie
  const history = (data || []).filter(t => t.done);
  const histList = document.getElementById('shopping-history-list');
  histList.innerHTML = '';
  if (!history.length) {
    histList.innerHTML = '<div class="empty">Noch keine abgeschlossenen Einkäufe.</div>';
    return;
  }
  history.forEach(t => {
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `
      <div class="text">
        <b>${new Date(t.trip_date).toLocaleDateString('de-DE')}</b>
        ${(t.shops || []).length ? ' – ' + escapeHtml((t.shops || []).join(', ')) : ''}
      </div>
    `;
    histList.appendChild(div);
  });
}

// --- Artikel des aktuellen Einkaufs laden ---
async function loadTripItems() {
  if (!currentTrip) { tripItems = []; renderTripItems(); return; }
  const { data, error } = await sb.from('shopping_trip_items')
    .select('*').eq('trip_id', currentTrip.id)
    .order('created_at', { ascending: true });
  if (error) { console.warn(error); return; }
  tripItems = data || [];
  renderTripItems();
}

// --- Artikel-Liste rendern ---
function renderTripItems() {
  const list = document.getElementById('trip-items');
  list.innerHTML = '';
  if (!tripItems.length) {
    list.innerHTML = '<div class="empty">Noch keine Artikel.</div>';
    return;
  }
  tripItems.forEach(item => {
    const div = document.createElement('div');
    div.className = 'shopping-item' + (item.done ? ' done' : '');

    const basePrice = calcBasePrice(item);
    const baseLabel = basePrice != null
      ? `${basePrice.toFixed(2)} € / ${item.pack_unit === 'stk' ? 'Stk' : item.pack_unit}`
      : '–';
    const warn = isBasePriceOld(item) ? ' warn' : '';

    div.innerHTML = `
      <input type="checkbox" ${item.done ? 'checked' : ''} data-id="${item.id}">
      <div class="name">${escapeHtml(item.text)}</div>
      <div class="meta">${item.quantity || 1} × ${item.pack_size || '?'} ${item.pack_unit || ''} – ${item.price != null ? item.price.toFixed(2) + ' €' : '–'}</div>
      <div class="base${warn}">${baseLabel}${warn ? ' ?' : ''}</div>
      <button class="del" data-id="${item.id}">×</button>
    `;
    list.appendChild(div);
  });

  list.querySelectorAll('input[type=checkbox]').forEach(cb => {
    cb.addEventListener('change', async e => {
      await sb.from('shopping_trip_items').update({ done: e.target.checked }).eq('id', e.target.dataset.id);
      loadTripItems();
    });
  });
  list.querySelectorAll('.del').forEach(btn => {
    btn.addEventListener('click', async e => {
      if (!confirm('Artikel löschen?')) return;
      await sb.from('shopping_trip_items').delete().eq('id', e.target.dataset.id);
      loadTripItems();
    });
  });
}

// --- Grundpreis berechnen ---
function calcBasePrice(item) {
  if (item.price == null || !item.pack_size) return null;
  const qty = item.quantity || 1;
  const total = qty * item.pack_size;
  if (total <= 0) return null;
  return item.price / total;
}

// --- Grundpreis > 28 Tage alt? ---
function isBasePriceOld(item) {
  if (!item.base_price_updated_at) return true;
  const updated = new Date(item.base_price_updated_at);
  const diffDays = (Date.now() - updated.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays > 28;
}

// --- Artikel hinzufügen ---
document.getElementById('trip-item-add').addEventListener('click', async () => {
  if (!currentTrip) { alert('Bitte zuerst einen Einkauf starten.'); return; }
  const name = document.getElementById('trip-item-name').value.trim();
  const qty = parseFloat(document.getElementById('trip-item-qty').value) || 1;
  const pack = parseFloat(document.getElementById('trip-item-pack').value) || null;
  const unit = document.getElementById('trip-item-unit').value;
  const price = parseFloat(document.getElementById('trip-item-price').value) || null;
  const source = document.getElementById('trip-item-source').value;
  const shop = document.getElementById('trip-item-shop').value.trim() || null;
  const reason = document.getElementById('trip-item-reason-input').value.trim() || null;

  if (!name) { alert('Bitte Artikelname eingeben.'); return; }

  // Artikel suchen oder anlegen
  let articleId = null;
  const { data: existing } = await sb.from('articles')
    .select('*').eq('user_id', currentUser.id).eq('name', name).limit(1);
  if (existing && existing.length) {
    articleId = existing[0].id;
  } else {
    const { data: newArt } = await sb.from('articles').insert({
      user_id: currentUser.id, name, pack_size: pack, pack_unit: unit, category: 'h'
    }).select().single();
    if (newArt) articleId = newArt.id;
  }

  // Grundpreis berechnen
  const basePrice = (price && pack) ? price / (qty * pack) : null;

  // Artikel-Position anlegen
  await sb.from('shopping_trip_items').insert({
    trip_id: currentTrip.id,
    article_id: articleId,
    user_id: currentUser.id,
    text: name,
    quantity: qty,
    pack_size: pack,
    pack_unit: unit,
    price,
    price_source: source,
    shop
  });

  // Preis-Historie
  if (articleId && price != null) {
    await sb.from('article_prices').insert({
      article_id: articleId,
      user_id: currentUser.id,
      shop,
      price,
      base_price: basePrice,
      base_price_unit: unit,
      price_source: source
    });
    // Artikel-Stammdaten aktualisieren
    await sb.from('articles').update({
      base_price: basePrice,
      base_price_unit: unit,
      base_price_source: source,
      base_price_updated_at: new Date().toISOString(),
      base_price_reason: reason
    }).eq('id', articleId);
  }

  // Felder leeren
  document.getElementById('trip-item-name').value = '';
  document.getElementById('trip-item-qty').value = '1';
  document.getElementById('trip-item-pack').value = '';
  document.getElementById('trip-item-price').value = '';
  document.getElementById('trip-item-shop').value = '';
  document.getElementById('trip-item-reason-input').value = '';
  document.getElementById('trip-item-reason').style.display = 'none';

  loadTripItems();
});

// --- Begründungs-Buttons ---
document.querySelectorAll('.reason-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.reason-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('trip-item-reason-input').value = btn.dataset.text;
  });
});

// --- Grundpreis-Anzeige beim Tippen (optional) ---
document.getElementById('trip-item-price').addEventListener('input', updateBasePreview);
document.getElementById('trip-item-pack').addEventListener('input', updateBasePreview);
document.getElementById('trip-item-qty').addEventListener('input', updateBasePreview);

function updateBasePreview() {
  const qty = parseFloat(document.getElementById('trip-item-qty').value) || 1;
  const pack = parseFloat(document.getElementById('trip-item-pack').value) || 0;
  const price = parseFloat(document.getElementById('trip-item-price').value) || 0;
  const unit = document.getElementById('trip-item-unit').value;
  const baseEl = document.getElementById('trip-item-base');
  if (price > 0 && pack > 0) {
    const base = price / (qty * pack);
    baseEl.textContent = `Grundpreis: ${base.toFixed(2)} € / ${unit}`;
  } else {
    baseEl.textContent = '';
  }
}
