let currentCalMonth = new Date().getMonth();
let currentCalYear = new Date().getFullYear();
let selectedCalDate = null;
const CAL_MONTH_NAMES = [
  'Januar','Februar','März','April','Mai','Juni',
  'Juli','August','September','Oktober','November','Dezember'
];
document.getElementById('open-calendar').addEventListener('click', () => {
  document.getElementById('calendar-modal').classList.add('show');
  document.getElementById('cal-day-view').style.display = 'none';
  renderCalendar();
});
document.getElementById('cal-close').addEventListener('click', () => {
  document.getElementById('calendar-modal').classList.remove('show');
});
function renderCalendar() {
  const grid = document.getElementById('cal-grid');
  grid.innerHTML = '';
  document.getElementById('cal-month-title').textContent =
    CAL_MONTH_NAMES[currentCalMonth] + ' ' + currentCalYear;
  const firstDay = new Date(currentCalYear, currentCalMonth, 1).getDay();
  const daysInMonth = new Date(currentCalYear, currentCalMonth + 1, 0).getDate();
  ['So','Mo','Di','Mi','Do','Fr','Sa'].forEach(d => {
    const el = document.createElement('div');
    el.className = 'cal-day-name';
    el.textContent = d;
    grid.appendChild(el);
  });
  const offset = firstDay === 0 ? 6 : firstDay - 1;
  for (let i = 0; i < offset; i++) {
    grid.appendChild(document.createElement('div'));
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const el = document.createElement('div');
    el.className = 'cal-day';
    el.textContent = d;
    const dateStr = `${currentCalYear}-${String(currentCalMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (dateStr === dateToStr(today)) el.classList.add('today');
    el.addEventListener('click', () => openCalDay(dateStr, d));
    grid.appendChild(el);
  }
}
function openCalDay(dateStr, dayNum) {
  selectedCalDate = dateStr;
  document.getElementById('cal-day-view').style.display = 'block';
  document.getElementById('cal-day-title').textContent =
    `${dayNum}. ${CAL_MONTH_NAMES[currentCalMonth]} ${currentCalYear}`;
  const list = document.getElementById('cal-events-list');
  list.innerHTML = '<div class="empty">Lade …</div>';
  sb.from('calendar_events').select('*').eq('event_date', dateStr).then(({ data, error }) => {
    if (error) {
      list.innerHTML = '<div class="empty">Fehler: ' + error.message + '</div>';
      return;
    }
    list.innerHTML = '';
    if (!data || data.length === 0) {
      list.innerHTML = '<div class="empty">Keine Termine an diesem Tag.</div>';
      return;
    }
    data.forEach(ev => {
      const div = document.createElement('div');
      div.className = 'item';
      const timeStr = ev.start_time ? ev.start_time.slice(0, 5) + ' Uhr' : 'Ganztägig';
      div.innerHTML = `
        <div class="text">
          <b>${timeStr}</b> – ${escapeHtml(ev.title)}
          ${ev.duration_minutes && ev.duration_minutes < 1440 ? ` <span class="muted">(${ev.duration_minutes} Min)</span>` : ''}
        </div>
        <button class="del" data-id="${ev.id}" title="Termin löschen">×</button>
      `;
      list.appendChild(div);
    });
    list.querySelectorAll('.del').forEach(btn => {
      btn.addEventListener('click', async e => {
        if (!confirm('Termin löschen?')) return;
        await sb.from('calendar_events').delete().eq('id', e.target.dataset.id);
        openCalDay(dateStr, dayNum);
      });
    });
  });
  document.getElementById('cal-add-event-btn').style.display = 'block';
  document.getElementById('cal-event-form').style.display = 'none';
}
document.getElementById('cal-add-event-btn').addEventListener('click', () => {
  document.getElementById('cal-event-form').style.display = 'block';
  document.getElementById('cal-add-event-btn').style.display = 'none';
});
document.getElementById('cal-cancel-event').addEventListener('click', () => {
  document.getElementById('cal-event-form').style.display = 'none';
  document.getElementById('cal-add-event-btn').style.display = 'block';
});
document.getElementById('cal-save-event').addEventListener('click', async () => {
  const title = document.getElementById('cal-event-title').value.trim();
  const time = document.getElementById('cal-event-time').value;
  const dur = parseInt(document.getElementById('cal-event-duration').value, 10);
  if (!title) return alert('Bitte einen Titel eingeben.');
  if (!selectedCalDate) return alert('Kein Tag ausgewählt.');
  const { error } = await sb.from('calendar_events').insert({
    user_id: currentUser.id,
    event_date: selectedCalDate,
    start_time: time || null,
    duration_minutes: dur,
    title
  });
  if (error) { alert('Fehler: ' + error.message); return; }
  document.getElementById('cal-event-title').value = '';
  document.getElementById('cal-add-event-btn').style.display = 'block';
  document.getElementById('cal-event-form').style.display = 'none';
  const dayNum = parseInt(selectedCalDate.split('-')[2], 10);
  openCalDay(selectedCalDate, dayNum);
});
document.getElementById('cal-prev-month').addEventListener('click', () => {
  currentCalMonth--;
  if (currentCalMonth < 0) { currentCalMonth = 11; currentCalYear--; }
  renderCalendar();
});
document.getElementById('cal-next-month').addEventListener('click', () => {
  currentCalMonth++;
  if (currentCalMonth > 11) { currentCalMonth = 0; currentCalYear++; }
  renderCalendar();
});
document.getElementById('cal-export-ics').addEventListener('click', async () => {
  if (!selectedCalDate) return alert('Kein Tag ausgewählt.');
  const { data } = await sb.from('calendar_events').select('*').eq('event_date', selectedCalDate);
  if (!data || !data.length) return alert('Keine Termine an diesem Tag.');
  generateICS(data, `Termine_${selectedCalDate}.ics`);
});
document.getElementById('cal-export-month-ics').addEventListener('click', async () => {
  const start = `${currentCalYear}-${String(currentCalMonth + 1).padStart(2, '0')}-01`;
  const lastDay = new Date(currentCalYear, currentCalMonth + 1, 0).getDate();
  const end = `${currentCalYear}-${String(currentCalMonth + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  const { data } = await sb.from('calendar_events').select('*')
    .gte('event_date', start).lte('event_date', end);
  if (!data || !data.length) return alert('Keine Termine in diesem Monat.');
  generateICS(data, `Termine_Monat_${currentCalMonth + 1}.ics`);
});
function generateICS(events, filename) {
  let ics = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Jannick Planung//DE\r\n";
  events.forEach(ev => {
    ics += "BEGIN:VEVENT\r\n";
    ics += `UID:${ev.id}@wochenplanung\r\n`;
    ics += `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z\r\n`;
    ics += `SUMMARY:${ev.title}\r\n`;
    if (ev.start_time) {
      const [h, m] = ev.start_time.split(':');
      const dateStr = ev.event_date.replace(/-/g, '');
      const dtStart = `${dateStr}T${h}${m}00`;
      let endH = parseInt(h, 10) + Math.floor(ev.duration_minutes / 60);
      let endM = parseInt(m, 10) + (ev.duration_minutes % 60);
      if (endM >= 60) { endH++; endM -= 60; }
      const dtEnd = `${dateStr}T${String(endH).padStart(2, '0')}${String(endM).padStart(2, '0')}00`;
      ics += `DTSTART:${dtStart}\r\nDTEND:${dtEnd}\r\n`;
    } else {
      ics += `DTSTART;VALUE=DATE:${ev.event_date.replace(/-/g, '')}\r\n`;
    }
    ics += "END:VEVENT\r\n";
  });
  ics += "END:VCALENDAR\r\n";
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
}
document.getElementById('cal-export-text').addEventListener('click', async () => {
  if (!selectedCalDate) return alert('Kein Tag ausgewählt.');
  const { data } = await sb.from('calendar_events').select('*').eq('event_date', selectedCalDate);
  if (!data || !data.length) return alert('Keine Termine an diesem Tag.');
  let text = `Termine am ${new Date(selectedCalDate).toLocaleDateString('de-DE')}:\n\n`;
  data.forEach(ev => {
    const timeStr = ev.start_time ? ev.start_time.slice(0, 5) + ' Uhr' : 'Ganztägig';
    text += `🗓️ ${timeStr} – ${ev.title}\n`;
  });
  try {
    await navigator.clipboard.writeText(text);
    alert('Termine kopiert.');
  } catch (e) {
    alert('Kopieren fehlgeschlagen.');
  }
});