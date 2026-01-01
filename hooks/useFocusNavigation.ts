import { useCallback, useMemo } from 'react';
import { Session } from '../types';

export const useFocusNavigation = (params: {
    hasStarted: boolean;
    sessions: Session[];
    currentSessionIndex: number;
    setCurrentSessionIndex: (index: number) => void;
    focusedArtifactIndex: number | null;
    setFocusedArtifactIndex: (index: number | null) => void;
}) => {
    const {
        hasStarted,
        sessions,
        currentSessionIndex,
        setCurrentSessionIndex,
        focusedArtifactIndex,
        setFocusedArtifactIndex,
    } = params;

    const nextItem = useCallback(() => {
        if (focusedArtifactIndex !== null) {
            if (focusedArtifactIndex < 2) setFocusedArtifactIndex(focusedArtifactIndex + 1);
        } else {
            if (currentSessionIndex < sessions.length - 1) setCurrentSessionIndex(currentSessionIndex + 1);
        }
    }, [currentSessionIndex, focusedArtifactIndex, sessions.length, setCurrentSessionIndex, setFocusedArtifactIndex]);

    const prevItem = useCallback(() => {
        if (focusedArtifactIndex !== null) {
            if (focusedArtifactIndex > 0) setFocusedArtifactIndex(focusedArtifactIndex - 1);
        } else {
            if (currentSessionIndex > 0) setCurrentSessionIndex(currentSessionIndex - 1);
        }
    }, [currentSessionIndex, focusedArtifactIndex, sessions.length, setCurrentSessionIndex, setFocusedArtifactIndex]);

    const { canGoBack, canGoForward } = useMemo(() => {
        let back = false;
        let forward = false;
        if (hasStarted) {
            const currentSession = sessions[currentSessionIndex];
            if (focusedArtifactIndex !== null) {
                back = focusedArtifactIndex > 0;
                forward = focusedArtifactIndex < (currentSession?.artifacts.length || 0) - 1;
            } else {
                back = currentSessionIndex > 0;
                forward = currentSessionIndex < sessions.length - 1;
            }
        }
        return { canGoBack: back, canGoForward: forward };
    }, [currentSessionIndex, focusedArtifactIndex, hasStarted, sessions]);

    return { nextItem, prevItem, canGoBack, canGoForward };
};

