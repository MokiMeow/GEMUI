import { describe, expect, it } from 'vitest';
import { ensureStableIdsAndUserStyle, setUserStyles } from './flashHtml';

describe('visual style overrides', () => {
    it('wins over generated CSS specificity while preserving the selected id', () => {
        const source = ensureStableIdsAndUserStyle('<style>#hero{color:red}</style><main id="hero">Hello</main>');
        const doc = new DOMParser().parseFromString(source, 'text/html');
        const id = doc.querySelector('main')?.getAttribute('data-flashui-id');
        expect(id).toBeTruthy();

        const updated = setUserStyles(source, id!, { color: '#00ff88', padding: '24px' });

        expect(updated).toContain(`[data-flashui-id="${id}"]`);
        expect(updated).toContain('color: #00ff88 !important;');
        expect(updated).toContain('padding: 24px !important;');
    });
});
