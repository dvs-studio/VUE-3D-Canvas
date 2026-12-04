# VUE 3D Canvas — Troubleshooting & Debug Log

**Canonical log:** this file is the single shared troubleshooting/debug record for every AI agent and human contributor.
**Working branch:** `main` only.
**Last updated:** 2026-12-04.
**Purpose:** prevent duplicated investigations, lost findings, conflicting fixes and unnecessary branch proliferation.

## Mandatory operating rules

1. Read this file before investigating or changing code. Read `AGENTS.md` and the current top section of `AGENT_STATE.md` as well.
2. Keep all active development on `main`. Do not create a feature, debug, backup, handoff or agent-specific branch. Do not open a new PR for ordinary project work.
3. Do not create separate troubleshooting MD files for each bug or agent. Append findings, test evidence, root causes, decisions and handoff notes here. Link to existing technical design notes where a detailed implementation specification is genuinely needed.
4. Before changing code, append a short **START** entry with timestamp, agent ID, scope, files to inspect and expected checks. Update that same entry with findings as work proceeds; append a **STOP/HANDOFF** entry before ending.
5. Every entry must distinguish **confirmed**, **suspected**, **not reproduced**, and **not tested**. Never report a CI pass as visual/device acceptance.
6. Record exact commands, workflow run IDs, commit SHAs, failing step names and concise relevant error excerpts. Do not paste secrets, tokens, private user data or huge raw logs; link to the GitHub Actions run instead.
7. Reproduce before fixing when practical. Prefer the smallest source change. Record the reason when a regression cannot be reproduced.
8. Preserve existing project constraints and protected paths in `AGENTS.md`. Do not rewrite or truncate the historical conversation/feature ledger.
9. Before using a skill from the preserved Grok workspace, inspect its `SKILL.md` and relevant references. Use the skill when it materially helps the current task; do not force unrelated skills into the workflow. The Grok skills are shared project knowledge, not a separate implementation authority.
10. After source edits, run the focused checks available. For the self-host painter the standard validation is `npm run lint`, `npm run build` / `npm run host:sync`, then package checks. If an environment cannot run them, say so and leave the exact validation pending.

## Branch and pull-request policy

- `main` is the canonical integration branch.
- Existing branches `ai/uv-seam-live-sync-background-layers-2026-11-23` and `ai-troubleshooting/2026-11-23-debug-handoff` are historical review/reference branches. Do not continue new work on them and do not create more branches.
- Existing draft PR #1 and PR #2 remain historical review records. Do not merge either as part of routine continuation. In particular, `AGENTS.md` explicitly protects PR #2 from merging without a separate owner decision.
- If an old branch contains a required change, inspect its diff and selectively port the verified change directly to `main`; do not merge wholesale without comparing against current source.
- Never force-push or reset shared history.

## Current repository snapshot — 2026-12-04

- Default branch: `main`.
- Last source/doc commit at the time this entry was prepared: `12064edd19b6eeffcd95edd9ee498d9af0047274`.
- The 2026-12-04 archive reconciliation is already on `main`. Workflow #405 passed on 2026-12-02 and generated self-host sync commit `eb3d2bae2e90eb0439f90c2f98ea4fc1ec42e31f`; the reconciliation workflow #4 also passed TypeScript diagnostics, host sync and package checks. See `AGENTS.md` and `CONVERSATION_LOG.md`.
- Current source work started the UV N-panel accordion conversion and moved canvas zoom controls into the Display accordion. Duplicate floating zoom controls and the duplicate Smart UV modal/handler were removed from `Viewport2D`; Touch Nav remains as a separate control. This new source change has **not yet been verified by a fresh lint/build run or manual visual/device test**.
- The next outstanding engineering items remain the split-view drag handle, special-layer Rasterize, combined Displacement/Normal command, adjacent-layer Mask Normal/Mix semantics, and focused visual acceptance.

## Entry format

Use this format for every new entry:

### YYYY-MM-DD HH:MM TZ — AGENT-ID — START / UPDATE / STOP

- **Scope:**
- **Files / commit:**
- **Observed:**
- **Confirmed root cause:**
- **Suspected / not reproduced:**
- **Changes made:**
- **Checks run and exact results:**
- **Not tested / remaining risk:**
- **Next action / owner handoff:**

Append new entries below. Do not replace previous entries.

---

## Log

### 2026-12-04 01:45 CET — GPT-6 — START / UPDATE

- **Scope:** consolidate future troubleshooting onto one canonical log; establish main-only branch policy; update the UV N-panel UI.
- **Files / commit:** `src/ui/UVNPanel.tsx`, `src/renderer/Viewport2D.tsx`; source commits through `12064edd19b6eeffcd95edd9ee498d9af0047274`.
- **Observed:** N-panel was exclusive-tab based. The 2D viewport retained a floating top-right zoom cluster and a separate Smart UV projection modal/handler.
- **Changes made:** N-panel sections now use independent open/close state (Display, Unwrap, Channels, Sculpt, Mirror); zoom in/out/reset/fit controls are in Display; duplicate modal and floating zoom controls were removed; Touch Nav remains separate.
- **Confirmed:** changes were written directly to `main`. No new branch was created.
- **Not tested:** no local checkout/runtime was available in this pass; fresh TypeScript/build validation and visual testing remain pending. A workflow run has not yet been associated with the source commits.
- **Next action:** run lint/build and inspect the resulting N-panel in both combined and separate UV layouts. Verify that multiple sections can stay open, zoom and fit work, Touch Nav still toggles, and the Smart UV action is still reachable from the N-panel's Unwrap section.


### 2026-12-04 01:55 CET — GPT-6 — UPDATE

- **Scope:** final source hygiene and repository-state verification.
- **Files / commit:** removed the now-unused `VectorPath` import from `src/renderer/Viewport2D.tsx`; commit `d6f4a9a79c332d77afead8ac308a5d793ae0822c`.
- **Observed:** no obsolete tab state or duplicate Smart UV modal callback remains in the two edited UV files. Named-import scan found no additional unused named imports in `UVNPanel.tsx`; one unused type import in `Viewport2D.tsx` was removed.
- **Branch state:** only the existing two historical AI branches plus `main` remain. No new branch was created. PR #1 and PR #2 remain open drafts; PR #2 remains protected from merge.
- **Checks:** GitHub source inspection only. No workflow run is associated with the latest commits, and this pass cannot run the repository's npm toolchain in a local checkout. Lint/build and visual/device checks remain unverified.
- **Next:** obtain a fresh `npm run lint` and `npm run host:sync` result, then verify both UV layouts and all N-panel controls before continuing to the split-view drag handle.


### 2026-12-04 01:30 UTC — GPT-6 — UPDATE / HANDOFF — `LOG-2026-12-04-GPT6-TASKS-1-6`

- **Scope:** continue Grok's ordered tasks 1–6 on `main`; no new branches.
- **Skills inspected:** `.Grok/.grok/skills/threejs/SKILL.md`, `.Grok/.grok/skills/design-ui/SKILL.md`, `.Grok/.grok/skills/design-ui/references/performance.md`, `.Grok/.grok/skills/controls/SKILL.md`, and `.Grok/.grok/references/browser-qa.md`. The controls skill is game-movement-specific and was not applied to ordinary viewport input. The UI/performance guidance was applied without replacing VUE's established Photoshop-style visual language.
- **Task 1 — UV N-panel:** independent Display, Unwrap, Channels, Sculpt and Mirror accordions; zoom/reset/fit moved into Display; duplicate floating zoom and duplicate Smart UV modal/handler removed; Touch Nav retained. Workflow #413 completed lint/build/host-sync/package validation but its generated-output commit failed during rebase because another self-host run changed the same hashed bundle and `index.html`. This was a package-commit race, not a source compile failure.
- **Task 2 — split view:** pointer-captured draggable divider, touch support, keyboard arrow adjustment and 25–75% clamp added. Pane widths use valid percentage-minus-pixel CSS calc; the panes cannot collapse to zero. Visual drag testing remains pending.
- **Task 3 — Rasterize:** Material Fill uses its own stored UV channel and becomes ordinary colour paint. Mask Normal bakes the mask into a replacement paint layer; Mask Mix bakes the two immediately adjacent colour-only layers; Tear bakes target alpha and green stack depth into a paint layer at the target position; Matcap converts the stored painted cookie using the documented strong-colour averaging and 20% middle-line pass. Undo was expanded to retain layer references/order, metadata and canvas dimensions so special-layer conversion can be reversed. Matcap note: this processes the stored painted cookie; it is not a camera-dependent UV bake of the live Matcap shader.
- **Task 4 — conversion menu:** Bump/Height, Displacement and Normal actions are grouped under one Displacement / Normal submenu. Existing conversion handlers remain in use; no repeated greyscale conversion was introduced.
- **Task 5 — masks:** Normal applies only to its linked layer immediately below. Mix uses only the directly adjacent lower/upper colour layers; transparent mask pixels are neutral and grey interpolates around the midpoint. Unsupported PBR-map combinations are marked unavailable rather than silently pulling distant layers. Single-clicking the mask row toggles mask editing; double-click/double-tap X toggles a grey/red mask diagnostic on the 3D surface. XBlend persistence and undo metadata include mask mode. The 2D UV veil was not redesigned.
- **Task 6 — acceptance:** not completed. No browser/computer-use runtime or local repository checkout was available in this pass. GitHub Actions validation is pending; desktop and 390×844 mobile screenshots plus interactive drag/undo/redo checks are still required.
- **CI regression history:** workflow #414 failed on an unmatched JSX fragment left by the split-pane patch. The stray fragment was removed. Workflow #413's self-host sync race was addressed by setting `cancel-in-progress: false` so package commits serialize. A stale intermediate run #415 remained in progress at handoff; the latest source validation run #425 was queued for head `29a5f51657eea5c82d8f04afdc6dd9b73364529c`.
- **Current validation boundary:** source changes are on `main`; do not call tasks 1–5 fully accepted until the latest workflow passes. Do not claim task 6 until browser/device interaction has been performed.
- **Next action:** inspect workflow #425 and fix any lint/build errors. After it passes, run the browser-smoke desktop/mobile pass and interactively test the split handle, UV accordions/zoom, Touch Nav, Mask Normal/Mix and diagnostic X, Rasterize undo/redo, and the conversion submenu.


### 2026-12-04 01:33 UTC — GPT-6 — UPDATE / STOP — `LOG-2026-12-04-GPT6-TASKS-1-6-VERIFY`

- **Scope:** close the source implementation and CI/package verification pass for Grok tasks 1–6.
- **Latest source commit:** `64e9647b14540e18bfebc735ba7f676c52c9eab7`.
- **Generated self-host output:** `7b7b0b2f5c2b6a3dd98c8fb18a27d531373a6389` from workflow #428; final sync commit `9c86e763ff5206a46673fe88708eb453716a3b69` from workflow #430.
- **Verified workflow #428:** success. TypeScript diagnostics, Vite build, self-host sync, package checks and artifact upload all passed. Artifact `VUE_3D_Canvas_SelfHost`, ID `15792831507`, size about 3.23 MB.
- **Verified workflow #430:** success. The updated build concurrency and stale-source guard ran successfully; artifact `VUE_3D_Canvas_SelfHost`, ID `15792985471`, size about 3.23 MB. Generated output commit is `9c86e763ff5206a46673fe88708eb453716a3b69`.
- **Intermediate failures and fixes:** #425 reported missing XBlend `uvChannel`, missing Tear RGB `blue`, and duplicate JSX panel attributes. These were fixed in commits `99c242bf`, `64e9647b`, and `fe662773`; #428 then passed. #429's stale-source guard initially treated generated `self-host/public` output as a source change; the guard was corrected to exclude `self-host/public/`, and #430 passed.
- **Build race protection:** `cancel-in-progress: false` serializes self-host packaging. The guard now refuses to publish a stale bundle if real source/build inputs change during a run, while allowing generated `self-host/public/` output and documentation-only commits to be rebased.
- **Branch state:** only `main` plus the two historical November AI branches remain. No new branches or PRs were created; draft PR #1 and protected PR #2 were left untouched.
- **Task status:** tasks 1–5 have source implementations and CI/package verification. Task 6 is only partially complete: build/package checks pass, but desktop/mobile screenshots and interactive browser acceptance were not run because no browser/computer-use runtime or local checkout was available in this session. Do not mark visual/device acceptance complete.
- **Known implementation boundary:** Matcap rasterization processes the stored painted cookie with the documented colour averaging and 20% centre-line pass; it is not a camera-dependent UV bake of the live Matcap shader. Mask Mix is explicitly limited to adjacent colour-only layers; unsupported PBR combinations are shown unavailable. Mask Normal remains linked-layer-only and the 2D UV veil was not redesigned.
- **Next action:** perform browser-smoke and interactive acceptance at desktop and 390×844 mobile sizes. Check split divider drag/touch/keyboard, UV accordions/zoom, Touch Nav, Mask edit and X diagnostic, Normal/Mix behaviour, Rasterize undo/redo, and the Displacement/Normal submenu. Record screenshots/results in this file.
