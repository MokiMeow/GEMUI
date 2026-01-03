/**
 * Flash UI - Main Application Component
 * @license SPDX-License-Identifier: Apache-2.0
 * Created by Mohith | Original concept by Ammaar
 */

import { GoogleGenAI } from '@google/genai';
import React, { useState, useCallback, useEffect, useRef } from 'react';
import type { GeneratedImage, ImageGenAspectRatio, ImageGenModel, ImageGenResolution } from './components/ImageGeneratorPanel';

// Types
import { Artifact, Session, ComponentVariation, VariationSuggestion } from './types';
import { VisualSelection } from './visualEditor';

// Constants
import {
    THEME_PRESETS,
    ThemePreset,
    STYLE_CHIPS,
    StyleChip,
    INITIAL_PLACEHOLDERS,
} from './constants/index';

// Hooks
import { useToast, useApiKey, useSessionStorage, useErrorModal, useFocusNavigation, useKeyboardShortcuts, useOutsideClickClose } from './hooks';

// Utils
import { generateId } from './utils';
import { downloadHtml, downloadTextFile, copyToClipboard, downloadBatchAsZip } from './utils/download';
import { convertToReact, convertToVue, convertToTailwind, convertToShadcn, convertToMUI, convertToChakra, openInCodeSandbox, openInStackBlitz } from './utils/convert';
import { generateShortShareUrl, parseSharedDesignFromUrl, clearShareFromUrl } from './utils/share';
import { formatTokensAsCss, formatTokensAsJson, downloadTokensAsCss, downloadTokensAsJson } from './utils/designSystem';
import { analyzeArtifactHtml } from './artifactTools';

// Components
import {
    ArtifactCard,
    DottedGlowBackground,
    SideDrawer,
    Header,
    ActionMenu,
    StyleChipsPanel,
    ThemeDropdown,
    Toast,
    EmptyState,
    CreditsFooter,
    VisualSidebar,
    ImageGeneratorPanel,
    InputOptionsMenu,
    ApiKeyModal,
    ErrorModal,
    KeyboardShortcutsModal,
    ThinkingIcon,
    ArrowLeftIcon,
    ArrowRightIcon,
    ArrowUpIcon,
    StopIcon,
    EditIcon,
    StarIcon,
    DownloadIcon,
    CodeIcon,
} from './components';

// Utilities
import { injectVisualEditor } from './visualEditor';
import {
    buildLayers,
    ensureStableIdsAndUserStyle,
    setTextById,
    setUserStyles,
    deleteById,
    replaceOuterHtmlById,
    LayerNode,
} from './flashHtml';

// Icons for input bar
const PlusIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
);

export default function App() {
    // Session management
    const {
        sessions,
        setSessions,
        currentSessionIndex,
        setCurrentSessionIndex,
        currentSession,
        clearAllSessions,
        deleteSession,
    } = useSessionStorage();

    // Toast notifications
    const { message: toastMessage, showToast } = useToast();

    // API key management
    const {
        apiKey,
        hasKey: hasApiKey,
        showModal: showApiKeyModal,
        inputValue: apiKeyInput,
        setInputValue: setApiKeyInput,
        saveKey: saveApiKey,
        clearKey: clearApiKey,
        openModal: openApiKeyModal,
        closeModal: closeApiKeyModal,
    } = useApiKey();

    // Error modal
    const { errorModal, hideError, handleApiError } = useErrorModal();

    // UI State
    const [focusedArtifactIndex, setFocusedArtifactIndex] = useState<number | null>(null);
    const [inputValue, setInputValue] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const lastPromptRef = useRef<string>('');
    const [placeholderIndex, setPlaceholderIndex] = useState(0);
    const [placeholders, setPlaceholders] = useState<string[]>(INITIAL_PLACEHOLDERS);
    const [mode, setMode] = useState<'chat' | 'visual'>('chat');
    const [isNewDesignMode, setIsNewDesignMode] = useState<boolean>(false);

    // Drawer state
    const [drawerState, setDrawerState] = useState<{
        isOpen: boolean;
        mode: 'code' | 'variations' | 'history' | 'export' | 'inspect' | 'images' | null;
        title: string;
        data: any;
    }>({ isOpen: false, mode: null, title: '', data: null });

    // Feature states
    const [selectedTheme, setSelectedTheme] = useState<ThemePreset>(THEME_PRESETS[0]);
    const [themeDropdownOpen, setThemeDropdownOpen] = useState<boolean>(false);
    const [showStyleChips, setShowStyleChips] = useState<boolean>(false);
    const [exportDropdownOpen, setExportDropdownOpen] = useState<boolean>(false);
    const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
    const [showShortcutsModal, setShowShortcutsModal] = useState<boolean>(false);
    const [previewImage, setPreviewImage] = useState<{ dataUrl: string; name: string } | null>(null);

    // Visual editing state
    const [visualSelection, setVisualSelection] = useState<VisualSelection | null>(null);
    const [visualAiPrompt, setVisualAiPrompt] = useState<string>('');
    const [visualXrayEnabled, setVisualXrayEnabled] = useState<boolean>(false);
    const [visualLayers, setVisualLayers] = useState<LayerNode[]>([]);
    const [visualEditDraft, setVisualEditDraft] = useState({
        textContent: '',
        color: '',
        backgroundColor: '',
        fontSize: '',
        fontWeight: '',
        padding: '',
        margin: '',
        borderRadius: '',
        border: '',
        opacity: '',
    });

    // Reference images
    const [referenceImages, setReferenceImages] = useState<Array<{
        id: string;
        dataUrl: string;
        mimeType: string;
        base64: string;
        name: string;
    }>>([]);

    // Other state
    const [componentVariations, setComponentVariations] = useState<ComponentVariation[]>([]);
    const [variationSuggestions, setVariationSuggestions] = useState<VariationSuggestion[]>([]);
    const [buildingVariation, setBuildingVariation] = useState<string | null>(null);
    const [historyQuery, setHistoryQuery] = useState<string>('');
    const [favoritesOnly, setFavoritesOnly] = useState<boolean>(false);
    const [pendingFigmaExport, setPendingFigmaExport] = useState<boolean>(false);
    const [sharePreview, setSharePreview] = useState<{ html: string; prompt: string; styleName: string } | null>(null);
    const [shareUrl, setShareUrl] = useState<string | null>(null);
    const [isCreatingShareLink, setIsCreatingShareLink] = useState(false);

    // Image generation (Gemini Image models)
    const [imageGenPrompt, setImageGenPrompt] = useState<string>('');
    const [imageGenModel, setImageGenModel] = useState<ImageGenModel>('gemini-2.5-flash-image');
    const [imageGenAspectRatio, setImageGenAspectRatio] = useState<ImageGenAspectRatio>('16:9');
    const [imageGenResolution, setImageGenResolution] = useState<ImageGenResolution>('2K');
    const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
    const [isImageLoading, setIsImageLoading] = useState<boolean>(false);
    const [imageGenError, setImageGenError] = useState<string | null>(null);

    // Refs
    const activeGenerationIdRef = useRef<string | null>(null);
    const historyRef = useRef(new Map<string, { past: string[]; future: string[] }>());
    const inputRef = useRef<HTMLInputElement>(null);
    const gridScrollRef = useRef<HTMLDivElement>(null);
    const focusArtifactByIndex = useCallback((index: number) => setFocusedArtifactIndex(index), []);

    // Computed values
    const hasStarted = (sessions.length > 0 && !isNewDesignMode) || isLoading;
    const focusedArtifact = focusedArtifactIndex !== null ? currentSession?.artifacts[focusedArtifactIndex] : null;
    const visualEditsEnabled = mode === 'visual' && focusedArtifactIndex !== null;

    // Persist "New" state across refresh: if no active session is selected, treat as new design mode.
    useEffect(() => {
        setIsNewDesignMode(currentSessionIndex === -1);
    }, [currentSessionIndex]);

    const isFocusedFavorite = Boolean(
        focusedArtifact &&
        currentSession &&
        Array.isArray(currentSession.favoriteArtifactIds) &&
        currentSession.favoriteArtifactIds.includes(focusedArtifact.id)
    );

    // Focus input on mount
    useEffect(() => { inputRef.current?.focus(); }, []);

    // Load shared design from URL on mount
    useEffect(() => {
        const sharedDesign = parseSharedDesignFromUrl();
        if (sharedDesign) {
            const newSession: Session = {
                id: generateId(),
                prompt: sharedDesign.prompt,
                timestamp: sharedDesign.timestamp,
                artifacts: [{
                    id: generateId(),
                    styleName: sharedDesign.styleName || 'Shared Design',
                    html: sharedDesign.html,
                    status: 'complete',
                }],
            };
            setSessions(prev => [...prev, newSession]);
            setCurrentSessionIndex(sessions.length);
            setFocusedArtifactIndex(0);
            setMode('chat');
            setIsNewDesignMode(false);
            clearShareFromUrl();
            showToast('Loaded shared design');
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Cycle placeholders
    useEffect(() => {
        const interval = setInterval(() => {
            setPlaceholderIndex(prev => (prev + 1) % placeholders.length);
        }, 3000);
        return () => clearInterval(interval);
    }, [placeholders.length]);

    // Mobile scroll fix
    useEffect(() => {
        if (focusedArtifactIndex !== null && window.innerWidth <= 1024) {
            if (gridScrollRef.current) gridScrollRef.current.scrollTop = 0;
            window.scrollTo(0, 0);
        }
    }, [focusedArtifactIndex]);

    // PostMessage handler for visual selection
    const postToFocusedIframe = useCallback((message: any) => {
        try {
            const iframe = document.querySelector<HTMLIFrameElement>('.artifact-card.focused iframe.artifact-iframe');
            if (!iframe?.contentWindow) return false;
            iframe.contentWindow.postMessage(message, '*');
            return true;
        } catch (e) {
            return false;
        }
    }, []);

    // Track ready iframes
    const readyIframesRef = useRef<Set<string>>(new Set());

    // Visual selection listener
    useEffect(() => {
        const onMessage = (e: MessageEvent) => {
            // Handle iframe ready signal
            if (e.data?.type === 'flashui:ready' && e.data?.artifactId) {
                readyIframesRef.current.add(e.data.artifactId);
                // Send current X-ray state to newly ready iframe
                if (visualEditsEnabled && focusedArtifact?.id === e.data.artifactId) {
                    postToFocusedIframe({ type: 'flashui:set-xray', artifactId: e.data.artifactId, enabled: visualXrayEnabled });
                }
            }
            const data = e.data as any;
            if (!data || typeof data !== 'object') return;
            if (data.type === 'flashui:select') {
                const selection = data as VisualSelection & { type: string };
                setVisualSelection({
                    artifactId: selection.artifactId,
                    flashId: selection.flashId || '',
                    tagName: selection.tagName || '',
                    outerHTML: selection.outerHTML || '',
                    textContent: selection.textContent || '',
                    hasElementChildren: Boolean(selection.hasElementChildren),
                    computed: selection.computed || {},
                    box: selection.box,
                });
            }
            if (data.type === 'flashui:export-tree-result') {
                if (!pendingFigmaExport) return;
                setPendingFigmaExport(false);
                const nodes = Array.isArray(data.nodes) ? data.nodes : [];
                downloadTextFile('flashui-figma.json', JSON.stringify({ nodes }, null, 2), 'application/json;charset=utf-8');
                showToast('Downloaded Figma JSON');
            }
        };
        window.addEventListener('message', onMessage);
        return () => window.removeEventListener('message', onMessage);
    }, [pendingFigmaExport, showToast]);

    // Update visual edit draft when selection changes
    useEffect(() => {
        if (!visualSelection) return;
        setVisualEditDraft({
            textContent: visualSelection.textContent || '',
            color: visualSelection.computed?.color || '',
            backgroundColor: visualSelection.computed?.backgroundColor || '',
            fontSize: visualSelection.computed?.fontSize || '',
            fontWeight: visualSelection.computed?.fontWeight || '',
            padding: visualSelection.computed?.padding || '',
            margin: visualSelection.computed?.margin || '',
            borderRadius: visualSelection.computed?.borderRadius || '',
            border: visualSelection.computed?.border || '',
            opacity: visualSelection.computed?.opacity || '',
        });
    }, [visualSelection]);

    // Build layers when in visual mode
    useEffect(() => {
        if (!visualEditsEnabled || !focusedArtifact) return;
        setVisualLayers(buildLayers(focusedArtifact.html));
    }, [visualEditsEnabled, focusedArtifact?.id, focusedArtifact?.html]);

    // Send X-ray toggle to iframe
    useEffect(() => {
        if (!visualEditsEnabled || !focusedArtifact) return;
        // Small delay to ensure iframe is ready
        const timer = setTimeout(() => {
            postToFocusedIframe({ type: 'flashui:set-xray', artifactId: focusedArtifact.id, enabled: visualXrayEnabled });
        }, 50);
        return () => clearTimeout(timer);
    }, [visualEditsEnabled, focusedArtifact?.id, visualXrayEnabled, postToFocusedIframe]);

    // Clear visual state when exiting visual mode
    useEffect(() => {
        if (mode !== 'visual' && visualSelection) {
            if (visualSelection.artifactId) {
                postToFocusedIframe({ type: 'flashui:clear-selection', artifactId: visualSelection.artifactId });
            }
            setVisualSelection(null);
            setVisualLayers([]);
        }
    }, [mode, visualSelection?.artifactId, postToFocusedIframe]);

    const { nextItem, prevItem, canGoBack, canGoForward } = useFocusNavigation({
        hasStarted,
        sessions,
        currentSessionIndex,
        setCurrentSessionIndex,
        focusedArtifactIndex,
        setFocusedArtifactIndex,
    });

    useKeyboardShortcuts({
        drawerIsOpen: drawerState.isOpen,
        dropdownOpen,
        themeDropdownOpen,
        exportDropdownOpen,
        focusedArtifactIndex,
        onCloseDrawer: () => setDrawerState((s) => ({ ...s, isOpen: false })),
        onCloseDropdown: () => setDropdownOpen(false),
        onExitFocus: () => {
            setFocusedArtifactIndex(null);
            setMode('chat');
        },
        onFocusInput: () => inputRef.current?.focus(),
        onPrev: prevItem,
        onNext: nextItem,
        onShowShortcuts: () => setShowShortcutsModal(true),
    });

    useOutsideClickClose({
        dropdownOpen,
        themeDropdownOpen,
        exportDropdownOpen,
        closeDropdown: () => setDropdownOpen(false),
        closeThemeDropdown: () => setThemeDropdownOpen(false),
        closeExportDropdown: () => setExportDropdownOpen(false),
    });

    // Compress image for faster API calls
    const compressImage = (file: File, maxSize = 1024, quality = 0.8): Promise<{ dataUrl: string; base64: string; mimeType: string }> => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let { width, height } = img;

                // Resize if larger than maxSize
                if (width > maxSize || height > maxSize) {
                    if (width > height) {
                        height = Math.round((height * maxSize) / width);
                        width = maxSize;
                    } else {
                        width = Math.round((width * maxSize) / height);
                        height = maxSize;
                    }
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) { reject(new Error('Canvas failed')); return; }
                ctx.drawImage(img, 0, 0, width, height);

                const dataUrl = canvas.toDataURL('image/jpeg', quality);
                const base64 = dataUrl.split(',')[1] || '';
                resolve({ dataUrl, base64, mimeType: 'image/jpeg' });
            };
            img.onerror = () => reject(new Error('Image load failed'));
            img.src = URL.createObjectURL(file);
        });
    };

    // Reference image handlers
    const onReferenceFile = async (file: File | null) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) { showToast('Please select an image'); return; }
        const maxBytes = 20_000_000;
        if (file.size > maxBytes) { showToast('Image too large (max 20MB)'); return; }

        try {
            // Compress image to max 1024px, JPEG quality 0.8 for fast API calls
            const { dataUrl, base64, mimeType } = await compressImage(file, 1024, 0.85);
            const item = { id: generateId(), dataUrl, mimeType, base64, name: file.name || 'reference' };
            setReferenceImages((prev) => [...prev, item].slice(0, 5));
            showToast('Reference added');
        } catch (e) {
            showToast('Failed to process image');
        }
    };

    const removeReference = (id: string) => {
        setReferenceImages((prev) => prev.filter((r) => r.id !== id));
    };

    // Copy helper
    const copyText = useCallback(async (text: string, successMessage: string) => {
        const success = await copyToClipboard(text);
        showToast(success ? successMessage : 'Copy failed');
    }, [showToast]);

    // Generation
    const handleSendMessage = useCallback(async (manualPrompt?: string) => {
        const promptToUse = manualPrompt || inputValue;
        const trimmedInput = promptToUse.trim();

        if (!trimmedInput || isLoading) return;
        lastPromptRef.current = trimmedInput; // Store for retry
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
            status: 'streaming',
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
            const ai = new GoogleGenAI({ apiKey });

            const themeInstruction = selectedTheme.id !== 'default'
                ? `Use the "${selectedTheme.name}" color theme with these colors: ${selectedTheme.colors.join(', ')}. ${selectedTheme.description}.`
                : '';

            const referenceInstruction = referenceImages.length > 0
                ? `**REFERENCE IMAGES PROVIDED:** The user has attached ${referenceImages.length} reference image(s). These images serve TWO purposes:
1. **Style Reference**: Analyze their visual style, colors, layout patterns, and aesthetic to inspire your design.
2. **Content to Include**: If the image appears to be content (photo, logo, avatar, product image), include it directly in the design using a placeholder that represents where it would go.`
                : '';

            const stylePrompt = `Generate 3 distinct, highly evocative design directions for: "${trimmedInput}".
${themeInstruction}
${referenceInstruction}
**STRICT IP SAFEGUARD:** Never use artist or brand names. Use physical and material metaphors.
Return ONLY a raw JSON array of 3 creative names (e.g. ["Tactile Risograph Press", "Kinetic Silhouette Balance", "Primary Pigment Gridwork"]).`;

            const styleContents: any[] = [{ role: 'user', parts: [{ text: stylePrompt }] }];
            referenceImages.slice(0, 4).forEach((img) => {
                if (img?.base64 && img?.mimeType) styleContents[0].parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } });
            });

            const styleResponse = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: styleContents
            });

            let generatedStyles: string[] = [];
            const styleText = styleResponse.text || '[]';
            const jsonMatch = styleText.match(/\[[\s\S]*\]/);
            if (jsonMatch) {
                try { generatedStyles = JSON.parse(jsonMatch[0]); } catch (e) {}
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
                    const imagePlaceholders = referenceImages.slice(0, 4).map((_, i) => `__FLASHUI_IMAGE_${i + 1}__`);
                    const wantsImageEmbedded = /\b(add|include|put|use|with|show)\s+(this|my|the)?\s*(image|photo|picture|logo|pic|avatar|icon)\b/i.test(trimmedInput)
                        || /\b(my|this)\s*(image|photo|picture|logo|pic|avatar)\b/i.test(trimmedInput);
                    const refImageInstruction = referenceImages.length > 0
                        ? wantsImageEmbedded
                            ? `**USER IMAGES:** The user wants their uploaded image(s) INCLUDED in the design. Use these EXACT placeholder values as img src:
${imagePlaceholders.map((p, i) => `   - Image ${i + 1}: src="${p}"`).join('\n')}
These will be replaced with actual images automatically.`
                            : `**REFERENCE IMAGES:** The user provided ${referenceImages.length} reference image(s) for STYLE INSPIRATION ONLY. Analyze their visual style, colors, layout patterns, and typography. Apply this aesthetic to your design. Do NOT include the actual images in the output - just match their style.`
                        : '';

                    const prompt = `
You are Flash UI. Create a stunning, high-fidelity UI component for: "${trimmedInput}".

**CONCEPTUAL DIRECTION: ${styleInstruction}**
${themeInstruction ? `**COLOR THEME: ${themeInstruction}**` : ''}
${refImageInstruction}

**VISUAL EXECUTION RULES:**
1. **Materiality**: Use the specified metaphor to drive every CSS choice. (e.g. if Risograph, use \`feTurbulence\` for grain and \`mix-blend-mode: multiply\` for ink layering).
2. **Typography**: Use high-quality web fonts. Pair a bold sans-serif with a refined monospace for data.
3. **Motion**: Include subtle, high-performance CSS/JS animations (hover transitions, entry reveals).
4. **IP SAFEGUARD**: No artist names or trademarks.
5. **Layout**: Be bold with negative space and hierarchy. Avoid generic cards.
${referenceImages.length > 0 ? '6. **REFERENCE MATCH**: Your design MUST reflect the style, colors, and aesthetic of the provided reference images.' : ''}

Return ONLY RAW HTML. No markdown fences.
          `.trim();

                    const contents: any[] = [{ parts: [{ text: prompt }], role: "user" }];
                    referenceImages.slice(0, 4).forEach((img) => {
                        if (img?.base64 && img?.mimeType) contents[0].parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } });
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

                    // Replace image placeholders with actual image data URLs
                    referenceImages.slice(0, 4).forEach((img, i) => {
                        const placeholder = `__FLASHUI_IMAGE_${i + 1}__`;
                        finalHtml = finalHtml.split(placeholder).join(img.dataUrl);
                    });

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
    }, [inputValue, isLoading, apiKey, sessions.length, referenceImages, selectedTheme, openApiKeyModal, handleApiError, setSessions, setCurrentSessionIndex]);

    const stopGeneration = () => {
        const generationId = activeGenerationIdRef.current;
        activeGenerationIdRef.current = null;
        setIsLoading(false);
        if (generationId) {
            setSessions(prev => prev.map(sess =>
                sess.id === generationId ? {
                    ...sess,
                    artifacts: sess.artifacts.map(a =>
                        a.status === 'streaming' ? { ...a, status: 'error', html: a.html || '<div style="padding:16px;color:#a1a1aa;">Stopped.</div>' } : a
                    )
                } : sess
            ));
        }
        showToast('Stopped');
    };

    const handleSurpriseMe = () => {
        const currentPrompt = placeholders[placeholderIndex];
        setInputValue(currentPrompt);
        handleSendMessage(currentPrompt);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter' && !isLoading) {
            event.preventDefault();
            handleSendMessage();
        } else if (event.key === 'Tab' && !inputValue && !isLoading) {
            event.preventDefault();
            setInputValue(placeholders[placeholderIndex]);
        }
    };

    // Visual editing helpers
    const pushHistory = useCallback((artifactId: string, html: string) => {
        const entry = historyRef.current.get(artifactId) || { past: [], future: [] };
        entry.past.push(html);
        if (entry.past.length > 25) entry.past.shift();
        entry.future = [];
        historyRef.current.set(artifactId, entry);
    }, []);

    const applyArtifactHtml = useCallback((artifactId: string, nextHtml: string) => {
        if (!currentSession) return;
        const current = currentSession.artifacts.find((a) => a.id === artifactId);
        if (!current) return;
        pushHistory(artifactId, current.html);
        setSessions((prev) =>
            prev.map((s) =>
                s.id === currentSession.id
                    ? { ...s, artifacts: s.artifacts.map((a) => (a.id === artifactId ? { ...a, html: nextHtml, status: 'complete' } : a)) }
                    : s
            )
        );
    }, [currentSession, pushHistory, setSessions]);

    const canUndo = focusedArtifact ? (historyRef.current.get(focusedArtifact.id)?.past.length || 0) > 0 : false;
    const canRedo = focusedArtifact ? (historyRef.current.get(focusedArtifact.id)?.future.length || 0) > 0 : false;

    const undoVisual = () => {
        if (!focusedArtifact) return;
        const entry = historyRef.current.get(focusedArtifact.id);
        if (!entry || entry.past.length === 0) return;
        const prevHtml = entry.past.pop() as string;
        entry.future.push(focusedArtifact.html);
        historyRef.current.set(focusedArtifact.id, entry);
        setSessions((prev) =>
            prev.map((s) =>
                s.id === currentSession?.id
                    ? { ...s, artifacts: s.artifacts.map((a) => (a.id === focusedArtifact.id ? { ...a, html: prevHtml, status: 'complete' } : a)) }
                    : s
            )
        );
    };

    const redoVisual = () => {
        if (!focusedArtifact) return;
        const entry = historyRef.current.get(focusedArtifact.id);
        if (!entry || entry.future.length === 0) return;
        const nextHtml = entry.future.pop() as string;
        entry.past.push(focusedArtifact.html);
        historyRef.current.set(focusedArtifact.id, entry);
        setSessions((prev) =>
            prev.map((s) =>
                s.id === currentSession?.id
                    ? { ...s, artifacts: s.artifacts.map((a) => (a.id === focusedArtifact.id ? { ...a, html: nextHtml, status: 'complete' } : a)) }
                    : s
            )
        );
    };

    const deleteSelected = () => {
        if (!visualSelection || !focusedArtifact || visualSelection.artifactId !== focusedArtifact.id) return;
        const updated = deleteById(focusedArtifact.html, visualSelection.flashId);
        if (!updated) return showToast('Could not delete');
        applyArtifactHtml(focusedArtifact.id, updated);
        setVisualSelection(null);
        postToFocusedIframe({ type: 'flashui:clear-selection', artifactId: focusedArtifact.id });
        showToast('Deleted');
    };

    const applyDraftText = () => {
        if (!visualSelection || !focusedArtifact || visualSelection.artifactId !== focusedArtifact.id) return;
        const updated = setTextById(focusedArtifact.html, visualSelection.flashId, visualEditDraft.textContent);
        if (!updated) return showToast('Could not apply');
        applyArtifactHtml(focusedArtifact.id, updated);
        showToast('Applied');
    };

    const applyDraftStyles = () => {
        if (!visualSelection || !focusedArtifact || visualSelection.artifactId !== focusedArtifact.id) return;
        const updated = setUserStyles(focusedArtifact.html, visualSelection.flashId, {
            color: visualEditDraft.color || '',
            'background-color': visualEditDraft.backgroundColor || '',
            'font-size': visualEditDraft.fontSize || '',
            'font-weight': visualEditDraft.fontWeight || '',
            padding: visualEditDraft.padding || '',
            margin: visualEditDraft.margin || '',
            'border-radius': visualEditDraft.borderRadius || '',
            border: visualEditDraft.border || '',
            opacity: visualEditDraft.opacity || '',
        });
        if (!updated) return showToast('Could not apply');
        applyArtifactHtml(focusedArtifact.id, updated);
        showToast('Applied');
    };

    const runVisualAiEdit = async () => {
        if (!currentSession || !focusedArtifact || !visualSelection) return;
        const instruction = visualAiPrompt.trim();
        if (!instruction) return;
        if (!apiKey) {
            openApiKeyModal();
            return;
        }
        setIsLoading(true);
        try {
            const ai = new GoogleGenAI({ apiKey });

            const prompt = `You are Flash UI. The user selected a specific element and wants to edit ONLY that element.
Return ONLY raw JSON: { "ops": [ ... ] }
Allowed ops for id "${visualSelection.flashId}":
1) { "type": "setText", "id": "...", "text": "..." }
2) { "type": "setStyle", "id": "...", "style": { "color": "...", "background-color": "...", "font-size": "...", "padding": "...", "margin": "...", "border-radius": "..." } }
3) { "type": "replaceOuterHTML", "id": "...", "outerHTML": "..." }
4) { "type": "delete", "id": "..." }
User instruction: ${instruction}
Selected element: ${visualSelection.outerHTML}`;

            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
            });

            const text = (response.text || '').trim();
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (!jsonMatch) { showToast('AI returned invalid JSON'); return; }
            const parsed = JSON.parse(jsonMatch[0]) as any;
            const ops = Array.isArray(parsed?.ops) ? parsed.ops : [];
            if (ops.length === 0) { showToast('No ops returned'); return; }

            let updatedHtml = focusedArtifact.html;
            const allowedStyleKeys = new Set(['color', 'background-color', 'font-size', 'padding', 'margin', 'border-radius']);

            for (const op of ops) {
                if (!op || typeof op !== 'object') continue;
                if (op.id !== visualSelection.flashId) continue;
                if (op.type === 'setText' && typeof op.text === 'string') {
                    const next = setTextById(updatedHtml, op.id, op.text.slice(0, 4000));
                    if (next) updatedHtml = next;
                } else if (op.type === 'setStyle' && op.style && typeof op.style === 'object') {
                    const filtered: Record<string, string> = {};
                    for (const [k, v] of Object.entries(op.style)) {
                        if (!allowedStyleKeys.has(k)) continue;
                        if (typeof v !== 'string') continue;
                        filtered[k] = v.slice(0, 200);
                    }
                    const next = setUserStyles(updatedHtml, op.id, filtered);
                    if (next) updatedHtml = next;
                } else if (op.type === 'delete') {
                    const next = deleteById(updatedHtml, op.id);
                    if (next) updatedHtml = next;
                } else if (op.type === 'replaceOuterHTML' && typeof op.outerHTML === 'string') {
                    const next = replaceOuterHtmlById(updatedHtml, op.id, op.outerHTML);
                    if (next) updatedHtml = next;
                }
            }

            if (updatedHtml === focusedArtifact.html) { showToast('No changes applied'); return; }
            applyArtifactHtml(focusedArtifact.id, updatedHtml);
            setVisualAiPrompt('');
            showToast('Applied AI edit');
        } catch (e: any) {
            handleApiError(e);
        } finally {
            setIsLoading(false);
        }
    };

    // Prepare HTML when entering visual mode
    const handleEnterVisualMode = () => {
        if (!currentSession || focusedArtifactIndex === null) return;
        const artifact = currentSession.artifacts[focusedArtifactIndex];
        const normalized = ensureStableIdsAndUserStyle(artifact.html);
        if (normalized !== artifact.html) {
            setSessions((prev) =>
                prev.map((s) =>
                    s.id === currentSession.id
                        ? { ...s, artifacts: s.artifacts.map((a) => (a.id === artifact.id ? { ...a, html: normalized, status: 'complete' } : a)) }
                        : s
                )
            );
        }
        setMode('visual');
        setVisualSelection(null);
        setVisualAiPrompt('');
        showToast('Click an element to edit');
    };

    // Apply quick style chip
    const applyStyleChip = async (chip: StyleChip) => {
        if (!currentSession || focusedArtifactIndex === null) return;
        const artifact = currentSession.artifacts[focusedArtifactIndex];
        if (!apiKey) {
            openApiKeyModal();
            return;
        }
        setIsLoading(true);
        try {
            const ai = new GoogleGenAI({ apiKey });

            const prompt = `You are Flash UI. Take this existing HTML and ${chip.prompt}.
Keep the same overall structure but apply the style transformation.
Return ONLY the modified RAW HTML. No markdown fences. No explanations.

Original HTML:
${artifact.html}`;

            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
            });

            let newHtml = (response.text || '').trim();
            if (newHtml.startsWith('```html')) newHtml = newHtml.substring(7).trimStart();
            if (newHtml.startsWith('```')) newHtml = newHtml.substring(3).trimStart();
            if (newHtml.endsWith('```')) newHtml = newHtml.substring(0, newHtml.length - 3).trimEnd();

            if (newHtml && newHtml !== artifact.html) {
                applyArtifactHtml(artifact.id, newHtml);
                showToast(`Applied: ${chip.label}`);
            } else {
                showToast('No changes applied');
            }
        } catch (e: any) {
            handleApiError(e);
        } finally {
            setIsLoading(false);
        }
    };

    // Variations - Step 1: Generate suggestions
    const handleGenerateVariations = useCallback(async () => {
        if (!currentSession || focusedArtifactIndex === null) return;

        if (!apiKey) {
            openApiKeyModal();
            return;
        }

        setIsLoading(true);
        setComponentVariations([]);
        setVariationSuggestions([]);
        setBuildingVariation(null);
        setDrawerState({ isOpen: true, mode: 'variations', title: 'Variations', data: null });

        try {
            const ai = new GoogleGenAI({ apiKey });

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
            setIsLoading(false);
        }
    }, [currentSession, focusedArtifactIndex, apiKey, openApiKeyModal, handleApiError]);

    // Variations - Step 2: Build selected variation
    const buildVariation = useCallback(async (suggestion: VariationSuggestion) => {
        if (!currentSession || focusedArtifactIndex === null) return;

        if (!apiKey) {
            openApiKeyModal();
            return;
        }

        setBuildingVariation(suggestion.name);
        setIsLoading(true);

        try {
            const ai = new GoogleGenAI({ apiKey });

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
            setIsLoading(false);
            setBuildingVariation(null);
        }
    }, [currentSession, focusedArtifactIndex, apiKey, openApiKeyModal, handleApiError]);

    const applyVariation = (html: string) => {
        if (focusedArtifactIndex === null) return;
        setSessions(prev => prev.map((sess, i) =>
            i === currentSessionIndex ? {
                ...sess,
                artifacts: sess.artifacts.map((art, j) =>
                    j === focusedArtifactIndex ? { ...art, html, status: 'complete' } : art
                )
            } : sess
        ));
        setDrawerState(s => ({ ...s, isOpen: false }));
    };

    // Drawer handlers
    const handleShowCode = () => {
        if (currentSession && focusedArtifactIndex !== null) {
            const artifact = currentSession.artifacts[focusedArtifactIndex];
            setDrawerState({ isOpen: true, mode: 'code', title: 'Source Code', data: artifact.html });
        }
    };

    const handleShowInspect = () => {
        if (!currentSession) return;
        const artifact = focusedArtifactIndex !== null ? currentSession.artifacts[focusedArtifactIndex] : null;
        setDrawerState({ isOpen: true, mode: 'inspect', title: 'Inspect', data: { session: currentSession, artifact } });
    };

    const handleShowHistory = () => {
        setDrawerState({ isOpen: true, mode: 'history', title: 'History', data: null });
    };

    const handleShowImages = () => {
        setDrawerState({ isOpen: true, mode: 'images', title: 'Images', data: null });
    };

    const extractInlineImages = (resp: any): Array<{ mimeType: string; data: string }> => {
        const parts =
            resp?.parts ||
            resp?.response?.parts ||
            resp?.candidates?.[0]?.content?.parts ||
            resp?.response?.candidates?.[0]?.content?.parts ||
            [];

        const out: Array<{ mimeType: string; data: string }> = [];
        for (const p of parts) {
            const inline = p?.inlineData || p?.inline_data;
            const mimeType = inline?.mimeType || inline?.mime_type;
            const data = inline?.data;
            if (typeof mimeType === 'string' && typeof data === 'string' && data.length > 0) {
                out.push({ mimeType, data });
            }
        }
        return out;
    };

    const handleGenerateImage = async () => {
        const prompt = imageGenPrompt.trim();
        if (!prompt || isImageLoading) return;

        if (!apiKey) {
            openApiKeyModal();
            return;
        }

        setImageGenError(null);
        setIsImageLoading(true);
        try {
            const ai = new GoogleGenAI({ apiKey });

            const config: any = {
                responseModalities: ['TEXT', 'IMAGE'],
                imageConfig: {
                    aspectRatio: imageGenAspectRatio,
                    ...(imageGenModel === 'gemini-3-pro-image-preview' ? { imageSize: imageGenResolution } : {}),
                },
            };

            const resp = await ai.models.generateContent({
                model: imageGenModel,
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                config,
            });

            const images = extractInlineImages(resp);
            if (images.length === 0) {
                setImageGenError('No image returned. Try a different prompt/model, and verify your API key has access to image generation.');
                return;
            }

            const createdAt = Date.now();
            setGeneratedImages((prev) => ([
                ...prev,
                ...images.map((img) => {
                    const id = generateId();
                    return {
                        id,
                        dataUrl: `data:${img.mimeType};base64,${img.data}`,
                        mimeType: img.mimeType,
                        base64: img.data,
                        prompt,
                        model: imageGenModel,
                        createdAt,
                    };
                }),
            ]));
            showToast('Image generated');
        } catch (e: any) {
            console.error('Image generation failed', e);
            const msg = String(e?.message || e || 'Unknown error');
            setImageGenError(msg);
        } finally {
            setIsImageLoading(false);
        }
    };

    const useGeneratedImageAsReference = (img: Pick<GeneratedImage, 'dataUrl' | 'mimeType' | 'base64'>) => {
        setReferenceImages((prev) => {
            const next = [...prev, { id: generateId(), dataUrl: img.dataUrl, mimeType: img.mimeType, base64: img.base64, name: 'generated' }];
            return next.slice(-5);
        });
        showToast('Added as reference');
    };

    const downloadGeneratedImage = (img: Pick<GeneratedImage, 'mimeType' | 'base64'>) => {
        const ext = img.mimeType === 'image/jpeg' ? 'jpg' : img.mimeType === 'image/webp' ? 'webp' : 'png';
        const a = document.createElement('a');
        a.href = `data:${img.mimeType};base64,${img.base64}`;
        a.download = `generated.${ext}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
    };

    // Favorite toggle
    const toggleFavorite = () => {
        if (!currentSession || !focusedArtifact) return;
        setSessions((prev) => prev.map((s) => {
            if (s.id !== currentSession.id) return s;
            const ids = Array.isArray(s.favoriteArtifactIds) ? s.favoriteArtifactIds : [];
            const next = ids.includes(focusedArtifact.id) ? ids.filter((x) => x !== focusedArtifact.id) : [...ids, focusedArtifact.id];
            return { ...s, favoriteArtifactIds: next };
        }));
        showToast(isFocusedFavorite ? 'Removed favorite' : 'Saved favorite');
    };

    // New design handler
    const handleNewDesign = () => {
        // Keep existing sessions (history), but start a fresh "page" state.
        // Setting index to -1 hides all sessions via the positioning classes.
        setIsNewDesignMode(true);
        setCurrentSessionIndex(-1);
        setFocusedArtifactIndex(null);
        setMode('chat');
        setInputValue('');
        setReferenceImages([]);
        setShowStyleChips(false);
        setDropdownOpen(false);
        setExportDropdownOpen(false);
        setThemeDropdownOpen(false);
        setDrawerState((s) => ({ ...s, isOpen: false }));
        setTimeout(() => inputRef.current?.focus(), 100);
    };

    const isLoadingDrawer = isLoading && drawerState.mode === 'variations' && variationSuggestions.length === 0 && componentVariations.length === 0;

    return (
        <>
            <Toast message={toastMessage} />

            <Header
                hasStarted={hasStarted}
                hasApiKey={hasApiKey}
                showApiKeyButton={focusedArtifactIndex === null}
                onNewDesign={handleNewDesign}
                onShowHistory={handleShowHistory}
                onShowImages={handleShowImages}
                onOpenApiKeyModal={() => openApiKeyModal()}
            />

            <ApiKeyModal
                isOpen={showApiKeyModal}
                onClose={closeApiKeyModal}
                inputValue={apiKeyInput}
                onInputChange={setApiKeyInput}
                onSave={() => {
                    if (saveApiKey(apiKeyInput)) {
                        showToast('API key saved');
                    }
                }}
                onClear={() => {
                    clearApiKey();
                    showToast('API key removed');
                }}
                hasExistingKey={hasApiKey}
            />

            <ErrorModal
                state={errorModal}
                onClose={hideError}
                onChangeApiKey={() => {
                    hideError();
                    openApiKeyModal(apiKey);
                }}
                onRetry={lastPromptRef.current ? () => handleSendMessage(lastPromptRef.current) : undefined}
            />

            <KeyboardShortcutsModal
                isOpen={showShortcutsModal}
                onClose={() => setShowShortcutsModal(false)}
            />

            {previewImage && (
                <div className="modal-overlay" onClick={() => setPreviewImage(null)}>
                    <div className="image-preview-modal" onClick={(e) => e.stopPropagation()}>
                        <button className="modal-close" onClick={() => setPreviewImage(null)}>×</button>
                        <img src={previewImage.dataUrl} alt={previewImage.name} />
                        <div className="image-preview-name">{previewImage.name}</div>
                    </div>
                </div>
            )}

            {sharePreview && (
                <div className="modal-overlay">
                    <div className="share-preview-modal">
                        <div className="share-preview-card">
                            <div className="share-preview-iframe">
                                <iframe srcDoc={sharePreview.html} title="Share preview" sandbox="allow-scripts" />
                            </div>
                            <div className="share-preview-info">
                                <div className="share-preview-style">{sharePreview.styleName}</div>
                                <div className="share-preview-prompt">{sharePreview.prompt}</div>
                            </div>
                        </div>
                        <button
                            className="share-copy-btn"
                            disabled={isCreatingShareLink}
                            onClick={async () => {
                                setIsCreatingShareLink(true);
                                const url = await generateShortShareUrl(sharePreview.html, sharePreview.styleName, sharePreview.prompt);
                                await copyToClipboard(url);
                                setIsCreatingShareLink(false);
                                showToast('Link copied!');
                                setSharePreview(null);
                                setShareUrl(null);
                            }}
                        >
                            {isCreatingShareLink ? 'Creating link...' : 'Copy Share Link'}
                        </button>
                    </div>
                </div>
            )}

            <SideDrawer
                isOpen={drawerState.isOpen}
                onClose={() => setDrawerState(s => ({ ...s, isOpen: false }))}
                title={drawerState.title}
            >
                {isLoadingDrawer && (
                    <div className="loading-state">
                        <ThinkingIcon /> Designing variations...
                    </div>
                )}

                {drawerState.mode === 'code' && (
                    <pre className="code-block"><code>{drawerState.data}</code></pre>
                )}

                {drawerState.mode === 'variations' && (
                    <div className="variations-container">
                        {/* Show suggestions if no variation built yet */}
                        {variationSuggestions.length > 0 && componentVariations.length === 0 && (
                            <div className="variation-suggestions">
                                <div className="suggestions-header">
                                    <div className="suggestions-hint">Choose a direction to build:</div>
                                    <button
                                        className="regenerate-btn"
                                        onClick={handleGenerateVariations}
                                        disabled={isLoading}
                                    >
                                        ↻ New ideas
                                    </button>
                                </div>
                                {variationSuggestions.map((s, i) => (
                                    <button
                                        key={i}
                                        className={`suggestion-card ${buildingVariation === s.name ? 'building' : ''}`}
                                        onClick={() => buildVariation(s)}
                                        disabled={isLoading}
                                    >
                                        <div className="suggestion-name">{s.name}</div>
                                        <div className="suggestion-desc">{s.description}</div>
                                        {buildingVariation === s.name && (
                                            <div className="suggestion-loading"><ThinkingIcon /> Building...</div>
                                        )}
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Show built variation */}
                        {componentVariations.length > 0 && (
                            <>
                                <div className="variations-grid">
                                    {componentVariations.map((v, i) => (
                                        <div key={i} className="variation-card" onClick={() => applyVariation(v.html)}>
                                            <div className="variation-preview">
                                                <iframe srcDoc={v.html} title={v.name} sandbox="allow-scripts" referrerPolicy="no-referrer" />
                                            </div>
                                            <div className="variation-label">{v.name}</div>
                                        </div>
                                    ))}
                                </div>
                                <button
                                    className="back-to-suggestions"
                                    onClick={() => setComponentVariations([])}
                                >
                                    ← Back to suggestions
                                </button>
                            </>
                        )}
                    </div>
                )}

                {drawerState.mode === 'history' && (
                    <div className="history-list">
                        {sessions.length === 0 ? (
                            <div className="drawer-hint">No saved sessions yet.</div>
                        ) : (
                            <>
                                <div className="history-toolbar">
                                    <input
                                        className="history-search"
                                        value={historyQuery}
                                        onChange={(e) => setHistoryQuery(e.target.value)}
                                        placeholder="Search prompts…"
                                    />
                                    <button className={`chip ${favoritesOnly ? 'active' : ''}`} onClick={() => setFavoritesOnly((v) => !v)}>
                                        <StarIcon filled={favoritesOnly} /> Favorites
                                    </button>
                                </div>
                                <div className="history-actions">
                                    <button onClick={() => {
                                        clearAllSessions();
                                        historyRef.current.clear();
                                        setDrawerState(s => ({ ...s, isOpen: false }));
                                        showToast('Cleared');
                                    }}>
                                        Clear all
                                    </button>
                                </div>
                                {sessions.slice().reverse()
                                    .filter((s) => {
                                        const q = historyQuery.trim().toLowerCase();
                                        if (q && !s.prompt.toLowerCase().includes(q)) return false;
                                        if (favoritesOnly && (!Array.isArray(s.favoriteArtifactIds) || s.favoriteArtifactIds.length === 0)) return false;
                                        return true;
                                    })
                                    .map((s) => {
                                        const isActive = s.id === sessions[currentSessionIndex]?.id;
                                        const date = new Date(s.timestamp).toLocaleString();
                                        const favCount = Array.isArray(s.favoriteArtifactIds) ? s.favoriteArtifactIds.length : 0;
                                        return (
                                            <div
                                                key={s.id}
                                                className={`history-item ${isActive ? 'active' : ''}`}
                                            >
                                                <button
                                                    className="history-item-content"
                                                    onClick={() => {
                                                        const idx = sessions.findIndex((x) => x.id === s.id);
                                                        setCurrentSessionIndex(idx);
                                                        setFocusedArtifactIndex(null);
                                                        setIsNewDesignMode(false);
                                                        setDrawerState(st => ({ ...st, isOpen: false }));
                                                    }}
                                                >
                                                    <div className="history-prompt">{s.prompt}</div>
                                                    <div className="history-meta">{date}{favCount > 0 ? ` • ${favCount} fav` : ''}</div>
                                                </button>
                                                <button
                                                    className="history-delete-btn"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        deleteSession(s.id);
                                                        showToast('Session deleted');
                                                    }}
                                                    title="Delete session"
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        );
                                    })}
                            </>
                        )}
                    </div>
                )}

                {drawerState.mode === 'images' && (
                    <ImageGeneratorPanel
                        prompt={imageGenPrompt}
                        model={imageGenModel}
                        aspectRatio={imageGenAspectRatio}
                        resolution={imageGenResolution}
                        isLoading={isImageLoading}
                        error={imageGenError}
                        images={generatedImages}
                        onPromptChange={setImageGenPrompt}
                        onModelChange={setImageGenModel}
                        onAspectRatioChange={setImageGenAspectRatio}
                        onResolutionChange={setImageGenResolution}
                        onGenerate={handleGenerateImage}
                        onUseAsReference={useGeneratedImageAsReference}
                        onDownload={downloadGeneratedImage}
                        onClear={() => setGeneratedImages([])}
                        onDismissError={() => setImageGenError(null)}
                    />
                )}

                {drawerState.mode === 'inspect' && (
                    <div>
                        {(() => {
                            const payload = drawerState.data as { session?: Session; artifact?: Artifact | null } | null;
                            const artifact = payload?.artifact;
                            if (!artifact) return <div className="drawer-hint">Select a card first to inspect.</div>;
                            const analysis = analyzeArtifactHtml(artifact.html);
                            return (
                                <>
                                    <div className="inspect-section">
                                        <div className="inspect-title">Design Tokens</div>
                                        <div className="inspect-grid">
                                            <div className="inspect-card">
                                                <div className="inspect-label">Colors</div>
                                                <div className="token-list">{analysis.tokens.colors.map((c) => <code key={c}>{c}</code>)}</div>
                                            </div>
                                            <div className="inspect-card">
                                                <div className="inspect-label">Typography</div>
                                                <div className="token-list">{analysis.tokens.fontFamilies.map((f) => <code key={f}>{f}</code>)}</div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="drawer-actions">
                                        <button className="drawer-btn" onClick={() => downloadHtml('artifact.html', artifact.html)}><DownloadIcon /> Download HTML</button>
                                    </div>
                                </>
                            );
                        })()}
                    </div>
                )}
            </SideDrawer>

            <VisualSidebar
                isOpen={visualEditsEnabled}
                visualSelection={visualSelection}
                visualEditDraft={visualEditDraft}
                visualAiPrompt={visualAiPrompt}
                visualXrayEnabled={visualXrayEnabled}
                isLoading={isLoading}
                canUndo={canUndo}
                canRedo={canRedo}
                onClose={() => setMode('chat')}
                onDraftChange={(draft) => setVisualEditDraft(d => ({ ...d, ...draft }))}
                onAiPromptChange={setVisualAiPrompt}
                onApplyText={applyDraftText}
                onApplyStyles={applyDraftStyles}
                onRunAiEdit={runVisualAiEdit}
                onDeleteSelected={deleteSelected}
                onUndo={undoVisual}
                onRedo={redoVisual}
                onToggleXray={() => setVisualXrayEnabled(v => !v)}
            />

            <div className="immersive-app">
                <DottedGlowBackground
                    gap={24}
                    radius={1.5}
                    color="rgba(255, 255, 255, 0.02)"
                    glowColor="rgba(255, 255, 255, 0.15)"
                    speedScale={0.5}
                />

                <div className={`stage-container ${focusedArtifactIndex !== null ? 'mode-focus' : 'mode-split'} ${visualEditsEnabled ? 'with-sidebar' : ''}`}>
                    <EmptyState
                        hasStarted={hasStarted}
                        hasApiKey={hasApiKey}
                        isLoading={isLoading}
                        onAddApiKey={() => openApiKeyModal()}
                        onSurpriseMe={handleSurpriseMe}
                    />

                    {sessions.map((session, sIndex) => {
                        let positionClass = 'hidden';
                        if (sIndex === currentSessionIndex) positionClass = 'active-session';
                        else if (sIndex < currentSessionIndex) positionClass = 'past-session';
                        else if (sIndex > currentSessionIndex) positionClass = 'future-session';

                        return (
                            <div key={session.id} className={`session-group ${positionClass}`}>
                                <div className="artifact-grid" ref={sIndex === currentSessionIndex ? gridScrollRef : null}>
                                    {session.artifacts.map((artifact, aIndex) => {
                                        const isFocused = focusedArtifactIndex === aIndex;
                                        return (
                                            <ArtifactCard
                                                key={artifact.id}
                                                artifact={artifact}
                                                artifactIndex={aIndex}
                                                isFocused={isFocused}
                                                onFocusIndex={focusArtifactByIndex}
                                                srcDocOverride={
                                                    (visualEditsEnabled || pendingFigmaExport) && isFocused
                                                        ? injectVisualEditor(artifact.html, artifact.id)
                                                        : undefined
                                                }
                                            />
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}

                    <ActionMenu
                        isVisualMode={mode === 'visual'}
                        showStyleChips={showStyleChips}
                        isFavorite={isFocusedFavorite}
                        exportDropdownOpen={exportDropdownOpen}
                        moreDropdownOpen={dropdownOpen}
                        onGridView={() => setFocusedArtifactIndex(null)}
                        onToggleVisualMode={() => mode === 'visual' ? setMode('chat') : handleEnterVisualMode()}
                        onToggleStyleChips={() => setShowStyleChips(!showStyleChips)}
                        onToggleFavorite={toggleFavorite}
                        onToggleExportDropdown={() => setExportDropdownOpen(!exportDropdownOpen)}
                        onToggleMoreDropdown={() => setDropdownOpen(!dropdownOpen)}
                        onCopyHtml={() => {
                            if (focusedArtifact) copyText(focusedArtifact.html, 'HTML copied');
                            setExportDropdownOpen(false);
                        }}
                        onCopyReact={() => {
                            if (focusedArtifact) copyText(convertToReact(focusedArtifact.html), 'React component copied');
                            setExportDropdownOpen(false);
                        }}
                        onCopyVue={() => {
                            if (focusedArtifact) copyText(convertToVue(focusedArtifact.html), 'Vue component copied');
                            setExportDropdownOpen(false);
                        }}
                        onCopyTailwind={() => {
                            if (focusedArtifact) copyText(convertToTailwind(focusedArtifact.html), 'Tailwind code copied');
                            setExportDropdownOpen(false);
                        }}
                        onCopyShadcn={() => {
                            if (focusedArtifact) copyText(convertToShadcn(focusedArtifact.html), 'shadcn/ui component copied');
                            setExportDropdownOpen(false);
                        }}
                        onCopyMUI={() => {
                            if (focusedArtifact) copyText(convertToMUI(focusedArtifact.html), 'Material UI component copied');
                            setExportDropdownOpen(false);
                        }}
                        onCopyChakra={() => {
                            if (focusedArtifact) copyText(convertToChakra(focusedArtifact.html), 'Chakra UI component copied');
                            setExportDropdownOpen(false);
                        }}
                        onDownloadHtml={() => {
                            if (focusedArtifact) downloadHtml('flash-ui-export.html', focusedArtifact.html);
                            setExportDropdownOpen(false);
                        }}
                        onOpenCodeSandbox={() => {
                            if (focusedArtifact) {
                                openInCodeSandbox(focusedArtifact.html);
                                showToast('Opening CodeSandbox...');
                            }
                            setExportDropdownOpen(false);
                        }}
                        onOpenStackBlitz={() => {
                            if (focusedArtifact) {
                                openInStackBlitz(focusedArtifact.html);
                                showToast('Opening StackBlitz...');
                            }
                            setExportDropdownOpen(false);
                        }}
                        onShareLink={() => {
                            if (focusedArtifact && currentSession) {
                                setExportDropdownOpen(false);
                                setSharePreview({
                                    html: focusedArtifact.html,
                                    prompt: currentSession.prompt,
                                    styleName: focusedArtifact.styleName
                                });
                            } else {
                                setExportDropdownOpen(false);
                            }
                        }}
                        onDownloadTokensCss={() => {
                            if (focusedArtifact) {
                                const analysis = analyzeArtifactHtml(focusedArtifact.html);
                                downloadTokensAsCss(analysis.tokens);
                                showToast('Design tokens downloaded');
                            }
                            setExportDropdownOpen(false);
                        }}
                        onDownloadTokensJson={() => {
                            if (focusedArtifact) {
                                const analysis = analyzeArtifactHtml(focusedArtifact.html);
                                downloadTokensAsJson(analysis.tokens);
                                showToast('Design tokens downloaded');
                            }
                            setExportDropdownOpen(false);
                        }}
                        onCopyTokensCss={() => {
                            if (focusedArtifact) {
                                const analysis = analyzeArtifactHtml(focusedArtifact.html);
                                copyText(formatTokensAsCss(analysis.tokens), 'CSS tokens copied');
                            }
                            setExportDropdownOpen(false);
                        }}
                        onCopyTokensJson={() => {
                            if (focusedArtifact) {
                                const analysis = analyzeArtifactHtml(focusedArtifact.html);
                                copyText(formatTokensAsJson(analysis.tokens), 'JSON tokens copied');
                            }
                            setExportDropdownOpen(false);
                        }}
                        onDownloadAllAsZip={async () => {
                            if (currentSession && currentSession.artifacts.length > 0) {
                                try {
                                    await downloadBatchAsZip(currentSession.artifacts, currentSession.prompt);
                                    showToast('ZIP downloaded');
                                } catch {
                                    showToast('Failed to create ZIP');
                                }
                            }
                            setExportDropdownOpen(false);
                        }}
                        onGenerateVariations={() => { handleGenerateVariations(); setDropdownOpen(false); }}
                        onShowCode={() => { handleShowCode(); setDropdownOpen(false); }}
                        onShowInspect={() => { handleShowInspect(); setDropdownOpen(false); }}
                    />

                    <StyleChipsPanel
                        isOpen={showStyleChips && focusedArtifactIndex !== null}
                        isLoading={isLoading}
                        onClose={() => setShowStyleChips(false)}
                        onApplyChip={applyStyleChip}
                    />
                </div>

                {/* Navigation Arrows */}
                {canGoBack && (
                    <button className="nav-arrow left" onClick={prevItem} aria-label="Previous">
                        <ArrowLeftIcon />
                    </button>
                )}
                {canGoForward && (
                    <button className="nav-arrow right" onClick={nextItem} aria-label="Next">
                        <ArrowRightIcon />
                    </button>
                )}

                <CreditsFooter />

                {/* Bottom Input Bar */}
                <div className="bottom-bar">
                    <div className={`input-container ${isLoading ? 'loading' : ''}`}>
                        {focusedArtifactIndex !== null && (
                            <button
                                className={`visual-edit-btn ${mode === 'visual' ? 'active' : ''}`}
                                onClick={() => mode === 'visual' ? setMode('chat') : handleEnterVisualMode()}
                                title={mode === 'visual' ? 'Exit Visual' : 'Visual edits'}
                            >
                                <EditIcon />
                            </button>
                        )}

                        {referenceImages.length > 0 && (
                            <div className="ref-images">
                                {referenceImages.map((img) => (
                                    <div key={img.id} className="ref-thumb" onClick={() => setPreviewImage({ dataUrl: img.dataUrl, name: img.name })}>
                                        <img src={img.dataUrl} alt={img.name} />
                                        <button className="ref-thumb-remove" onClick={(e) => { e.stopPropagation(); removeReference(img.id); }}>×</button>
                                    </div>
                                ))}
                            </div>
                        )}

                        <label className="attach-btn" title="Attach reference">
                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={(e) => {
                                    const files = e.target.files;
                                    if (files) {
                                        Array.from(files).forEach((f: File) => onReferenceFile(f));
                                    }
                                    e.target.value = '';
                                }}
                                disabled={isLoading}
                            />
                            <PlusIcon />
                        </label>

                        <InputOptionsMenu
                            prompts={sessions.map(s => s.prompt)}
                            selectedTheme={selectedTheme}
                            onSelectPrompt={(prompt) => setInputValue(prompt)}
                            onSelectTheme={(theme) => setSelectedTheme(theme)}
                            disabled={isLoading}
                        />

                        <div className="input-field-wrap">
                            {!isLoading ? (
                                <>
                                    {!inputValue && (
                                        <div className="input-placeholder" key={placeholderIndex}>
                                            <span>{placeholders[placeholderIndex]}</span>
                                            <span className="tab-hint">Tab</span>
                                        </div>
                                    )}
                                    <input
                                        ref={inputRef}
                                        className="input-field"
                                        type="text"
                                        value={inputValue}
                                        onChange={(e) => setInputValue(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        disabled={isLoading}
                                    />
                                </>
                            ) : (
                                <div className="loading-indicator">
                                    <span className="loading-text">{currentSession?.prompt}</span>
                                    <ThinkingIcon />
                                </div>
                            )}
                        </div>

                        {!isLoading ? (
                            <button className="send-btn" onClick={() => handleSendMessage()} disabled={!inputValue.trim()}>
                                <ArrowUpIcon />
                            </button>
                        ) : (
                            <button className="send-btn" onClick={stopGeneration}>
                                <StopIcon />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
