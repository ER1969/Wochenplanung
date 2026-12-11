// ====== Login, Logout, Passwort vergessen, Recovery ======

// --- Login ---
document.getElementById('login-btn').addEventListener('click', async () => {
  const email = document.getElementById('email').value.trim();
  const pw = document.getElementById('pw').value;
  const err = document.getElementById('login-err');
  err.textContent = '';
  if (!email || !pw) { err.textContent = 'Bitte E-Mail und Passwort eingeben.'; return; }

  const { data, error } = await sb.auth.signInWithPassword({ email, password: pw });
  if (error) { err.textContent = 'Login fehlgeschlagen: ' + error.message; return; }

  session = data.session;
  currentUser = data.user;
  startApp();
});

// --- Logout ---
document.getElementById('logout-btn').addEventListener('click', async () => {
  await sb.auth.signOut();
  location.reload();
});

// --- Passwort vergessen ---
document.getElementById('forgot-btn').addEventListener('click', () => show('forgot'));
document.getElementById('forgot-back').addEventListener('click', () => show('login'));

document.getElementById('forgot-send').addEventListener('click', async () => {
  const email = document.getElementById('forgot-email').value.trim();
  const err = document.getElementById('forgot-err');
  err.textContent = '';
  if (!email) { err.textContent = 'Bitte E-Mail eingeben.'; return; }

  const redirectTo = window.location.origin + window.location.pathname;
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) { err.textContent = 'Fehler: ' + error.message; return; }

  err.style.color = 'var(--accent)';
  err.textContent = 'Wenn die E-Mail existiert, wurde ein Link verschickt.';
});

// --- Recovery (Link aus E-Mail) ---
sb.auth.onAuthStateChange(async (event, s) => {
  if (event === 'PASSWORD_RECOVERY') {
    show('recovery');
  } else if (event === 'SIGNED_IN' && s) {
    session = s;
    currentUser = s.user;
    if (document.getElementById('app').style.display === 'none') startApp();
  }
});

document.getElementById('new-pw-save').addEventListener('click', async () => {
  const pw = document.getElementById('new-pw').value;
  const err = document.getElementById('recovery-err');
  err.textContent = '';
  if (pw.length < 6) { err.textContent = 'Mindestens 6 Zeichen.'; return; }

  const { error } = await sb.auth.updateUser({ password: pw });
  if (error) { err.textContent = 'Fehler: ' + error.message; return; }

  err.style.color = 'var(--accent)';
  err.textContent = 'Passwort gespeichert. Du kannst dich jetzt anmelden.';
  setTimeout(() => { sb.auth.signOut(); show('login'); }, 1500);
});