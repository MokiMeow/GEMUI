# Flash UI

Flash UI is a browser-based design playground that uses Gemini to generate three
UI directions, compare variations, edit the result visually, and export code or
Figma-ready JSON. Generated previews run in sandboxed iframes.

## Local development

Requirements: Node.js 24 and npm 11.16.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000` and add a Gemini API key through the in-app key
dialog. The key is not read from build-time environment variables or bundled
into the deployed JavaScript. By default it is kept in browser session storage;
persistent storage is only used when **Remember me** is selected.

## Verification

```bash
npm run check
npm audit
```

`npm run check` runs strict linting, application and Figma-plugin type checks,
unit tests, and the production build.

## Figma importer

The companion importer lives in `figma-plugin/`. Build it with
`npm run figma:build`, verify the committed bundle with `npm run figma:check`,
then import `figma-plugin/manifest.json` from Figma's plugin development menu.
The export is a bounded visual handoff based on the selected viewport; it does
not recreate Auto Layout or responsive CSS. See
[figma-plugin/README.md](figma-plugin/README.md) for usage and limitations.
