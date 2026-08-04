# GEMUI

GEMUI is a browser-based design playground for turning one product brief into
three distinct, working interface directions. Compare them, refine a direction
visually or with another prompt, then export the complete artifact.

## What it does

- Plans exactly three meaningfully different design directions with
  `gemini-3.6-flash`.
- Generates complete responsive HTML in cancellable, concurrency-bounded
  requests.
- Supports explicit image-reference roles: **Include** embeds the image,
  **Style** uses it only as visual guidance, and **Both** does both.
- Previews at mobile (390×844), tablet (768×1024), laptop (1280×800), and
  desktop (1440×900) sizes.
- Provides trusted HTML, ZIP, PNG, design-token, share-link, and bounded Figma
  JSON exports.
- Offers React, Vue, Tailwind, shadcn, MUI, and Chakra conversions as
  **Experimental** output with visible fidelity warnings.

Image generation uses `gemini-3.1-flash-image` by default, with
`gemini-3-pro-image` available when its higher-fidelity capabilities are useful.
Model IDs are centralized in `services/gemini/models.ts`.

## Privacy and local data

GEMUI has no analytics or tracking integration. The browser calls Google Gemini
directly; there is no GEMUI application server between them.

The Gemini API key is entered at runtime and is never read from a build-time
environment variable or bundled into deployed assets. It stays in
`sessionStorage` by default. Selecting **Remember me** stores it in
`localStorage`; **Wipe all data** removes only GEMUI-owned browser keys.

Projects and full generated HTML are stored locally in IndexedDB without string
truncation. Existing `flash-ui:sessions:v1` localStorage data is normalized,
written and verified before the legacy value is removed. Reference/generated
images remain bounded, and API keys never enter IndexedDB.

Generated previews use sandboxed `srcdoc` iframes, a restrictive preview CSP,
source-bound `postMessage` validation, and host-side validation/error rendering.
Downloaded HTML is intentionally unsandboxed, so review its scripts, forms, and
external hosts before publishing it.

## Exports

The selected viewport is shared by preview, manifest, and PNG capture. HTML and
ZIP preserve the complete artifact. Version-2 share links preserve exact HTML
bytes in the URL fragment; legacy version-1 query links remain readable.

Figma JSON is requested only from the focused, instrumented artifact. The
controller validates the matching result, size and node count, and fails with a
clear timeout rather than downloading partial data. The companion importer is
in `figma-plugin/`:

```bash
npm run figma:build
npm run figma:check
```

Import `figma-plugin/manifest.json` from Figma's plugin development menu. The
handoff uses captured DOM geometry and does not recreate Auto Layout, responsive
CSS, component variants, interactions, gradients, or pseudo-elements. See
[figma-plugin/README.md](figma-plugin/README.md).

## Local development

Requirements: Node.js 24 and npm 11.16.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000` and add a Gemini API key in the app.

## Verification

```bash
npm run check
npm run figma:check
npm run test:browser
npm audit --audit-level=moderate
```

`npm run check` runs strict linting, application and plugin type checks, unit
tests, and a production build. The Playwright suite uses mocked Gemini network
responses; it never needs or sends a real API key.

## Architecture

- `services/gemini/`: models, structured prompts/schemas, and request adapter.
- `services/artifacts/`: validation, secure preview policy, viewports, exports.
- `services/references/`: image normalization, roles, and request budgets.
- `services/persistence/`: IndexedDB sessions and verified legacy migration.
- `services/figma/`: bounded export handshake.
- `components/` and `hooks/`: accessible host UI and local state orchestration.
- `figma-plugin/`: source and committed deterministic plugin bundle.
- `e2e/`: Chromium workflows with local fixtures and mocked Gemini responses.

## Contributing

Create a focused branch and pull request. Add or update a regression test for
behavior changes, run the full verification commands above, and keep generated
plugin output current. Do not commit API keys, `.env` files, browser profiles,
Playwright reports, or generated application builds.
