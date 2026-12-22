const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
let session = null;
let currentUser = null;
let globalIsBetreuer = false;
async function getSession() {
  const { data } = await sb.auth.getSession();
  return data.session;
}
function isBetreuer(user) {
  return user?.app_metadata?.role === 'betreuer';
}