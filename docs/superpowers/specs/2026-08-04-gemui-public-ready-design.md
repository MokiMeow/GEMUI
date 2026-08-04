# GEMUI Public-Ready Repair Design

**Date:** 2026-08-04  
**Status:** Draft approved in conversation; written-spec review pending  
**Repository:** `MokiMeow/GEMUI`

## Objective

Make GEMUI a reliable, privacy-first, public-ready Gemini UI playground without
rewriting the product or changing its dark visual identity. Repair the current
runtime failures, improve prompt and reference-image quality, make preview and
export behavior honest, preserve complete local artifacts, and bring the host
interface to an accessible production baseline.

## Product decisions

- Remove Vercel Analytics completely. GEMUI will make a truthful tracking-free
  claim and will not add another analytics provider.
- Use stable Gemini production model identifiers rather than preview aliases.
- Treat responsive HTML and ZIP as trusted code exports.
- Add viewport-bound PNG export for exact visual output.
- Keep React, Vue, Tailwind, shadcn/ui, MUI, and Chakra conversions under an
  explicitly labelled **Experimental** section. Repair deterministic defects,
  test their contracts, and never describe them as pixel-perfect.
- Preserve the current dark interface and its recognizable layout. Improve
  hierarchy, density, responsive behavior, copy, semantics, and focus behavior
  rather than replacing the product with a new visual concept.
- Keep API keys browser-local. Do not introduce a GEMUI backend or proxy.
- Do not rewrite Git history as part of this feature. The removed
  `.claude/settings.local.json` remains in old commits but contains no detected
  PAT, OpenAI key, Gemini key, or private-key signature. A history scrub is a
  separate destructive maintenance operation.

## Research basis

The prompt architecture is informed by public, inspectable sources rather than
copied commercial system prompts:

- [Gemini prompt design strategies](https://ai.google.dev/gemini-api/docs/prompting-strategies): use precise instructions, consistent delimiters,
  system-level critical rules, multimodal references, and validation.
- [Gemini structured outputs](https://ai.google.dev/gemini-api/docs/structured-output): constrain machine-readable responses with JSON Schema.
- [Gemini latest-model guide](https://ai.google.dev/gemini-api/docs/latest-model): use `gemini-3.6-flash`, remove deprecated sampling parameters, and provide explicit design guidance.
- [Anthropic frontend-design skill](https://github.com/anthropics/claude-code/blob/main/plugins/frontend-design/skills/frontend-design/SKILL.md): ground visual decisions in the subject, create a compact token plan, spend boldness in one signature element, and critique generic defaults before building.
- [Google A2UI prompt generator](https://github.com/google/A2UI/blob/main/agent_sdks/python/a2ui_agent/src/a2ui/inference_formats/direct_json/prompt_generator.py): assemble role, workflow, UI rules, capabilities, schema, and validated examples as separate prompt sections.
- [screenshot-to-code prompt pipeline](https://github.com/abi/screenshot-to-code/tree/main/backend/prompts): separate system rules from create/update context, preserve the current file for edits, and verify desktop/mobile renders.
- [openv0 multipass pipeline](https://github.com/raidendotai/openv0/tree/main/server/modules/multipass/passes): generate, validate deterministic constraints, and perform a targeted repair pass with concrete failures.
- [v0 text prompting](https://v0.dev/docs/text-prompting): use real requirements, component-sized work, explicit UI preferences, failure states, and incremental refinement.
- [Lovable prompting practices](https://docs.lovable.dev/prompting/prompting-one): plan first, use real content, work by component, and preserve existing context during refinements.

Commercial v0 and Lovable system prompts are not public. GEMUI will not claim to
reproduce them and will not use leaked or reverse-engineered prompts.

## Target experience

The primary flow remains:

1. Describe a UI and optionally attach references.
2. Generate three meaningfully different directions.
3. Compare them at a known viewport.
4. Focus one direction, inspect it, refine it, or create a functional variation.
5. Export responsive HTML/ZIP or an exact PNG for the selected viewport.

The interface will expose advanced controls progressively. A short prompt must
remain enough to generate a useful result; a design-brief panel adds control
without making the default flow feel like a form.

## Architecture

### Model registry

Create one model registry that is the only source of Gemini identifiers and
capabilities.

- `gemini-3.6-flash`: UI planning, HTML generation, variations, and visual edits.
- `gemini-3.1-flash-image`: default image generation/editing model.
- `gemini-3-pro-image`: high-quality image generation/editing model.

Each model entry declares label, stability, supported output sizes, supported
reference limits, and intended use. Components consume registry entries rather
than comparing model strings.

Use the current `@google/genai` SDK. Migrate generation calls through a small
client adapter so moving from `generateContent` to the Interactions API is
isolated. The initial repair may retain the existing streaming surface where it
is necessary for live HTML, but new structured planning calls use schema-bound
responses. Deprecated `temperature`, `top_p`, and `top_k` settings are removed.

### Prompt pipeline

The prompt system has five explicit layers:

1. **Stable system contract**: role, safety boundary, complete-document rules,
   allowed dependencies, accessibility floor, responsive behavior, and output
   contract.
2. **Normalized design brief**: product subject, audience, primary job, required
   content, required interactions, density, tone, viewport, motion preference,
   theme, and content that must be preserved.
3. **Reference manifest**: each reference has an explicit `include`, `style`, or
   `both` role and a stable placeholder.
4. **Task instruction**: plan directions, generate HTML, produce a variation,
   or edit a selected element.
5. **Validation/repair context**: deterministic findings from the generated
   artifact and the minimal repair request required to resolve them.

#### Direction planning

Gemini returns three `DesignDirection` records using Structured Outputs:

```ts
interface DesignDirection {
  name: string;
  rationale: string;
  signature: string;
  colors: Array<{ name: string; value: string }>;
  typography: {
    display: string;
    body: string;
    utility?: string;
  };
  layout: string;
  motion: string;
}
```

Directions must differ in hierarchy, layout concept, typographic voice, and
signature interaction—not just color. The planner reviews its directions
against a short generic-default checklist before returning them. There are no
hard-coded risograph, pigment, glass, neon, serif, or monospace fallbacks.

If direction planning fails, deterministic neutral fallbacks describe layout
strategies rather than aesthetic trends: editorial narrative, task-focused
workspace, and visual showcase.

#### Artifact generation contract

Every generated artifact must:

- be a complete valid HTML document;
- work at 390, 768, 1280, and 1440 CSS pixels;
- use semantic controls and visible keyboard focus;
- respect `prefers-reduced-motion`;
- contain realistic brief-specific copy rather than lorem ipsum;
- preserve all required user content and interactions;
- declare external fonts, images, scripts, and styles explicitly;
- avoid network calls and form submissions unless the brief explicitly asks;
- avoid inaccessible icon-only controls and unlabeled form fields;
- avoid horizontal clipping at target viewports;
- use only reference placeholders assigned an `include` or `both` role;
- return raw HTML only for the streaming artifact response.

The prompt asks for one justified signature element and restraint elsewhere.
It does not require animation, a font pairing, maximalism, negative space, or a
specific aesthetic when the brief does not support those choices.

#### Variations and edits

A variation receives the current complete artifact, the original normalized
brief, and the selected direction. It must preserve content and functional
behavior unless the user explicitly asks for structural change.

Visual edits use a schema-bound discriminated union for allowed operations.
The existing HTML manipulation layer continues to enforce element IDs, style
allow-lists, field length limits, and artifact-scoped undo/redo.

### Artifact validation and repair

After generation, parse and analyze the artifact before marking it complete.
Validation reports:

- missing document, language, viewport, title, or body structure;
- parser errors and empty output;
- unlabeled controls, missing image alt text, and unnamed buttons;
- external resources and script presence;
- forms and network-capable markup;
- missing reduced-motion behavior when motion is present;
- obvious target-viewport overflow indicators;
- missing reference placeholders or unresolved placeholders;
- document size and persistence eligibility.

Safe deterministic repairs are applied locally. Model repair is used once for
semantic or layout findings and receives only the current document plus exact
findings. A failed repair preserves the original output and surfaces warnings;
it never silently replaces a usable artifact with an empty result.

### Cancellation and concurrency

Every Gemini request receives the current `AbortSignal` through SDK config.
Stopping generation immediately stops local stream consumption and cancels the
client request. UI copy will not promise service-side cancellation or avoided
billing because the SDK states those are not guaranteed.

Generate at most two artifacts concurrently. The third starts when one stream
finishes. Each artifact has independent status and error text outside the
preview iframe. One failed direction does not fail successful directions.

### Reference images

Reference state stores:

```ts
interface ReferenceImage {
  id: string;
  name: string;
  dataUrl: string;
  base64: string;
  mimeType: string;
  role: 'include' | 'style' | 'both';
}
```

- Preserve PNG/WebP transparency when the source uses it.
- Resize only when necessary and revoke temporary object URLs.
- Use one consistent maximum derived from the chosen model registry.
- Show the accepted count and reject overflow visibly.
- Place references in a wrapping tray above the prompt, not inside its text row.
- Give every reference a role selector, preview, filename, and remove button.
- Cap generated-image history by count and encoded byte budget.

### Preview and viewport model

Artifacts store a selected viewport independent of their HTML:

```ts
type PreviewViewportId = 'mobile' | 'tablet' | 'laptop' | 'desktop';
```

The viewport registry maps these IDs to 390x844, 768x1024, 1280x800, and
1440x900. Grid and focus previews use the same selected CSS viewport and scale
only the visual canvas. The toolbar states the active viewport and dimensions.

HTML export remains responsive. PNG export uses an isolated, fixed-size capture
renderer at the active viewport. For self-contained HTML/CSS/data assets it
represents the visible composition at those exact dimensions. Artifacts that
depend on cross-origin resources or script-created state receive a visible
capture-fidelity warning because a browser-only exporter cannot guarantee that
those resources can be rasterized. The product will not force a downloaded
responsive HTML file to a hidden fixed width or call a warned capture exact.

### Export contracts

#### Trusted exports

- **HTML**: complete UTF-8 document with viewport metadata.
- **ZIP**: one complete HTML file per direction plus a manifest containing the
  prompt, direction name, viewport presets, export timestamp, and warnings.
- **PNG**: selected viewport render with deterministic dimensions and an
  explicit fidelity warning when external assets or script-created state make
  a browser-only exact capture impossible.
- **Design tokens**: extracted CSS and JSON with honest limits documented.

#### Experimental conversions

React, Vue, Tailwind, shadcn/ui, MUI, and Chakra live in an Experimental group.
The UI explains that conversion may require manual work. Deterministic defects
are repaired:

- attribute rewriting operates on parsed DOM rather than global string matches;
- style blocks are never discarded unless every represented rule was converted;
- shadcn imports use the correct module per component;
- mixed text, attributes, semantics, and unsupported constructs are preserved or
  reported as warnings;
- StackBlitz either keeps a single self-contained `index.html` or correctly links
  extracted `style.css` and `script.js`, never both;
- converter results include warnings and are tested against fixtures.

### Persistence

Use IndexedDB for sessions and full artifact documents. Store metadata and HTML
atomically; do not slice strings. Existing localStorage sessions are migrated
once, normalized, written to IndexedDB, verified, and only then removed from the
old key. If migration fails, the old data remains untouched.

The persistence API exposes hydration state so shared-design imports wait until
local data has loaded. Quota errors produce an actionable message and keep the
current in-memory artifact available for download.

Reference and generated image persistence remains bounded. API keys retain the
existing sessionStorage/localStorage behavior and never enter IndexedDB.

### Sharing

- Preserve artifact bytes; do not regex-minify HTML.
- Validate decompressed and encoded limits before presenting a share URL.
- Put compressed data in `location.hash`, not the query string.
- Maintain decoder support for existing version-1 query links.
- Introduce a version-2 fragment format and clear it after successful import.
- Import only after persistence hydration, then select the imported artifact.
- Reject malformed or oversized data with a user-visible error.

### Privacy and security

- Remove `@vercel/analytics`, the React component, and its package entry.
- Update privacy copy to distinguish local persistence from direct requests sent
  to Google Gemini.
- Scope wipe operations to GEMUI-owned keys and databases.
- Keep preview iframes without `allow-same-origin`.
- Remove `allow-forms` from ordinary previews. If a future explicit form-testing
  mode is added, it must be opt-in and clearly isolated.
- Inject a preview-only CSP that blocks form actions, navigation, connection
  APIs, and external scripts. It may allow declared HTTPS images, fonts, and
  styles so the preview remains useful; Inspect lists those resources and the
  UI labels that they can contact third-party hosts.
- Do not inject the preview CSP into downloaded artifacts; instead, show external
  resource and script warnings before export.
- Bound and validate nested Figma export payload fields, not only node count.
- Escape API error content and render it in host UI, never interpolate it into
  generated HTML.

### Host UI and accessibility

Keep the existing dark design language and improve its structure:

- attachment tray above the composer;
- responsive composer that wraps secondary controls before shrinking the input;
- one viewport selector shared by grid/focus/export;
- focus toolbar divided into edit, inspect, favorite, export, and overflow groups;
- export sheet with Trusted and Experimental sections;
- Inspect sections for tokens, accessibility, resources, scripts, and warnings;
- status and errors outside generated iframes;
- confirmation or undo for session deletion, Clear all, and Wipe all data.

Host accessibility requirements:

- semantic `main`, buttons, labels, menus, and dialogs;
- `role="dialog"`, `aria-modal`, accessible titles, initial focus, focus trap,
  Escape close, and focus restoration;
- keyboard-operable artifact and variation cards;
- accessible names for every icon-only control;
- `aria-live` status/toast regions and alert errors;
- visible `:focus-visible` treatment;
- no global removal of form-control outlines;
- property-specific transitions instead of `transition: all`;
- explicit image dimensions where known;
- existing reduced-motion override retained and verified.

### Figma

Connect a visible Figma JSON export action to the existing export-tree request.
The action is enabled only for a focused complete artifact. It times out with a
clear error, validates the returned schema and size, and downloads JSON only on
success.

Add an emitting Figma build script and make CI build the committed
`figma-plugin/build/code.js`. CI fails when running the build changes that file.
Documentation states that the importer creates basic frames and text and does
not preserve complex CSS layout.

### Code organization

Reduce `App.tsx` by extracting only responsibilities changed by this repair:

- `services/gemini/models.ts`: model registry and capabilities.
- `services/gemini/client.ts`: SDK adapter, request config, cancellation.
- `services/gemini/prompts.ts`: system contract and prompt builders.
- `services/gemini/schemas.ts`: structured-output schemas and validators.
- `services/artifacts/validation.ts`: artifact analysis and findings.
- `services/artifacts/viewports.ts`: viewport registry.
- `services/artifacts/export.ts`: trusted export contracts and PNG capture.
- `services/persistence/artifactStore.ts`: IndexedDB store and migration.
- `services/references/images.ts`: image normalization and limits.
- `components/AttachmentTray.tsx`: reference-image UI.
- `components/ViewportSelector.tsx`: viewport UI.
- `components/ExportSheet.tsx`: trusted/experimental export UI.
- `components/modals/ConfirmDialog.tsx`: accessible destructive confirmation.

Existing hooks that duplicate generation or visual-editor logic are removed only
after references are proven absent and replacement tests pass.

## Error behavior

- Model access/deprecation errors identify the chosen model and a corrective
  action without exposing request bodies or keys.
- Individual artifact failures remain retryable.
- Parsing and schema failures report a concise host error and retain raw response
  diagnostics only in development logs with sensitive input omitted.
- Export failures never download partial or mislabeled files.
- Persistence quota failures keep artifacts in memory and offer immediate ZIP
  download.
- Share import failures do not clear the URL until the payload is accepted.
- Destructive operations require confirmation and announce completion.

## Testing strategy

All behavior changes follow red-green-refactor.

### Unit tests

- model registry IDs and capability mapping;
- prompt construction and separation of system/context/task sections;
- structured-output validation and malformed response handling;
- reference role mapping, format preservation, limits, and URL cleanup;
- artifact validation findings and safe repairs;
- viewport registry and export manifest;
- legacy storage migration, atomic writes, quota errors, and no truncation;
- version-1 and version-2 share compatibility and byte preservation;
- deterministic converter fixtures and warnings;
- scoped data wipe and Figma payload validation.

### Component tests

- dialogs trap/restore focus and close with Escape;
- attachment tray keyboard and role controls;
- viewport selection updates preview/export state;
- Trusted/Experimental export presentation;
- destructive confirmation;
- accessible toast/status and icon-button names;
- generation stop forwards the signal to the client adapter.

### Browser tests

- generate with a stubbed Gemini adapter and compare three directions;
- desktop/tablet/mobile viewport switching;
- downloaded HTML opens successfully;
- PNG dimensions match selected viewport;
- preview-versus-export screenshot fixture parity;
- shared-design import after persisted-session hydration;
- keyboard-only modal and artifact navigation;
- no analytics request and no API key in built assets.

### Quality gate

The repository gate runs lint, TypeScript, unit/component tests, browser tests,
Figma build freshness, production build, dependency audit, and secret signature
scan. GitHub Actions uses Node 24 and the repository-pinned npm version.

## Documentation and repository

Update README with:

- supported stable models and image capabilities;
- truthful privacy/data-flow explanation;
- trusted versus experimental exports;
- local development and full verification commands;
- Figma build/import limitations;
- architecture overview and contribution workflow.

Update metadata and canonical deployment references. Add a changelog entry for
the public-ready repair. After implementation, push the feature branch, open a
PR, wait for required checks, review the complete diff, merge, verify `main`, and
verify the production deployment. Enable main-branch protection with the CI
check required after the workflow name and repository settings are confirmed.

## Non-goals

- No backend, account system, collaboration service, analytics provider, or
  hosted artifact database.
- No complete visual redesign of GEMUI.
- No guarantee that arbitrary HTML can be losslessly converted to every UI
  framework.
- No Git-history rewrite.
- No forced TypeScript 7 or Node 26 migration during this repair.
- No adoption of proprietary v0, Lovable, Claude, or other leaked system prompts.

## Acceptance criteria

- No shut-down or deprecated preview image model is selectable.
- All text generation paths use the central stable model registry.
- Structured responses use schemas rather than regex extraction.
- Stop forwards an AbortSignal to every active Gemini request.
- Five visible references cannot result in an silently ignored fifth item.
- Transparent reference images remain transparent.
- Preview viewport is explicit and PNG export matches its dimensions; the UI
  warns when external assets or script-created state prevent exact raster parity.
- HTML/ZIP exports preserve responsive behavior and never claim pixel parity.
- Framework conversions are visibly Experimental and return warnings.
- No artifact is silently truncated during persistence.
- New share links preserve exact HTML bytes and do not use query parameters.
- Vercel Analytics and the false no-tracking contradiction are removed.
- Current host UI meets the semantic dialog, keyboard, focus, live-region, and
  reduced-motion requirements in this design.
- Figma JSON export is reachable, validated, documented, and built in CI.
- Critical runtime, persistence, sharing, export, prompt, and accessibility paths
  have automated regression coverage.
- Full local and GitHub quality gates pass before merge.
