import { beforeEach, describe, expect, it } from 'vitest';
import type { Session } from '../../types';
import { createArtifactStore } from './artifactStore';

const session = (id: string, html: string): Session => ({
    id,
    prompt: `Prompt ${id}`,
    timestamp: Number(id) || 1,
    artifacts: [{ id: `artifact-${id}`, styleName: 'Direction', html, status: 'complete' }],
});

describe('IndexedDB artifact store', () => {
    beforeEach(() => localStorage.clear());

    it('round-trips complete artifacts larger than the old 150k limit', async () => {
        const store = createArtifactStore({ dbName: `gemui-test-${crypto.randomUUID()}` });
        const html = `<main>${'x'.repeat(180_000)}</main>`;

        await store.save({ sessions: [session('1', html)], currentSessionIndex: 0 });
        const loaded = await store.load();

        expect(loaded.sessions[0].artifacts[0].html).toBe(html);
        expect(loaded.sessions[0].artifacts[0].html).toHaveLength(html.length);
    });

    it('excludes unknown fields such as API keys from persistence', async () => {
        const store = createArtifactStore({ dbName: `gemui-test-${crypto.randomUUID()}` });
        const unsafe = { ...session('1', '<main>Safe</main>'), apiKey: 'secret-key' } as Session;

        await store.save({ sessions: [unsafe], currentSessionIndex: 0 });
        const loaded = await store.load();

        expect(loaded.sessions[0]).not.toHaveProperty('apiKey');
        expect(JSON.stringify(loaded)).not.toContain('secret-key');
    });

    it('round-trips bounded project memory and gives legacy sessions an empty list', async () => {
        const store = createArtifactStore({ dbName: `gemui-test-${crypto.randomUUID()}` });
        const remembered: Session = {
            ...session('1', '<main>Remembered</main>'),
            memory: [{ id: 'memory-1', text: ' Keep   the purple sidebar ', timestamp: 4 }],
        };

        await store.save({ sessions: [remembered, session('2', '<main>Legacy</main>')], currentSessionIndex: 0 });
        const loaded = await store.load();

        expect(loaded.sessions[0].memory).toEqual([
            { id: 'memory-1', text: 'Keep the purple sidebar', timestamp: 4 },
        ]);
        expect(loaded.sessions[1].memory).toEqual([]);
    });

    it('verifies migration before deleting legacy data and retains invalid legacy data', async () => {
        const validKey = 'flash-ui:sessions:v1';
        const validStore = createArtifactStore({ dbName: `gemui-test-${crypto.randomUUID()}`, legacyKey: validKey });
        localStorage.setItem(validKey, JSON.stringify({ sessions: [session('1', '<main>Legacy</main>')], currentSessionIndex: 0 }));

        expect(await validStore.migrateLegacy()).toBe(true);
        expect(localStorage.getItem(validKey)).toBeNull();
        expect((await validStore.load()).sessions[0].artifacts[0].html).toContain('Legacy');

        const invalidKey = 'flash-ui:sessions:broken';
        const invalidStore = createArtifactStore({ dbName: `gemui-test-${crypto.randomUUID()}`, legacyKey: invalidKey });
        localStorage.setItem(invalidKey, '{broken');
        expect(await invalidStore.migrateLegacy()).toBe(false);
        expect(localStorage.getItem(invalidKey)).toBe('{broken');
    });
});
