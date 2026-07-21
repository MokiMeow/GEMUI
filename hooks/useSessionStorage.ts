/**
 * Session storage hook for Flash UI
 */

import { useState, useEffect, useCallback } from 'react';
import { Session } from '../types';
import { STORAGE_KEY, MAX_SAVED_SESSIONS, MAX_SAVED_CHARS_PER_ARTIFACT } from '../constants/index';

export const useSessionStorage = () => {
    const [sessions, setSessions] = useState<Session[]>([]);
    const [currentSessionIndex, setCurrentSessionIndex] = useState<number>(-1);

    // Load sessions from localStorage on mount
    useEffect(() => {
        const loadTimer = window.setTimeout(() => {
          try {
            let raw = localStorage.getItem(STORAGE_KEY);

            // Migration: older/newer builds may have written to namespaced keys.
            if (!raw) {
                const defaultRaw = localStorage.getItem(`${STORAGE_KEY}:default`);
                if (defaultRaw) {
                    raw = defaultRaw;
                    localStorage.setItem(STORAGE_KEY, defaultRaw);
                } else {
                    let bestRaw: string | null = null;
                    let bestTimestamp = -1;

                    for (let i = 0; i < localStorage.length; i++) {
                        const key = localStorage.key(i);
                        if (!key || !key.startsWith(`${STORAGE_KEY}:`)) continue;
                        const candidateRaw = localStorage.getItem(key);
                        if (!candidateRaw) continue;
                        try {
                            const parsed = JSON.parse(candidateRaw) as { sessions?: Session[] };
                            const ts = Array.isArray(parsed.sessions)
                                ? Math.max(-1, ...parsed.sessions.map((s) => (typeof s.timestamp === 'number' ? s.timestamp : -1)))
                                : -1;
                            if (ts > bestTimestamp) {
                                bestTimestamp = ts;
                                bestRaw = candidateRaw;
                            }
                        } catch {
                            // ignore
                        }
                    }

                    if (bestRaw) {
                        raw = bestRaw;
                        localStorage.setItem(STORAGE_KEY, bestRaw);
                    }
                }
            }

            if (!raw) return;
            const parsed = JSON.parse(raw) as { sessions?: Session[]; currentSessionIndex?: number };
            if (Array.isArray(parsed.sessions) && parsed.sessions.length > 0) {
                const normalized = parsed.sessions.map((s) => ({
                    ...s,
                    favoriteArtifactIds: Array.isArray(s.favoriteArtifactIds) ? s.favoriteArtifactIds : [],
                }));
                setSessions(normalized);
                const idx = typeof parsed.currentSessionIndex === 'number'
                    ? parsed.currentSessionIndex
                    : parsed.sessions.length - 1;
                setCurrentSessionIndex(
                    idx === -1
                        ? -1
                        : Math.min(Math.max(idx, 0), normalized.length - 1)
                );
            }
          } catch (error) {
              console.warn('Failed to load saved sessions', error);
          }
        }, 0);
        return () => window.clearTimeout(loadTimer);
    }, []);

    // Save sessions to localStorage when they change
    useEffect(() => {
        const timeout = window.setTimeout(() => {
            try {
                // If no sessions, clear storage
                if (sessions.length === 0) {
                    localStorage.removeItem(STORAGE_KEY);
                    return;
                }
                const trimmedSessions = sessions.slice(-MAX_SAVED_SESSIONS).map((s) => ({
                    ...s,
                    artifacts: s.artifacts.map((a) => ({
                        ...a,
                        html: a.html.length > MAX_SAVED_CHARS_PER_ARTIFACT
                            ? a.html.slice(0, MAX_SAVED_CHARS_PER_ARTIFACT)
                            : a.html,
                    })),
                }));
                const payload = JSON.stringify({
                    sessions: trimmedSessions,
                    currentSessionIndex: Math.min(currentSessionIndex, trimmedSessions.length - 1)
                });
                localStorage.setItem(STORAGE_KEY, payload);
            } catch (e) {
                console.warn('Failed to save sessions', e);
            }
        }, 400);
        return () => window.clearTimeout(timeout);
    }, [sessions, currentSessionIndex]);

    const currentSession = sessions[currentSessionIndex];

    const clearAllSessions = useCallback(() => {
        localStorage.removeItem(STORAGE_KEY);
        for (let i = localStorage.length - 1; i >= 0; i--) {
            const key = localStorage.key(i);
            if (key && key.startsWith(`${STORAGE_KEY}:`)) localStorage.removeItem(key);
        }
        setSessions([]);
        setCurrentSessionIndex(-1);
    }, []);

    const deleteSession = useCallback((sessionId: string) => {
        setSessions((prev) => {
            const newSessions = prev.filter((s) => s.id !== sessionId);
            // Adjust current index if needed
            const deletedIndex = prev.findIndex((s) => s.id === sessionId);
            let newIndex = currentSessionIndex;
            if (deletedIndex !== -1) {
                if (deletedIndex === currentSessionIndex) {
                    // If deleting current session, move to previous or next
                    newIndex = deletedIndex > 0 ? deletedIndex - 1 : (newSessions.length > 0 ? 0 : -1);
                    setCurrentSessionIndex(newIndex);
                } else if (deletedIndex < currentSessionIndex) {
                    // Shift index down
                    newIndex = currentSessionIndex - 1;
                    setCurrentSessionIndex(newIndex);
                }
            }

            // Save immediately to localStorage (don't wait for effect)
            try {
                if (newSessions.length === 0) {
                    localStorage.removeItem(STORAGE_KEY);
                } else {
                    const trimmed = newSessions.slice(-MAX_SAVED_SESSIONS).map((s) => ({
                        ...s,
                        artifacts: s.artifacts.map((a) => ({
                            ...a,
                            html: a.html.length > MAX_SAVED_CHARS_PER_ARTIFACT
                                ? a.html.slice(0, MAX_SAVED_CHARS_PER_ARTIFACT)
                                : a.html,
                        })),
                    }));
                    localStorage.setItem(STORAGE_KEY, JSON.stringify({
                        sessions: trimmed,
                        currentSessionIndex: Math.min(newIndex, trimmed.length - 1)
                    }));
                }
            } catch (e) {
                console.warn('Failed to save after delete', e);
            }

            return newSessions;
        });
    }, [currentSessionIndex]);

    return {
        sessions,
        setSessions,
        currentSessionIndex,
        setCurrentSessionIndex,
        currentSession,
        clearAllSessions,
        deleteSession,
    };
};
