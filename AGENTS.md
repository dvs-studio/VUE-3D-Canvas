## CURRENT ACTIVE HANDOVER — 2026-12-04 — Grok tasks 1–6 — `LOG-2026-12-04-GPT6-TASKS-1-6`

**Branch:** `main` only. No feature/debug/handoff branches and no routine PRs.

**Canonical debugging:** `DEBUG_TROUBLESHOOTING.md` is the only troubleshooting log. All agents must read it before changes and append START/UPDATE/STOP records there.

**Grok knowledge parity:** inspect and apply relevant preserved skills under `.Grok/.grok/skills/` and references under `.Grok/.grok/references/`. Read the skill and relevant references before using them. Do not copy the separate Grok App Builder package into VUE.

**Tasks 1–5 source implementation now on main:**
1. UV N-panel independent accordions and Display zoom controls; duplicate zoom/Smart UV controls removed; Touch Nav preserved.
2. Split-view divider supports pointer/touch drag, keyboard adjustment and a 25–75% ratio clamp.
3. Rasterize actions cover Material Fill, Mask Normal/Mix, Tear and the stored Matcap cookie. Undo history now restores layer order/references, metadata and canvas dimensions.
4. Bump/Height, Displacement and Normal are grouped in one context-menu submenu.
5. Mask Normal is linked-layer-only; Mix is restricted to directly adjacent colour-only layers. Mask edit toggling, double-tap/click X diagnostic preview and XBlend persistence are wired. The 2D UV veil is preserved.

**Validation status:** workflow #428 passed TypeScript diagnostics, Vite build, self-host sync, package validation and artifact upload. Generated output is committed at `7b7b0b2f5c2b6a3dd98c8fb18a27d531373a6389`; workflow #430 also passed the corrected serial-build/stale-source guard and uploaded `VUE_3D_Canvas_SelfHost` (artifact ID `15792985471`). Final sync commit: `9c86e763ff5206a46673fe88708eb453716a3b69`. Tasks 1–5 are implementation- and CI-verified. Task 6 still requires desktop/mobile screenshots and interactive acceptance; do not claim visual/device acceptance.

**Task 6 is still pending:** run browser-smoke at desktop and 390×844 mobile sizes, inspect both screenshots, and interactively verify divider drag, UV accordion/zoom, Touch Nav, mask modes/diagnostic, Rasterize undo/redo and conversion submenu. If no browser runtime is available, record the blocker rather than claiming success.

Read `DEBUG_TROUBLESHOOTING.md` for the detailed implementation record and next actions.

---

# AGENTS.md - VUE 3D Canvas Developer Handover

## CONTINUE FROM HERE — 2026-12-04 — Main-branch continuity & UV N-panel — `LOG-2026-12-04-GPT6-UV-NPANEL`

**Use `main` as the only active development branch.** Do not create agent-specific, feature, debug, backup or handoff branches. Existing November AI branches and draft PRs are historical references only; inspect and selectively port verified work if needed. Do not merge PR #2.

**Single troubleshooting record:** every agent must read and append to `DEBUG_TROUBLESHOOTING.md`. Do not create multiple bug-log MD files. Record START/UPDATE/STOP, exact commit/run IDs, findings, test evidence and untested risks there.

**Grok skill parity:** agents must inspect the preserved Grok workspace under `.Grok/` and use relevant skills/references from its `skills/` and `references/` directories when they materially help. Read the relevant `SKILL.md` and its linked references before applying it. Prioritize relevant Three.js, design-ui, controls, browser-QA, performance and UI-reference material for VUE tasks. Do not force unrelated game-generation, auth or API skills into this project. Keep the workspace intact and do not copy the Grok App Builder app/package into the VUE product.

**Latest work in this pass:** converted the UV N-panel from exclusive tabs to independent accordion sections (Display, Unwrap, Channels, Sculpt, Mirror); moved zoom in/out/reset/fit into Display; removed the duplicate floating zoom cluster and duplicate Smart UV modal/handler from `Viewport2D`; preserved Touch Nav as a separate control. Source changes include the final import-cleanup commit `d6f4a9a79c332d77afead8ac308a5d793ae0822c`. This is source-only evidence until a fresh lint/build/package run is confirmed. Do not claim manual visual acceptance.

**Immediate next:** run fresh TypeScript diagnostics/build and test both UV layouts. Then implement the combo-view pointer/touch drag handle with nonzero pane minimum widths. Continue the existing order: Rasterize special layers with undo restoration; combine Displacement/Normal commands without repeating greyscale conversion; finish adjacent-layer Mask Normal/Mix semantics while preserving the 2D veil. Update `DEBUG_TROUBLESHOOTING.md` throughout.

## CONTINUE FROM HERE — 2026-12-04 — Archive reconciliation — LOG-2026-12-04-GPT6-ARCHIVE-RECONCILIATION

**This is the newest authoritative handover.** The 2026-12-02 Grok partial source pass was followed by a successful self-host workflow and sync commit; it is no longer accurate to describe that pass as source-only or to request the same host sync again.

**Verified live repository history:** GitHub Actions workflow run #405 passed on 2026-12-02, including TypeScript diagnostics, Vite build, self-host synchronization, package validation and artifact upload. The generated-output commit is eb3d2bae2e90eb0439f90c2f98ea4fc1ec42e31f; artifact VUE_3D_Canvas_SelfHost was uploaded. See https://github.com/dvs-studio/VUE-3D-Canvas/actions/runs/46835454988.

**Archive reconciliation completed in this pass:** the four coordinated Asset Gallery source files were integrated; all six supplied JPEGs were added under both their stable triplanar preset names and their original integration names. The existing IndexedDB gallery remains canonical; bundled assets are registered once and missing previews can fall back to their original blobs. The separate Grok App Builder workspace is preserved under .Grok/; its instructions and package are not part of the VUE app and must not be copied into the VUE project root.

**Fresh build verification:** reconciliation workflow run #4 completed TypeScript diagnostics and npm run host:sync, then validated the self-host page, the vue3d-base-tile-scale-v4 marker, and all 12 texture files. Current generated bundle(s): index-CRCsd5mY.js. Run: https://github.com/dvs-studio/VUE-3D-Canvas/actions/runs/47236595462. CI is build verification, not manual visual/device acceptance.

**Continue in this order:** (1) accordion UV N-panel in both UV layouts and remove duplicate zoom/Smart UV controls; (2) combo-view pointer/touch drag handle with nonzero minimum pane widths; (3) Rasterize special layers to colour paint with undo restoration; (4) combine Displacement/Normal commands without repeating greyscale conversion; (5) finish the adjacent-layer Mask Normal/Mix rules while preserving the 2D veil. Then run the focused manual acceptance pass. Do not redo the already-landed 2D subdivision decoupling, eraser restack/jump handling, Base Layer scale, Matcap coverage-only dabs, Pattern Craft alpha protection, triplanar mixer safeguards, undo metadata, or 3D selection feedback.

**Do not copy archived dist/ or self-host/public/ output over the live build.** Those archive bundles differ in size/hash from the validated main-branch bundle; this pass generated a fresh package from source.



## CONTINUE FROM HERE — 2026-12-02 — Grok-Partial — `LOG-2026-12-02-GROK-PARTIAL`

**Stop is incomplete. Texture integration and a local `npm run host:sync` are in this push. If GitHub Actions then commits `chore(self-host): sync generated painter output [skip ci]`, that later commit is the packed page. Do not quote November runs.**

**Texture pack (this pass):** the six supplied JPEGs are in `public/textures/triplanar/` (stable names the triplanar presets already use) and `public/textures/integration/` (original filenames). Startup imports them once into the canonical gallery as `bundled` surface textures. Cards fall back to the original blob when a thumbnail is missing. Local bundle before CI: `self-host/public/assets/index--Lvjt36Z.js`. Marker in that bundle: `vue3d-base-tile-scale-v4`.

**Still to do after this push:** accordion N-panel, split drag handle, Rasterize command, Displacement/Normal submenu, mask Normal/Mix rules. Then another host sync if those land.

This block wins over the 2026-11-30 `CONTINUE FROM HERE` and older PIN text. Items 1 and 2 stay landed. Do not redo them.

**Source landed in this partial pass (not in `self-host/public/`):**

- Base Layer `tileScale` (default 2). Slider in the Base Layer dialog. Save stores it with `colorA` and `colorB`. Close does not persist. Reset restores scale 2 with `#9c9c9c`. Checker frequency is `vueBaseTileScale`. Curvature no longer overrides it. Cache key is `vue-world-space-base-checker-tilescale-v4`. Bundle marker string, once synced: `vue3d-base-tile-scale-v4`.
- Matcap brush and pen dabs write coverage only. RGB of the cookie is kept. Eraser stays `destination-out`. The dab rect is the only `getImageData`. Not a full canvas read.
- Displacement conversion writes real greyscale pixels, then sets the height channel. The menu is still two separate commands. Normal stays tangent-space.
- Pattern Craft does not invent colour where alpha is 2 or less. Empty layers still become a black-and-white pattern.
- Triplanar fill with no real texture, tint, or blank factor copies the existing paint and returns. `mixingValue <= 0` does not blend in texture B. A zero mix alpha keeps the original pixel.
- Undo snapshots store name, channel, layer role, texture-fill config, mask target, and PBR settings, and restore them. Pixel-only older snapshots are left alone.
- 3D selection with a `maskCanvas` is mixed onto the model. Preference `selectionFeedback` is `lighten` or `darken` and does not change stored mask colours or the 2D veil.

**Still to do, in this order:**

1. Accordion N-panel (Display, Unwrap, Channels, Sculpt, Mirror, zoom/overlay) in both UV layouts. Remove the top-right zoom cluster and the duplicate Smart UV modal in `Viewport2D.tsx`. Pen path menu stays.
2. Combo-view pointer and touch drag handle. `App.tsx` split is still hard `w-1/2`. Widths must not collapse a view to zero. Persist is not required.
3. Right-click Rasterize on every special type, including Matcap and Material Fill. Bake to a colour paint layer. Material Fill bakes its projection. Tear or Mask bakes the pixels that are actually visible. Matcap rasterize summarises strong colours toward weaker ones, then adds 20% of the colour across the middle line. Undo must restore the original layer (metadata restore is now in the snapshot; the Rasterize command itself is not written).
4. One Displacement/Normal submenu. Do not redo the greyscale conversion.
5. Mask rules that are still open: Normal affects only the linked layer beside it. Mix uses only the layer directly above and the layer directly below. New masks already start blank. Do not redesign the 2D UV veil.
6. Gallery cards rebuild from the original blob when the thumbnail is missing or the object URL was revoked. One store: `src/tools/assetGallery.ts`. No fake images.
7. Import `Texture integration.zip` only from the copy Victory supplies in chat (six JPEGs: autumn leaf veins, brown animal fur, lush lawn grass, rusty metal, dark walnut, weathered wood). It was attached on 2026-12-02 and was **not** imported in this partial push. Do not commit fake stand-ins.
8. Then `npm run host:sync`, push, wait for a **new** run, pull `main`, and confirm `chore(self-host): sync generated painter output`. Quote the new run number, the new `index-*.js` name, and `vue3d-base-tile-scale-v4`. Append `CONVERSATION_LOG.md` only.

### Do not touch

- `crates/vue3d_core`
- Any ZIP already in the repo, including `Suzanne.zip` and the safety ZIPs
- `src/assets/Suzanne.obj` and `src/assets/Suzanne.head-eyes.obj`
- PR #2 — do not merge
- F7 Logo fabric, HOLD-SEL marching ants, feather blink, cyan cage, the 2D 65% veil, dedicated UV desk, NURBS, LTM
- Fake gallery images. Do not create a second gallery database
- Victory tests. Do not run a visual test pass unless he asks

## CONTINUE FROM HERE — 2026-11-30 — Grok-VUEEDGE — `LOG-2026-11-30-GROK-VUEEDGE-PASS`

**Stop is incomplete. The self-host bundle does not contain this pass yet. Do not quote workflow runs from November 25 or the 2026-11-28 handoff push.**

This block wins over older PIN text. Item 1 (2D view does not use the subdivision mesh) is already on `main`. Leave it.

**This session so far:** eraser and brush restack once per pointer flush instead of once per dab. A UV jump stamps once and does not draw a bridge. The live composite no longer fills the dirty rect with grey. The 2D view redraws the visible stack inside the dirty rect so an erase shows immediately. Not packed into `self-host/public/` yet.

**Still to do, in order:** Base Layer checker scale, accordion N-panel plus combo-view drag handle, Rasterize and the Displacement/Normal submenu, Matcap gallery cookie, 3D selection feedback, mask rules, Pattern Craft paint limit, triplanar A/B mix, gallery cards that rebuild from the original blob. Then `npm run host:sync` and a new workflow. Do not cite this docs push as proof.

This block wins over the 2026-11-23 PIN, the 2026-11-25 texture note, and `notes/HANDOFF_GROK_BUILD_STOP_2026-11-26.md` wherever they disagree. That older handoff said "no src change". That sentence is stale. Read this block, then the code.

### What is already on this branch

| Commit | What it is | Done? |
|---|---|---|
| `fix(uv): keep subdivision preview on the 3D view only` | 2D view no longer receives subdivision preview geometry. Rebased onto `26fee7f`. | **Yes. Leave it.** |
| `26fee7f` `LOG-2026-11-26-GROK-REPAIR-PASS` | Docs pin only. No painter code. | **Do not treat as a feature.** |
| this handoff commit | `AGENTS.md`, log, and two unused refs in `Viewport3D.tsx` | **Docs plus a stub. Not a feature.** |

`npm run host:sync` was **not** run. `self-host/public/` is still the previous bundle. Do not quote its filename as this pass.

**Landed code (do not redo):**

- `src/App.tsx` `subdivisionPreviewGeometry` still exists (~line 541) and is still passed to **Viewport3D** (~line 2289) when no mesh part is hidden and isolate is off.
- The lockstep effect that called `setUvGeometryVersion` and `setTextureVersion` whenever that geometry identity changed **has been deleted**. Do not put it back.
- `Viewport2D` `geometry` is `activeGeometry` only (~line 2328). `onGeometryUpdated={notifyUVGeometryUpdated}` is still there. Do not pass `subdivisionPreviewGeometry` into the 2D view again.
- 2D redraw still depends on `textureVersion` (`Viewport2D.tsx` effect ~line 181). Pixel edits must keep calling `notifyTextureUpdated`. Subdivision mesh changes must not.

**Started and abandoned (the incomplete change):**

`src/renderer/Viewport3D.tsx` lines ~293–294 declare `deferCompositeRef` and `strokeDirtyRef`. Nothing reads them. The per-sample restack is still inside `executePaintTool` (~2052). The grey fill is still there (~2076 and ~2119). The UV jump still skips the dab (~2242). Do not delete the two refs. Wire them as specified below.

Pattern Craft was checked. It is **not** inside `src/tools/stitchStudio.ts` or `src/ui/StitchStudioDialog.tsx`. Do not add a link. Do not remove Jenny.

### Do not touch

- `crates/vue3d_core`
- Any ZIP, including `Suzanne.zip` and the safety ZIPs
- `src/assets/Suzanne.obj` and `src/assets/Suzanne.head-eyes.obj`
- PR #2 — do not merge
- F7 Logo fabric, HOLD-SEL marching ants, feather blink, cyan cage, the 2D 65% veil, dedicated UV desk, NURBS, LTM
- Fake gallery images. Do not create a second gallery database
- Victory tests. Do not run a visual test pass unless he asks

### Finish in this order. Short commits. Then one host:sync and one push of `src/**`.

The push of this handoff already starts `build-self-host.yml` because `Viewport3D.tsx` is under `src/**`. **Ignore that run.** After you finish items 2–8, run `npm run host:sync`, push, wait for a **new** run, pull `main`, and confirm the new commit message is exactly `chore(self-host): sync generated painter output` and that it contains your `src/` changes. Open `self-host/public/index.html`. Quote a string that exists only in your pass, the new run number, and the new bundle filename (`self-host/public/assets/index-*.js`). Write in `CONVERSATION_LOG.md` that the handoff-push run was not used as proof. Append only. Timestamp only your last log line. New agent id. Do not reuse `LOG-2026-11-26-GROK-BUILD-PASS`.

#### 2. Eraser lag and brush gaps — do this first

Do not rebuild `paintDabs` or spacing in `src/tools/brushEngine.ts`. Eraser stays `destination-out` in `renderSingleDab`. Do not switch it to `source-over` with black. Do not add a full-canvas `getImageData` on the brush or eraser path.

**3D lag.** `flushPendingPaintEvents` (~2156) raycasts up to 16 samples. Each sample calls `executePaintTool` (~1956), and each call restacks every visible layer in the dirty rect (~2052–2149). That is the lag.

- At the start of `flushPendingPaintEvents`, after the empty-queue return, set `deferCompositeRef.current = true`.
- In `executePaintTool`, still paint the dab (keep `ctx.clip(uvIslandPathRef.current)` and `paintDabs(..., true)` for the eraser). Compute the same dirty rect you already compute.
- If `deferCompositeRef.current` is true, union that rect into `strokeDirtyRef` (`left/top` min, `right/bottom` max) and **return before** the `drawImage` loop. Also cover the non-region branch (bucket, gradient, dragged-dot): union the full canvas `{ left: 0, top: 0, right: width, bottom: height }`.
- After the sample `for` loop in `flushPendingPaintEvents`, set `deferCompositeRef.current = false`, copy `strokeDirtyRef.current`, null the ref, and restack **once** for that union.
- `handlePointerDown` (~1762) calls `executePaintTool` outside the flush. Leave `deferCompositeRef` false there so that single dab still composites immediately.
- Extract the restack into one function used by both the immediate path and the flush tail. Do not leave two copies that drift.
- In that restack, `clearRect` the dirty rect. **Delete** `cctx.fillStyle = '#2b2b2b'; cctx.fillRect(...)`. The opaque grey is the draw error: it covers the world-space checker and makes an erase look like a paint. Skip `isGroup`, `isBaseLayer`, `layerRole === 'mask'`, and `layerRole === 'tear'` in this live colour restack. Masks must not be copied in as colour. Keep the existing blend-mode switch and the source-rect scale. Then set `dynamicTextureRef` mipmaps off, `minFilter = LinearFilter`, `needsUpdate = true`, and `needsRenderRef.current = true`.
- Wrap the flush body in `try/finally` so a throw cannot leave `deferCompositeRef` stuck true.

**3D gaps.** ~2242: `jumped` is `hypot(stabilized - lastDab) > brush.size * 4`, and the dab is skipped while `lastDab` stays put, so the next samples keep skipping. On `jumped`, do what the island cross already does (~2229): `resetPaintPaths(stabilized.x, stabilized.y)`, set `lastUVIslandIdRef.current = uvIslandId`, call `executePaintTool` **once** at the new point, draw the tether, `continue`. Do not interpolate across the jump. Keep the island-cross reset. Do not remove the 16-sample screen-space interpolation that feeds the raycasts.

**2D erase.** `Viewport2D.tsx` `execute2DPaint` ~904–918 blits only the active layer with `source-over`, so a `destination-out` hole is invisible until the full effect at ~181 runs. In the dirty rect: `save`, clip to the rect, `clearRect`, redraw the 32px `#222222` / `#2b2b2b` checker the effect already draws, then draw visible layers with the same opacity and blend rules as lines ~202–212, `restore`. Keep one `onTextureUpdated()` so the 3D view still refreshes. Do not wait on the full 1024 effect for the hole to appear.

#### 3. Base Layer scale

Add `tileScale: number` to `BaseLayerSettings` in `src/core/types.ts`. Default `2`. Slider in `src/ui/BaseLayerSettingsDialog.tsx`. Live via `updateBaseLayerSettings`. Save stores it with `colorA` and `colorB` in `vue3d_base_layer_colours` (`src/App.tsx` `saveBaseLayerSettings`). Close keeps the live value and does not persist. Reset restores scale together with `#9c9c9c` and the opacities. In `src/renderer/Viewport3D.tsx` the checker shader (~1196–1225) uses `mix(2.0, 4.0, vueCurvature)`. Replace that frequency with a `vueBaseTileScale` uniform driven by `tileScale`. Curvature must not override the slider. Bump `customProgramCacheKey` so the material recompiles. World-space checker stays. It is not a UV texture.

#### 4. Accordion N-panel and the split drag handle

`src/ui/UVNPanel.tsx` is exclusive tabs. Change it to accordion groups: Display, Unwrap, Channels, Sculpt, Mirror, plus the loose zoom and overlay controls. More than one group may be open. The same component is already mounted once in combined and separate 2D. Remove the loose floating UV controls from `src/renderer/Viewport2D.tsx` (top-right zoom cluster and the duplicate Smart UV modal). The pen path menu can stay a pointer menu. `src/App.tsx` split is hard `w-1/2` (~2310). Add a divider the pointer and touch can drag (`touch-action: none`, pointer capture, widths that cannot collapse a view to zero). Persist is not required.

#### 5. Rasterize, one Displacement/Normal submenu, Matcap, mask and selection

- Right-click Rasterize on every special type, including Matcap and Material Fill (`src/ui/panels/LayersPanel.tsx` context menu). Bake to a normal colour paint layer. Undo restores the original layer.
- Material Fill bakes its projection. Tear or Mask bakes the pixels that are actually visible, not a flat white.
- Matcap: the gallery image is the material. Paint writes **alpha only**, not colour into the cookie. Store JPG, not EXR. Rasterize summarises strong colours toward weaker ones, then adds 20% of the colour across the middle line. Until rasterized, Blender export for this layer only is view-based matcap mixed with MixRGB. Do not bring back the HDRI vs chrome/ceramic/clay switch.
- Put Displacement and Normal in one submenu. Displacement must become real greyscale (`src/tools/layerConversions.ts` `convertToDisplacementMap`). Normal stays tangent-space. Bump Levels stays the greyscale adjustment after displacement.
- Selection is drawn on the **3D model**, not a text label only (`Viewport3D.tsx` currently has a text status near the bottom). A preference darkens or lightens that feedback. Do not redesign the 2D UV veil. The preference must not change stored mask colours.
- Mask is a real layer. Any brush paints it. Greys are strength. A new mask starts blank. Transparent pixels do nothing. A clip mask keeps its stored pixels. Normal affects only the linked layer beside it. Mix uses only the layer directly above and the layer directly below.

#### 6. Pattern Craft and the triplanar mixer

- `src/tools/textureFilters.ts` `pattern-craft` (~613): empty layer → black-and-white pattern. Painted layer → multiply micro-detail into existing paint only. User paint (coverage / alpha) is the limit. Do not invent colour outside it.
- `src/tools/fillSuite.ts` triplanar mix (~511): two textures A and B, mixed by noise, height, or a painted mask, three-axis projection and normal weights, world or object space. Keep mesh-position sampling (`surfaceFrame`). An empty mixer factor must not wipe the paint.

#### 7. Gallery

One store: `src/tools/assetGallery.ts`. Originals and thumbnails are separate. Cards show a broken image or "Preview" when the thumbnail blob is missing or the object URL was revoked (`src/ui/AssetGalleryModule.tsx`, `src/ui/GalleryAssetPicker.tsx`). Repair display from the real original blob. Do not commit fake images. Import `Texture integration.zip` only when the file is actually supplied (six JPEGs: autumn leaf veins, brown animal fur, lush lawn grass, rusty metal, dark walnut, weathered wood). After import, each card shows a real picture, survives reload, and is selectable by Triplanar, Material Fill, Brush stencil, Brush image texture, Pattern Stamp, Mask, Tear, and Matcap.

#### 8. Ship

Short commits through 2–7. Then `npm run host:sync`. Push. Pull after the **new** workflow (not this handoff push, not #399, not #402, not #386, not #320). Confirm `chore(self-host): sync generated painter output`. Quote the new run number, the new `index-*.js` filename, and one string that exists only in that bundle. Append `CONVERSATION_LOG.md` only.

## PIN — read only this far (unless absolutely necessary)

### Agent status — 2026-11-26 repair pass (`LOG-2026-11-26-GROK-REPAIR-PASS`)

**Superseded by `CONTINUE FROM HERE` at the top of this file.** That repair commit is docs only. Item 1 below is now committed. Items 2–7 are not. Do not reuse `LOG-2026-11-26-GROK-REPAIR-PASS`.

**Product path:** `src/` → `npm run host:sync` → `self-host/public/`. Self-host only. No `crates/vue3d_core`. Do not delete ZIPs. Do not touch Suzanne OBJ assets. Do not merge PR #2.

**Still excluded:** F7 logo fabric, HOLD-SEL marching-ants cage, dedicated UV desk / NURBS / LTM. Do not add Pattern Craft to Jenny or `stitchStudio`.

**Active order (check a box only after the step is on `main` and the generated bundle contains it):**

1. [x] Undo 2D subdivision coupling. `Viewport2D` geometry is `activeGeometry` only. Subdivision preview stays on `Viewport3D`. 2D still redraws when `textureVersion` changes. Code is committed. The self-host bundle does **not** contain it yet.
2. [x] Eraser lag and brush draw, in source only (`LOG-2026-11-30-GROK-VUEEDGE-PASS`). One visible-layer restack per flush. UV jump stamps once. Live composite `clearRect`s. 2D dirty rect redraws the stack. Not in the self-host bundle yet.
3. [ ] Base Layer `tileScale` (default 2), slider, save with the colours, reset with the default colours. Checker cell size comes from `vueBaseTileScale`. Curvature does not override it.
4. [ ] Accordion N-panel (Display, Unwrap, Channels, Sculpt, Mirror, zoom/overlay) in both UV layouts. Combo-view pointer/touch drag handle. Floating UV controls and the duplicate Smart UV modal removed. Pen path menu stays.
5. [ ] Rasterize on every special layer, one Displacement/Normal submenu, Matcap JPG alpha cookie, 3D selection feedback preference, mask blank/normal/mix rules.
6. [ ] Pattern Craft paint-limit and triplanar A/B mixer (noise, height, or painted mask). An empty mixer factor must not wipe paint.
7. [ ] Gallery cards rebuild from the original blob when the thumbnail is missing or the object URL was revoked. One store: `src/tools/assetGallery.ts`. No fake images.

Resume note: `notes/HANDOFF_GROK_BUILD_STOP_2026-11-26.md`.

---

### Agent status — 2026-11-23 (Grok-Atelier-PIN) — older; the 2026-11-26 repair pass above wins

**Product path:** `src/` → `npm run host:sync` → `self-host/public/`. Self-host only. No `crates/vue3d_core`. Do not delete safety ZIPs.

**Protected:** 3D viewport / paint path / accepted UV-island seam fix. **Carve-out:** S0-1 stroke continuity only as ordered.

**Agent identity:** Unique session id in `CONVERSATION_LOG.md`. This PIN author: **Grok-Atelier-PIN** / `LOG-2026-11-23-GROK-ATELIER-PIN`.

---

### EXECUTE NOW — one pass (Victory 2026-11-23)

**All items under CURRENT TODO below are active.** Do them **in one continuous pass** so Victory can investigate/test everything together.

- Work **top to bottom** (Step 0 → 2A → 2A-W → 2A-T → 2B → 2C → 2D).
- If one item is blocked, note why in `AGENT_STATE.md`, skip it, **continue the rest** — do not stop the pass.
- End with **`npm run host:sync`** (or equivalent) and a **short checklist** of what landed for Victory’s device test.
- Self-host only. Unique agent log id when you append `CONVERSATION_LOG.md`.

**Still excluded (need confirmation / hold — do not build):**
- **F7** Logo fabric — ON HOLD
- **HOLD-SEL** selection cage — until Victory acknowledges
- Dedicated UV desk / NURBS / LTM product — until Victory asks

**2E** = verify only (already done; fix only if broken).

---

### USER-UPDATED EXECUTION ORDER — 2026-11-25

Victory has refined the texture architecture and sequencing. This update takes precedence over older 2D gallery integration assumptions:

1. Build the shared Asset Gallery as an independent, unmounted module first. The foundation is in `src/tools/assetGallery.ts` and `src/ui/AssetGalleryModule.tsx`; see `notes/ASSET_GALLERY_MODULE_2026-11-25.md`.
2. Do not integrate the gallery into App menus, Brush settings, Triplanar, Material Fill, Mask, Stencil, Brush Texture, or Matcap yet. Finish and verify the other outstanding application tasks first; then connect consumers individually.
3. Add the new **A6-N 2D UV left N-Panel** task: reorganise the existing 2D UV workspace controls into a left-side N-Panel. Preserve existing UV channel/composite/rebake/selection/touch behaviour. Do not confuse this with a new dedicated UV desk, which remains excluded.
4. Brush settings now use canonical Stencil and image Pattern/Brush Texture gallery accordions with a selected-image micro-preview beneath the menu bar. The brush stamp's stencil is the actual image including transparency; image patterns remain distinct from procedural patterns. Preserve this distinction.
5. Correct Base Layer dialog button copy from Cancel to Close. Close retains live session settings; Save alone persists checker colours.
6. Shape-sensitive world-space Base Layer checker is implemented with curvature-adaptive tile frequency. The procedural sphere startup, alphabetically ordered Suzanne presets and sphere-pole subdivision repair are also implemented; verify them before acceptance.

The canonical gallery is now mounted and integrated; folder scanning imports originals into the same IndexedDB stores with source path/modified-time reconciliation. Workflow #386 passed TypeScript, Vite build, self-host sync, package validation and artifact upload (artifact `15000797321`). Browser migration/import/quota and picker acceptance remain outstanding. The scanner must continue feeding the canonical store, never become a competing asset database.

### READ THIS FIRST — three boxes

**1. Tear layer (F1) = LAYER TYPE** — Black → layer below; White → torn edges; Green → stack mask. Not fabric multiply.

**2. Pattern Craft = FILTERS** — empty layer → B&W displacement pattern; painted layer → multiply/micro-detail into paint.

**3. Filter mesh/UV limit ≠ Tear panel target scope** — two controls.

---

### CURRENT TODO — all active for this pass

> **Last code repair agent:** GPT-6 / LOG-2026-11-24-GPT6-REPAIR-PASS-02 — 2026-11-24  
> **Latest audit agent:** Gemini Hydrogen / LOG-2026-11-24-GEMINI-HYDROGEN-TROUBLESHOOT — 2026-11-24 (pinpointed P0–P2 report in AGENT_STATE.md).  
> **Remote main:** the audited P0 source fixes are committed to remote main; no manual git push is pending.  
> **Latest verification:** workflow #258 passed TypeScript diagnostics, Vite build, self-host sync, package validation and artifact upload. Artifact ID 14917995630.  
> **Next code agent picks up at:** remaining focused code items are Tear mesh-part target scope, separate filter mesh/UV limit, Pattern Craft material/export workflow, Matcap export/stacking, Honeycomb world/normal-space mapping, GPU-tier gallery auto-scale and resource packaging. UI3 Undo/Redo viewport reproduction also remains. A5, 2E, A6/A7/UI1 and all recent rendering/layer work require Victory's manual acceptance; keep 2E verify-only. The Step 0 checklist is in notes/SELF_HOST_P0_REPAIR_2026-11-24.md.

#### Step 0
- [x] **S0-1** UV seam continuity — cached per-triangle UV-island IDs based on shared geometric edges and matching UV coordinates; reset only affected stroke paths and retain the entry dab. Active UV channel/version is respected.
- [x] **S0-2** Powderiser double noise/100 — fixed to noise at line 363 (f551511).
- [x] **PERF-1/2** RAF gate + coalesced pointer events; pointer-up/cancel flushes final samples before ending stroke.
- [x] **PERF-4** Clone stamp temp canvas cached per stroke (f551511).
- [x] **P0 TS-1..5** audited TypeScript issues fixed; npm run lint is now required in CI.
- [x] **P0 UI-BUG-1..4** duplicate View menu, bulk action layout, Expanded Stack props and viewport toolbar overlap corrected.
- [x] **P0 EXPT-1** OBJ exports active geometry; glTF/FBX dialog receives active mesh.
- [x] **P0 FILT-1** RGB/RGBA/HSL tint parser corrected.
- [x] **P0 PAINT-1..2** UV-island seam detection, per-path reset, pointer capture and final queue flush corrected.
- [x] **UV coverage** 3D brush, eraser, pen, gradients, clone, smudge, blur and Mask Brush are clipped to active UV triangle coverage.
- [ ] Manual acceptance still outstanding: startup, Undo/Redo, symmetry, paint seam/clipping, export round-trip, pointer/touch and UI sizing. CI is not visual acceptance.
- [ ] **2E** Subdivision preview — verify only; do not redesign unless a reproducible regression is found. A reported procedural-sphere pole defect has a targeted repair; verify the poles/seam and confirm no regressions.
- [ ] Continue remaining Step 0 regression scrutiny as part of manual acceptance.


#### Step 0
- [x] **S0-1** UV seam continuity — cached per-triangle UV-island IDs, per-path reset and entry dab; active UV channel/version respected.
- [x] **S0-2** Powderiser double `noise/100` — fixed to `noise` at line 363 (`f551511`)
- [x] **PERF-1/2** RAF gate + coalesced pointer events; pointer-up/cancel flushes final samples before ending stroke.
- [x] **PERF-4** Clone stamp temp canvas cached per stroke (`f551511`)
- [ ] Manual acceptance still outstanding: startup, Undo/Redo, symmetry, paint seam/clipping, export round-trip, pointer/touch and UI sizing.
- [ ] **2E** Subdiv preview — verify only

#### 2A Stabilisation
- [x] **A4** Filter mesh-part selection — App wiring, active-UV triangle mask, outside-part pixel preservation, preview mask and non-blocking portal dialog landed; CI passed. Manual component/edge acceptance remains.
- [ ] **A5** Filter panel title-drag — drag already implemented in TextureFilterDialog; **verify only** on desktop and touch.
- [x] **A6** 2D UV workspace — active UV channel selector, blend-mode-aware composite, resolution-aware canvases/rebake, cached selection shade canvas, shelf layout and scoped `N` shortcut landed; CI passed. Manual viewport acceptance remains.
- [x] **A7 / F8** Bump/Displacement → Levels — Levels now stored as non-destructive PBR metadata; original color pixels remain intact; height merge opens Levels at 100% bump influence; viewport, subdivision and XBlend height output consume the Levels data. CI passed. Manual PBR/export acceptance remains.
- [x] **UI1** Persist Window menu panel visibility and floating/docked state in browser storage; defaults remain backward-compatible.
- [x] **UI2** Menu dropdowns dismiss on outside pointer or Escape; pointer-leave no longer closes native selects.
- [ ] **UI3** Giant Undo/Redo lower 3D viewport — could not reproduce; scan for oversized element
- [x] **A6-N** Reorganised the existing 2D UV workspace into a left-side N-Panel; Display tab now owns wireframe visibility/opacity/colour, while Channels owns UV-set selection and Unwrap owns Smart UV entry. CI workflow #320 passed; manual acceptance remains. See `notes/UV_N_PANEL_LEFT_LAYOUT_2026-11-25.md`.

#### 2A-W Wood rings
- [x] Uniform tree-year rings and organic fingerprint/merged rings; active-UV surface mapping, normal-derived curvature influence, object/world coordinate selector implemented. World mode applies the owning mesh's live `matrixWorld` via an ephemeral geometry property; visual acceptance remains. See `notes/WOOD_FILTERS_MATCAP_AND_CURVATURE_2026-11-25.md`.

#### 2A-T Triplanar / dual-texture fill
- [x] True triplanar: XY/YZ/ZX projection with normal-weight blending and sharpness controls (manual acceptance remains).
- [x] Texture A/B mix with procedural mixer modes and mask/height influence (manual acceptance remains).
- [x] World | object coordinate option; world mode uses the owning mesh's live `matrixWorld`.
- [x] Mesh-position / UV-island-safe raster sampling retained. [ ] Visual seam/gutter acceptance remains.

#### 2B Layer + Pattern Craft
- [x] **F6** Mask layer — dedicated white-default, target-linked mask layer implemented. Grayscale luminance controls target opacity; black conceals, white reveals, grey partially reveals; multiple masks multiply; visibility and mask opacity are respected. Deleting a target removes its dependent masks. Manual brush/undo/group acceptance remains.
- [x] **F1** Tear layer — black/transparent cuts through to the immediate layer below; white retains and frays the edge beside holes; green masks the configured underlying stack depth (1–8, default 2). Dedicated Tear Layer creation and green stack-depth control implemented. Manual painting/stack acceptance remains.
- [ ] Tear panel mesh/target scope
- [x] Filter-side mesh/UV limit (separate): exact active-UV triangle write mask intersects mesh-part mask; Workflow #402 passed; manual alternate-channel/island/gutter acceptance remains.
- [x] **Pattern Craft** filter — empty layers generate monochrome displacement patterns; painted layers receive multiply-style micro-detail. [ ] Additional material/export workflow acceptance remains.
- [x] **M1** Dedicated Matcap layer creation and viewport shader support for built-in/custom Matcap source. [ ] Narrow Add menu, export-map support and visual acceptance remain.
- [x] Keep material import

#### 2C Additional filters
- [x] Warp / wavy transform
- [x] Pointillism
- [x] Honeycomb / vector cells (triangle/square/circle/hex)
- [x] Stochastic scatter
- [ ] World/normal-space cell mapping and visual acceptance.

#### 2D Texture gallery
- [x] Independent IndexedDB gallery with separate metadata/original/thumbnail stores and versioned migration.
- [x] Dedicated Asset Gallery workspace tab with import, delete, category assignment, search, preview and folder scan.
- [x] Folder scanner reconciles into the canonical gallery with per-category classification and source-path/size/modified-time refresh.
- [x] Shared gallery pickers integrated into Stencil, Brush Texture/image Pattern, Pattern Stamp decal/mask/grunge, Mask/Tear, Material Fill, Triplanar and Matcap consumers.
- [ ] Browser/device storage migration, quota, import, alpha and picker acceptance; GPU-tier auto-scale; bundle/resource packaging.

---

### P0 audit repair status (2026-11-24)

See notes/SELF_HOST_P0_REPAIR_2026-11-24.md. The audited TypeScript, UI, OBJ export, RGB/HSL parsing, UV seam/pointer queue and UV coverage clipping defects have source fixes on remote main. Final CI run #258 passed with artifact 14917995630. Manual acceptance remains outstanding; 2E is verify-only.

### Triplanar implementation state

- Three-axis XY/YZ/ZX projection with normal-weight blending and sharpness is implemented.
- A/B mixing supports procedural mixer modes and mask/height influence.
- Object/world coordinate sampling uses the live owning-mesh matrix.
- Active-UV surface rasterisation and off-mesh/gutter protection are retained.
- Canonical Surface Texture Gallery selection is integrated; built-in presets remain available as fallbacks.
- Manual acceptance remains for transformed meshes, seams/gutters, sharpness, A/B modes and gallery selection.

**Detail:** [`LAYER_FABRIC_MASK_PLAN.md`](LAYER_FABRIC_MASK_PLAN.md) · **Log:** [`CONVERSATION_LOG.md`](CONVERSATION_LOG.md) · **Pinpointed Bugs:** [`AGENT_STATE.md`](AGENT_STATE.md) · **API:** [`API_DOCUMENTATION.md`](API_DOCUMENTATION.md) · **Architecture:** [`DEVELOPMENT.md`](DEVELOPMENT.md)

### Work rules

Meticulous. Unique agent ids. Short commits. Do not damage accepted 3D view. Mark done in PIN only after code landed + synced (Victory still device-tests).

**Log timestamps:** Add a date/time only to the **last** log entry of your session in `CONVERSATION_LOG.md`. Do not timestamp intermediate entries. This lets Victory identify exactly when each agent session ended and resume from that point.

## STOP

Prior history in git. F7 / HOLD-SEL / dedicated UV desk remain excluded.


### 2026-11-24 follow-up execution — A4, A6 and A7

Latest source revision: `9a123232144be0a979e7961dfa80a944c78e8c59`.

- A4 CI: [Run #262](https://github.com/dvs-studio/VUE-3D-Canvas/actions/runs/45387796699), artifact `14918105222`.
- A6 CI: [Run #265](https://github.com/dvs-studio/VUE-3D-Canvas/actions/runs/45388498049), artifact `14918012437`.
- A7 and combined latest package: [Run #283](https://github.com/dvs-studio/VUE-3D-Canvas/actions/runs/45389964959), artifact `14917704031`.

CI verifies TypeScript diagnostics, Vite build, self-host sync, package validation and upload only. No browser/device visual acceptance is claimed. Manual checks remain for part-filter isolation, alternate UV channels, rebake resolution, blend modes, title dragging, non-destructive color preservation, bump influence, height merge and XBlend/export round-trips. Built-in triplanar sample textures remain untouched pending user replacements.


### 2026-11-24 — External asset scanner foundation
- Added `src/tools/externalAssetLibrary.ts` and `notes/EXTERNAL_ASSET_LIBRARY_2026-11-24.md`.
- This is scanner/data-access groundwork only. It is **not** complete Brush Library integration; UI wiring for external texture, brush, and mask galleries remains outstanding.
- The user will supply triplanar/texture assets in a ZIP later. Do not invent or replace built-in sample images. Future import should normalise triplanar texture width to 512 px while preserving aspect ratio and alpha; PNG brush transparency must be retained. Black-background extraction, if provided, must be an optional previewed operation.
- Root folder selection requires explicit browser permission; folder-name matching is case-insensitive and recursive. Do not claim silent unrestricted PC folder access.
- Continue the ordered TODO above. Do not mark 2A-W, 2A-T, 2B, 2C, or 2D complete on the basis of this scanner foundation.


### 2026-11-24 — Protected world-space Base Layer
- The permanent bottom `Base Color Layer` is a world-space procedural checker background, not a UV texture or paintable colour coat. It is locked, always visible, and excluded from the UV composite/export.
- The two checker colours default to equal neutral grey (`#9c9c9c`) at 100% opacity. Their individual opacity controls are independent and session-only.
- The ordinary Base Layer opacity slider is separate from the two colour opacity controls.
- Close retains the live session setup without persisting colours; Save persists only the two colours. Reset restores both grey colours and all opacity values to 100%.
- The Base Layer row has a Reset button in the multi-select checkbox position and a dedicated properties button. Keep it protected from paint, visibility, stack, duplicate, delete, group, and merge operations.
- CI: workflow #304 passed TypeScript diagnostics, Vite build, self-host sync, package validation and artifact upload (artifact `14954377580`). This is not runtime/device acceptance.
- See `notes/WORLD_SPACE_BASE_LAYER_2026-11-24.md` for the facility bookmark/code map and manual acceptance checklist; see `notes/PROTECTED_BASE_LAYER_2026-11-24.md` for the original protection history.


## LATEST USER DIRECTIVE — 2026-11-25: texture integration, Mask Layer and viewport sync

The user reports that the texture integration is missing in the running application. The previous gallery-complete statement is no longer accepted as verification. Re-audit the actual consumer path and restore the six supplied 2K JPEGs from `Texture integration.zip` to the canonical gallery: autumn leaf veins, brown animal fur, lush lawn grass, rusty metal, dark walnut wood and weathered wood. Preserve originals and thumbnails separately; do not replace built-in samples or create a second gallery database. Verify the actual Triplanar, Material Fill, Brush Library, Pattern Stamp, Mask/Tear and Matcap selection paths.

**Execute autonomously; do not wait for confirmation.** Full specification and code bookmarks: [`notes/TEXTURE_INTEGRATION_MASK_AND_VIEWPORT_SYNC_2026-11-25.md`](notes/TEXTURE_INTEGRATION_MASK_AND_VIEWPORT_SYNC_2026-11-25.md).

Required order: (1) restore supplied texture integration; (2) repair 3D brush continuity across corresponding UV islands; (3) keep filter UV cut-out coverage separate from mesh-part targeting; (4) add coalesced asynchronous 3D→2D UV refresh for drawing and subdivision geometry changes; (5) redesign Mask Layer; (6) group all special layer types under the Layers Add menu; (7) put Pattern Craft directly in the top Filter menu as its own command; (8) complete Tear mesh-part scope, Matcap export/stacking, Pattern Craft material/export, Honeycomb world/normal mapping, gallery GPU-tier/resource packaging and UI3 Undo/Redo investigation.

Mask Layer requirements: new masks are blank/transparent and neutral until pixels exist. Normal (Pass Through) affects only its directly linked layer below. Mix uses only the directly adjacent layer above and below with alpha-aware black/white interpolation (white selects upper, black selects lower, grey blends). Right-click and touch long-press on a selected layer create its mask adjacent to that exact layer. Single-click highlight toggles mask-edit mode; double-click X toggles a mask-only diagnostic view (light grey positive/revealed values, subtle light-red negative/subtracted values) and toggles back to the project. Selection-tool overlays must remain clear in both views.

Keep the mesh-part filter limit and UV-island cut-out limit separate. Preserve the accepted paint path, UV-island seam repair, protected Base Layer, and all excluded features. Workflow #386 predates this request and is not evidence of acceptance. Update `AGENT_STATE.md` and `CONVERSATION_LOG.md`; sync with `npm run host:sync`; report code/CI and manual visual acceptance separately.


### Latest verified implementation — 2026-11-25 (Workflow #399)

- Pattern Craft direct Filter-menu entry/preselected dialog: #389 passed.
- Layers Add menu grouping, right-click/touch long-press context menu, target-specific adjacent Mask creation: #392 passed.
- Asset Gallery ZIP image-pack import: #393 passed. Six supplied JPEGs still need to be selected from the device running the app (Asset Gallery → Import images / ZIP); they are not yet imported into browser IndexedDB or committed as repository binaries.
- Transparent blank Mask default and neutral transparent-pixel compositing: #396 passed.
- 2D UV redraw keyed by textureVersion and shared resolved subdivision geometry/versions: #397/#398 passed.
- Sparse 3D pointer samples now get intermediate surface raycasts across UV-island transitions: #399 passed. Manual topology acceptance remains.
- Latest verified self-host artifact: `15007545431`, Workflow #399: https://github.com/dvs-studio/VUE-3D-Canvas/actions/runs/45582213410.

Still active: Mask Normal/Mix blend semantics and edit/diagnostic toggles; full UV cut-out enforcement; visual seam-crossing acceptance; Mask/Tear UV composite parity; Tear mesh-part scope; Matcap export/stacking; Pattern Craft material/export; Honeycomb world/normal mapping; GPU/resource packaging; UI3. CI is not visual/device acceptance. Continue from the linked task note without asking for another confirmation.


### 2026-11-25 — Filter UV cut-out implementation landed

Added exact active-UV triangle write coverage in `src/tools/textureFilters.ts`; preview and Apply now intersect UV coverage with optional mesh-part coverage, preserve pixels outside that intersection, and reject missing/mismatched coverage. Workflow #402 passed; artifact `15007890427`: https://github.com/dvs-studio/VUE-3D-Canvas/actions/runs/45582785922. Manual tests for active UV channels, island gutters and mesh-part combinations remain. This is separate from the mesh-part selector and must remain so.
