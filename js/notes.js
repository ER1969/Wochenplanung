async function loadPublicNotes() {
  const list = document.getElementById('pub-list');
  list.innerHTML = '<div class="empty">Lade …</div>';
  const { data, error } = await sb.from('public_notes')
    .select('*').order('created_at', { ascending: false });
  if (error) {
    list.innerHTML = '<div class="empty">Fehler: ' + error.message + '</div>';
    return;
  }
  if (!data.length) {
    list.innerHTML = '<div class="empty">Noch keine Notizen.</div>';
    return;
  }
  list.innerHTML = '';
  data.forEach(item => {
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `
      <div class="text">
        ${escapeHtml(item.text)}<br>
        <span class="muted">${new Date(item.created_at).toLocaleString('de-DE')}</span>
      </div>
      <button class="del" data-id="${item.id}">×</button>
    `;
    list.appendChild(div);
  });
  list.querySelectorAll('.del').forEach(btn => {
    btn.addEventListener('click', async e => {
      if (!confirm('Notiz löschen?')) return;
      await sb.from('public_notes').delete().eq('id', e.target.dataset.id);
      loadPublicNotes();
    });
  });
}
document.getElementById('pub-add').addEventListener('click', async () => {
  const inp = document.getElementById('pub-input');
  const text = inp.value.trim();
  if (!text) return;
  await sb.from('public_notes').insert({ user_id: currentUser.id, text });
  inp.value = '';
  loadPublicNotes();
});
document.getElementById('pub-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('pub-add').click();
});
const iBtn = document.getElementById('i-btn');
let holdTimer = null;
function startHold(e) {
  e.preventDefault();
  if (!currentUser || !isBetreuer(currentUser)) return;
  iBtn.style.background = 'var(--red)';
  holdTimer = setTimeout(() => {
    iBtn.style.background = 'var(--accent)';
    document.getElementById('private-modal').classList.add('show');
  }, 8000);
}
function cancelHold() {
  if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
  iBtn.style.background = 'var(--accent)';
}
iBtn.addEventListener('pointerdown', startHold);
iBtn.addEventListener('pointerup', cancelHold);
iBtn.addEventListener('pointerleave', cancelHold);
iBtn.addEventListener('pointercancel', cancelHold);
document.getElementById('private-close').addEventListener('click', () => {
  document.getElementById('private-modal').classList.remove('show');
});
document.getElementById('private-unlock').addEventListener('click', async () => {
  const pw = document.getElementById('private-pw').value;
  const err = document.getElementById('private-err');
  err.textContent = '';
  if (pw !== BETREUER_PASSWORT) {
    err.textContent = 'Falsches Passwort.';
    return;
  }
  document.getElementById('private-modal').classList.remove('show');
  document.getElementById('private-card').style.display = 'block';
  loadPrivateNotes();
});
async function loadPrivateNotes() {
  const list = document.getElementById('priv-list');
  list.innerHTML = '<div class="empty">Lade …</div>';
  const { data, error } = await sb.from('private_notes')
    .select('*').order('created_at', { ascending: false });
  if (error) {
    list.innerHTML = '<div class="empty">Fehler: ' + error.message + '</div>';
    return;
  }
  if (!data.length) {
    list.innerHTML = '<div class="empty">Noch keine privaten Notizen.</div>';
    return;
  }
  list.innerHTML = '';
  data.forEach(item => {
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `
      <div class="text">
        ${escapeHtml(item.text)}<br>
        <span class="muted">${new Date(item.created_at).toLocaleString('de-DE')}</span>
      </div>
      <button class="del" data-id="${item.id}">×</button>
    `;
    list.appendChild(div);
  });
  list.querySelectorAll('.del').forEach(btn => {
    btn.addEventListener('click', async e => {
      if (!confirm('Private Notiz löschen?')) return;
      await sb.from('private_notes').delete().eq('id', e.target.dataset.id);
      loadPrivateNotes();
    });
  });
}
document.getElementById('priv-add').addEventListener('click', async () => {
  const inp = document.getElementById('priv-input');
  const text = inp.value.trim();
  if (!text) return;
  await sb.from('private_notes').insert({ user_id: currentUser.id, text });
  inp.value = '';
  loadPrivateNotes();
});