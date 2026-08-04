import { describe, expect, it } from 'vitest';
import { getViewport, VIEWPORTS } from './viewports';

describe('artifact viewports', () => {
    it('defines the four exact preview and export dimensions', () => {
        expect(VIEWPORTS.map(({ id, width, height }) => ({ id, width, height }))).toEqual([
            { id: 'mobile', width: 390, height: 844 },
            { id: 'tablet', width: 768, height: 1024 },
            { id: 'laptop', width: 1280, height: 800 },
            { id: 'desktop', width: 1440, height: 900 },
        ]);
    });

    it('falls back to laptop for an unknown identifier', () => {
        expect(getViewport('unknown')).toMatchObject({ id: 'laptop', width: 1280, height: 800 });
    });
});
