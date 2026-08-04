import { describe, expect, it } from 'vitest';
import { buildPreviewDocument, PREVIEW_CSP } from './previewPolicy';

describe('preview policy', () => {
    it('adds a preview-only CSP without changing the export source', () => {
        const source = `<!doctype html><html lang="en"><head><title>Demo</title>
          <link rel="stylesheet" href="https://fonts.example.com/type.css">
        </head><body>
          <img src="https://images.example.com/photo.jpg" alt="Demo">
          <script>document.body.dataset.ready = 'true'</script>
          <script src="https://scripts.example.com/app.js"></script>
          <form action="https://submit.example.com"></form>
        </body></html>`;
        const original = source.slice();

        const preview = buildPreviewDocument(source);

        expect(source).toBe(original);
        expect(preview).toContain('http-equiv="Content-Security-Policy"');
        expect(preview).toContain('connect-src \'none\'');
        expect(preview).toContain('form-action \'none\'');
        expect(preview).toContain('navigate-to \'none\'');
        expect(preview).toContain("script-src 'unsafe-inline'");
        expect(PREVIEW_CSP).not.toMatch(/script-src[^;]*https:/);
        expect(preview).toContain("document.body.dataset.ready = 'true'");
        expect(preview).toContain('https://fonts.example.com/type.css');
        expect(preview).toContain('https://images.example.com/photo.jpg');
    });

    it('wraps fragments as complete preview documents', () => {
        const preview = buildPreviewDocument('<main>Preview</main>');

        expect(preview).toMatch(/^<!doctype html>/i);
        expect(preview).toContain('<head>');
        expect(preview).toContain('<body><main>Preview</main></body>');
    });

    it('can add bounded overflow measurement without changing artifact source', () => {
        const source = '<main style="width: 900px">Wide</main>';
        const preview = buildPreviewDocument(source, 'artifact-1');

        expect(source).toBe('<main style="width: 900px">Wide</main>');
        expect(preview).toContain('gemui:preview-metrics');
        expect(preview).toContain('artifact-1');
        expect(preview).toContain('overflowX');
    });
});
