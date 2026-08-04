import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFigmaExportController } from './export';

const node = { id: 'root', parentId: null, tagName: 'main', text: '', box: {}, computed: {}, children: [] };

afterEach(() => vi.useRealTimers());

describe('Figma export controller', () => {
    it('sends an export request and resolves one matching result', async () => {
        const post = vi.fn().mockReturnValue(true);
        const controller = createFigmaExportController({ post, timeoutMs: 8_000 });
        const result = controller.start('artifact-1');

        expect(post).toHaveBeenCalledWith({ type: 'flashui:export-tree', artifactId: 'artifact-1' });
        expect(controller.accept({ type: 'flashui:export-tree-result', artifactId: 'artifact-1', nodes: [node] })).toBe(true);
        await expect(result).resolves.toMatchObject([{ id: 'root', tagName: 'main' }]);
        expect(controller.accept({ type: 'flashui:export-tree-result', artifactId: 'artifact-1', nodes: [node] })).toBe(false);
    });

    it('ignores results for another artifact', async () => {
        vi.useFakeTimers();
        const controller = createFigmaExportController({ post: () => true, timeoutMs: 8_000 });
        const result = controller.start('artifact-1');

        expect(controller.accept({ type: 'flashui:export-tree-result', artifactId: 'artifact-2', nodes: [node] })).toBe(false);
        expect(controller.accept({ type: 'flashui:export-tree-result', artifactId: 'artifact-1', nodes: [node] })).toBe(true);
        await expect(result).resolves.toHaveLength(1);
    });

    it('rejects oversized payloads instead of truncating them', async () => {
        const controller = createFigmaExportController({ post: () => true, timeoutMs: 8_000 });
        const result = controller.start('artifact-1');
        const nodes = Array.from({ length: 1_001 }, (_, index) => ({ ...node, id: String(index) }));

        expect(controller.accept({ type: 'flashui:export-tree-result', artifactId: 'artifact-1', nodes })).toBe(true);
        await expect(result).rejects.toThrow(/too large/i);
    });

    it('rejects when the iframe does not answer within eight seconds', async () => {
        vi.useFakeTimers();
        const controller = createFigmaExportController({ post: () => true, timeoutMs: 8_000 });
        const result = controller.start('artifact-1');
        const rejection = expect(result).rejects.toThrow(/timed out/i);

        await vi.advanceTimersByTimeAsync(8_000);
        await rejection;
    });
});
