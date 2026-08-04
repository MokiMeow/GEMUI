# GEMUI Public-Ready Repair Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make GEMUI a reliable, privacy-first, accessible Gemini UI playground with stable models, structured prompts, complete local persistence, honest exports, responsive previews, and verified public deployment.

**Architecture:** Keep the current React/Vite product and extract only the unstable boundaries from `App.tsx`: Gemini configuration/prompts, artifact validation/export, reference processing, and persistence. Preserve the dark host interface while introducing explicit viewport, attachment, export, dialog, and inspection components. Every behavior change starts with a failing Vitest, component, or Playwright test.

**Tech Stack:** React 19.2.8, Vite 8.2.0, TypeScript 6.0.3, `@google/genai` 2.15.0, Vitest 4.1.10, IndexedDB through `idb` 8.0.3, `html-to-image` 1.11.13, Testing Library, Playwright 1.62.1, GitHub Actions, Vercel.

## Global Constraints

- Work inline on `codex/gemui-public-ready`; do not use subagents.
- Preserve the existing dark visual identity and current core workflows.
- Remove Vercel Analytics completely; add no replacement tracker.
- Keep API keys browser-local and out of generated artifacts, logs, URLs, and build output.
- Use stable `gemini-3.6-flash`, `gemini-3.1-flash-image`, and `gemini-3-pro-image` identifiers from one registry.
- HTML and ZIP are trusted responsive exports; PNG is viewport-bound and warns when external/script state prevents exact parity.
- React, Vue, Tailwind, shadcn/ui, MUI, and Chakra exports remain visibly Experimental.
- Do not truncate artifact HTML, rewrite Git history, add a backend, or force TypeScript 7/Node 26.
- Follow red-green-refactor for every production behavior change.

---

### Task 1: Test harness and privacy baseline

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `vite.config.ts`
- Create: `test/setup.ts`
- Create: `test/privacy.test.ts`
- Modify: `index.tsx`
- Modify: `components/modals/PrivacyModal.tsx`

**Interfaces:**
- Produces: jsdom component-test environment and `npm run test:browser` command.
- Produces: truthful tracking-free runtime with no `@vercel/analytics` dependency.

- [ ] **Step 1: Install the exact test/runtime dependencies**

Run:

```powershell
npm install idb@8.0.3 html-to-image@1.11.13
npm install --save-dev @testing-library/react@16.3.2 @testing-library/user-event@14.6.3 @testing-library/jest-dom@7.0.0 jsdom@30.0.1 fake-indexeddb@6.2.5 @playwright/test@1.62.1 @axe-core/playwright@4.12.1
```

Expected: `package.json` and lockfile contain the exact versions.

- [ ] **Step 2: Configure Vitest and browser scripts**

Add to `vite.config.ts`:

```ts
test: {
  environment: 'jsdom',
  setupFiles: ['./test/setup.ts'],
},
```

Add scripts:

```json
"test:browser": "playwright test",
"figma:build": "tsc --project figma-plugin/tsconfig.json",
"figma:check": "npm run figma:build && git diff --exit-code -- figma-plugin/build/code.js"
```

Create `test/setup.ts`:

```ts
import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
```

- [ ] **Step 3: Write the failing privacy test**

Create `test/privacy.test.ts`:

```ts
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('privacy baseline', () => {
  it('ships no Vercel Analytics runtime or dependency', () => {
    const entry = readFileSync('index.tsx', 'utf8');
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(entry).not.toContain('@vercel/analytics');
    expect(entry).not.toContain('<Analytics');
    expect(pkg.dependencies).not.toHaveProperty('@vercel/analytics');
  });
});
```

- [ ] **Step 4: Run the test and verify RED**

Run: `npm test -- test/privacy.test.ts`

Expected: FAIL because analytics is imported and declared.

- [ ] **Step 5: Remove analytics and correct privacy copy**

Remove the import/component from `index.tsx`, uninstall `@vercel/analytics`, and change the modal claim to:

```tsx
<strong>No GEMUI tracking</strong>
<span>GEMUI does not use analytics or tracking cookies. Requests you generate are sent directly to Google Gemini.</span>
```

- [ ] **Step 6: Verify GREEN and commit**

Run: `npm test -- test/privacy.test.ts && npm run typecheck`

Commit: `fix: make GEMUI tracking-free`

### Task 2: Stable model registry and structured prompt pipeline

**Files:**
- Create: `services/gemini/models.ts`
- Create: `services/gemini/models.test.ts`
- Create: `services/gemini/schemas.ts`
- Create: `services/gemini/schemas.test.ts`
- Create: `services/gemini/prompts.ts`
- Create: `services/gemini/prompts.test.ts`
- Modify: `types.ts`
- Modify: `components/ImageGeneratorPanel.tsx`

**Interfaces:**
- Produces: `TEXT_MODEL_ID`, `IMAGE_MODELS`, `getImageModel(id)`.
- Produces: `DesignBrief`, `DesignDirection`, `ReferenceManifestItem`, and strict parsers.
- Produces: `buildDirectionRequest`, `buildArtifactRequest`, `buildVariationRequest`, `buildVisualEditRequest`.

- [ ] **Step 1: Write failing model-registry tests**

```ts
import { describe, expect, it } from 'vitest';
import { IMAGE_MODELS, TEXT_MODEL_ID, getImageModel } from './models';

describe('Gemini model registry', () => {
  it('uses only approved stable production identifiers', () => {
    expect(TEXT_MODEL_ID).toBe('gemini-3.6-flash');
    expect(IMAGE_MODELS.map((model) => model.id)).toEqual([
      'gemini-3.1-flash-image',
      'gemini-3-pro-image',
    ]);
    expect(IMAGE_MODELS.every((model) => model.stability === 'stable')).toBe(true);
  });

  it('maps image capabilities without string comparisons in components', () => {
    expect(getImageModel('gemini-3-pro-image').sizes).toContain('4K');
    expect(getImageModel('gemini-3.1-flash-image').maxReferences).toBe(14);
  });
});
```

- [ ] **Step 2: Verify RED, implement the registry, verify GREEN**

Run: `npm test -- services/gemini/models.test.ts`

Create typed immutable registry entries with labels, sizes, reference limits, and intended use. Re-run the test.

- [ ] **Step 3: Write failing schema/parser tests**

Test that three complete directions parse, fewer than three fail, overlong fields fail, and visual operations reject unknown types/style keys.

```ts
expect(parseDesignDirections(validDirections)).toHaveLength(3);
expect(() => parseDesignDirections(validDirections.slice(0, 2))).toThrow('three design directions');
expect(() => parseVisualEdit({ ops: [{ type: 'runScript', id: 'x' }] })).toThrow('visual edit');
```

- [ ] **Step 4: Verify RED and implement typed schema validation**

Export plain JSON schemas for the SDK plus runtime parsers that bound array counts and string lengths. Do not use regex extraction.

- [ ] **Step 5: Write failing prompt-contract tests**

Assert that prompts contain subject, audience, primary job, content, viewport, accessibility, reference roles, output contract, and original HTML for variations. Assert that they do not require risograph, glass, neon, generic font pairing, or animation.

- [ ] **Step 6: Implement prompt builders and integrate image model options**

Keep stable system rules separate from user context. Replace `ImageGenModel` string literals with the registry type and generate options from `IMAGE_MODELS`.

- [ ] **Step 7: Run focused tests and commit**

Run: `npm test -- services/gemini && npm run typecheck`

Commit: `feat: add stable Gemini prompt pipeline`

### Task 3: Gemini adapter, cancellation, structured calls, and bounded generation

**Files:**
- Create: `services/gemini/client.ts`
- Create: `services/gemini/client.test.ts`
- Create: `utils/asyncPool.ts`
- Create: `utils/asyncPool.test.ts`
- Modify: `App.tsx`
- Modify: `hooks/useVariations.ts`
- Delete after integration: `hooks/useDesignGeneration.ts`

**Interfaces:**
- Produces: `GeminiClient` with `planDirections`, `streamArtifact`, `editArtifact`, and `generateImage`.
- Produces: `mapWithConcurrency<T, R>(items, limit, worker)`.

- [ ] **Step 1: Write failing adapter cancellation tests**

Inject an SDK factory and assert the same signal reaches `config.abortSignal`:

```ts
const controller = new AbortController();
await client.planDirections(brief, [], controller.signal);
expect(generateContent).toHaveBeenCalledWith(expect.objectContaining({
  model: 'gemini-3.6-flash',
  config: expect.objectContaining({ abortSignal: controller.signal }),
}));
```

- [ ] **Step 2: Verify RED and implement the adapter**

Use Structured Outputs for direction/visual-edit calls, the existing SDK stream for HTML, central model IDs, and sanitized error objects containing code/model/public message only.

- [ ] **Step 3: Write failing bounded-concurrency tests**

Track active workers and assert the maximum is two while result order remains stable.

- [ ] **Step 4: Implement `mapWithConcurrency` and verify GREEN**

Reject limits below one, preserve item order, and allow individual workers to return a result object rather than failing sibling work.

- [ ] **Step 5: Integrate the adapter into all live App/variation paths**

Replace every `gemini-3-flash-preview`, `gemini-3-pro-image-preview`, raw JSON regex parse, and deprecated temperature. Pass the active signal to planning, artifact streams, variations, edits, and image calls. Generate only two artifacts concurrently.

- [ ] **Step 6: Remove dead duplicated generation code**

Prove `useDesignGeneration.ts` has no imports with `rg`, remove it, and retain live behavior in the adapter-backed App path.

- [ ] **Step 7: Verify and commit**

Run: `rg -n "gemini-3-flash-preview|gemini-3-pro-image-preview|temperature:" . --glob '!node_modules/**' --glob '!docs/**'` (expected no matches), then `npm run check`.

Commit: `fix: modernize Gemini generation runtime`

### Task 4: Artifact validation, preview policy, and Inspect warnings

**Files:**
- Create: `services/artifacts/validation.ts`
- Create: `services/artifacts/validation.test.ts`
- Create: `services/artifacts/previewPolicy.ts`
- Create: `services/artifacts/previewPolicy.test.ts`
- Modify: `artifactTools.ts`
- Modify: `App.tsx`
- Modify: `components/ArtifactCard.tsx`
- Modify: `utils/iframeSecurity.ts`
- Modify: `utils/iframeSecurity.test.ts`

**Interfaces:**
- Produces: `validateArtifactHtml(html): ArtifactValidationReport`.
- Produces: `buildPreviewDocument(html): string` with preview-only CSP.
- Produces: bounded `sanitizeExportTreePayload`.

- [ ] **Step 1: Write failing validation tests**

Cover missing document/lang/viewport/title, unlabeled controls, images without alt, external resources, forms, scripts, unresolved placeholders, empty output, and valid complete HTML.

- [ ] **Step 2: Implement validation and safe normalization**

Use `DOMParser`; do not execute artifact code. Return findings with `severity`, `code`, and `message`. Apply only deterministic metadata repairs.

- [ ] **Step 3: Write failing preview-policy tests**

Assert CSP blocks `connect-src`, `form-action`, navigation, and external scripts while preserving inline scripts and declared HTTPS image/font/style resources. Assert the download source is unchanged.

- [ ] **Step 4: Implement preview policy and host-side errors**

Pass policy-wrapped HTML only to preview iframes. Remove `allow-forms`. Render generation errors in host UI rather than interpolating exception text into HTML.

- [ ] **Step 5: Bound Figma payload fields with a failing security test**

Reject invalid nodes; limit IDs/tags/text/style values/children/box fields and total node count. Re-run `iframeSecurity.test.ts`.

- [ ] **Step 6: Display all existing and new Inspect data**

Show tokens, accessibility counts, external hosts, script/form presence, validation findings, and export warnings.

- [ ] **Step 7: Verify and commit**

Run: `npm test -- services/artifacts utils/iframeSecurity.test.ts && npm run typecheck`

Commit: `feat: validate and inspect generated artifacts`

### Task 5: Reference-image processing and attachment tray

**Files:**
- Create: `services/references/images.ts`
- Create: `services/references/images.test.ts`
- Create: `components/AttachmentTray.tsx`
- Create: `components/AttachmentTray.test.tsx`
- Modify: `types.ts`
- Modify: `App.tsx`
- Modify: `styles/bottom-bar.css`
- Modify: `styles/responsive.css`

**Interfaces:**
- Produces: `ReferenceImage` with `role: 'include' | 'style' | 'both'`.
- Produces: `normalizeReferenceImage(file, options)` and `selectReferencesForModel`.
- Produces: wrapping accessible `AttachmentTray`.

- [ ] **Step 1: Write failing reference tests**

Assert PNG/WebP preserve MIME type, JPEG remains JPEG, overflow is rejected instead of silently sliced, every accepted item reaches the manifest, and created object URLs are revoked.

- [ ] **Step 2: Implement format-aware normalization**

Resize only over the maximum dimension, preserve alpha formats, return explicit errors, and revoke the temporary URL in `finally`.

- [ ] **Step 3: Write failing AttachmentTray tests**

Render five references and assert each has filename, preview button, role selector, and named remove button. Keyboard-activate preview/remove and change a role.

- [ ] **Step 4: Implement the tray and integrate reference manifests**

Move thumbnails above the composer. Delete the English intent regex. Send exactly the accepted reference list and placeholder roles to prompts and SDK input.

- [ ] **Step 5: Bound generated images**

Keep newest images within both 20 items and 40 MB encoded data, announcing evictions. Apply the same append policy for uploads and generated references.

- [ ] **Step 6: Verify and commit**

Run: `npm test -- services/references components/AttachmentTray.test.tsx && npm run typecheck`

Commit: `feat: make reference images explicit and reliable`

### Task 6: Viewport model and trusted HTML/ZIP/PNG exports

**Files:**
- Create: `services/artifacts/viewports.ts`
- Create: `services/artifacts/viewports.test.ts`
- Create: `services/artifacts/export.ts`
- Create: `services/artifacts/export.test.ts`
- Create: `components/ViewportSelector.tsx`
- Create: `components/ViewportSelector.test.tsx`
- Create: `components/ExportSheet.tsx`
- Create: `components/ExportSheet.test.tsx`
- Modify: `components/ArtifactCard.tsx`
- Create: `components/ArtifactCard.test.tsx`
- Modify: `utils/download.ts`
- Modify: `App.tsx`
- Modify: `types.ts`

**Interfaces:**
- Produces: `PreviewViewportId` and immutable `VIEWPORTS`.
- Produces: `buildHtmlExport`, `buildZipManifest`, `buildCaptureHtml`, `captureArtifactPng`.
- Produces: Trusted/Experimental export sheet.

- [ ] **Step 1: Write failing viewport tests**

Assert mobile 390x844, tablet 768x1024, laptop 1280x800, desktop 1440x900 and unknown-ID fallback to laptop.

- [ ] **Step 2: Implement viewport registry and selector**

Persist viewport per artifact, share it between grid/focus/export, and expose active dimensions through accessible radio buttons.

- [ ] **Step 3: Write failing trusted-export tests**

Assert fragments become complete UTF-8 documents, complete documents preserve content, ZIP manifest records viewport/warnings, capture source strips executable scripts, and external assets produce fidelity warnings.

- [ ] **Step 4: Implement export contracts**

Use a hidden `sandbox="allow-same-origin"` capture iframe with scripts removed and `html-to-image` on its body. Set exact viewport dimensions. Reject blank output and surface external/script-state warnings.

- [ ] **Step 5: Write failing preview parity component test**

Select mobile and assert `ArtifactCard` iframe uses 390x844 and PNG handler receives `mobile`.

- [ ] **Step 6: Integrate ExportSheet and remove ambiguous copy**

Put HTML, ZIP, PNG, CodeSandbox, StackBlitz, and tokens in Trusted where their contract is deterministic; place framework transforms under Experimental with warnings.

- [ ] **Step 7: Verify and commit**

Run: `npm test -- services/artifacts components/ViewportSelector.test.tsx components/ArtifactCard.test.tsx && npm run typecheck`

Commit: `feat: align previews with trusted exports`

### Task 7: Experimental conversion contracts

**Files:**
- Modify: `utils/convert.ts`
- Create: `utils/convert.test.ts`
- Modify: `components/ActionMenu.tsx`
- Modify: `components/ExportSheet.tsx`

**Interfaces:**
- Produces: `ConversionResult = { code: string; warnings: string[] }` for every converter.

- [ ] **Step 1: Write failing regression fixtures**

Cover `data-class`, label `for`, style blocks, mixed text nodes, multiple shadcn imports, class-based MUI/Chakra input, and StackBlitz file linking.

```ts
expect(convertToReact('<div data-class="x" class="y" />').code).toContain('data-class="x"');
expect(convertToTailwind('<style>.hero{color:red}</style><div class="hero">x</div>').code).toContain('.hero{color:red}');
expect(convertToShadcn('<button/><input/>').code).toContain('@/components/ui/button');
expect(convertToShadcn('<button/><input/>').code).toContain('@/components/ui/input');
```

- [ ] **Step 2: Verify RED and introduce `ConversionResult`**

Update callers to copy/download `.code` and show `.warnings`. Keep unsupported source constructs rather than deleting them.

- [ ] **Step 3: Repair parsed-DOM conversions**

Use DOM traversal for attributes/elements. Preserve style blocks unless fully converted. Preserve mixed text and semantic attributes. Emit a warning for scripts, external resources, unsupported CSS selectors, and approximated components.

- [ ] **Step 4: Repair StackBlitz and shadcn output**

Choose a single self-contained `index.html` for StackBlitz. Import each shadcn component from its own module and actually replace supported elements or warn that no replacement occurred.

- [ ] **Step 5: Verify and commit**

Run: `npm test -- utils/convert.test.ts && npm run typecheck`

Commit: `fix: make experimental exports honest`

### Task 8: IndexedDB persistence and exact versioned sharing

**Files:**
- Create: `services/persistence/artifactStore.ts`
- Create: `services/persistence/artifactStore.test.ts`
- Replace: `hooks/useSessionStorage.ts`
- Create: `hooks/useSessionStorage.test.tsx`
- Modify: `utils/share.ts`
- Modify: `utils/share.test.ts`
- Modify: `constants/index.ts`
- Modify: `App.tsx`

**Interfaces:**
- Produces: `artifactStore.load/save/delete/clear/migrateLegacy`.
- Produces: session hook with `isHydrated`.
- Produces: version-2 fragment sharing while decoding version-1 query links.

- [ ] **Step 1: Write failing persistence tests**

Use fake IndexedDB. Save an artifact over 150,000 characters and assert exact round-trip. Assert migration verifies before deleting legacy data, failed migration retains it, API keys are excluded, and quota errors preserve in-memory input.

- [ ] **Step 2: Implement the IndexedDB store**

Use database `gemui`, version 1, object store `sessions`, and metadata record `state`. Store session objects without truncation. Keep at most 20 sessions by removing complete oldest sessions, never cutting artifacts.

- [ ] **Step 3: Write failing hook hydration tests**

Assert the hook reports `isHydrated=false`, loads sessions, then becomes true; state changes debounce-save; shared imports can wait for hydration.

- [ ] **Step 4: Replace the storage hook and migrate legacy data**

Remove `MAX_SAVED_CHARS_PER_ARTIFACT`. Perform one verified migration and retain a clear quota/download error path.

- [ ] **Step 5: Write failing version-2 share tests**

Assert exact whitespace/comment preservation, `#share=v2.` output, preflight size rejection, malformed rejection, and successful legacy v1 query decoding.

- [ ] **Step 6: Implement sharing and hydration ordering**

Use fragment data for new links, keep the legacy decoder, import only after hydration, and clear the fragment/query only after acceptance.

- [ ] **Step 7: Verify and commit**

Run: `npm test -- services/persistence hooks/useSessionStorage.test.tsx utils/share.test.ts && npm run typecheck`

Commit: `feat: preserve complete local artifacts`

### Task 9: Accessible dialogs, destructive actions, composer, and menus

**Files:**
- Create: `components/modals/Dialog.tsx`
- Create: `components/modals/Dialog.test.tsx`
- Create: `components/modals/ConfirmDialog.tsx`
- Create: `components/modals/ConfirmDialog.test.tsx`
- Modify: `components/modals/*.tsx`
- Modify: `components/SideDrawer.tsx`
- Modify: `components/Toast.tsx`
- Modify: `components/ArtifactCard.tsx`
- Modify: `components/ActionMenu.tsx`
- Modify: `App.tsx`
- Modify: `styles/base.css`
- Modify: `styles/modals.css`
- Modify: `styles/menus.css`
- Modify: `styles/responsive.css`

**Interfaces:**
- Produces: reusable labelled dialog with trap, Escape, and focus restore.
- Produces: confirmation for Clear all, Wipe all, and session deletion.

- [ ] **Step 1: Write failing dialog tests**

Assert `role=dialog`, `aria-modal=true`, labelled title, initial focus, Tab wrapping, Escape close, overlay close where allowed, and focus restoration.

- [ ] **Step 2: Implement Dialog and migrate all modals/drawer**

Use stable IDs and refs. Privacy modal cannot close without acceptance; ordinary dialogs close with Escape. Give every close control an accessible name.

- [ ] **Step 3: Write failing destructive-action tests**

Assert no destructive callback runs before confirmation, Cancel restores focus, and Confirm invokes exactly once.

- [ ] **Step 4: Integrate confirmations and scoped wipe**

Change `wipeAllData` from `sessionStorage.clear()` to only GEMUI keys plus `artifactStore.clear()`. Require confirmation for single-session deletion, Clear all, and Wipe all.

- [ ] **Step 5: Repair host semantics and focus**

Add `main`, input labels, named icon buttons, keyboard artifact/variation cards, `role=status`/`aria-live` toast, alert errors, menu semantics, and labelled reference previews.

- [ ] **Step 6: Repair focus/motion CSS and cramped layout**

Remove global `outline:none`, add a consistent `:focus-visible` ring, replace all 49 `transition: all` declarations with property lists, retain reduced motion, wrap attachments/secondary controls, and convert the mobile export menu to a sheet.

- [ ] **Step 7: Run static rule checks and commit**

Run:

```powershell
rg -n "transition:\s*all|outline:\s*none" styles
rg -n "<div[^>]+onClick" components App.tsx
npm test -- components
npm run check
```

Expected: no unjustified transition/outline/clickable-div findings.

Commit: `fix: make GEMUI accessible and responsive`

### Task 10: Reachable Figma export and deterministic plugin build

**Files:**
- Create: `services/figma/export.ts`
- Create: `services/figma/export.test.ts`
- Modify: `App.tsx`
- Modify: `components/ActionMenu.tsx`
- Modify: `package.json`
- Modify: `.github/workflows/ci.yml`
- Modify: `figma-plugin/README.md`
- Modify: `README.md`

**Interfaces:**
- Produces: `createFigmaExportController({ post, timeoutMs })`.
- Produces: reachable Figma JSON action and freshness-checked plugin build.

- [ ] **Step 1: Write failing Figma controller tests**

Assert start sends `flashui:export-tree`, matching result resolves once, wrong artifact is ignored, oversized invalid payload rejects, and 8-second timeout rejects.

- [ ] **Step 2: Implement controller and wire the UI action**

Enable only for a focused complete artifact. Instrument the iframe, wait for `flashui:ready`, request tree, validate result, download JSON, and always clear pending state/timer.

- [ ] **Step 3: Make the plugin build deterministic**

Use `npm run figma:build`; update CI to run `npm run figma:check`. Correct README language so typecheck is not described as compilation and state the importer’s layout limitations.

- [ ] **Step 4: Verify and commit**

Run: `npm test -- services/figma && npm run figma:check && npm run check`

Commit: `feat: restore verified Figma export`

### Task 11: Browser verification, documentation, and architecture cleanup

**Files:**
- Create: `playwright.config.ts`
- Create: `e2e/gemui.spec.ts`
- Create: `e2e/fixtures/artifact.html`
- Modify: `.github/workflows/ci.yml`
- Modify: `README.md`
- Modify: `metadata.json`
- Create: `CHANGELOG.md`
- Modify: `hooks/index.ts`
- Delete: `hooks/useVisualEditor.ts`
- Modify: `App.tsx`

**Interfaces:**
- Produces: Chromium regression suite and documented public-ready contract.

- [ ] **Step 1: Write browser tests before final UI integration passes**

Stub Gemini HTTP/adapter responses and test: no analytics request; API key absent from assets/URL; three generated directions; viewport switching; HTML download; PNG dimensions; shared import after hydration; keyboard-only dialog/card navigation; axe scan with no serious/critical violations.

- [ ] **Step 2: Run Playwright and verify RED**

Run: `npx playwright install chromium` then `npm run test:browser`.

Expected: failures identify remaining integration gaps.

- [ ] **Step 3: Fix only the observed integration gaps**

Keep each fix tied to a failing browser assertion. Do not introduce unrelated UI features.

- [ ] **Step 4: Remove remaining dead duplicate code**

Use `rg` to prove `useVisualEditor.ts` and dead exports have no live consumers, delete them, and remove barrel exports. Extract App sections only when the new services/components already own that responsibility.

- [ ] **Step 5: Update public documentation**

Document stable models, privacy/data flow, reference roles, viewport/export semantics, Experimental conversions, IndexedDB migration, Figma build, test commands, architecture, and contribution/PR flow. Update metadata and add a dated changelog entry.

- [ ] **Step 6: Add browser tests to CI and commit**

Install Chromium with `npx playwright install --with-deps chromium` before `npm run test:browser` and upload Playwright report only on failure.

Run: `npm run check && npm run test:browser && npm audit --audit-level=moderate`

Commit: `test: verify GEMUI public workflows`

### Task 12: Final security review, PR, merge, protection, and deployment

**Files:**
- No planned source changes. A failed gate must first gain a focused regression test in the owning task's test file, followed by the smallest source repair.

**Interfaces:**
- Produces: reviewed PR merged to `main`, required CI protection, and verified production deployment.

- [ ] **Step 1: Run the complete local gate from a clean install**

Run:

```powershell
npm ci
npm run check
npm run figma:check
npm run test:browser
npm audit --audit-level=moderate
git diff --check
git status --short
```

Expected: all commands pass and only intentional committed changes exist.

- [ ] **Step 2: Scan tracked files and reachable history without printing secret values**

Check GitHub PAT, OpenAI, Gemini, and private-key signatures; report only commit/path metadata. Confirm no `.env`, `.claude`, credential, or private-key files are tracked.

- [ ] **Step 3: Review the complete branch diff**

Run `git diff --stat main...HEAD`, `git diff --check main...HEAD`, inspect every changed file, and confirm each design acceptance criterion maps to a test or explicit documented limitation.

- [ ] **Step 4: Push and open the PR**

Push `codex/gemui-public-ready` and create a PR titled `Make GEMUI public-ready` with sections for runtime, prompts, exports, persistence, accessibility, privacy, testing, and migration notes.

- [ ] **Step 5: Wait for and repair CI through tests**

Watch checks with `gh pr checks --watch`. For any failure, reproduce locally, add or use the failing regression test, commit the repair, push, and wait again.

- [ ] **Step 6: Merge and verify `main`**

Squash-merge after all required checks pass, pull `main`, verify the merge commit, and run the fast local gate once on `main`.

- [ ] **Step 7: Enable branch protection**

Require the exact successful CI check name and pull requests, set required approvals to zero for solo maintenance, dismiss stale approvals, and block force pushes and branch deletion.

- [ ] **Step 8: Verify production**

Confirm the canonical Vercel URL returns 200, deployed assets contain stable model IDs and no analytics runtime, browser smoke tests pass against production without using a real API key, and GitHub homepage/README use one canonical URL.
