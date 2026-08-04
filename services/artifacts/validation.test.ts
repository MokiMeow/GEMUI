import { describe, expect, it } from 'vitest';
import { normalizeArtifactHtml, validateArtifactHtml } from './validation';

const completeHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Trail planner</title>
  <style>@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }</style>
</head>
<body>
  <main><label for="route">Route</label><input id="route"><img src="data:image/png;base64,a" alt="Trail map"><button>Plan trip</button></main>
</body>
</html>`;

describe('artifact validation', () => {
    it('accepts a complete accessible standalone document', () => {
        const report = validateArtifactHtml(completeHtml);

        expect(report.isValid).toBe(true);
        expect(report.findings).toEqual([]);
        expect(report.externalHosts).toEqual([]);
    });

    it('reports missing document metadata and empty output', () => {
        expect(validateArtifactHtml('   ').findings.map((finding) => finding.code)).toContain('empty-output');

        const codes = validateArtifactHtml('<main>Hello</main>').findings.map((finding) => finding.code);
        expect(codes).toEqual(expect.arrayContaining([
            'missing-doctype',
            'missing-html-element',
            'missing-lang',
            'missing-viewport',
            'missing-title',
        ]));
    });

    it('reports accessibility, executable, network, form, and placeholder risks', () => {
        const report = validateArtifactHtml(`<!doctype html><html lang="en"><head>
          <meta name="viewport" content="width=device-width"><title>Risky</title>
          <link rel="stylesheet" href="https://cdn.example.com/app.css">
        </head><body>
          <input><button aria-label=""></button><img src="https://img.example.com/a.png">
          <form action="https://submit.example.com"><button>Send</button></form>
          <script src="https://scripts.example.com/app.js"></script>
          __GEMUI_REFERENCE_1__
        </body></html>`);

        expect(report.findings.map((finding) => finding.code)).toEqual(expect.arrayContaining([
            'unlabeled-control',
            'unnamed-button',
            'image-missing-alt',
            'external-resource',
            'form-present',
            'script-present',
            'unresolved-reference',
        ]));
        expect(report.externalHosts).toEqual([
            'cdn.example.com',
            'img.example.com',
            'scripts.example.com',
            'submit.example.com',
        ]);
    });

    it('only adds deterministic document metadata during normalization', () => {
        const normalized = normalizeArtifactHtml('<main><h1>Notes</h1></main>', 'Notes');

        expect(normalized).toMatch(/^<!doctype html>/i);
        expect(normalized).toContain('<html lang="en">');
        expect(normalized).toContain('<meta name="viewport"');
        expect(normalized).toContain('<title>Notes</title>');
        expect(normalized).toContain('<main><h1>Notes</h1></main>');
    });

    it('rejects a truncated generated document when completion is required', () => {
        const truncated = '<!doctype html><html lang="en"><head><title>Draft</title></head><body><main><h1>Draft';

        expect(normalizeArtifactHtml(truncated, 'Draft', { requireComplete: true })).toBe('');
        expect(normalizeArtifactHtml(completeHtml, 'Trail planner', { requireComplete: true })).toContain('</html>');
    });
});
