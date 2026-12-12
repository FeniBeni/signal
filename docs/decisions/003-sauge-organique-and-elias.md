# 003 — « Sauge organique » direction, mobile home and Élias

## Context
The team chose a calm, everyday visual direction (« Sauge organique ») and a French mobile home screen for HEALTHCARE SIGNAL, plus a 3D companion mascot, Élias.

## Decision
- **Brand**: HEALTHCARE SIGNAL, « HS » monogram in a sage circle.
- **Palette** (tokens in `app/src/index.css`): page `#F0F3EB`, ink `#32443D`, secondary `#829088`, surfaces `#FBFCF8`, borders `#DCE4DA`, accent `#6D856A`, soft accent `#E4EBDF`. The existing `navy-*`/`teal-*` token names were kept and remapped, so every screen picks up the palette. Cards: 22 px corners. No gradients.
- **Mobile home** (`app/src/components/HomeDashboard.tsx`): date, « Bonjour, Alex », weekly tracking ring, today's measures (heart rate, blood pressure, sleep, units always shown), « Voir mon suivi ». States: loading skeleton, no data, sync error with retry (demo switch in Profil), updated time.
- **Weekly tracking %** = (measures recorded + follow-ups completed this week) / (3 measures × 7 days + follow-ups due this week). A day counts as "renseigné" when all three measures were recorded. Shown as engagement, never as a health score.
- **Measurements** (`app/src/lib/measurements.ts`): manual entry or simulated device sync. Displayed as recorded, never labelled normal/abnormal. Fictional in the demo.
- **Navigation**: mobile tab bar Accueil · Données · Suivi · Profil (each covers related pages). Desktop keeps the sidebar with French labels.
- **Élias** (`app/src/features/assistant/`): copied as-is from the team package, rendered once at the app root, bottom-right; lifted above the mobile tab bar via a position-only CSS override. Its three.js scene is lazy-loaded.

## Consequences
- The home screen and navigation are in French. Inner pages are still mostly English: translating them is a follow-up.
- Supabase: a `measurements` table will be needed when the store moves server-side.
