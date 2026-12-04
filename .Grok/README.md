# Preserved Grok App Builder workspace

This directory contains the non-VUE portion of the uploaded grok-workspace.zip. It is a separate Grok App Builder workspace, not a submodule or runtime dependency of VUE 3D Canvas.

- AGENTS.md is the workspace-specific operating contract.
- .grok/skills/ and .grok/references/ contain its skill guides and implementation references.
- src/, public/, server/, scripts/, migrations/, package.json, lockfiles and configuration belong to that separate app-builder project.
- attachments/Texture integration.zip preserves the supplied attachment as part of the original workspace record.

Keep these files isolated under .Grok/. Do not merge this workspace's package/configuration or source tree into the VUE project root. The matching VUE project folder from the archive was reconciled selectively into the repository root instead.
