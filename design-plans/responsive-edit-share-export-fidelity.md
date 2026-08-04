# Make preview, edits, sharing, and exports agree

Written against: 306a4f344b398b183fbf8acfe3a59a95f2f9d31c

## Evidence chain

- Surface: `focused artifact preview, visual edit sidebar, export drawer, share dialog`
- Problem: Selecting a mobile viewport can reveal horizontal clipping inside generated HTML, visual style application has insufficient success feedback and can operate on stale selection data, and sharing has no clean presentation mode. Users cannot easily verify that downloaded output matches what they approved.
- Design evidence: User screenshot 4 and direct report; `services/gemini/prompts.ts`, `components/ViewportSelector.tsx`, `visualEditor.ts`, `App.tsx`, `services/artifacts/export.ts`, `utils/share.ts`
- Owner: artifact prompt contract, iframe measurement bridge, visual edit mutation path, export manifest, share payload/viewer
- Scope and affected surfaces: generated HTML contract, viewport status, edits, HTML/ZIP/PNG verification, share preview and shared viewer, tests
- Uncertainty: Arbitrary third-party scripts and external assets cannot be guaranteed to render identically offline; keep explicit warnings.

## Design decision

Treat responsive behavior as a measured artifact property. The iframe reports its document width and overflow for the selected viewport; GEMUI shows pass/fail status and offers a targeted repair. Visual edits reselect the updated element and confirm the exact property applied. Trusted exports use the same normalized HTML and record dimensions and integrity metadata. Share links can open either an editable copy or a clean artifact-only presentation, with prompt inclusion controlled separately.

## Reuse

- `buildPreviewDocument`, existing validated `postMessage` bridge, `normalizeArtifactHtml`, `captureArtifactPng`, `buildZipManifest`, v2 compressed fragment sharing, `Dialog`
- Exemplar: `services/figma/export.ts` for bounded request/response matching

## Changes

1. `services/gemini/prompts.ts` and validation
   - Change: Strengthen the complete-document contract with intrinsic sizing, reflow, responsive navigation, media, tables, and no em dashes; add static overflow-risk findings.
   - Preserve: Brief-specific visual direction, accessibility, offline-first output, and reference roles.
   - Verify: Prompt tests prove the four target widths and responsive rules remain explicit.
2. Preview measurement bridge and `ViewportSelector`
   - Change: Report rendered scroll width/height for the current artifact and selected viewport, show Fits or Overflow status, and provide a focused repair request when overflow exists.
   - Preserve: Exact CSS viewport dimensions and sandbox isolation.
   - Verify: A fixed-width fixture reports overflow at mobile; a fluid fixture reports Fits.
3. Visual edit path
   - Change: Normalize edited HTML, reselect or clear the current element deterministically, surface changed property names, and prevent applying unchanged or invalid values.
   - Preserve: Undo/redo and strict operation allowlists.
   - Verify: Text and style application visibly changes the iframe, survives refresh, and can be undone/redone.
4. Export and share
   - Change: Add content hashes and byte counts to ZIP manifest; compare normalized HTML for single-file output; keep PNG dimensions exact; add share options for clean preview vs editable copy and prompt inclusion.
   - Preserve: v1/v2 share compatibility and fragment-based local import.
   - Verify: Downloaded HTML equals normalized approved HTML, ZIP hashes match contents, PNG dimensions equal the selected viewport, and clean share renders without editor chrome.

## Scope

- Inherit: All generated and edited artifacts.
- Verify: Existing saved sessions and legacy links.
- Exclude: Pixel-identical capture of blocked remote fonts, authenticated assets, or arbitrary network scripts.

## Validation

- Product: Generate, switch all viewports, repair an overflowing mobile artifact, apply a style edit, export HTML/ZIP/PNG, and open both share modes.
- Interface: 390x844 through 1440x900; clean shared viewer; long prompt omitted/included.
- System: Preview, editor, sharing, and export all consume the same normalized artifact owner.
- Repository: `npm run check && npm run test:browser` -> all checks pass.

## Stop conditions

- Stop if a proposed fix would hide overflow without making content reachable or would weaken iframe sandboxing.

## Design documentation

- After acceptance and validation: Record measured responsive status, clean-share behavior, and export fidelity boundaries in `README.md`.
