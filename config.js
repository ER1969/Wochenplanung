// ====== Konfiguration ======
// Diese Datei enthält keine Geheimnisse, nur öffentliche Endpunkte.
// Der "publishable"-Key ist für das Frontend gedacht; RLS schützt die Daten.

const SUPABASE_URL = 'https://tpmjlrxmzjzcohudsegr.supabase.co';
const SUPABASE_KEY = 'sb_publishable_DCTzSlqzCehAPzkzDfmleQ_LgDC76iL';

// Betreuer-Passwort: nur Sichtschutz für das i-Button-Modal.
// Die echte Absicherung privater Notizen erfolgt über RLS in Supabase.
const BETREUER_PASSWORT = '@BetreuerJR99$';

// Projektweite Konstanten
const MAX_GOALS = 5;           // Anzahl der sichtbaren Ziel-Slots
const MAX_COMBINE = 3;         // Maximale Anzahl kombinierbarer Ziele
const COMBINE_MIN = 2;         // Minimale Anzahl kombinierbarer Ziele
const DAY_RANGE_PAST = 30;     // Wie viele Tage rückwärts blättern
const DAY_RANGE_FUTURE = 30;   // Wie viele Tage vorwärts blättern