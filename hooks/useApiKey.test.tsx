import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useApiKey } from './useApiKey';
import type { ProviderId } from '../services/ai/models';

describe('useApiKey data wipe', () => {
    beforeEach(() => {
        localStorage.clear();
        sessionStorage.clear();
    });

    it('removes only GEMUI-owned browser keys', () => {
        localStorage.setItem('flash-ui:api-key', 'local-secret');
        localStorage.setItem('another-app:setting', 'keep-local');
        sessionStorage.setItem('flash-ui:api-key', 'session-secret');
        sessionStorage.setItem('another-app:draft', 'keep-session');
        const { result } = renderHook(() => useApiKey());

        act(() => result.current.wipeAllData());

        expect(localStorage.getItem('flash-ui:api-key')).toBeNull();
        expect(sessionStorage.getItem('flash-ui:api-key')).toBeNull();
        expect(localStorage.getItem('another-app:setting')).toBe('keep-local');
        expect(sessionStorage.getItem('another-app:draft')).toBe('keep-session');
    });

    it('migrates the existing Gemini session key and isolates provider keys', () => {
        sessionStorage.setItem('flash-ui:api-key', 'legacy-gemini-key');
        sessionStorage.setItem('flash-ui:provider-key:openai', 'openai-key');

        const { result, rerender } = renderHook(
            ({ provider }) => useApiKey(provider),
            { initialProps: { provider: 'google' as ProviderId } },
        );

        expect(result.current.apiKey).toBe('legacy-gemini-key');
        expect(result.current.connectedProviders).toEqual(new Set(['google', 'openai']));

        rerender({ provider: 'openai' as ProviderId });
        expect(result.current.apiKey).toBe('openai-key');
        expect(result.current.getKey('google')).toBe('legacy-gemini-key');
    });
});
