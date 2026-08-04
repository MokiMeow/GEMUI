# Flash UI Importer (Figma plugin)

This is a minimal Figma plugin that imports a JSON export from Flash UI and creates basic Frames/Text nodes.

## Build

1. Install the repository toolchain:
   - `npm ci`
2. Compile the plugin bundle:
   - `npm run figma:build`
3. Confirm the committed bundle is current:
   - `npm run figma:check`
4. In Figma: Plugins → Development → Import plugin from manifest… → select `figma-plugin/manifest.json`

## Usage

1. Focus a completed design in Flash UI, open **More actions**, and choose **Figma JSON**.
2. In Figma plugin UI, paste the JSON and click Import.

Notes:
- This importer creates Frames for element layers and Text nodes for leaf text. The JSON contains sanitized DOM geometry and a bounded set of computed styles.
- It is a visual handoff, not an HTML-to-native-Figma conversion. Auto Layout, constraints, component variants, interactions, gradients, pseudo-elements, and responsive rules are not reconstructed.
- Flex and grid layouts are flattened to captured DOM bounding boxes at the selected preview viewport. Expect to refine the imported layer structure in Figma.

