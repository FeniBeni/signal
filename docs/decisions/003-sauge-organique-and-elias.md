# 003 — « Sauge organique » visual style and Élias

## Context
The team shared a mock-up as **style inspiration only**: the pages, structure and content of the app stay as they are.

## Decision
- **Palette** (tokens in `app/src/index.css`): page `#F0F3EB`, ink `#32443D`, secondary `#829088`, surfaces `#FBFCF8`, borders `#DCE4DA`, accent `#6D856A`, soft accent `#E4EBDF`. The existing `navy-*` / `teal-*` token names are kept and remapped, so every screen picks up the palette without per-page changes.
- Cards with 22 px corners, no gradients, softer status colours (amber active, sage improving, pale grey-green resolved). The 3D body uses off-white and sage.
- Logo: the SIGNAL pulse mark in a sage circle. The product name stays SIGNAL.
- **Élias** (`app/src/features/assistant/`): copied as-is from the team package, rendered once at the app root, bottom-right; lifted above the mobile tab bar with a position-only CSS override. Its three.js scene is lazy-loaded.

## Consequences
- No new screens or data from the mock-up (no French home, no vitals). Those were tried and rolled back at the team's request.
