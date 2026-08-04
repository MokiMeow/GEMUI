import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PersistedArtifactState } from '../services/persistence/artifactStore';
import type { Session } from '../types';
import { useSessionStorage } from './useSessionStorage';

const saved: PersistedArtifactState = {
    sessions: [{
        id: 'saved', prompt: 'Saved', timestamp: 1,
        artifacts: [{ id: 'a', styleName: 'One', html: '<main>Saved</main>', status: 'complete' }],
    }],
    currentSessionIndex: 0,
};

describe('useSessionStorage', () => {
    it('reports hydration, loads saved state, and debounce-saves later changes', async () => {
        const save = vi.fn().mockResolvedValue(undefined);
        const store = {
            load: vi.fn().mockResolvedValue(saved),
            save,
            delete: vi.fn().mockResolvedValue(undefined),
            clear: vi.fn().mockResolvedValue(undefined),
            migrateLegacy: vi.fn().mockResolvedValue(false),
        };
        const { result } = renderHook(() => useSessionStorage(store));

        expect(result.current.isHydrated).toBe(false);
        await waitFor(() => expect(result.current.isHydrated).toBe(true));
        expect(result.current.sessions[0].id).toBe('saved');
        expect(result.current.currentSessionIndex).toBe(-1);
        expect(result.current.currentSession).toBeNull();

        const next: Session = {
            id: 'next', prompt: 'Next', timestamp: 2,
            artifacts: [{ id: 'b', styleName: 'Two', html: '<main>Next</main>', status: 'complete' }],
        };
        act(() => result.current.setSessions((current) => [...current, next]));
        await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({
            sessions: expect.arrayContaining([expect.objectContaining({ id: 'next' })]),
        })));
    });

    it('keeps changed sessions in memory and reports an actionable save error', async () => {
        const store = {
            load: vi.fn().mockResolvedValue(saved),
            save: vi.fn().mockRejectedValue(new DOMException('Quota exceeded', 'QuotaExceededError')),
            delete: vi.fn().mockResolvedValue(undefined),
            clear: vi.fn().mockResolvedValue(undefined),
            migrateLegacy: vi.fn().mockResolvedValue(false),
        };
        const { result } = renderHook(() => useSessionStorage(store));
        await waitFor(() => expect(result.current.isHydrated).toBe(true));

        const next: Session = {
            id: 'unsaved', prompt: 'Keep me', timestamp: 3,
            artifacts: [{ id: 'c', styleName: 'Three', html: '<main>Still here</main>', status: 'complete' }],
        };
        act(() => result.current.setSessions((current) => [...current, next]));

        await waitFor(() => expect(result.current.persistenceError).toMatch(/download a ZIP/i));
        expect(result.current.sessions.some((item) => item.id === 'unsaved')).toBe(true);
    });
});
