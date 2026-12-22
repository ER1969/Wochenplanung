# Wochenplanung – Jannick

Interaktive Planungs-App für Jannick (Tagesplan, Einkauf, Ziele, Kalender).

## Struktur

/index.html
/css/{base,layout,components,responsive}.css
/js/{config,supabase,ui,auth,budget,plan,shopping,notes,goals,calendar,report,app}.js
/sql/setup.sql
/README.md

## Setup in Supabase

1. Projekt anlegen (Region EU empfohlen).
2. Tabellen anlegen (falls noch nicht): monthly_budget, daily_plan_items,
   shopping_items, public_notes, private_notes, goals, calendar_events.
3. sql/setup.sql im SQL Editor ausführen (Spalten + RLS).
4. Rolle "betreuer" setzen: Authentication -> Users -> app_metadata:
   { "role": "betreuer" }
   Jannick bleibt ohne role.

## Deployment (GitHub Pages)

1. Alle Dateien ins Repository Wochenplanung hochladen (Struktur beibehalten).
2. Settings -> Pages -> Branch main, Ordner / (root).
3. Seite öffnen: https://<user>.github.io/Wochenplanung/

## Rollen

| Rolle | Rechte |
|---|---|
| Jannick | eigene Daten (Plan, Einkauf, Notizen, Ziele, Kalender) |
| Betreuer | alles + Report + private Notizen + Fortschritt + Bestätigen |

## Fortschritt (Ziele)

progress (0-100) pro Ziel, weicher Farbverlauf Orange -> Gelb -> Grün.
Beim Kombinieren statusbasiert berechnet (erreichte / alle x 100).
Betreuer kann per Schieberegler ändern.

## Kombinieren

Zentraler Button, wenn alle 5 Slots voll sind.
Max. 3 Ziele, beide (Jannick + Betreuer) mit Bestätigung.
Alte Ziele -> vertieft (ausgegraut, nicht mehr in Slots).
Neues Ziel -> progress = statusbasierter Mittelwert.

## Trophäen

Header zeigt 🏆 N (N = bestätigte erreichte Ziele).

## Sicherheit

Supabase-Key ist publishable (für Frontend gedacht).
RLS schützt die Daten (siehe sql/setup.sql).
BETREUER_PASSWORT ist nur Sichtschutz für das i-Button-Modal –
echte Absicherung über RLS (private_notes nur für Betreuer).
Keine Personendaten im öffentlichen Repository.

## Stand

Runde 1-8: komplett (Hülle, CSS, JS-Module, SQL-Setup, README).