let lastReportText = '';
let currentReportData = { plan: [], shop: [], notes: [], goals: [] };
document.getElementById('report-load').addEventListener('click', async () => {
  const days = parseInt(document.getElementById('report-range').value, 10);
  const since = new Date();
  since.setDate(since.getDate() - days);
  const content = document.getElementById('report-content');
  content.innerHTML = '<div class="empty">Lade …</div>';
  const [plan, shop, notes, goals] = await Promise.all([
    sb.from('daily_plan_items').select('*')
      .gte('created_at', since.toISOString())
      .order('plan_date', { ascending: true }),
    sb.from('shopping_items').select('*')
      .gte('created_at', since.toISOString())
      .order('created_at', { ascending: true }),
    sb.from('public_notes').select('*')
      .gte('created_at', since.toISOString())
      .order('created_at', { ascending: true }),
    sb.from('goals').select('*')
      .gte('created_at', since.toISOString())
      .order('created_at', { ascending: true })
  ]);
  currentReportData.plan = plan.data || [];
  currentReportData.shop = shop.data || [];
  currentReportData.notes = notes.data || [];
  currentReportData.goals = goals.data || [];
  renderReport(days);
});
function renderReport(days) {
  const content = document.getElementById('report-content');
  const { plan, shop, notes, goals } = currentReportData;
  let html = '';
  let text = `Übersicht – letzte ${days} Tage\n`;
  text += `Erstellt: ${new Date().toLocaleString('de-DE')}\n\n`;
  html += '<h3 style="color:var(--accent)">Ziele</h3><ul>';
  text += '== ZIELE ==\n';
  if (!goals.length) {
    html += '<li class="empty">Keine Einträge.</li>';
    text += 'Keine Einträge.\n';
  } else {
    goals.forEach(g => {
      const status = g.status === 'erreicht'
        ? '🎉 Erreicht'
        : (g.status === 'vertieft' ? '✅ Vertieft' : '⏳ Aktiv');
      const prog = g.progress != null ? ` (${g.progress}%)` : '';
      const appr = g.approved_at ? ' ✔️ Bestätigt' : '';
      const line = `${status}${prog}: ${escapeHtml(g.title)} (Bis ${new Date(g.target_date).toLocaleDateString('de-DE')})${appr}`;
      html += `<li>${line}</li>`;
      text += '- ' + line.replace(/<[^>]+>/g, '') + '\n';
    });
  }
  html += '</ul>';
  html += '<h3 style="color:var(--accent)">Tagesplan (Auszug)</h3><ul>';
  text += '\n== TAGESPLAN ==\n';
  if (!plan.length) {
    html += '<li class="empty">Keine Einträge.</li>';
    text += 'Keine Einträge.\n';
  } else {
    plan.slice(0, 40).forEach(p => {
      const mark = p.done ? '✓' : '✗';
      const line = `${mark} ${escapeHtml(p.text)} (${p.plan_date})`;
      html += `<li>${line}</li>`;
      text += `- ${mark} ${p.text} (${p.plan_date})\n`;
    });
    if (plan.length > 40) {
      html += `<li class="empty">… und ${plan.length - 40} weitere</li>`;
      text += `… und ${plan.length - 40} weitere\n`;
    }
  }
  html += '</ul>';
  html += '<h3 style="color:var(--accent)">Einkäufe</h3><ul>';
  text += '\n== EINKÄUFE ==\n';
  if (!shop.length) {
    html += '<li class="empty">Keine Einträge.</li>';
    text += 'Keine Einträge.\n';
  } else {
    shop.forEach(s => {
      const price = s.actual_price != null
        ? s.actual_price
        : (s.estimated_price || 0);
      const cat = s.category === 't' ? 'Taschengeld' : 'Haushalt';
      const line = `${escapeHtml(s.text)} – ${price.toFixed(2)} € (${cat})${s.done ? ' ✓' : ''}`;
      html += `<li>${line}</li>`;
      text += `- ${s.text} – ${price.toFixed(2)} € (${cat})${s.done ? ' ✓' : ''}\n`;
    });
  }
  html += '</ul>';
  html += '<h3 style="color:var(--accent)">Öffentliche Notizen</h3><ul>';
  text += '\n== NOTIZEN ==\n';
  if (!notes.length) {
    html += '<li class="empty">Keine Einträge.</li>';
    text += 'Keine Einträge.\n';
  } else {
    notes.forEach(n => {
      const line = `${escapeHtml(n.text)} (${new Date(n.created_at).toLocaleDateString('de-DE')})`;
      html += `<li>${line}</li>`;
      text += `- ${n.text} (${new Date(n.created_at).toLocaleDateString('de-DE')})\n`;
    });
  }
  html += '</ul>';
  content.innerHTML = html;
  lastReportText = text;
}
document.getElementById('report-copy').addEventListener('click', async () => {
  if (!lastReportText) return alert('Bitte zuerst „Anzeigen" klicken.');
  try {
    await navigator.clipboard.writeText(lastReportText);
    alert('Übersicht als Text kopiert.');
  } catch (e) {
    alert('Kopieren fehlgeschlagen.');
  }
});
document.getElementById('report-csv').addEventListener('click', () => {
  const { plan, shop, notes, goals } = currentReportData;
  if (!plan.length && !shop.length && !notes.length && !goals.length) {
    return alert('Bitte zuerst „Anzeigen" klicken.');
  }
  let csv = 'Typ;Datum;Text;Status;Zusatzinfo\n';
  plan.forEach(p => {
    csv += `Tagesplan;${p.plan_date};"${(p.text || '').replace(/"/g, '""')}";${p.done ? 'Erledigt' : 'Offen'};\n`;
  });
  shop.forEach(s => {
    const price = s.actual_price != null ? s.actual_price : (s.estimated_price || 0);
    csv += `Einkauf;${(s.created_at || '').slice(0, 10)};"${(s.text || '').replace(/"/g, '""')}";${s.done ? 'Gekauft' : 'Offen'};${price.toFixed(2)} €\n`;
  });
  notes.forEach(n => {
    csv += `Notiz;${(n.created_at || '').slice(0, 10)};"${(n.text || '').replace(/"/g, '""')}";;\n`;
  });
  goals.forEach(g => {
    const prog = g.progress != null ? `Fortschritt: ${g.progress}%` : '';
    const appr = g.approved_at ? ' Bestätigt' : '';
    csv += `Ziel;${g.target_date};"${(g.title || '').replace(/"/g, '""')}";${g.status};${prog}${appr}\n`;
  });
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `Report_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
});