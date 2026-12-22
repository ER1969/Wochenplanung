let currentDate = new Date();
const today = new Date();
today.setHours(0, 0, 0, 0);

function updateDayHeader() {
  const dayNames = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
  const dayColors = ['#6a1b9a','#1565c0','#2e7d32','#ef6c00','#c62828','#00838f','#4e342e'];
  const day = currentDate.getDay();
  document.getElementById('day-name').textContent =
    dayNames[day] + ', ' + currentDate.toLocaleDateString('de-DE');
  document.getElementById('day-dot').style.background = dayColors[day];
  const prev = new Date(currentDate); prev.setDate(prev.getDate() - 1);
  const next = new Date(currentDate); next.setDate(next.getDate() + 1);
  const diffPrev = Math.floor((today - prev) / (1000 * 60 * 60 * 24));
  const diffNext = Math.floor((next - today) / (1000 * 60 * 60 * 24));
  const prevBtn = document.getElementById('prev-day');
  const nextBtn = document.getElementById('next-day');
  if (diffPrev <= DAY_RANGE_PAST) {
    prevBtn.disabled = false;
    document.getElementById('prev-date').textContent =
      prev.toLocaleDateString('de-DE', { day:'2-digit', month:'2-digit' });
  } else {
    prevBtn.disabled = true;
    document.getElementById('prev-date').textContent = 'Max';
  }
  if (diffNext <= DAY_RANGE_FUTURE) {
    nextBtn.disabled = false;
    document.getElementById('next-date').textContent =
      next.toLocaleDateString('de-DE', { day:'2-digit', month:'2-digit' });
  } else {
    nextBtn.disabled = true;
    document.getElementById('next-date').textContent = 'Max';
  }
  const hint = document.getElementById('time-hint');
  const cur = new Date(currentDate); cur.setHours(0, 0, 0, 0);
  const diff = Math.round((cur - today) / (1000 * 60 * 60 * 24));
  if (diff === 0) {
    hint.style.display = 'none';
  } else if (diff === 1) {
    hint.style.display = 'block'; hint.textContent = 'Das ist Morgen. Hier kannst du schon vorausplanen!';
  } else if (diff === 2) {
    hint.style.display = 'block'; hint.textContent = 'Das ist Übermorgen. Hier kannst du schon vorausplanen!';
  } else if (diff === 3) {
    hint.style.display = 'block'; hint.textContent = 'Das ist in 3 Tagen. Hier kannst du schon vorausplanen!';
  } else if (diff > 3) {
    hint.style.display = 'block'; hint.textContent = `Das ist ${diff} Tage in der Zukunft. Hier kannst du schon vorausplanen!`;
  } else if (diff === -1) {
    hint.style.display = 'block'; hint.textContent = 'Das ist Gestern. Du kannst hier nachschauen, was du geschafft hast.';
  } else {
    hint.style.display = 'block'; hint.textContent = `Das ist ${Math.abs(diff)} Tage her. Du kannst hier nachschauen, was du geschafft hast.`;
  }
  document.getElementById('today-btn').style.display = diff === 0 ? 'none' : 'inline-block';
}
document.getElementById('prev-day').addEventListener('click', () => {
  currentDate.setDate(currentDate.getDate() - 1);
  updateDayHeader();
  loadPlan();
});
document.getElementById('next-day').addEventListener('click', () => {
  currentDate.setDate(currentDate.getDate() + 1);
  updateDayHeader();
  loadPlan();
});
document.getElementById('today-btn').addEventListener('click', () => {
  currentDate = new Date(today);
  updateDayHeader();
  loadPlan();
});
async function loadPlan() {
  const list = document.getElementById('plan-list');
  list.innerHTML = '<div class="empty">Lade …</div>';
  const dStr = dateToStr(currentDate);
  const isPast = currentDate < today;
  const isBetr = isBetreuer(currentUser);
  const { data, error } = await sb.from('daily_plan_items')
    .select('*').eq('plan_date', dStr).order('created_at', { ascending: true });
  if (error) {
    list.innerHTML = '<div class="empty">Fehler: ' + error.message + '</div>';
    return;
  }
  let wvHtml = '';
  if (!isPast) {
    const { data: wvData } = await sb.from('daily_plan_items')
      .select('*')
      .lt('plan_date', dateToStr(today))
      .eq('done', false)
      .eq('hidden_by_betreuer', false)
      .is('shifted_to', null);
    if (wvData && wvData.length > 0) {
      wvHtml = `<div style="background:var(--accent-light); padding:10px; border-radius:8px; margin-bottom:16px; border:1px solid var(--accent);">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="color:var(--accent); font-weight:bold;">Du hast noch ${wvData.length} offene Punkte von früher.</span>
          <button class="btn" id="show-wv-btn" style="padding:4px 8px; font-size:12px;">Ansehen</button>
        </div>
        <div id="wv-list" style="display:none; margin-top:10px; background:#fff; padding:10px; border-radius:6px;">
          ${wvData.map(w => `
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--line); padding:6px 0;">
              <span>${escapeHtml(w.text)} <small>(${new Date(w.plan_date).toLocaleDateString('de-DE')})</small></span>
              <div>
                <button class="btn" onclick="shiftItem('${w.id}', '${dateToStr(today)}')" style="padding:4px 6px; font-size:11px;">Heute</button>
                <button class="btn secondary" onclick="shiftItem('${w.id}', '${dateToStr(new Date(Date.now() + 86400000))}')" style="padding:4px 6px; font-size:11px;">Morgen</button>
                ${isBetr ? `<button class="btn secondary" onclick="hideItem('${w.id}')" style="padding:4px 6px; font-size:11px;">👁️</button>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      </div>`;
    }
  }
  if (!data.length && !wvHtml) {
    list.innerHTML = '<div class="empty">Noch keine Punkte für diesen Tag.</div>';
    return;
  }
  list.innerHTML = wvHtml;
  if (data.length) {
    const dayList = document.createElement('div');
    data.forEach(item => {
      const div = document.createElement('div');
      div.className = 'item' + (item.done ? ' done' : '');
      const shiftIcon = item.shifted_to
        ? `<span style="color:var(--accent); font-size:12px; margin-left:4px;" title="Verschoben auf ${item.shifted_to}">↪️</span>`
        : '';
      const questionMark = (isPast && !item.done)
        ? `<button class="btn secondary" onclick="shiftItem('${item.id}', '${dateToStr(today)}')" style="padding:2px 6px; font-size:12px; margin-left:4px; border-radius:4px;" title="Noch offen? Auf heute verschieben">?</button>`
        : '';
      div.innerHTML = `
        <input type="checkbox" ${item.done ? 'checked' : ''} data-id="${item.id}">
        <div class="text">
          <div>${escapeHtml(item.text)} ${shiftIcon} ${questionMark}</div>
          <input type="text" class="comment" placeholder="Kommentar (optional)" value="${item.comment ? escapeHtml(item.comment) : ''}" data-id="${item.id}">
        </div>
        ${(!isPast || isBetr) ? `<button class="del" data-id="${item.id}" title="Löschen">×</button>` : ''}
      `;
      dayList.appendChild(div);
    });
    list.appendChild(dayList);
  }
  if (document.getElementById('show-wv-btn')) {
    document.getElementById('show-wv-btn').addEventListener('click', () => {
      const wv = document.getElementById('wv-list');
      wv.style.display = wv.style.display === 'none' ? 'block' : 'none';
    });
  }
  list.querySelectorAll('input[type=checkbox]').forEach(cb => {
    cb.addEventListener('change', async e => {
      await sb.from('daily_plan_items').update({ done: e.target.checked }).eq('id', e.target.dataset.id);
      e.target.closest('.item').classList.toggle('done', e.target.checked);
    });
  });
  list.querySelectorAll('.comment').forEach(inp => {
    inp.addEventListener('blur', async e => {
      await sb.from('daily_plan_items').update({ comment: e.target.value }).eq('id', e.target.dataset.id);
    });
  });
  list.querySelectorAll('.del').forEach(btn => {
    btn.addEventListener('click', async e => {
      if (!confirm('Punkt löschen?')) return;
      await sb.from('daily_plan_items').delete().eq('id', e.target.dataset.id);
      loadPlan();
    });
  });
}
window.shiftItem = async function(id, targetDate) {
  await sb.from('daily_plan_items').update({ shifted_to: targetDate, plan_date: targetDate }).eq('id', id);
  loadPlan();
};
window.hideItem = async function(id) {
  await sb.from('daily_plan_items').update({ hidden_by_betreuer: true }).eq('id', id);
  loadPlan();
};
document.getElementById('plan-add').addEventListener('click', async () => {
  const inp = document.getElementById('plan-input');
  const text = inp.value.trim();
  if (!text) return;
  await sb.from('daily_plan_items').insert({
    user_id: currentUser.id,
    text,
    plan_date: dateToStr(currentDate)
  });
  inp.value = '';
  loadPlan();
});
document.getElementById('plan-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('plan-add').click();
});