import { describe, expect, it } from 'vitest';
import { buildCaptureHtml, buildHtmlExport, buildZipManifest } from './export';

describe('trusted artifact exports', () => {
    it('turns fragments into complete UTF-8 documents', () => {
        const html = buildHtmlExport('<main>Hello</main>', 'Hello');

        expect(html).toMatch(/^<!doctype html>/i);
        expect(html).toContain('<meta charset="utf-8">');
        expect(html).toContain('<meta name="viewport"');
        expect(html).toContain('<title>Hello</title>');
        expect(html).toContain('<main>Hello</main>');
    });

    it('preserves complete document content for HTML download', () => {
        const source = '<!doctype html><html lang="fr"><head><title>Original</title></head><body><script>window.demo=1</script><main>Original body</main></body></html>';
        const html = buildHtmlExport(source);

        expect(html).toContain('<html lang="fr">');
        expect(html).toContain('<script>window.demo=1</script>');
        expect(html).toContain('<main>Original body</main>');
    });

    it('records viewport dimensions, integrity, and fidelity warnings in the ZIP manifest', async () => {
        const manifest = await buildZipManifest([{
            filename: 'one.html',
            html: '<img src="https://images.example.com/one.png" alt="One">',
            viewportId: 'mobile',
        }]);

        expect(manifest.artifacts[0]).toMatchObject({
            filename: 'one.html',
            viewport: { id: 'mobile', width: 390, height: 844 },
        });
        expect(manifest.artifacts[0].bytes).toBeGreaterThan(0);
        expect(manifest.artifacts[0].sha256).toMatch(/^[a-f0-9]{64}$/);
        expect(manifest.artifacts[0].warnings.join(' ')).toMatch(/external/i);
    });

    it('removes executable script state from capture source and warns about fidelity', () => {
        const capture = buildCaptureHtml(`<!doctype html><html><head><title>Demo</title></head><body>
          <button onclick="alert(1)">Demo</button><script>document.body.textContent='changed'</script>
          <img src="https://images.example.com/one.png" alt="One">
        </body></html>`);

        expect(capture.html).not.toContain('<script');
        expect(capture.html).not.toContain('onclick=');
        expect(capture.html).toContain('<button>Demo</button>');
        expect(capture.warnings.join(' ')).toMatch(/script|interactive state/i);
        expect(capture.warnings.join(' ')).toMatch(/external/i);
    });
});
