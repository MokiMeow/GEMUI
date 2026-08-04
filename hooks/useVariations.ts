/**
 * useVariations Hook
 * Handles variation generation with two-step flow:
 * 1. Generate text suggestions
 * 2. Build selected variation
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { createTextClient } from '../services/ai/client';
import type { TextModelId } from '../services/ai/models';
import { createDesignBriefFromPrompt } from '../services/gemini/prompts';
import { FALLBACK_DESIGN_DIRECTIONS, type DesignDirection } from '../services/gemini/schemas';
import { ComponentVariation, VariationSuggestion, Session } from '../types';

interface UseVariationsProps {
    apiKey: string | null;
    modelId: TextModelId;
    currentSession: Session | null;
    focusedArtifactIndex: number | null;
    openApiKeyModal: () => void;
    handleApiError: (error: any) => void;
    onOpenDrawer?: () => void;
}

interface UseVariationsReturn {
    componentVariations: ComponentVariation[];
    setComponentVariations: Dispatch<SetStateAction<ComponentVariation[]>>;
    variationSuggestions: VariationSuggestion[];
    setVariationSuggestions: Dispatch<SetStateAction<VariationSuggestion[]>>;
    buildingVariation: string | null;
    isLoadingVariations: boolean;
    handleGenerateVariations: () => Promise<void>;
    buildVariation: (suggestion: VariationSuggestion) => Promise<void>;
}

export const useVariations = ({
    apiKey,
    modelId,
    currentSession,
    focusedArtifactIndex,
    openApiKeyModal,
    handleApiError,
    onOpenDrawer,
}: UseVariationsProps): UseVariationsReturn => {
    const [componentVariations, setComponentVariations] = useState<ComponentVariation[]>([]);
    const [variationSuggestions, setVariationSuggestions] = useState<VariationSuggestion[]>([]);
    const [buildingVariation, setBuildingVariation] = useState<string | null>(null);
    const [isLoadingVariations, setIsLoadingVariations] = useState(false);
    const requestControllerRef = useRef<AbortController | null>(null);

    useEffect(() => () => requestControllerRef.current?.abort(), []);

    // Step 1: Generate suggestions
    const handleGenerateVariations = useCallback(async () => {
        if (!currentSession || focusedArtifactIndex === null) return;

        if (!apiKey) {
            openApiKeyModal();
            return;
        }

        setIsLoadingVariations(true);
        setComponentVariations([]);
        setVariationSuggestions([]);
        setBuildingVariation(null);
        onOpenDrawer?.();
        requestControllerRef.current?.abort();
        const controller = new AbortController();
        requestControllerRef.current = controller;

        try {
            const client = createTextClient({ modelId, apiKey });
            const brief = createDesignBriefFromPrompt(currentSession.prompt);
            let directions: DesignDirection[];
            try {
                directions = await client.planDirections(brief, [], controller.signal);
            } catch (error) {
                if (controller.signal.aborted) throw error;
                directions = [...FALLBACK_DESIGN_DIRECTIONS];
            }
            if (!controller.signal.aborted) {
                setVariationSuggestions(directions.map((direction) => ({
                    name: direction.name,
                    description: `${direction.rationale} ${direction.signature}`,
                })));
            }
        } catch (e: any) {
            if (!controller.signal.aborted) handleApiError(e);
        } finally {
            if (requestControllerRef.current === controller) requestControllerRef.current = null;
            setIsLoadingVariations(false);
        }
    }, [currentSession, focusedArtifactIndex, apiKey, modelId, openApiKeyModal, handleApiError, onOpenDrawer]);

    // Step 2: Build selected variation
    const buildVariation = useCallback(async (suggestion: VariationSuggestion) => {
        if (!currentSession || focusedArtifactIndex === null) return;

        if (!apiKey) {
            openApiKeyModal();
            return;
        }

        setBuildingVariation(suggestion.name);
        setIsLoadingVariations(true);
        requestControllerRef.current?.abort();
        const controller = new AbortController();
        requestControllerRef.current = controller;

        try {
            const artifact = currentSession.artifacts[focusedArtifactIndex];
            if (!artifact) return;
            const client = createTextClient({ modelId, apiKey });
            const brief = createDesignBriefFromPrompt(currentSession.prompt);
            const direction: DesignDirection = {
                ...FALLBACK_DESIGN_DIRECTIONS[0],
                name: suggestion.name,
                rationale: suggestion.description,
                signature: suggestion.description,
            };
            const html = await client.generateVariation({
                brief,
                direction,
                references: [],
                currentHtml: artifact.html,
                instruction: `Apply the ${suggestion.name} direction: ${suggestion.description}`,
                memory: (currentSession.memory || []).map((entry) => entry.text),
            }, controller.signal);

            if (html && !controller.signal.aborted) {
                setComponentVariations([{ name: suggestion.name, html }]);
            }
        } catch (e: any) {
            if (!controller.signal.aborted) handleApiError(e);
        } finally {
            if (requestControllerRef.current === controller) requestControllerRef.current = null;
            setIsLoadingVariations(false);
            setBuildingVariation(null);
        }
    }, [currentSession, focusedArtifactIndex, apiKey, modelId, openApiKeyModal, handleApiError]);

    return {
        componentVariations,
        setComponentVariations,
        variationSuggestions,
        setVariationSuggestions,
        buildingVariation,
        isLoadingVariations,
        handleGenerateVariations,
        buildVariation,
    };
};

export default useVariations;
