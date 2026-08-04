import { describe, expect, it, vi } from 'vitest';
import type { ReferenceImage } from '../../types';
import {
    appendImagesWithinBudget,
    normalizeReferenceImage,
    selectReferencesForModel,
    toGeminiReferenceManifest,
} from './images';

describe('reference image processing', () => {
    it.each([
        ['image/png', 'data:image/png;base64,cG5n'],
        ['image/webp', 'data:image/webp;base64,d2VicA=='],
        ['image/jpeg', 'data:image/jpeg;base64,anBlZw=='],
    ])('preserves %s when the image does not need resizing', async (mimeType, dataUrl) => {
        const objectUrl = `blob:${mimeType}`;
        const createObjectURL = vi.fn(() => objectUrl);
        const revokeObjectURL = vi.fn();
        const file = new File(['bytes'], `photo.${mimeType.split('/')[1]}`, { type: mimeType });

        const image = await normalizeReferenceImage(file, {
            maxDimension: 2048,
            createObjectURL,
            revokeObjectURL,
            loadImage: vi.fn().mockResolvedValue({ width: 800, height: 600, source: {} as CanvasImageSource }),
            readDataUrl: vi.fn().mockResolvedValue(dataUrl),
        });

        expect(image.mimeType).toBe(mimeType);
        expect(image.dataUrl).toBe(dataUrl);
        expect(createObjectURL).toHaveBeenCalledWith(file);
        expect(revokeObjectURL).toHaveBeenCalledWith(objectUrl);
    });

    it('preserves alpha MIME type while resizing and always revokes the object URL', async () => {
        const revokeObjectURL = vi.fn();
        const toDataURL = vi.fn(() => 'data:image/png;base64,cmVzaXplZA==');
        const drawImage = vi.fn();

        const image = await normalizeReferenceImage(new File(['png'], 'logo.png', { type: 'image/png' }), {
            maxDimension: 1000,
            createObjectURL: () => 'blob:logo',
            revokeObjectURL,
            loadImage: vi.fn().mockResolvedValue({ width: 2000, height: 1000, source: {} as CanvasImageSource }),
            createCanvas: vi.fn(() => ({
                getContext: () => ({ drawImage }),
                toDataURL,
            })),
        });

        expect(image).toMatchObject({ mimeType: 'image/png', width: 1000, height: 500 });
        expect(toDataURL).toHaveBeenCalledWith('image/png', 0.85);
        expect(drawImage).toHaveBeenCalled();
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:logo');
    });

    it('rejects overflow explicitly and maps every accepted reference into the prompt manifest', () => {
        const references = Array.from({ length: 5 }, (_, index): ReferenceImage => ({
            id: String(index),
            name: `reference-${index}.png`,
            dataUrl: 'data:image/png;base64,eA==',
            base64: 'eA==',
            mimeType: 'image/png',
            role: index % 2 ? 'style' : 'both',
        }));

        const selection = selectReferencesForModel(references, 3);
        expect(selection.accepted).toHaveLength(3);
        expect(selection.rejected).toHaveLength(2);
        expect(toGeminiReferenceManifest(selection.accepted)).toHaveLength(selection.accepted.length);
        expect(toGeminiReferenceManifest(selection.accepted)[0].placeholder).toBe('__GEMUI_REFERENCE_1__');
        expect(toGeminiReferenceManifest(selection.accepted)[1].placeholder).toBeUndefined();
    });

    it('keeps newest generated images within count and encoded-byte budgets', () => {
        const current = Array.from({ length: 20 }, (_, index) => ({ id: String(index), base64: 'a'.repeat(40) }));
        const next = { id: 'new', base64: 'b'.repeat(80) };

        const result = appendImagesWithinBudget(current, [next], { maxCount: 20, maxEncodedBytes: 400 });

        expect(result.items.at(-1)).toBe(next);
        expect(result.items.length).toBeLessThanOrEqual(20);
        expect(result.encodedBytes).toBeLessThanOrEqual(400);
        expect(result.evicted.length).toBeGreaterThan(0);
    });
});
