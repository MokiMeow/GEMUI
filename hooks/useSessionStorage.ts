import { useCallback, useEffect, useState } from 'react';
import type { Session } from '../types';
import { artifactStore, type ArtifactStore } from '../services/persistence/artifactStore';

export const useSessionStorage = (store: ArtifactStore = artifactStore) => {
    const [sessions, setSessions] = useState<Session[]>([]);
    const [currentSessionIndex, setCurrentSessionIndex] = useState(-1);
    const [isHydrated, setIsHydrated] = useState(false);
    const [persistenceError, setPersistenceError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        void (async () => {
            try {
                await store.migrateLegacy();
                const state = await store.load();
                if (!active) return;
                setSessions(state.sessions);
                // Start on the landing screen. Saved work remains available in History,
                // but a previous selection should not take over a fresh app launch.
                setCurrentSessionIndex(-1);
            } catch {
                if (active) setPersistenceError('Saved projects could not be loaded. In-memory work is still available.');
            } finally {
                if (active) setIsHydrated(true);
            }
        })();
        return () => { active = false; };
    }, [store]);

    useEffect(() => {
        if (!isHydrated) return;
        const timeout = window.setTimeout(() => {
            void store.save({ sessions, currentSessionIndex })
                .then(() => setPersistenceError(null))
                .catch(() => setPersistenceError('Local storage is full. Download a ZIP to preserve this work.'));
        }, 400);
        return () => window.clearTimeout(timeout);
    }, [currentSessionIndex, isHydrated, sessions, store]);

    const clearAllSessions = useCallback(async () => {
        setSessions([]);
        setCurrentSessionIndex(-1);
        try {
            await store.clear();
            setPersistenceError(null);
            return true;
        } catch {
            setPersistenceError('Saved projects could not be cleared.');
            return false;
        }
    }, [store]);

    const deleteSession = useCallback((sessionId: string) => {
        setSessions((current) => {
            const deletedIndex = current.findIndex((session) => session.id === sessionId);
            const next = current.filter((session) => session.id !== sessionId);
            setCurrentSessionIndex((index) => {
                if (deletedIndex === index) return Math.min(index, next.length - 1);
                return deletedIndex < index ? index - 1 : index;
            });
            return next;
        });
    }, []);

    return {
        sessions,
        setSessions,
        currentSessionIndex,
        setCurrentSessionIndex,
        currentSession: sessions[currentSessionIndex] || null,
        isHydrated,
        persistenceError,
        clearAllSessions,
        deleteSession,
    };
};
