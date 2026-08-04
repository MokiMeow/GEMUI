# Changelog

## 2026-08-04

### Provider controls and responsive coverage

- Replaced the browser-dependent provider storage checkbox with a clear,
  high-contrast checked state that remains visible on mobile browsers.
- Removed the secondary public credit so the footer identifies Mohith only.
- Kept Escape inside the viewport selector from closing the focused design.
- Added phone, tablet, and laptop coverage for every primary panel, including
  provider keys, History, Images, model and theme pickers, focused previews,
  Export, and Visual Edit.

### Mobile viewport and theme feedback

- Sized the application against the dynamic browser viewport so Android and
  iOS address bars no longer push the composer below the visible screen.
- Made narrow result grids independently scrollable, kept focused previews
  clear of the composer in portrait and landscape, and removed cramped credits
  from short landscape screens.
- Kept the selected generation theme visible in the composer, marked it in the
  theme list, and clarified that it applies to the next generation.
- Preserved accessible contrast while drawers and toast notifications animate.

### Flash UI resilience and workspace layout

- Renamed the provider-neutral product surface from GEMUI to Flash UI while
  preserving existing browser storage, share links, and preview protocols.
- Added request-start and stream-inactivity deadlines so one stalled provider
  direction cannot leave the entire generation running forever.
- Detects provider token-limit stops and structurally incomplete HTML, keeps the
  partial draft, and presents a direction-specific retry instead of a blank or
  misleadingly complete card.
- Added regeneration to completed cards, removed card shadows and the focused
  card frame, moved viewport choices behind an icon in the design-action bar,
  and kept clear preview space above the floating composer.
- Reduced the focused action bar to Grid, Viewport, Visual Edit, and More;
  secondary actions now live in the labeled More menu.
- Removed the healthy-state Fits viewport overlay. Only measured overflow now
  appears, as a small repair action at the bottom edge of the preview.
- Removed the redundant composer during visual editing, where the dedicated
  visual panel already contains the relevant editing controls.

### Visual editor and icon labels

- Made icon tooltips open below their controls and clamp inside the viewport at
  both screen edges.
- Reorganized Visual Edit into Selection, Editor tools, Content, Appearance,
  and AI adjustment without removing existing editing capabilities.
- Replaced the unexplained X-ray label with Show outlines and added clearer
  selection guidance, opacity feedback, and action copy.

### Composer and image workflow cleanup

- Replaced the crowded one-line prompt pill with a multiline, auto-growing
  composer and a separate labeled utility row.
- Removed luminous focus treatments and circular attachment/options controls in
  favor of restrained borders and flat actions.
- Changed fresh launches to show the landing screen while retaining saved work
  in History.
- Added direct GPT Image 2 generation with OpenAI canvas, quality, pricing, and
  provider-key handling alongside the existing Gemini image models.
- Removed internal implementation plans and an unused concurrency utility from
  the public repository.

### Public-ready repair

- Updated the supported Gemini text and image model registry and introduced
  structured design briefs, schemas, cancellation, and bounded concurrency.
- Added strict artifact validation, sandboxed/CSP previews, explicit reference
  roles, viewport-parity exports, and honest Experimental conversion warnings.
- Replaced truncated localStorage artifacts with verified IndexedDB persistence
  and exact version-2 fragment sharing while retaining version-1 link support.
- Added accessible dialogs, destructive-action confirmation, keyboard-operable
  cards and menus, visible focus, reduced-motion support, and mobile export UI.
- Restored bounded Figma JSON export and a deterministic committed plugin build.
- Added unit, Chromium workflow, export-dimension, privacy, leakage, and
  serious/critical accessibility regression coverage.

### Multi-model fidelity pass

- Added compact, priced model selection and local provider-key management for
  current Google, OpenAI, Anthropic, DeepSeek, and Kimi models.
- Started all three direction streams concurrently, added bounded planning,
  elapsed states, partial-draft preservation, specific failures, and per-card
  retry.
- Added live viewport overflow measurement and targeted responsive repair.
- Made visual style overrides reliable and kept preview, trusted exports, and
  sharing on one normalized artifact source.
- Added clean presentation links with optional prompts, editable-copy links,
  and ZIP integrity metadata.
- Fixed compact control geometry, focus treatment, icon tooltips, contrast, and
  viewport dimension labels.
