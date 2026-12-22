let currentGoals = [];
async function loadGoals() {
  const { data, error } = await sb.from('goals')
    .select('*').order('created_at', { ascending: false });
  if (error) {
    console.warn('Ziele laden fehlgeschlagen:', error.message);
    currentGoals = [];
  } else {
    currentGoals = data || [];
  }
  renderHeaderGoals();
  renderGoalSlots();
  renderCombineCheckboxes();
}
function renderHeaderGoals() {
  const header = document.getElementById('header-goals');
  const reached = currentGoals.filter(g => g.status === 'erreicht' && g.approved_at);
  if (reached.length > 0) {
    header.innerHTML = `🏆 ${reached.length}`;
    header.title = `${reached.length} Ziele erreicht und bestätigt`;
  } else {
    header.innerHTML = '';
    header.title = '';
  }
}
function progressColor(p) {
  const v = Math.max(0, Math.min(100, p || 0));
  if (v <= 50) {
    const t = v / 50;
    return `rgb(${Math.round(239 + (245 - 239) * t)},${Math.round(108 + (124 - 108) * t)},${Math.round(0 + (0 - 0) * t)})`;
  } else {
    const t = (v - 50) / 50;
    return `rgb(${Math.round(245 + (46 - 245) * t)},${Math.round(124 + (125 - 124) * t)},${Math.round(0 + (50 - 0) * t)})`;
  }
}
function renderGoalSlots() {
  const container = document.getElementById('goals-slots');
  container.innerHTML = '';
  const active = currentGoals.filter(g => g.status === 'aktiv' || g.status === 'erreicht');
  const slots = MAX_GOALS;
  for (let i = 0; i < slots; i++) {
    const div = document.createElement('div');
    if (i < active.length) {
      const goal = active[i];
      const prog = goal.progress || 0;
      const bgColor = progressColor(prog);
      let badge = goal.status === 'erreicht' ? '🎉 Erreicht' : '⏳ Aktiv';
      let ratingBadge = globalIsBetreuer
        ? `<span class="badge rating">${goal.rating || 'einfach'}</span>`
        : '';
      let actionBtn = '';
      if (goal.status === 'aktiv') {
        actionBtn = `<button class="btn" onclick="markGoalReached('${goal.id}')" style="padding:6px 10px; font-size:12px;">Erreicht!</button>`;
      } else if (goal.status === 'erreicht') {
        if (globalIsBetreuer && !goal.approved_at) {
          actionBtn = `<button class="btn" onclick="approveGoal('${goal.id}')" style="padding:6px 10px; font-size:12px; background:var(--green);">✔️ Bestätigen</button>`;
        } else if (goal.approved_at) {
          actionBtn = `<span style="color:var(--green); font-weight:bold;">✔️ Bestätigt</span>`;
        } else {
          actionBtn = `<span class="muted">Wartet auf Bestätigung</span>`;
        }
      }
      let progressSlider = '';
      if (globalIsBetreuer) {
        progressSlider = `
          <div style="margin-top:8px;">
            <label style="font-size:12px; color:#555;">Fortschritt: ${prog}%</label>
            <input type="range" min="0" max="100" step="5" value="${prog}"
                   onchange="setGoalProgress('${goal.id}', this.value)"
                   style="width:100%;">
          </div>
        `;
      }
      div.className = 'goal-slot ' + goal.status;
      div.style.background = `linear-gradient(135deg, ${bgColor}22, ${bgColor}44)`;
      div.innerHTML = `
        <div style="flex:1;">
          <div style="font-weight:bold; font-size:16px;">${escapeHtml(goal.title)}</div>
          <div class="muted" style="font-size:12px;">Bis ${new Date(goal.target_date).toLocaleDateString('de-DE')}</div>
          <div style="margin-top:4px;">${badge} ${ratingBadge}</div>
          <div class="goal-progress-bar"><div style="width:${prog}%; background:${bgColor};"></div></div>
          ${progressSlider}
        </div>
        <div style="display:flex; flex-direction:column; gap:8px; align-items:flex-end;">
          ${actionBtn}
        </div>
      `;
      container.appendChild(div);
    } else {
      div.className = 'goal-slot';
      div.innerHTML = `<div style="width:100%; text-align:center; color:var(--accent); font-weight:bold;">➕ Neues Ziel wählen</div>`;
      div.addEventListener('click', () => {
        document.getElementById('goals-new-form').style.display = 'block';
        document.getElementById('goal-title').focus();
      });
      container.appendChild(div);
      break;
    }
  }
  const existingBtn = document.getElementById('combine-open-btn');
  if (existingBtn) existingBtn.remove();
  if (active.length >= MAX_GOALS) {
    const btn = document.createElement('button');
    btn.id = 'combine-open-btn';
    btn.className = 'btn secondary';
    btn.style.width = '100%';
    btn.style.marginTop = '12px';
    btn.textContent = '🔗 Ziele zusammenfassen';
    btn.addEventListener('click', openCombineModal);
    container.appendChild(btn);
  }
}
function openCombineModal() {
  const active = currentGoals.filter(g => g.status === 'aktiv');
  if (active.length < COMBINE_MIN) {
    alert('Du brauchst mindestens 2 aktive Ziele zum Zusammenfassen.');
    return;
  }
  renderCombineCheckboxes();
  document.getElementById('combine-modal').classList.add('show');
}
function renderCombineCheckboxes() {
  const container = document.getElementById('combine-checkboxes');
  if (!container) return;
  container.innerHTML = '';
  const active = currentGoals.filter(g => g.status === 'aktiv');
  active.forEach(g => {
    const label = document.createElement('label');
    label.style.display = 'flex';
    label.style.alignItems = 'center';
    label.style.gap = '8px';
    label.style.marginBottom = '8px';
    label.innerHTML = `
      <input type="checkbox" value="${g.id}" style="width:20px; height:20px;">
      <span>${escapeHtml(g.title)}</span>
    `;
    container.appendChild(label);
  });
}
document.getElementById('combine-save').addEventListener('click', async () => {
  const boxes = document.querySelectorAll('#combine-checkboxes input[type=checkbox]:checked');
  const ids = Array.from(boxes).map(b => b.value);
  const newTitle = document.getElementById('combine-title').value.trim();
  if (ids.length < COMBINE_MIN) return alert(`Mindestens ${COMBINE_MIN} Ziele auswählen.`);
  if (ids.length > MAX_COMBINE) return alert(`Maximal ${MAX_COMBINE} Ziele kombinieren.`);
  if (!newTitle) return alert('Bitte einen neuen Namen eingeben.');
  const selected = currentGoals.filter(g => ids.includes(g.id));
  const reachedCount = selected.filter(g => g.status === 'erreicht').length;
  const avgProgress = Math.round((reachedCount / selected.length) * 100);
  const { error: insertError } = await sb.from('goals').insert({
    user_id: currentUser.id,
    title: newTitle,
    target_date: new Date().toISOString().slice(0, 10),
    status: 'aktiv',
    progress: avgProgress,
    combines: ids
  });
  if (insertError) {
    alert('Fehler beim Kombinieren: ' + insertError.message);
    return;
  }
  for (const id of ids) {
    await sb.from('goals').update({ status: 'vertieft' }).eq('id', id);
  }
  document.getElementById('combine-modal').classList.remove('show');
  document.getElementById('combine-title').value = '';
  loadGoals();
});
document.getElementById('combine-close').addEventListener('click', () => {
  document.getElementById('combine-modal').classList.remove('show');
});
document.getElementById('goal-save').addEventListener('click', async () => {
  const title = document.getElementById('goal-title').value.trim();
  const date = document.getElementById('goal-date').value;
  if (!title || !date) return alert('Bitte Titel und Datum eingeben.');
  await sb.from('goals').insert({
    user_id: currentUser.id,
    title,
    target_date: date,
    status: 'aktiv',
    progress: 0
  });
  document.getElementById('goal-title').value = '';
  document.getElementById('goal-date').value = '';
  document.getElementById('goals-new-form').style.display = 'none';
  loadGoals();
});
document.getElementById('goal-cancel').addEventListener('click', () => {
  document.getElementById('goals-new-form').style.display = 'none';
});
window.markGoalReached = async function(id) {
  await sb.from('goals').update({
    status: 'erreicht',
    reached_at: new Date().toISOString(),
    progress: 100
  }).eq('id', id);
  loadGoals();
};
window.approveGoal = async function(id) {
  await sb.from('goals').update({
    approved_at: new Date().toISOString()
  }).eq('id', id);
  loadGoals();
};
window.setGoalProgress = async function(id, value) {
  const v = Math.max(0, Math.min(100, parseInt(value, 10) || 0));
  await sb.from('goals').update({ progress: v }).eq('id', id);
  loadGoals();
};
document.getElementById('open-goals').addEventListener('click', () => {
  document.getElementById('goals-modal').classList.add('show');
});
document.getElementById('goals-close').addEventListener('click', () => {
  document.getElementById('goals-modal').classList.remove('show');
});