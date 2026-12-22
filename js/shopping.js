async function loadShopping() {
  const list = document.getElementById('shop-list');
  list.innerHTML = '<div class="empty">Lade …</div>';
  const { data, error } = await sb.from('shopping_items')
    .select('*').order('created_at', { ascending: true });
  if (error) {
    list.innerHTML = '<div class="empty">Fehler: ' + error.message + '</div>';
    return;
  }
  const datalist = document.getElementById('shop-suggestions');
  datalist.innerHTML = '';
  if (data) {
    const uniqueNames = [...new Set(data.map(item => item.text))];
    uniqueNames.slice(-10).forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      datalist.appendChild(option);
    });
  }
  if (!data || !data.length) {
    list.innerHTML = '<div class="empty">Noch keine Einträge.</div>';
    if (typeof calculateBudget === 'function') calculateBudget();
    return;
  }
  list.innerHTML = '';
  data.forEach(item => {
    const div = document.createElement('div');
    div.className = 'item' + (item.done ? ' done' : '');
    const badgeClass = item.category === 't' ? 'badge-t' : 'badge-h';
    const badgeText = item.category === 't' ? '🎉 Taschengeld' : '🏠 Haushalt';
    div.innerHTML = `
      <input type="checkbox" ${item.done ? 'checked' : ''} data-id="${item.id}">
      <div class="text">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span>${escapeHtml(item.text)}</span>
          <span class="badge ${badgeClass}" data-id="${item.id}" style="cursor:pointer;" title="Klicken zum Ändern">${badgeText}</span>
        </div>
        <div class="price-inputs">
          <span title="Geschätzter Preis">~</span>
          <input type="number" step="0.01" class="est-price" value="${item.estimated_price || ''}" data-id="${item.id}" placeholder="0.00">
          <span>€</span>
          <span title="Tatsächlich bezahlt" style="margin-left:8px; color:var(--accent)">✓</span>
          <input type="number" step="0.01" class="act-price" value="${item.actual_price || ''}" data-id="${item.id}" placeholder="0.00">
          <span>€</span>
        </div>
      </div>
      <button class="del" data-id="${item.id}" title="Löschen">×</button>
    `;
    list.appendChild(div);
  });
  list.querySelectorAll('input[type=checkbox]').forEach(cb => {
    cb.addEventListener('change', async e => {
      await sb.from('shopping_items').update({ done: e.target.checked }).eq('id', e.target.dataset.id);
      e.target.closest('.item').classList.toggle('done', e.target.checked);
      if (typeof calculateBudget === 'function') calculateBudget();
    });
  });
  list.querySelectorAll('.est-price').forEach(inp => {
    inp.addEventListener('change', async e => {
      await sb.from('shopping_items').update({
        estimated_price: e.target.value === '' ? 0 : parseFloat(e.target.value)
      }).eq('id', e.target.dataset.id);
      if (typeof calculateBudget === 'function') calculateBudget();
    });
  });
  list.querySelectorAll('.act-price').forEach(inp => {
    inp.addEventListener('change', async e => {
      await sb.from('shopping_items').update({
        actual_price: e.target.value === '' ? null : parseFloat(e.target.value)
      }).eq('id', e.target.dataset.id);
      if (typeof calculateBudget === 'function') calculateBudget();
    });
  });
  list.querySelectorAll('.del').forEach(btn => {
    btn.addEventListener('click', async e => {
      if (!confirm('Eintrag löschen?')) return;
      await sb.from('shopping_items').delete().eq('id', e.target.dataset.id);
      loadShopping();
    });
  });
  list.querySelectorAll('.badge').forEach(badge => {
    badge.addEventListener('click', async e => {
      const id = e.target.dataset.id;
      const isCurrentlyT = e.target.classList.contains('badge-t');
      const newCat = isCurrentlyT ? 'h' : 't';
      await sb.from('shopping_items').update({ category: newCat }).eq('id', id);
      loadShopping();
    });
  });
  if (typeof calculateBudget === 'function') calculateBudget();
}
document.getElementById('shop-add').addEventListener('click', async () => {
  const inp = document.getElementById('shop-input');
  const inpPrice = document.getElementById('shop-est-price');
  const cat = document.getElementById('shop-category').value;
  const text = inp.value.trim();
  const price = parseFloat(inpPrice.value) || 0;
  if (!text) return;
  const { error } = await sb.from('shopping_items').insert({
    user_id: currentUser.id,
    text,
    estimated_price: price,
    category: cat
  });
  if (error) { alert('Fehler: ' + error.message); return; }
  inp.value = '';
  inpPrice.value = '';
  loadShopping();
});
document.getElementById('shop-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('shop-add').click();
});
document.getElementById('shop-copy').addEventListener('click', async () => {
  const { data } = await sb.from('shopping_items')
    .select('*').eq('done', false).order('created_at', { ascending: true });
  if (!data || !data.length) return alert('Liste ist leer.');
  const text = 'Einkaufsliste:\n' + data.map(i =>
    '- ' + i.text + (i.estimated_price ? ' (~' + i.estimated_price + ' €)' : '')
  ).join('\n');
  try {
    await navigator.clipboard.writeText(text);
    alert('Liste kopiert.');
  } catch (e) {
    alert('Kopieren fehlgeschlagen.');
  }
});
document.getElementById('shop-sms').addEventListener('click', async () => {
  const { data } = await sb.from('shopping_items')
    .select('*').eq('done', false).order('created_at', { ascending: true });
  if (!data || !data.length) return alert('Liste ist leer.');
  const text = 'Einkaufsliste:\n' + data.map(i =>
    '- ' + i.text + (i.estimated_price ? ' (~' + i.estimated_price + ' €)' : '')
  ).join('\n');
  try { await navigator.clipboard.writeText(text); } catch (e) {}
  window.location.href = 'sms:?&body=' + encodeURIComponent(text);
  setTimeout(() => { alert('SMS-App geöffnet. Text in Zwischenablage.'); }, 500);
});