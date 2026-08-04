import { describe, expect, it } from 'vitest';
import {
    buildStackBlitzProject,
    convertToChakra,
    convertToMUI,
    convertToReact,
    convertToShadcn,
    convertToTailwind,
} from './convert';

describe('experimental conversion contracts', () => {
    it('preserves data attributes, label semantics, styles, and mixed text in React output', () => {
        const result = convertToReact('<style>.hero{color:red}</style><label for="name" data-class="x" class="hero">Before <strong>name</strong> after</label>');

        expect(result.code).toContain('data-class="x"');
        expect(result.code).toContain('className="hero"');
        expect(result.code).toContain('htmlFor="name"');
        expect(result.code).toContain('.hero{color:red}');
        expect(result.code).toContain('Before <strong>name</strong> after');
    });

    it('keeps style blocks when Tailwind cannot fully convert them', () => {
        const result = convertToTailwind('<style>.hero{color:red}</style><div class="hero" style="padding: 8px">x</div>');

        expect(result.code).toContain('.hero{color:red}');
        expect(result.warnings.join(' ')).toMatch(/style block/i);
    });

    it('imports and replaces each supported shadcn component independently', () => {
        const result = convertToShadcn('<label for="email">Email</label><input id="email"><button>Save</button>');

        expect(result.code).toContain('@/components/ui/button');
        expect(result.code).toContain('@/components/ui/input');
        expect(result.code).toContain('@/components/ui/label');
        expect(result.code).toContain('<Button>Save</Button>');
        expect(result.code).toContain('<Input');
        expect(result.code).toContain('<Label');
    });

    it('preserves class styling and mixed text in MUI and Chakra approximations', () => {
        const html = '<p class="lead">Before <strong>important</strong> after</p><input class="field" placeholder="Email">';
        const mui = convertToMUI(html);
        const chakra = convertToChakra(html);

        expect(mui.code).toContain('className="lead"');
        expect(mui.code).toContain('Before');
        expect(mui.code).toContain('important');
        expect(mui.code).toContain('after');
        expect(mui.code).toContain('className="field"');
        expect(chakra.code).toContain('className="lead"');
        expect(chakra.code).toContain('className="field"');
    });

    it('creates one self-contained StackBlitz file without dangling CSS or JS files', () => {
        const project = buildStackBlitzProject('<style>body{color:red}</style><main>Demo</main><script>console.log("ok")</script>');

        expect(Object.keys(project.files)).toEqual(['index.html']);
        expect(project.files['index.html']).toContain('body{color:red}');
        expect(project.files['index.html']).toContain('console.log("ok")');
    });

    it('warns when scripts or external resources need manual review', () => {
        const result = convertToReact('<script src="https://example.com/app.js"></script><img src="https://example.com/a.png" alt="A">');

        expect(result.warnings.join(' ')).toMatch(/script/i);
        expect(result.warnings.join(' ')).toMatch(/external/i);
    });
});
