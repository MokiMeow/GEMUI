/**
 * Design Generation Hook
 * Handles AI-powered UI generation with streaming support
 */

import React, { useCallback, useRef } from 'react';
import { Artifact, Session } from '../types';
import { generateId } from '../utils';
import { createGenAI } from '../utils/genai';
import { ThemePreset } from '../constants/themes';

interface ReferenceImage {
    base64: string;
    mimeType: string;
    name: string;
}

interface UseDesignGenerationProps {
    apiKey: string;
    sessions: Session[];
    selectedTheme: ThemePreset;
    referenceImages: ReferenceImage[];
    setSessions: React.Dispatch<React.SetStateAction<Session[]>>;
    setCurrentSessionIndex: (index: number) => void;
    setFocusedArtifactIndex: (index: number | null) => void;
    setMode: (mode: 'chat' | 'visual') => void;
    setIsNewDesignMode: (value: boolean) => void;
    openApiKeyModal: () => void;
    handleApiError: (error: any) => void;
    showToast: (message: string) => void;
}

interface UseDesignGenerationReturn {
    isLoading: boolean;
    setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
    handleSendMessage: (manualPrompt?: string) => Promise<void>;
    stopGeneration: () => void;
}

export const useDesignGeneration = (
    props: UseDesignGenerationProps,
    inputValue: string,
    setInputValue: (value: string) => void,
    isLoading: boolean,
    setIsLoading: React.Dispatch<React.SetStateAction<boolean>>,
    inputRef: React.RefObject<HTMLInputElement | HTMLTextAreaElement>
): Omit<UseDesignGenerationReturn, 'isLoading' | 'setIsLoading'> => {
    const {
        apiKey,
        sessions,
        selectedTheme,
        referenceImages,
        setSessions,
        setCurrentSessionIndex,
        setFocusedArtifactIndex,
        setMode,
        setIsNewDesignMode,
        openApiKeyModal,
        handleApiError,
        showToast,
    } = props;

    const activeGenerationIdRef = useRef<string | null>(null);

    const handleSendMessage = useCallback(async (manualPrompt?: string) => {
        const promptToUse = manualPrompt || inputValue;
        const trimmedInput = promptToUse.trim();

        if (!trimmedInput || isLoading) return;
        if (!manualPrompt) setInputValue('');

        if (!apiKey) {
            openApiKeyModal();
            return;
        }

        setIsLoading(true);
        const baseTime = Date.now();
        const sessionId = generateId();
        activeGenerationIdRef.current = sessionId;

        const placeholderArtifacts: Artifact[] = Array(3).fill(null).map((_, i) => ({
            id: `${sessionId}_${i}`,
            styleName: 'Designing...',
            html: '',
            status: 'streaming' as const,
        }));

        const newSession: Session = {
            id: sessionId,
            prompt: trimmedInput,
            timestamp: baseTime,
            artifacts: placeholderArtifacts
        };

        setSessions(prev => [...prev, newSession]);
        setCurrentSessionIndex(sessions.length);
        setFocusedArtifactIndex(null);
        setMode('chat');
        setIsNewDesignMode(false);

        try {
            const ai = await createGenAI(apiKey);

            const themeInstruction = selectedTheme.id !== 'default'
                ? `Use the "${selectedTheme.name}" color theme with these colors: ${selectedTheme.colors.join(', ')}. ${selectedTheme.description}.`
                : '';

            const stylePrompt = `Generate 3 distinct, highly evocative design directions for: "${trimmedInput}".
${themeInstruction}
**STRICT IP SAFEGUARD:** Never use artist or brand names. Use physical and material metaphors.
Return ONLY a raw JSON array of 3 creative names (e.g. ["Tactile Risograph Press", "Kinetic Silhouette Balance", "Primary Pigment Gridwork"]).`;

            const styleContents: any[] = [{ role: 'user', parts: [{ text: stylePrompt }] }];
            referenceImages.slice(0, 4).forEach((img) => {
                if (img?.base64 && img?.mimeType) {
                    styleContents[0].parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } });
                }
            });

            const styleResponse = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: styleContents
            });

            let generatedStyles: string[] = [];
            const styleText = styleResponse.text || '[]';
            const jsonMatch = styleText.match(/\[[\s\S]*\]/);
            if (jsonMatch) {
                try {
                    generatedStyles = JSON.parse(jsonMatch[0]);
                } catch {
                    // The fallback directions below keep generation usable.
                }
            }
            if (!generatedStyles || generatedStyles.length < 3) {
                generatedStyles = ["Primary Pigment Gridwork", "Tactile Risograph Layering", "Kinetic Silhouette Balance"];
            }
            generatedStyles = generatedStyles.slice(0, 3);

            setSessions(prev => prev.map(s => s.id !== sessionId ? s : {
                ...s,
                artifacts: s.artifacts.map((art, i) => ({ ...art, styleName: generatedStyles[i] }))
            }));

            const generateArtifact = async (artifact: Artifact, styleInstruction: string) => {
                try {
                    const prompt = `
You are Flash UI. Create a stunning, high-fidelity UI component for: "${trimmedInput}".

**CONCEPTUAL DIRECTION: ${styleInstruction}**
${themeInstruction ? `**COLOR THEME: ${themeInstruction}**` : ''}

**VISUAL EXECUTION RULES:**
1. **Materiality**: Use the specified metaphor to drive every CSS choice. (e.g. if Risograph, use \`feTurbulence\` for grain and \`mix-blend-mode: multiply\` for ink layering).
2. **Typography**: Use high-quality web fonts. Pair a bold sans-serif with a refined monospace for data.
3. **Motion**: Include subtle, high-performance CSS/JS animations (hover transitions, entry reveals).
4. **IP SAFEGUARD**: No artist names or trademarks.
5. **Layout**: Be bold with negative space and hierarchy. Avoid generic cards.

Return ONLY RAW HTML. No markdown fences.
          `.trim();

                    const contents: any[] = [{ parts: [{ text: prompt }], role: "user" }];
                    referenceImages.slice(0, 4).forEach((img) => {
                        if (img?.base64 && img?.mimeType) {
                            contents[0].parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } });
                        }
                    });

                    const responseStream = await ai.models.generateContentStream({
                        model: 'gemini-3-flash-preview',
                        contents,
                    });

                    let accumulatedHtml = '';
                    let lastUiUpdate = 0;
                    for await (const chunk of responseStream) {
                        if (activeGenerationIdRef.current !== sessionId) return;
                        const text = chunk.text;
                        if (typeof text === 'string') {
                            accumulatedHtml += text;
                            const now = Date.now();
                            if (now - lastUiUpdate > 50) {
                                lastUiUpdate = now;
                                setSessions(prev => prev.map(sess =>
                                    sess.id === sessionId ? {
                                        ...sess,
                                        artifacts: sess.artifacts.map(art =>
                                            art.id === artifact.id ? { ...art, html: accumulatedHtml } : art
                                        )
                                    } : sess
                                ));
                            }
                        }
                    }

                    if (activeGenerationIdRef.current !== sessionId) return;
                    let finalHtml = accumulatedHtml.trim();
                    if (finalHtml.startsWith('```html')) finalHtml = finalHtml.substring(7).trimStart();
                    if (finalHtml.startsWith('```')) finalHtml = finalHtml.substring(3).trimStart();
                    if (finalHtml.endsWith('```')) finalHtml = finalHtml.substring(0, finalHtml.length - 3).trimEnd();

                    setSessions(prev => prev.map(sess =>
                        sess.id === sessionId ? {
                            ...sess,
                            artifacts: sess.artifacts.map(art =>
                                art.id === artifact.id ? { ...art, html: finalHtml, status: finalHtml ? 'complete' : 'error' } : art
                            )
                        } : sess
                    ));
                } catch (e: any) {
                    setSessions(prev => prev.map(sess =>
                        sess.id === sessionId ? {
                            ...sess,
                            artifacts: sess.artifacts.map(art =>
                                art.id === artifact.id ? { ...art, html: `<div style="color: #ff6b6b; padding: 20px;">Error: ${e.message}</div>`, status: 'error' } : art
                            )
                        } : sess
                    ));
                }
            };

            await Promise.all(placeholderArtifacts.map((art, i) => generateArtifact(art, generatedStyles[i])));

        } catch (e: any) {
            handleApiError(e);
            setSessions(prev => prev.map(sess =>
                sess.id === sessionId ? {
                    ...sess,
                    artifacts: sess.artifacts.map(art => (
                        art.status === 'streaming'
                            ? { ...art, html: `<div style="color: #ff6b6b; padding: 20px; font-family: system-ui;">Generation failed. Please try again.</div>`, status: 'error' as const }
                            : art
                    ))
                } : sess
            ));
        } finally {
            if (activeGenerationIdRef.current === sessionId) {
                activeGenerationIdRef.current = null;
                setIsLoading(false);
            }
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [inputValue, isLoading, apiKey, sessions.length, referenceImages, selectedTheme, openApiKeyModal, handleApiError, setSessions, setCurrentSessionIndex, setFocusedArtifactIndex, setMode, setIsNewDesignMode, setInputValue, setIsLoading, inputRef]);

    const stopGeneration = useCallback(() => {
        const generationId = activeGenerationIdRef.current;
        activeGenerationIdRef.current = null;
        setIsLoading(false);
        if (generationId) {
            setSessions(prev => prev.map(sess =>
                sess.id === generationId ? {
                    ...sess,
                    artifacts: sess.artifacts.map(a =>
                        a.status === 'streaming' ? { ...a, status: 'error' as const, html: a.html || '<div style="padding:16px;color:#a1a1aa;">Stopped.</div>' } : a
                    )
                } : sess
            ));
        }
        showToast('Stopped');
    }, [setSessions, setIsLoading, showToast]);

    return {
        handleSendMessage,
        stopGeneration,
    };
};
