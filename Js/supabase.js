// ====== Supabase-Client ======
// Wird einmalig initialisiert und global bereitgestellt.
// Die URL und der Key kommen aus config.js (muss vorher geladen sein).

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Globale Session-Variablen (werden von auth.js und app.js genutzt)
let session = null;
let currentUser = null;
let globalIsBetreuer = false;

/**
 * Holt die aktuelle Session (falls vorhanden).
 * Wird beim Start aufgerufen, um eingeloggte Nutzer direkt in die App zu bringen.
 */
async function getSession() {
  const { data } = await sb.auth.getSession();
  return data.session;
}

/**
 * Prüft, ob der aktuelle Nutzer Betreuer ist.
 * Rolle kommt aus app_metadata.role === 'betreuer'.
 */
function isBetreuer(user) {
  return user?.app_metadata?.role === 'betreuer';
}