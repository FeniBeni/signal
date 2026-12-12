# 005 — GLB body models with Male / Female choice

**Status:** accepted · 12/12/2026

- The 3D body map now uses the team's Draco-compressed GLB models (`app/public/models/body.glb`, `body-female.glb`) and scene (`app/src/features/body-map/`, from the integration package), replacing the primitive mannequin.
- `components/HoloBody.tsx` wraps `createBodyViewer` behind our existing body-map contract (our 16 region ids, `onSelect(regionId, side)`), mapping mesh keys (upperArm/forearm → arms, hand → wrists-hands, …).
- Male / Female toggle on the viewer; the choice is stored as `profile.bodyModel` (default male).
- The GLBs are converted to equivalent self-contained glTF JSON (`*.gltf.json`, buffers embedded) because the artifact host does not serve `.glb`; same mesh and Draco data.
- Two path edits to the package: Draco decoder and model URLs are **relative** (`draco/`, `models/…`) because the app is served from a sub-path (artifact / static hosting), not the domain root. Draco decoder files are copied from `three/examples/jsm/libs/draco` (same version as our three).
- The scene highlights only the selected area, so recorded statuses are shown as chips over the viewer. The 2D map remains the fallback when WebGL is unavailable, and the List view stays available.
- Élias gains the package's `elias:ask` bridge ("Ask Élias" from a selected region); our reset-on-exit behaviour is kept.
- **Status colours (update):** `bodyScene.ts` gained a small, additive `setStatus()` (a per-region colour uniform in the shader); nothing else in the scene changed. The body is tinted per region and side: worsening (red, an active observation whose last follow-up said worse), active (amber), improving (green), resolved (grey-blue), with a colour key on the viewer. Selection outline still draws on top.
