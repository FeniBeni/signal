# Integration notes

## Body map: Dastan's version replaces ours
Team decision: **Dastan's body map (`feat/frontend-design`) supersedes the placeholder in `feat/mvp-walker`.** Keep every screen from `feat/mvp-walker` that Dastan doesn't have.

The placeholder lives in one file, `app/src/components/BodyFigure.tsx`. Everything else uses it through this contract, so swapping it in shouldn't touch any other page:

```ts
// app/src/components/BodyFigure.tsx
type BodyView = 'front' | 'back'
type Side = 'left' | 'right' | 'both' | 'center'
type ObservationStatus = 'active' | 'improving' | 'resolved'

<BodyFigure
  view={BodyView}
  // key = regionId, or `${regionId}:${'left'|'right'}` for bilateral regions
  status={Record<string, ObservationStatus>}
  selected={{ regionId: string; side?: Side } | null}
  onSelect={(regionId: string, side: Side) => void}   // omit = read-only thumbnail
  compact={boolean}                                  // small thumbnail on Overview
  className={string}
/>

useRegionStatus(observations) // builds the `status` map above
```

Region ids (also seeded in `supabase/migrations/0001_init.sql`):
`head, neck, shoulders, arms, elbows, wrists-hands, chest, abdomen, upper-back, lower-back, hips, thighs, knees, calves, ankles, feet`.

### To swap in Dastan's map
1. Keep the export names `BodyFigure` and `useRegionStatus`, and the props above. If his component has a different API, wrap it in `BodyFigure.tsx`.
2. Map his region identifiers to the ids above, and call `onSelect(regionId, side)` on click.
3. Colour regions from `status` (user-reported progression, not severity): `STATUS_META` in `app/src/components/ui.tsx`.
4. Used in: `pages/BodyMapPage.tsx` (main map, interactive) and `pages/Overview.tsx` (two compact thumbnails).

## Screens in `feat/mvp-walker` to keep
Overview dashboard · Body Map page shell (region panel, history, list view, check-in modal) · Check-in questionnaire with urgent-symptom screen · Health Timeline · Follow-Ups (+ simulated time, notifications) · Functional health dashboard · Preventive Care · Reports (consultation summary, print/PDF) · Settings (export/import/delete, demo reset).

If Dastan's branch has its own version of one of these screens, compare them and keep the more complete one. Shared data lives in `app/src/lib/store.tsx`, so both versions can read the same records.
