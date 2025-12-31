# Flash UI Importer (Figma plugin)

This is a minimal Figma plugin that imports a JSON export from Flash UI and creates basic Frames/Text nodes.

## Build

1. Install TypeScript tooling (repo already uses TypeScript):
   - `npm install`
2. Compile plugin:
   - `npx tsc --pretty false --project figma-plugin/tsconfig.json`
3. In Figma: Plugins → Development → Import plugin from manifest… → select `figma-plugin/manifest.json`

## Usage

1. In Flash UI, export the Figma JSON (Export drawer).
2. In Figma plugin UI, paste the JSON and click Import.

Notes:
- This importer is intentionally minimal. It creates Frames for most elements and Text nodes for leaf text elements.
- Complex CSS layout (flex/grid) is not reproduced; positioning uses DOM bounding boxes.

