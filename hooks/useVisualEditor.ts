/**
 * Visual Editor Hook
 * Handles visual editing state and operations
 */

import React, { useState, useCallback, useRef } from 'react';
import { Session } from '../types';
import {
    setTextById,
    setUserStyles,
    deleteById,
    ensureStableIdsAndUserStyle,
    buildLayers,
    LayerNode,
} from '../flashHtml';

export interface VisualSelection {
    artifactId: string;
    flashId: string;
    tagName: string;
    textContent: string;
    outerHTML: string;
    computedStyle: Record<string, string>;
}

export interface VisualEditDraft {
    textContent: string;
    color: string;
    backgroundColor: string;
    fontSize: string;
    padding: string;
    margin: string;
    borderRadius: string;
}

interface HistoryEntry {
    past: string[];
    future: string[];
}

const defaultEditDraft: VisualEditDraft = {
    textContent: '',
    color: '',
    backgroundColor: '',
    fontSize: '',
    padding: '',
    margin: '',
    borderRadius: '',
};

interface UseVisualEditorProps {
    currentSession: Session | null;
    focusedArtifactIndex: number | null;
    setSessions: React.Dispatch<React.SetStateAction<Session[]>>;
    showToast: (message: string) => void;
    postToFocusedIframe: (message: any) => void;
}

export const useVisualEditor = ({
    currentSession,
    focusedArtifactIndex,
    setSessions,
    showToast,
    postToFocusedIframe,
}: UseVisualEditorProps) => {
    // Visual editing state
    const [visualSelection, setVisualSelection] = useState<VisualSelection | null>(null);
    const [visualAiPrompt, setVisualAiPrompt] = useState('');
    const [visualXrayEnabled, setVisualXrayEnabled] = useState(false);
    const [visualLayers, setVisualLayers] = useState<LayerNode[]>([]);
    const [visualEditDraft, setVisualEditDraft] = useState<VisualEditDraft>(defaultEditDraft);

    // History for undo/redo
    const historyRef = useRef<Map<string, HistoryEntry>>(new Map());
    const [historyAvailability, setHistoryAvailability] = useState<Record<string, { canUndo: boolean; canRedo: boolean }>>({});

    const focusedArtifact = currentSession && focusedArtifactIndex !== null
        ? currentSession.artifacts[focusedArtifactIndex]
        : null;

    const updateHistoryAvailability = useCallback((artifactId: string, entry: HistoryEntry) => {
        setHistoryAvailability((previous) => ({
            ...previous,
            [artifactId]: {
                canUndo: entry.past.length > 0,
                canRedo: entry.future.length > 0,
            },
        }));
    }, []);

    // Push current state to history before making changes
    const pushHistory = useCallback((artifactId: string, html: string) => {
        const entry = historyRef.current.get(artifactId) || { past: [], future: [] };
        entry.past.push(html);
        if (entry.past.length > 25) entry.past.shift();
        entry.future = [];
        historyRef.current.set(artifactId, entry);
        updateHistoryAvailability(artifactId, entry);
    }, [updateHistoryAvailability]);

    // Apply new HTML to an artifact
    const applyArtifactHtml = useCallback((artifactId: string, nextHtml: string) => {
        if (!currentSession) return;
        const current = currentSession.artifacts.find((a) => a.id === artifactId);
        if (!current) return;
        pushHistory(artifactId, current.html);
        setSessions((prev) =>
            prev.map((s) =>
                s.id === currentSession.id
                    ? { ...s, artifacts: s.artifacts.map((a) => (a.id === artifactId ? { ...a, html: nextHtml, status: 'complete' as const } : a)) }
                    : s
            )
        );
    }, [currentSession, pushHistory, setSessions]);

    // Undo/Redo state
    const focusedHistory = focusedArtifact ? historyAvailability[focusedArtifact.id] : undefined;
    const canUndo = focusedHistory?.canUndo ?? false;
    const canRedo = focusedHistory?.canRedo ?? false;

    const undoVisual = useCallback(() => {
        if (!focusedArtifact || !currentSession) return;
        const entry = historyRef.current.get(focusedArtifact.id);
        if (!entry || entry.past.length === 0) return;
        const prevHtml = entry.past.pop() as string;
        entry.future.push(focusedArtifact.html);
        historyRef.current.set(focusedArtifact.id, entry);
        updateHistoryAvailability(focusedArtifact.id, entry);
        setSessions((prev) =>
            prev.map((s) =>
                s.id === currentSession.id
                    ? { ...s, artifacts: s.artifacts.map((a) => (a.id === focusedArtifact.id ? { ...a, html: prevHtml, status: 'complete' as const } : a)) }
                    : s
            )
        );
    }, [focusedArtifact, currentSession, setSessions, updateHistoryAvailability]);

    const redoVisual = useCallback(() => {
        if (!focusedArtifact || !currentSession) return;
        const entry = historyRef.current.get(focusedArtifact.id);
        if (!entry || entry.future.length === 0) return;
        const nextHtml = entry.future.pop() as string;
        entry.past.push(focusedArtifact.html);
        historyRef.current.set(focusedArtifact.id, entry);
        updateHistoryAvailability(focusedArtifact.id, entry);
        setSessions((prev) =>
            prev.map((s) =>
                s.id === currentSession.id
                    ? { ...s, artifacts: s.artifacts.map((a) => (a.id === focusedArtifact.id ? { ...a, html: nextHtml, status: 'complete' as const } : a)) }
                    : s
            )
        );
    }, [focusedArtifact, currentSession, setSessions, updateHistoryAvailability]);

    // Delete selected element
    const deleteSelected = useCallback(() => {
        if (!visualSelection || !focusedArtifact || visualSelection.artifactId !== focusedArtifact.id) return;
        const updated = deleteById(focusedArtifact.html, visualSelection.flashId);
        if (!updated) return showToast('Could not delete');
        applyArtifactHtml(focusedArtifact.id, updated);
        setVisualSelection(null);
        postToFocusedIframe({ type: 'flashui:clear-selection', artifactId: focusedArtifact.id });
        showToast('Deleted');
    }, [visualSelection, focusedArtifact, applyArtifactHtml, showToast, postToFocusedIframe]);

    // Apply text changes from draft
    const applyDraftText = useCallback(() => {
        if (!visualSelection || !focusedArtifact || visualSelection.artifactId !== focusedArtifact.id) return;
        const updated = setTextById(focusedArtifact.html, visualSelection.flashId, visualEditDraft.textContent);
        if (!updated) return showToast('Could not apply');
        applyArtifactHtml(focusedArtifact.id, updated);
        showToast('Applied');
    }, [visualSelection, focusedArtifact, visualEditDraft.textContent, applyArtifactHtml, showToast]);

    // Apply style changes from draft
    const applyDraftStyles = useCallback(() => {
        if (!visualSelection || !focusedArtifact || visualSelection.artifactId !== focusedArtifact.id) return;
        const updated = setUserStyles(focusedArtifact.html, visualSelection.flashId, {
            color: visualEditDraft.color || '',
            'background-color': visualEditDraft.backgroundColor || '',
            'font-size': visualEditDraft.fontSize || '',
            padding: visualEditDraft.padding || '',
            margin: visualEditDraft.margin || '',
            'border-radius': visualEditDraft.borderRadius || '',
        });
        if (!updated) return showToast('Could not apply');
        applyArtifactHtml(focusedArtifact.id, updated);
        showToast('Applied');
    }, [visualSelection, focusedArtifact, visualEditDraft, applyArtifactHtml, showToast]);

    // Prepare HTML when entering visual mode
    const prepareForVisualMode = useCallback(() => {
        if (!currentSession || focusedArtifactIndex === null) return;
        const artifact = currentSession.artifacts[focusedArtifactIndex];
        const normalized = ensureStableIdsAndUserStyle(artifact.html);
        if (normalized !== artifact.html) {
            setSessions((prev) =>
                prev.map((s) =>
                    s.id === currentSession.id
                        ? { ...s, artifacts: s.artifacts.map((a) => (a.id === artifact.id ? { ...a, html: normalized, status: 'complete' as const } : a)) }
                        : s
                )
            );
        }
    }, [currentSession, focusedArtifactIndex, setSessions]);

    // Build layer hierarchy
    const updateLayers = useCallback(() => {
        if (!focusedArtifact) {
            setVisualLayers([]);
            return;
        }
        setVisualLayers(buildLayers(focusedArtifact.html));
    }, [focusedArtifact]);

    // Clear visual state
    const clearVisualState = useCallback(() => {
        if (visualSelection?.artifactId) {
            postToFocusedIframe({ type: 'flashui:clear-selection', artifactId: visualSelection.artifactId });
        }
        setVisualSelection(null);
        setVisualXrayEnabled(false);
        setVisualAiPrompt('');
        setVisualEditDraft(defaultEditDraft);
    }, [visualSelection, postToFocusedIframe]);

    // Update draft when selection changes
    const updateDraftFromSelection = useCallback((selection: VisualSelection) => {
        setVisualEditDraft({
            textContent: selection.textContent,
            color: selection.computedStyle?.color || '',
            backgroundColor: selection.computedStyle?.['background-color'] || '',
            fontSize: selection.computedStyle?.['font-size'] || '',
            padding: selection.computedStyle?.padding || '',
            margin: selection.computedStyle?.margin || '',
            borderRadius: selection.computedStyle?.['border-radius'] || '',
        });
    }, []);

    return {
        // State
        visualSelection,
        setVisualSelection,
        visualAiPrompt,
        setVisualAiPrompt,
        visualXrayEnabled,
        setVisualXrayEnabled,
        visualLayers,
        setVisualLayers,
        visualEditDraft,
        setVisualEditDraft,

        // Computed
        canUndo,
        canRedo,

        // Actions
        applyArtifactHtml,
        undoVisual,
        redoVisual,
        deleteSelected,
        applyDraftText,
        applyDraftStyles,
        prepareForVisualMode,
        updateLayers,
        clearVisualState,
        updateDraftFromSelection,
    };
};
