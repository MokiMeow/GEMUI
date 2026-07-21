/**
 * useVariations Hook
 * Handles variation generation with two-step flow:
 * 1. Generate text suggestions
 * 2. Build selected variation
 */

import { useState, useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { createGenAI } from '../utils/genai';
import { ComponentVariation, VariationSuggestion, Session } from '../types';

interface UseVariationsProps {
    apiKey: string | null;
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

        try {
            const ai = await createGenAI(apiKey);

            const prompt = `
You are a master UI/UX designer. Suggest 4 RADICAL CONCEPTUAL VARIATIONS for: "${currentSession.prompt}".

**STRICT IP SAFEGUARD:** No names of artists. Use physical and material metaphors.

**YOUR TASK:**
Generate 4 unique design direction ideas. For each:
- Create a short evocative name (2-4 words)
- Write a brief description (15-25 words) of the visual style, materials, and mood

Return ONLY a raw JSON array: [{ "name": "Style Name", "description": "Brief visual description..." }]
        `.trim();

            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: [{ parts: [{ text: prompt }], role: 'user' }],
                config: { temperature: 1.2 }
            });

            const text = response.text || '[]';
            const jsonMatch = text.match(/\[[\s\S]*\]/);
            if (!jsonMatch) throw new Error('Failed to parse suggestions.');
            const parsed = JSON.parse(jsonMatch[0]) as Array<{ name?: string; description?: string }>;
            const cleaned = (Array.isArray(parsed) ? parsed : [])
                .filter((v) => typeof v?.name === 'string' && typeof v?.description === 'string')
                .slice(0, 4)
                .map((v) => ({ name: v.name as string, description: v.description as string }));
            setVariationSuggestions(cleaned);
        } catch (e: any) {
            handleApiError(e);
        } finally {
            setIsLoadingVariations(false);
        }
    }, [currentSession, focusedArtifactIndex, apiKey, openApiKeyModal, handleApiError, onOpenDrawer]);

    // Step 2: Build selected variation
    const buildVariation = useCallback(async (suggestion: VariationSuggestion) => {
        if (!currentSession || focusedArtifactIndex === null) return;

        if (!apiKey) {
            openApiKeyModal();
            return;
        }

        setBuildingVariation(suggestion.name);
        setIsLoadingVariations(true);

        try {
            const ai = await createGenAI(apiKey);

            const prompt = `
You are Flash UI. Create a stunning, high-fidelity UI component for: "${currentSession.prompt}".

**DESIGN DIRECTION: ${suggestion.name}**
${suggestion.description}

**VISUAL EXECUTION RULES:**
1. Fully embrace the specified design direction in every CSS choice
2. Use high-quality web fonts and bold typography
3. Include subtle, high-performance CSS animations
4. Be bold with negative space and hierarchy
5. No artist names or trademarks

Return ONLY RAW HTML. No markdown fences.
        `.trim();

            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: [{ parts: [{ text: prompt }], role: 'user' }],
            });

            let html = (response.text || '').trim();
            if (html.startsWith('```html')) html = html.substring(7).trimStart();
            if (html.startsWith('```')) html = html.substring(3).trimStart();
            if (html.endsWith('```')) html = html.substring(0, html.length - 3).trimEnd();

            if (html) {
                setComponentVariations([{ name: suggestion.name, html }]);
            }
        } catch (e: any) {
            handleApiError(e);
        } finally {
            setIsLoadingVariations(false);
            setBuildingVariation(null);
        }
    }, [currentSession, focusedArtifactIndex, apiKey, openApiKeyModal, handleApiError]);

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
