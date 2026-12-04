from pathlib import Path, PurePosixPath
import hashlib
import os
import stat
import subprocess
import sys
import zipfile

ROOT = Path.cwd()
ARCHIVE = ROOT / ".Grok" / "grok-workspace.zip"
EXPECTED_BLOBS = {
    "src/tools/assetGallery.ts": "824d3ff33eaa38a1a3ea087e0dddb2d717e46b8f",
    "src/tools/triplanarTextureCatalog.ts": "b5ce743a39c079841534f4a8287c82f6817ee4c7",
    "src/ui/AssetGalleryModule.tsx": "69965b35a05d61501d0940d99756ee0418b2cd8f",
    "src/ui/GalleryAssetPicker.tsx": "3d86dc53f78346bccb65329b0525e41dd4be6122",
}
TEXTURE_PAIRS = {
    "Autumn_Leaf_Veins.jpg": "Autumn_leaf_vein_texture_65225ba8_2K.jpg",
    "Brown_Animal_Fur.jpg": "Brown_animal_fur_texture_b9d00831_2K.jpg",
    "Lush_Lawn_Grass.jpg": "Lush_green_lawn_grass_texture_ee1f2d6f_2K.jpg",
    "Rust_Patina_Metal.jpg": "Rusty_metal_texture_map_d5c8178c_2K.jpg",
    "Dark_Walnut_Grain.jpg": "Seamless_dark_walnut_wood_texture_0ed652c3_2K.jpg",
    "Weathered_Wood_Planks.jpg": "Weathered_wood_texture_map_9de0f19a_2K.jpg",
}
TEXTURE_DIRS = {
    PurePosixPath("public/textures/triplanar"),
    PurePosixPath("public/textures/integration"),
}

def extract():
    if not ARCHIVE.is_file():
        raise SystemExit("Expected the staged archive at .Grok/grok-workspace.zip")
    for relative, expected in EXPECTED_BLOBS.items():
        target = ROOT / relative
        if not target.is_file():
            raise SystemExit(f"Missing tracked source: {relative}")
        actual = subprocess.check_output(["git", "hash-object", relative], text=True).strip()
        if actual != expected:
            raise SystemExit(f"Refusing to overwrite changed source {relative}: {actual}")

    grok_count = 0
    copied_sources = set()
    copied_textures = set()
    copied_docs = set()
    selected_sources = set(EXPECTED_BLOBS)

    with zipfile.ZipFile(ARCHIVE) as bundle:
        for item in bundle.infolist():
            member = PurePosixPath(item.filename)
            if not member.parts:
                continue
            if member.is_absolute() or ".." in member.parts:
                raise SystemExit(f"Unsafe archive path: {item.filename}")
            mode = item.external_attr >> 16
            if stat.S_ISLNK(mode):
                raise SystemExit(f"Symlink entries are not accepted: {item.filename}")

            if member.parts[0] == "VUE-3D-Canvas":
                if len(member.parts) < 2 or item.is_dir():
                    continue
                relative = PurePosixPath(*member.parts[1:])
                is_source = str(relative) in selected_sources
                is_texture = (
                    len(relative.parts) == 4
                    and PurePosixPath(*relative.parts[:3]) in TEXTURE_DIRS
                    and relative.suffix.lower() in {".jpg", ".jpeg"}
                )
                is_doc = str(relative) in {"AGENTS.md", "CONVERSATION_LOG.md"}
                if not (is_source or is_texture or is_doc):
                    continue
                destination = ROOT / Path(*relative.parts)
                destination.parent.mkdir(parents=True, exist_ok=True)
                destination.write_bytes(bundle.read(item))
                if is_source:
                    copied_sources.add(str(relative))
                elif is_texture:
                    copied_textures.add(str(relative))
                else:
                    copied_docs.add(str(relative))
                continue

            destination = ROOT / ".Grok" / Path(*member.parts)
            resolved = destination.resolve()
            if ROOT.resolve() not in resolved.parents and resolved != (ROOT / ".Grok").resolve():
                raise SystemExit(f"Archive member escapes .Grok: {item.filename}")
            if item.is_dir():
                destination.mkdir(parents=True, exist_ok=True)
                continue
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_bytes(bundle.read(item))
            grok_count += 1

    if copied_sources != selected_sources:
        raise SystemExit(f"Incomplete source patch set: {sorted(copied_sources)}")
    if len(copied_textures) != 12:
        raise SystemExit(f"Expected 12 texture files, found {len(copied_textures)}")
    if copied_docs != {"AGENTS.md", "CONVERSATION_LOG.md"}:
        raise SystemExit(f"Incomplete VUE handover docs: {sorted(copied_docs)}")
    if grok_count < 160:
        raise SystemExit(f"Unexpectedly small Grok workspace extraction: {grok_count}")
    if not (ROOT / ".Grok" / "AGENTS.md").is_file():
        raise SystemExit("Grok workspace AGENTS.md is missing")
    if not (ROOT / ".Grok" / ".grok" / "skills").is_dir():
        raise SystemExit("Grok skills directory is missing")

    for stable, original in TEXTURE_PAIRS.items():
        stable_bytes = (ROOT / "public/textures/triplanar" / stable).read_bytes()
        original_bytes = (ROOT / "public/textures/integration" / original).read_bytes()
        if hashlib.sha256(stable_bytes).digest() != hashlib.sha256(original_bytes).digest():
            raise SystemExit(f"Texture copies do not match: {stable}")
    print(
        f"Preserved {grok_count} separate Grok files; integrated "
        f"{len(copied_sources)} source files, {len(copied_textures)} texture copies, "
        "and two VUE handover documents."
    )

def document():
    run_id = os.environ["GITHUB_RUN_ID"]
    run_number = os.environ["GITHUB_RUN_NUMBER"]
    run_url = f"{os.environ['GITHUB_SERVER_URL']}/{os.environ['GITHUB_REPOSITORY']}/actions/runs/{run_id}"
    bundles = sorted((ROOT / "self-host/public/assets").glob("*.js"))
    if not bundles:
        raise SystemExit("No generated JavaScript bundle found after host:sync")
    bundle_names = ", ".join(path.name for path in bundles)

    current_block = f"""## CONTINUE FROM HERE — 2026-12-04 — Archive reconciliation — LOG-2026-12-04-GPT6-ARCHIVE-RECONCILIATION

**This is the newest authoritative handover.** The 2026-12-02 Grok partial source pass was followed by a successful self-host workflow and sync commit; it is no longer accurate to describe that pass as source-only or to request the same host sync again.

**Verified live repository history:** GitHub Actions workflow run #405 passed on 2026-12-02, including TypeScript diagnostics, Vite build, self-host synchronization, package validation and artifact upload. The generated-output commit is eb3d2bae2e90eb0439f90c2f98ea4fc1ec42e31f; artifact VUE_3D_Canvas_SelfHost was uploaded. See https://github.com/dvs-studio/VUE-3D-Canvas/actions/runs/46835454988.

**Archive reconciliation completed in this pass:** the four coordinated Asset Gallery source files were integrated; all six supplied JPEGs were added under both their stable triplanar preset names and their original integration names. The existing IndexedDB gallery remains canonical; bundled assets are registered once and missing previews can fall back to their original blobs. The separate Grok App Builder workspace is preserved under .Grok/; its instructions and package are not part of the VUE app and must not be copied into the VUE project root.

**Fresh build verification:** reconciliation workflow run #{run_number} completed TypeScript diagnostics and npm run host:sync, then validated the self-host page, the vue3d-base-tile-scale-v4 marker, and all 12 texture files. Current generated bundle(s): {bundle_names}. Run: {run_url}. CI is build verification, not manual visual/device acceptance.

**Continue in this order:** (1) accordion UV N-panel in both UV layouts and remove duplicate zoom/Smart UV controls; (2) combo-view pointer/touch drag handle with nonzero minimum pane widths; (3) Rasterize special layers to colour paint with undo restoration; (4) combine Displacement/Normal commands without repeating greyscale conversion; (5) finish the adjacent-layer Mask Normal/Mix rules while preserving the 2D veil. Then run the focused manual acceptance pass. Do not redo the already-landed 2D subdivision decoupling, eraser restack/jump handling, Base Layer scale, Matcap coverage-only dabs, Pattern Craft alpha protection, triplanar mixer safeguards, undo metadata, or 3D selection feedback.

**Do not copy archived dist/ or self-host/public/ output over the live build.** Those archive bundles differ in size/hash from the validated main-branch bundle; this pass generated a fresh package from source.
"""

    agents_path = ROOT / "AGENTS.md"
    agents = agents_path.read_text(encoding="utf-8")
    if "LOG-2026-12-04-GPT6-ARCHIVE-RECONCILIATION" not in agents:
        lines = agents.splitlines()
        if lines and lines[0].startswith("# "):
            agents = lines[0] + "\n\n" + current_block + "\n\n" + "\n".join(lines[1:]) + "\n"
        else:
            agents = current_block + "\n\n" + agents
        agents_path.write_text(agents, encoding="utf-8")

    state_path = ROOT / "AGENT_STATE.md"
    state = state_path.read_text(encoding="utf-8")
    pointer = (
        "> Current handover pointer — 2026-12-04: read AGENTS.md first. "
        "Its 2026-12-04 archive-reconciliation block supersedes older dated PINs "
        "and self-host status in this historical architecture ledger. "
        "CI verification is recorded in CONVERSATION_LOG.md; manual visual/device "
        "acceptance remains separate.\n\n"
    )
    if "Current handover pointer — 2026-12-04" not in state:
        state_path.write_text(pointer + state, encoding="utf-8")

    log_path = ROOT / "CONVERSATION_LOG.md"
    log = log_path.read_text(encoding="utf-8")
    log_entry = f"""

## 2026-12-04 — GPT-6 — id LOG-2026-12-04-GPT6-ARCHIVE-RECONCILIATION

Reconciled the uploaded grok-workspace.zip against the live dvs-studio/VUE-3D-Canvas main branch rather than replacing the repository wholesale.

- Preserved the non-VUE Grok App Builder workspace in .Grok/, including its root AGENTS.md, .grok skill/reference library, application source, scripts, server, migrations, configuration and the original texture-pack attachment. The VUE project tree was excluded from this sidecar extraction.
- Compared the VUE project folder with main. Most tracked VUE source, implementation notes and reference documentation already matched. The useful source delta was a coordinated update to src/tools/assetGallery.ts, src/tools/triplanarTextureCatalog.ts, src/ui/AssetGalleryModule.tsx and src/ui/GalleryAssetPicker.tsx.
- Added the six supplied JPEGs under public/textures/triplanar/ using preset-stable names and public/textures/integration/ using the original filenames. Stable/original pairs were checked byte-for-byte. The existing IndexedDB gallery remains the single canonical store; the update imports bundled surfaces once and repairs missing previews from original blobs.
- Carried forward the archive's December 2 AGENTS.md and CONVERSATION_LOG.md additions, then superseded their stale not-host-synced wording with current evidence. Workflow #405 passed on December 2 and its self-host sync commit is eb3d2bae2e90eb0439f90c2f98ea4fc1ec42e31f.
- Deliberately did not copy archived dist/ or self-host/public/ build output: those generated bundles differ from the live main-branch output. A fresh source build and host sync were run in reconciliation workflow #{run_number}; TypeScript diagnostics, the file/http self-host package checks, the Base Layer marker and all twelve public texture files passed. Generated bundle(s): {bundle_names}. Run: {run_url}.
- No manual visual or device acceptance was performed. Next engineering tasks remain the UV N-panel accordion, split-view drag handle, Rasterize special-layer command, unified Displacement/Normal menu and adjacent-layer Mask Normal/Mix semantics.

This is a reconciliation/build record, not a claim that the remaining product backlog is complete.
"""
    if "LOG-2026-12-04-GPT6-ARCHIVE-RECONCILIATION" not in log:
        log_path.write_text(log.rstrip() + "\n" + log_entry + "\n", encoding="utf-8")

    note = f"""# Archive reconciliation — 2026-12-04

## Scope and decision

Compared the uploaded grok-workspace.zip with the live main branch of dvs-studio/VUE-3D-Canvas. The archive contains two independent workspaces. The VUE-3D-Canvas subtree maps to the repository root; the other root-level files form a separate Grok App Builder project.

The Grok workspace was extracted intact under .Grok/ rather than mixed into the VUE project root. Its original instructions, .grok skills/references, application src/, public/, server, scripts, migrations, package files and attachment are retained. The temporary archive itself was consumed after extraction and verification.

## VUE comparison

Most tracked source files and existing project notes matched the live repository. Four source files contained a coordinated, useful gallery change and were imported as one set:

- src/tools/assetGallery.ts
- src/tools/triplanarTextureCatalog.ts
- src/ui/AssetGalleryModule.tsx
- src/ui/GalleryAssetPicker.tsx

The change preserves the current IndexedDB gallery as the one canonical store, imports six bundled surface textures once, keeps originals separate from thumbnails, and falls back to original blobs when a preview thumbnail is unavailable.

The six supplied JPEGs were committed in two public directories: stable names used by triplanar presets under public/textures/triplanar/, and original filenames under public/textures/integration/. Each stable/original pair was hash-checked. No placeholder images were generated.

## Generated output policy

Archived dist/ and self-host/public/ outputs were intentionally not copied. They were materially different in size/hash from the current main-branch self-host output. The repository already had a successful December 2 workflow #405 and sync commit eb3d2bae2e90eb0439f90c2f98ea4fc1ec42e31f; therefore the correct path was to build afresh from reconciled source.

## Verification

- Reconciliation workflow: #{run_number} — {run_url}
- TypeScript diagnostics (npm run lint): passed
- Fresh self-host build (npm run host:sync): passed
- Self-host index validation and Base Layer marker vue3d-base-tile-scale-v4: passed
- All six stable texture paths and six original integration texture paths in the self-host output: passed
- Generated JavaScript bundle(s): {bundle_names}
- Manual visual/device testing: not performed; owner acceptance remains required

## Remaining engineering order

1. Accordion UV N-panel in both UV layouts; remove duplicate zoom and Smart UV controls.
2. Split-view pointer/touch drag handle with minimum nonzero pane widths.
3. Rasterize special layers to colour paint while preserving undo restoration.
4. Unified Displacement/Normal menu; retain the completed greyscale displacement conversion.
5. Adjacent-layer Mask Normal/Mix semantics; preserve the existing 2D UV veil.

Do not redo already landed painter improvements listed in the latest AGENTS.md block. Keep source/build verification separate from manual product acceptance.
"""
    (ROOT / "notes/ARCHIVE_RECONCILIATION_2026-12-04.md").write_text(note, encoding="utf-8")

    grok_readme = """# Preserved Grok App Builder workspace

This directory contains the non-VUE portion of the uploaded grok-workspace.zip. It is a separate Grok App Builder workspace, not a submodule or runtime dependency of VUE 3D Canvas.

- AGENTS.md is the workspace-specific operating contract.
- .grok/skills/ and .grok/references/ contain its skill guides and implementation references.
- src/, public/, server/, scripts/, migrations/, package.json, lockfiles and configuration belong to that separate app-builder project.
- attachments/Texture integration.zip preserves the supplied attachment as part of the original workspace record.

Keep these files isolated under .Grok/. Do not merge this workspace's package/configuration or source tree into the VUE project root. The matching VUE project folder from the archive was reconciled selectively into the repository root instead.
"""
    (ROOT / ".Grok" / "README.md").write_text(grok_readme, encoding="utf-8")
    print(f"Documentation updated with successful workflow #{run_number}; bundle(s): {bundle_names}")

if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in {"extract", "document"}:
        raise SystemExit("Usage: reconcile_grok_workspace.py extract|document")
    extract() if sys.argv[1] == "extract" else document()
