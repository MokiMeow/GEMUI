/**
 * Flash UI - Main Application Component
 * @license SPDX-License-Identifier: Apache-2.0
 * Created by Mohith
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import type {
    GeneratedImage,
    ImageGenAspectRatio,
    ImageGenModel,
    ImageGenResolution,
    OpenAIImageQuality,
    OpenAIImageSize,
} from './components/ImageGeneratorPanel';
import { createGeminiClient } from './services/gemini/client';
import { generateOpenAIImage } from './services/images/client';
import { getImageGenerationModel } from './services/images/models';
import { createTextClient, ProviderRequestError } from './services/ai/client';
import {
    DEFAULT_TEXT_MODEL_ID,
    getTextModel,
    isTextModelId,
    type TextModelId,
} from './services/ai/models';
import { createDesignBriefFromPrompt } from './services/gemini/prompts';
import { FALLBACK_DESIGN_DIRECTIONS, type DesignDirection } from './services/gemini/schemas';
import { buildPreviewDocument } from './services/artifacts/previewPolicy';
import { normalizeArtifactHtml } from './services/artifacts/validation';
import { captureArtifactPng } from './services/artifacts/export';
import { createFigmaExportController, type FigmaExportController } from './services/figma/export';
import { DEFAULT_VIEWPORT_ID, getViewport, type PreviewViewportId } from './services/artifacts/viewports';
import {
    appendImagesWithinBudget,
    normalizeReferenceImage,
    selectReferencesForModel,
    toGeminiReferenceManifest,
} from './services/references/images';

// Types
import { Artifact, Session, type ReferenceImage, type ReferenceRole } from './types';
import { useVariations } from './hooks/useVariations';
import { VisualSelection } from './visualEditor';

// Constants
import {
    THEME_PRESETS,
    ThemePreset,
    StyleChip,
    INITIAL_PLACEHOLDERS,
    TEXT_MODEL_STORAGE_KEY,
} from './constants/index';

// Hooks
import { useToast, useApiKey, useSessionStorage, useErrorModal, useFocusNavigation, useKeyboardShortcuts, useOutsideClickClose, usePrivacyConsent } from './hooks';

// Utils
import { generateId } from './utils';
import { downloadHtml, downloadTextFile, copyToClipboard, downloadBatchAsZip } from './utils/download';
import { validateOutgoingMessage, validateIncomingMessage, isValidIframeMessageSource, isValidIframeOrigin, sanitizeSelectionPayload } from './utils/iframeSecurity';
import { convertToReact, convertToVue, convertToTailwind, convertToShadcn, convertToMUI, convertToChakra, openInCodeSandbox, openInStackBlitz } from './utils/convert';
import { generateShareUrl, parseSharedDesignFromUrl, clearShareFromUrl, hasShareInUrl, type SharedDesign, type ShareMode } from './utils/share';
import { downloadTokensAsJson } from './utils/designSystem';
import { analyzeArtifactHtml } from './artifactTools';
import { rememberProjectInstruction } from './services/memory/projectMemory';
import { applyVisualAiEdit } from './services/visual/applyVisualAiEdit';

// Components
import {
    ArtifactCard,
    DottedGlowBackground,
    SideDrawer,
    Header,
    ActionMenu,
    StyleChipsPanel,
    Toast,
    EmptyState,
    CreditsFooter,
    VisualSidebar,
    ImageGeneratorPanel,
    AttachmentTray,
    ViewportSelector,
    ExportSheet,
    InputOptionsMenu,
    ApiKeyModal,
    ErrorModal,
    KeyboardShortcutsModal,
    PrivacyModal,
    Dialog,
    ConfirmDialog,
    ThinkingIcon,
    ArrowLeftIcon,
    ArrowRightIcon,
    ArrowUpIcon,
    StopIcon,
    EditIcon,
    StarIcon,
    DownloadIcon,
    ModelPicker,
    ProjectMemoryPanel,
} from './components';

// Utilities
import { injectVisualEditor } from './visualEditor';
import {
    ensureStableIdsAndUserStyle,
    setTextById,
    setUserStyles,
    deleteById,
} from './flashHtml';

// Icons for input bar
const ImageIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="8.5" cy="9" r="1.5" />
        <path d="m21 15-5-5L5 20" />
    </svg>
);

const visualDraftFromSelection = (selection: VisualSelection) => ({
    textContent: selection.textContent || '',
    color: selection.computed?.color || '',
    backgroundColor: selection.computed?.backgroundColor || '',
    fontSize: selection.computed?.fontSize || '',
    fontWeight: selection.computed?.fontWeight || '',
    padding: selection.computed?.padding || '',
    margin: selection.computed?.margin || '',
    borderRadius: selection.computed?.borderRadius || '',
    border: selection.computed?.border || '',
    opacity: selection.computed?.opacity || '',
});

const generationFailureMessage = (error: unknown): string => {
    if (error instanceof Error && error.message.trim()) return error.message.trim();
    return 'This direction could not be generated. Check provider access, then retry it.';
};

export default function App() {
    // Session management
    const {
        sessions,
        setSessions,
        currentSessionIndex,
        setCurrentSessionIndex,
        currentSession,
        isHydrated,
        persistenceError,
        clearAllSessions,
        deleteSession,
    } = useSessionStorage();

    // Toast notifications
    const { message: toastMessage, showToast } = useToast();

    const [textModelId, setTextModelId] = useState<TextModelId>(() => {
        const saved = localStorage.getItem(TEXT_MODEL_STORAGE_KEY) || '';
        return isTextModelId(saved) ? saved : DEFAULT_TEXT_MODEL_ID;
    });
    const activeTextModel = getTextModel(textModelId);

    // API key management
    const {
        apiKey,
        hasKey: hasApiKey,
        hasAnyKey,
        connectedProviders,
        getKey,
        inputProvider: apiKeyProvider,
        setInputProvider: setApiKeyProvider,
        isValidating: isValidatingApiKey,
        validationError: apiKeyValidationError,
        showModal: showApiKeyModal,
        inputValue: apiKeyInput,
        inputRememberMe: apiKeyInputRememberMe,
        setInputValue: setApiKeyInput,
        setInputRememberMe: setApiKeyInputRememberMe,
        saveKey: saveApiKey,
        clearKey: clearApiKey,
        wipeAllData,
        openModal: openApiKeyModal,
        closeModal: closeApiKeyModal,
    } = useApiKey(activeTextModel.provider);

    // Error modal
    const { errorModal, hideError, handleApiError } = useErrorModal();

    // Privacy consent (first-visit)
    const { showModal: showPrivacyModal, acceptConsent } = usePrivacyConsent();

    // UI State
    const [focusedArtifactIndex, setFocusedArtifactIndex] = useState<number | null>(null);

    // Variations
    const {
        componentVariations,
        setComponentVariations,
        variationSuggestions,
        buildingVariation,
        isLoadingVariations,
        handleGenerateVariations,
        buildVariation,
    } = useVariations({
        apiKey,
        modelId: textModelId,
        currentSession,
        focusedArtifactIndex,
        openApiKeyModal,
        handleApiError,
        onOpenDrawer: () => setDrawerState({ isOpen: true, mode: 'variations', title: 'Variations', data: null }),
    });

    useEffect(() => {
        localStorage.setItem(TEXT_MODEL_STORAGE_KEY, textModelId);
    }, [textModelId]);

    const chooseTextModel = useCallback((nextModelId: TextModelId) => {
        const nextModel = getTextModel(nextModelId);
        setTextModelId(nextModelId);
        if (!getKey(nextModel.provider)) openApiKeyModal(nextModel.provider);
    }, [getKey, openApiKeyModal]);
    const [inputValue, setInputValue] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [lastPrompt, setLastPrompt] = useState<string>('');
    const [placeholderIndex, setPlaceholderIndex] = useState(0);
    const placeholders = INITIAL_PLACEHOLDERS;
    const [mode, setMode] = useState<'chat' | 'visual'>('chat');
    const [isNewDesignMode, setIsNewDesignMode] = useState<boolean>(currentSessionIndex === -1);

    // Drawer state
    const [drawerState, setDrawerState] = useState<{
        isOpen: boolean;
        mode: 'code' | 'variations' | 'history' | 'export' | 'inspect' | 'images' | 'memory' | null;
        title: string;
        data: any;
    }>({ isOpen: false, mode: null, title: '', data: null });

    // Feature states
    const [selectedTheme, setSelectedTheme] = useState<ThemePreset>(THEME_PRESETS[0]);
    const [themeDropdownOpen, setThemeDropdownOpen] = useState<boolean>(false);
    const [showStyleChips, setShowStyleChips] = useState<boolean>(false);
    const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
    const [showShortcutsModal, setShowShortcutsModal] = useState<boolean>(false);
    const [previewImage, setPreviewImage] = useState<{ dataUrl: string; name: string } | null>(null);

    // Visual editing state
    const [visualSelection, setVisualSelection] = useState<VisualSelection | null>(null);
    const [visualAiPrompt, setVisualAiPrompt] = useState<string>('');
    const [visualAiFeedback, setVisualAiFeedback] = useState<{
        tone: 'working' | 'success' | 'error';
        message: string;
    } | null>(null);
    const [visualXrayEnabled, setVisualXrayEnabled] = useState<boolean>(false);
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
    const [referenceImages, setReferenceImages] = useState<ReferenceImage[]>([]);

    // Other state
    const [historyQuery, setHistoryQuery] = useState<string>('');
    const [favoritesOnly, setFavoritesOnly] = useState<boolean>(false);
    const [pendingFigmaExport, setPendingFigmaExport] = useState<boolean>(false);
    const [sharePreview, setSharePreview] = useState<{ html: string; prompt: string; styleName: string } | null>(null);
    const [shareMode, setShareMode] = useState<ShareMode>('clean');
    const [shareIncludePrompt, setShareIncludePrompt] = useState(false);
    const [sharedPresentation, setSharedPresentation] = useState<SharedDesign | null>(null);
    const [experimentalExportWarnings, setExperimentalExportWarnings] = useState<string[]>([]);
    const [pendingDestructiveAction, setPendingDestructiveAction] = useState<
        { kind: 'wipe-all' | 'clear-history' | 'delete-session'; sessionId?: string } | null
    >(null);

    // Image generation (Gemini Image models)
    const [imageGenPrompt, setImageGenPrompt] = useState<string>('');
    const [imageGenModel, setImageGenModel] = useState<ImageGenModel>('gemini-3.1-flash-image');
    const [imageGenAspectRatio, setImageGenAspectRatio] = useState<ImageGenAspectRatio>('16:9');
    const [imageGenResolution, setImageGenResolution] = useState<ImageGenResolution>('2K');
    const [openAIImageSize, setOpenAIImageSize] = useState<OpenAIImageSize>('1536x1024');
    const [openAIImageQuality, setOpenAIImageQuality] = useState<OpenAIImageQuality>('medium');
    const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
    const [isImageLoading, setIsImageLoading] = useState<boolean>(false);
    const [imageGenError, setImageGenError] = useState<string | null>(null);

    // Refs
    const activeGenerationIdRef = useRef<string | null>(null);
    const abortControllerRef = useRef<AbortController | null>(null);
    const [historyByArtifact, setHistoryByArtifact] = useState(
        () => new Map<string, { past: string[]; future: string[] }>(),
    );
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const gridScrollRef = useRef<HTMLDivElement>(null);
    const figmaExportControllerRef = useRef<FigmaExportController | null>(null);
    const figmaExportStartedRef = useRef(false);
    const figmaReadyTimeoutRef = useRef<number | null>(null);
    const focusArtifactByIndex = useCallback((index: number) => setFocusedArtifactIndex(index), []);

    // Computed values
    const hasStarted = !isHydrated || (sessions.length > 0 && !isNewDesignMode) || isLoading;
    const focusedArtifact = focusedArtifactIndex !== null ? currentSession?.artifacts[focusedArtifactIndex] : null;
    const visualEditsEnabled = mode === 'visual' && focusedArtifactIndex !== null;

    const isFocusedFavorite = Boolean(
        focusedArtifact &&
        currentSession &&
        Array.isArray(currentSession.favoriteArtifactIds) &&
        currentSession.favoriteArtifactIds.includes(focusedArtifact.id)
    );

    // Focus input on mount
    useEffect(() => { inputRef.current?.focus(); }, []);

    // Keep short prompts compact while longer instructions wrap into a readable block.
    useEffect(() => {
        const input = inputRef.current;
        if (!input) return;
        input.style.height = 'auto';
        input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
    }, [inputValue, focusedArtifactIndex]);

    // Match the landing/workspace mode after the asynchronous local project load.
    useEffect(() => {
        if (!isHydrated) return;
        const timer = window.setTimeout(() => setIsNewDesignMode(currentSessionIndex === -1), 0);
        return () => window.clearTimeout(timer);
    }, [currentSessionIndex, isHydrated]);

    // Load a validated shared design only after local projects have hydrated.
    useEffect(() => {
        if (!isHydrated) return;
        const sharedDesign = parseSharedDesignFromUrl();
        if (sharedDesign) {
            if (sharedDesign.mode === 'clean') {
                setSharedPresentation(sharedDesign);
                return;
            }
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
            const timer = window.setTimeout(() => {
                setSessions(prev => [...prev, newSession]);
                setCurrentSessionIndex(sessions.length);
                setFocusedArtifactIndex(0);
                setMode('chat');
                setIsNewDesignMode(false);
                clearShareFromUrl();
                showToast('Loaded shared design');
            }, 0);
            return () => window.clearTimeout(timer);
        }
        if (hasShareInUrl()) showToast('This share link is invalid or too large. The URL was left unchanged.');
    }, [isHydrated, sessions.length, setCurrentSessionIndex, setSessions, showToast]);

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

    // PostMessage handler for visual selection (with security validation)
    const postToFocusedIframe = useCallback((message: any) => {
        try {
            // Validate message structure before sending
            if (!validateOutgoingMessage(message)) {
                console.warn('[FlashUI] Invalid outgoing message blocked:', message?.type);
                return false;
            }
            const iframe = document.querySelector<HTMLIFrameElement>('.artifact-card.focused iframe.artifact-iframe');
            if (!iframe?.contentWindow) return false;
            // Use '*' for srcdoc iframes (they have null origin)
            iframe.contentWindow.postMessage(message, '*');
            return true;
        } catch {
            return false;
        }
    }, []);

    // Track ready iframes
    const readyIframesRef = useRef<Set<string>>(new Set());

    const startFigmaTreeRequest = useCallback((artifactId: string) => {
        if (figmaExportStartedRef.current) return;
        figmaExportStartedRef.current = true;
        if (figmaReadyTimeoutRef.current !== null) window.clearTimeout(figmaReadyTimeoutRef.current);
        const controller = createFigmaExportController({ post: postToFocusedIframe, timeoutMs: 8_000 });
        figmaExportControllerRef.current = controller;
        void controller.start(artifactId)
            .then((nodes) => {
                downloadTextFile('flash-ui-figma.json', JSON.stringify({ version: 1, nodes }, null, 2), 'application/json;charset=utf-8');
                showToast('Downloaded verified Figma JSON');
            })
            .catch((error: unknown) => showToast(error instanceof Error ? error.message : 'Figma export failed'))
            .finally(() => {
                figmaExportControllerRef.current = null;
                figmaExportStartedRef.current = false;
                setPendingFigmaExport(false);
            });
    }, [postToFocusedIframe, showToast]);

    const beginFigmaExport = useCallback(() => {
        if (!focusedArtifact || focusedArtifact.status !== 'complete' || pendingFigmaExport) return;
        const artifactId = focusedArtifact.id;
        figmaExportStartedRef.current = false;
        setPendingFigmaExport(true);
        setDropdownOpen(false);
        if (visualEditsEnabled && readyIframesRef.current.has(artifactId)) {
            window.setTimeout(() => startFigmaTreeRequest(artifactId), 0);
            return;
        }
        readyIframesRef.current.delete(artifactId);
        figmaReadyTimeoutRef.current = window.setTimeout(() => {
            if (figmaExportStartedRef.current) return;
            setPendingFigmaExport(false);
            showToast('Figma export preview did not become ready. Try again.');
        }, 8_000);
    }, [focusedArtifact, pendingFigmaExport, showToast, startFigmaTreeRequest, visualEditsEnabled, setDropdownOpen]);

    useEffect(() => () => {
        if (figmaReadyTimeoutRef.current !== null) window.clearTimeout(figmaReadyTimeoutRef.current);
        figmaExportControllerRef.current?.cancel();
    }, []);

    // Visual selection listener (with security validation)
    useEffect(() => {
        const onMessage = (e: MessageEvent) => {
            // Validate origin - srcdoc iframes report 'null' as origin
            if (!isValidIframeOrigin(e.origin)) {
                return; // Silently ignore messages from unexpected origins
            }

            const data = e.data as any;

            // Validate message structure
            if (!validateIncomingMessage(data)) {
                return;
            }

            const artifactFrames = document.querySelectorAll<HTMLIFrameElement>('iframe.artifact-iframe');
            if (!isValidIframeMessageSource(e.source, data.artifactId, artifactFrames)) {
                return;
            }

            // Handle iframe ready signal
            if (data.type === 'flashui:ready') {
                readyIframesRef.current.add(data.artifactId);
                if (pendingFigmaExport && data.artifactId === focusedArtifact?.id) startFigmaTreeRequest(data.artifactId);
                // Send current X-ray state to newly ready iframe
                if (visualEditsEnabled && focusedArtifact?.id === data.artifactId) {
                    postToFocusedIframe({ type: 'flashui:set-xray', artifactId: data.artifactId, enabled: visualXrayEnabled });
                    const selected = visualSelection;
                    if (selected && selected.artifactId === data.artifactId) {
                        postToFocusedIframe({
                            type: 'flashui:select-by-id',
                            artifactId: data.artifactId,
                            flashId: selected.flashId,
                        });
                    }
                }
            }

            if (data.type === 'flashui:select') {
                if (data.artifactId !== focusedArtifact?.id) return;
                // Sanitize and limit payload sizes
                const sanitized = sanitizeSelectionPayload(data);
                if (sanitized) {
                    if (sanitized.flashId !== visualSelection?.flashId) setVisualAiFeedback(null);
                    setVisualSelection(sanitized);
                    setVisualEditDraft(visualDraftFromSelection(sanitized));
                }
            }

            if (data.type === 'flashui:export-tree-result') {
                figmaExportControllerRef.current?.accept(data);
            }
        };
        window.addEventListener('message', onMessage);
        return () => window.removeEventListener('message', onMessage);
    }, [pendingFigmaExport, visualEditsEnabled, focusedArtifact?.id, visualSelection, visualXrayEnabled, postToFocusedIframe, startFigmaTreeRequest]);

    // Send X-ray toggle to iframe
    useEffect(() => {
        if (!visualEditsEnabled || !focusedArtifact) return;
        // Small delay to ensure iframe is ready
        const timer = setTimeout(() => {
            postToFocusedIframe({ type: 'flashui:set-xray', artifactId: focusedArtifact.id, enabled: visualXrayEnabled });
        }, 50);
        return () => clearTimeout(timer);
    }, [visualEditsEnabled, focusedArtifact, visualXrayEnabled, postToFocusedIframe]);

    // Clear visual state when exiting visual mode
    useEffect(() => {
        if (mode !== 'visual' && visualSelection) {
            if (visualSelection.artifactId) {
                postToFocusedIframe({ type: 'flashui:clear-selection', artifactId: visualSelection.artifactId });
            }
            const timer = window.setTimeout(() => setVisualSelection(null), 0);
            return () => window.clearTimeout(timer);
        }
    }, [mode, visualSelection, postToFocusedIframe]);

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
        exportDropdownOpen: false,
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
        exportDropdownOpen: false,
        closeDropdown: () => setDropdownOpen(false),
        closeThemeDropdown: () => setThemeDropdownOpen(false),
        closeExportDropdown: () => undefined,
    });

    // Reference image handlers
    const referenceLimit = 14;
    const onReferenceFiles = async (files: File[]) => {
        if (files.length === 0) return;
        const available = Math.max(0, referenceLimit - referenceImages.length);
        const { accepted, rejected } = selectReferencesForModel(files, available);
        if (rejected.length > 0) showToast(`${rejected.length} reference(s) exceed the ${referenceLimit}-image limit`);
        if (accepted.length === 0) return;

        const results = await Promise.allSettled(accepted.map((file) => normalizeReferenceImage(file)));
        const normalized = results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []);
        const failed = results.length - normalized.length;
        const additions: ReferenceImage[] = normalized.map((image) => ({
            ...image,
            id: generateId(),
            role: 'style',
        }));
        setReferenceImages((current) => selectReferencesForModel([...current, ...additions], referenceLimit).accepted);
        if (failed > 0) showToast(`${failed} image(s) could not be processed`);
        else showToast(`${additions.length} reference${additions.length === 1 ? '' : 's'} added`);
    };

    const removeReference = (id: string) => {
        setReferenceImages((prev) => prev.filter((r) => r.id !== id));
    };

    const changeReferenceRole = (id: string, role: ReferenceRole) => {
        setReferenceImages((current) => current.map((reference) => (
            reference.id === id ? { ...reference, role } : reference
        )));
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
        if (referenceImages.length > 0 && !activeTextModel.supportsVision) {
            showToast(`${activeTextModel.label} is text-only. Choose a vision model or remove the image references.`);
            return;
        }
        setLastPrompt(trimmedInput);
        if (!manualPrompt) setInputValue('');

        if (!apiKey) {
            openApiKeyModal();
            return;
        }

        if (currentSession && focusedArtifact && focusedArtifactIndex !== null && focusedArtifact.status === 'complete') {
            setIsLoading(true);
            abortControllerRef.current?.abort();
            const controller = new AbortController();
            abortControllerRef.current = controller;
            activeGenerationIdRef.current = currentSession.id;
            const previousHtml = focusedArtifact.html;
            const direction = focusedArtifact.direction
                || FALLBACK_DESIGN_DIRECTIONS[focusedArtifactIndex % FALLBACK_DESIGN_DIRECTIONS.length];

            try {
                const client = createTextClient({ modelId: textModelId, apiKey });
                const brief = createDesignBriefFromPrompt(
                    currentSession.prompt,
                    focusedArtifact.viewportId || DEFAULT_VIEWPORT_ID,
                );
                const generatedHtml = await client.generateVariation({
                    brief,
                    direction,
                    references: [],
                    currentHtml: previousHtml,
                    instruction: trimmedInput,
                    memory: (currentSession.memory || []).map((entry) => entry.text),
                }, controller.signal);
                if (controller.signal.aborted) return;
                const normalized = normalizeArtifactHtml(generatedHtml, focusedArtifact.styleName, { requireComplete: true });
                if (!normalized) throw new Error(`${activeTextModel.label} returned an incomplete design update. Your current design was kept.`);
                if (normalized === previousHtml) {
                    showToast('No changes applied');
                    return;
                }

                setHistoryByArtifact((history) => {
                    const next = new Map(history);
                    const existing = history.get(focusedArtifact.id);
                    next.set(focusedArtifact.id, {
                        past: [...(existing?.past || []), previousHtml].slice(-25),
                        future: [],
                    });
                    return next;
                });
                setSessions((existingSessions) => existingSessions.map((session) => session.id !== currentSession.id ? session : {
                    ...session,
                    memory: rememberProjectInstruction(session.memory || [], trimmedInput),
                    artifacts: session.artifacts.map((artifact) => artifact.id === focusedArtifact.id ? {
                        ...artifact,
                        html: normalized,
                        status: 'complete',
                        phase: 'complete',
                        modelId: textModelId,
                        finishedAt: Date.now(),
                        error: undefined,
                    } : artifact),
                }));
                showToast('Updated current design');
            } catch (error) {
                if (!controller.signal.aborted) handleApiError(error);
            } finally {
                if (abortControllerRef.current === controller) abortControllerRef.current = null;
                if (activeGenerationIdRef.current === currentSession.id) activeGenerationIdRef.current = null;
                setIsLoading(false);
                window.setTimeout(() => inputRef.current?.focus(), 100);
            }
            return;
        }

        setIsLoading(true);
        const baseTime = Date.now();
        const sessionId = generateId();
        activeGenerationIdRef.current = sessionId;

        // Create AbortController for this generation
        abortControllerRef.current = new AbortController();
        const abortSignal = abortControllerRef.current.signal;

        const placeholderArtifacts: Artifact[] = Array(3).fill(null).map((_, i) => ({
            id: `${sessionId}_${i}`,
            styleName: 'Designing...',
            html: '',
            status: 'streaming',
            phase: 'planning',
            modelId: textModelId,
            startedAt: baseTime,
            attempts: 1,
            viewportId: DEFAULT_VIEWPORT_ID,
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
            const client = createTextClient({ modelId: textModelId, apiKey });
            const theme = selectedTheme.id !== 'default'
                ? `${selectedTheme.name}: ${selectedTheme.colors.join(', ')}. ${selectedTheme.description}`
                : undefined;
            const brief = createDesignBriefFromPrompt(trimmedInput, 'laptop', theme);
            const references = toGeminiReferenceManifest(referenceImages);

            let directions: DesignDirection[];
            const planningController = new AbortController();
            const forwardAbort = () => planningController.abort();
            abortSignal.addEventListener('abort', forwardAbort, { once: true });
            const planningTimeout = window.setTimeout(() => planningController.abort(), 12_000);
            try {
                directions = await client.planDirections(brief, references, planningController.signal);
            } catch (error) {
                if (abortSignal.aborted) throw error;
                if (error instanceof ProviderRequestError) throw error;
                directions = [...FALLBACK_DESIGN_DIRECTIONS];
            } finally {
                window.clearTimeout(planningTimeout);
                abortSignal.removeEventListener('abort', forwardAbort);
            }

            const generationStartedAt = Date.now();
            setSessions(prev => prev.map(s => s.id !== sessionId ? s : {
                ...s,
                artifacts: s.artifacts.map((art, i) => ({
                    ...art,
                    styleName: directions[i].name,
                    direction: directions[i],
                    phase: 'generating',
                    startedAt: generationStartedAt,
                }))
            }));

            const generateArtifact = async (artifact: Artifact, direction: DesignDirection) => {
                let accumulatedHtml = '';
                try {
                    let lastUiUpdate = 0;
                    for await (const text of client.streamArtifact(brief, direction, references, abortSignal)) {
                        if (abortSignal.aborted || activeGenerationIdRef.current !== sessionId) return;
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

                    if (activeGenerationIdRef.current !== sessionId) return;
                    let finalHtml = accumulatedHtml.trim();
                    if (finalHtml.startsWith('```html')) finalHtml = finalHtml.substring(7).trimStart();
                    if (finalHtml.startsWith('```')) finalHtml = finalHtml.substring(3).trimStart();
                    if (finalHtml.endsWith('```')) finalHtml = finalHtml.substring(0, finalHtml.length - 3).trimEnd();

                    // Replace image placeholders with actual image data URLs
                    references.forEach((reference, index) => {
                        if (!reference.placeholder) return;
                        finalHtml = finalHtml.split(reference.placeholder).join(referenceImages[index].dataUrl);
                    });
                    finalHtml = normalizeArtifactHtml(finalHtml, direction.name, { requireComplete: true });

                    setSessions(prev => prev.map(sess =>
                        sess.id === sessionId ? {
                            ...sess,
                            artifacts: sess.artifacts.map(art =>
                                art.id === artifact.id
                                    ? finalHtml
                                        ? { ...art, html: finalHtml, status: 'complete', phase: 'complete', finishedAt: Date.now(), error: undefined }
                                        : { ...art, html: accumulatedHtml, status: 'error', phase: 'failed', finishedAt: Date.now(), error: `${activeTextModel.label} returned an incomplete artifact. Retry this direction.` }
                                    : art
                            )
                        } : sess
                    ));
                } catch (error) {
                    if (abortSignal.aborted || activeGenerationIdRef.current !== sessionId) return;
                    setSessions(prev => prev.map(sess =>
                        sess.id === sessionId ? {
                            ...sess,
                            artifacts: sess.artifacts.map(art =>
                                art.id === artifact.id
                                    ? { ...art, html: accumulatedHtml || art.html, status: 'error', phase: 'failed', finishedAt: Date.now(), error: generationFailureMessage(error) }
                                    : art
                            )
                        } : sess
                    ));
                }
            };

            await Promise.allSettled(placeholderArtifacts.map((artifact, index) => (
                generateArtifact(artifact, directions[index])
            )));

        } catch (e: any) {
            handleApiError(e);
            setSessions(prev => prev.map(sess =>
                sess.id === sessionId ? {
                    ...sess,
                    artifacts: sess.artifacts.map(art => (
                        art.status === 'streaming'
                            ? { ...art, status: 'error' as const, phase: 'failed' as const, finishedAt: Date.now(), error: generationFailureMessage(e) }
                            : art
                    ))
                } : sess
            ));
        } finally {
            if (activeGenerationIdRef.current === sessionId) {
                activeGenerationIdRef.current = null;
                abortControllerRef.current = null;
                setIsLoading(false);
            }
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [inputValue, isLoading, apiKey, textModelId, activeTextModel.label, activeTextModel.supportsVision, sessions.length, referenceImages, selectedTheme, openApiKeyModal, handleApiError, setSessions, setCurrentSessionIndex, showToast, currentSession, focusedArtifact, focusedArtifactIndex, setHistoryByArtifact]);

    const stopGeneration = () => {
        // Abort the controller first to stop network requests
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }

        const generationId = activeGenerationIdRef.current;
        activeGenerationIdRef.current = null;
        setIsLoading(false);
        if (generationId) {
            setSessions(prev => prev.map(sess =>
                sess.id === generationId ? {
                    ...sess,
                    artifacts: sess.artifacts.map(a =>
                        a.status === 'streaming' ? { ...a, status: 'error', phase: 'stopped', finishedAt: Date.now(), error: 'Generation stopped. You can retry this direction.' } : a
                    )
                } : sess
            ));
        }
        showToast('Stopped');
    };

    const retryArtifact = useCallback(async (artifactId: string) => {
        const session = sessions.find((candidate) => candidate.artifacts.some((artifact) => artifact.id === artifactId));
        const artifactIndex = session?.artifacts.findIndex((artifact) => artifact.id === artifactId) ?? -1;
        const artifact = artifactIndex >= 0 ? session?.artifacts[artifactIndex] : undefined;
        if (!session || !artifact) return;
        if (!apiKey) {
            openApiKeyModal(activeTextModel.provider);
            return;
        }

        abortControllerRef.current?.abort();
        const controller = new AbortController();
        abortControllerRef.current = controller;
        activeGenerationIdRef.current = session.id;
        setIsLoading(true);

        const direction = artifact.direction || FALLBACK_DESIGN_DIRECTIONS[artifactIndex % FALLBACK_DESIGN_DIRECTIONS.length];
        const previousHtml = artifact.html;
        const startedAt = Date.now();
        setSessions((current) => current.map((candidate) => candidate.id !== session.id ? candidate : {
            ...candidate,
            artifacts: candidate.artifacts.map((item) => item.id !== artifactId ? item : {
                ...item,
                styleName: direction.name,
                direction,
                modelId: textModelId,
                status: 'streaming',
                phase: 'generating',
                html: '',
                error: undefined,
                startedAt,
                finishedAt: undefined,
                attempts: (item.attempts || 1) + 1,
            }),
        }));

        let accumulatedHtml = '';
        try {
            const client = createTextClient({ modelId: textModelId, apiKey });
            const theme = selectedTheme.id !== 'default'
                ? `${selectedTheme.name}: ${selectedTheme.colors.join(', ')}. ${selectedTheme.description}`
                : undefined;
            const brief = createDesignBriefFromPrompt(session.prompt, 'laptop', theme);
            const references = toGeminiReferenceManifest(referenceImages);
            let lastUiUpdate = 0;
            for await (const text of client.streamArtifact(brief, direction, references, controller.signal)) {
                if (controller.signal.aborted || activeGenerationIdRef.current !== session.id) return;
                accumulatedHtml += text;
                const now = Date.now();
                if (now - lastUiUpdate < 50) continue;
                lastUiUpdate = now;
                setSessions((current) => current.map((candidate) => candidate.id !== session.id ? candidate : {
                    ...candidate,
                    artifacts: candidate.artifacts.map((item) => item.id === artifactId ? { ...item, html: accumulatedHtml } : item),
                }));
            }

            let finalHtml = accumulatedHtml.trim()
                .replace(/^```html\s*/i, '')
                .replace(/^```\s*/, '')
                .replace(/```\s*$/, '');
            references.forEach((reference, index) => {
                if (reference.placeholder && referenceImages[index]) {
                    finalHtml = finalHtml.split(reference.placeholder).join(referenceImages[index].dataUrl);
                }
            });
            finalHtml = normalizeArtifactHtml(finalHtml, direction.name, { requireComplete: true });
            if (!finalHtml) throw new Error(`${activeTextModel.label} returned an incomplete artifact. Retry this direction.`);

            setSessions((current) => current.map((candidate) => candidate.id !== session.id ? candidate : {
                ...candidate,
                artifacts: candidate.artifacts.map((item) => item.id === artifactId ? {
                    ...item,
                    html: finalHtml,
                    status: 'complete',
                    phase: 'complete',
                    finishedAt: Date.now(),
                    error: undefined,
                } : item),
            }));
            showToast(`${direction.name} finished`);
        } catch (error) {
            if (!controller.signal.aborted) {
                setSessions((current) => current.map((candidate) => candidate.id !== session.id ? candidate : {
                    ...candidate,
                    artifacts: candidate.artifacts.map((item) => item.id === artifactId ? {
                        ...item,
                        html: accumulatedHtml || previousHtml,
                        status: 'error',
                        phase: 'failed',
                        finishedAt: Date.now(),
                        error: generationFailureMessage(error),
                    } : item),
                }));
            }
        } finally {
            if (abortControllerRef.current === controller) abortControllerRef.current = null;
            if (activeGenerationIdRef.current === session.id) activeGenerationIdRef.current = null;
            setIsLoading(false);
        }
    }, [activeTextModel.label, activeTextModel.provider, apiKey, openApiKeyModal, referenceImages, selectedTheme, sessions, setSessions, showToast, textModelId]);

    const repairResponsiveArtifact = useCallback(async (artifactId: string, overflowX: number) => {
        const session = sessions.find((candidate) => candidate.artifacts.some((artifact) => artifact.id === artifactId));
        const artifactIndex = session?.artifacts.findIndex((artifact) => artifact.id === artifactId) ?? -1;
        const artifact = artifactIndex >= 0 ? session?.artifacts[artifactIndex] : undefined;
        if (!session || !artifact) return;
        if (!apiKey) {
            openApiKeyModal(activeTextModel.provider);
            return;
        }

        const viewport = getViewport(artifact.viewportId);
        const direction = artifact.direction || FALLBACK_DESIGN_DIRECTIONS[artifactIndex % FALLBACK_DESIGN_DIRECTIONS.length];
        const controller = new AbortController();
        abortControllerRef.current?.abort();
        abortControllerRef.current = controller;
        activeGenerationIdRef.current = session.id;
        setIsLoading(true);
        setSessions((current) => current.map((candidate) => candidate.id !== session.id ? candidate : {
            ...candidate,
            artifacts: candidate.artifacts.map((item) => item.id === artifactId ? {
                ...item,
                status: 'streaming',
                phase: 'generating',
                error: undefined,
                startedAt: Date.now(),
                finishedAt: undefined,
                attempts: (item.attempts || 1) + 1,
            } : item),
        }));

        try {
            const client = createTextClient({ modelId: textModelId, apiKey });
            const brief = createDesignBriefFromPrompt(session.prompt, 'laptop');
            const html = await client.generateVariation({
                brief,
                direction,
                references: [],
                currentHtml: artifact.html,
                instruction: `Repair responsive layout at ${viewport.width} by ${viewport.height} CSS pixels. The measured page is ${overflowX}px too wide. Preserve content, visual identity, and interactions. Remove horizontal page overflow by making rigid grids, forms, navigation, tables, and media reflow within the viewport. Do not hide required content.`,
                memory: (session.memory || []).map((entry) => entry.text),
            }, controller.signal);
            const normalized = normalizeArtifactHtml(html, direction.name, { requireComplete: true });
            if (!normalized) throw new Error(`${activeTextModel.label} returned an incomplete responsive repair. Retry this direction.`);
            setSessions((current) => current.map((candidate) => candidate.id !== session.id ? candidate : {
                ...candidate,
                artifacts: candidate.artifacts.map((item) => item.id === artifactId ? {
                    ...item,
                    html: normalized,
                    status: 'complete',
                    phase: 'complete',
                    finishedAt: Date.now(),
                } : item),
            }));
            showToast(`Repaired for ${viewport.label}`);
        } catch (error) {
            if (!controller.signal.aborted) {
                setSessions((current) => current.map((candidate) => candidate.id !== session.id ? candidate : {
                    ...candidate,
                    artifacts: candidate.artifacts.map((item) => item.id === artifactId ? {
                        ...item,
                        html: artifact.html,
                        status: 'error',
                        phase: 'failed',
                        finishedAt: Date.now(),
                        error: generationFailureMessage(error),
                    } : item),
                }));
            }
        } finally {
            if (abortControllerRef.current === controller) abortControllerRef.current = null;
            if (activeGenerationIdRef.current === session.id) activeGenerationIdRef.current = null;
            setIsLoading(false);
        }
    }, [activeTextModel.label, activeTextModel.provider, apiKey, openApiKeyModal, sessions, setSessions, showToast, textModelId]);

    const handleSurpriseMe = () => {
        const currentPrompt = placeholders[placeholderIndex];
        setInputValue(currentPrompt);
        handleSendMessage(currentPrompt);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === 'Enter' && !event.shiftKey && !isLoading) {
            event.preventDefault();
            handleSendMessage();
        } else if (event.key === 'Tab' && !inputValue && !isLoading) {
            event.preventDefault();
            setInputValue(placeholders[placeholderIndex]);
        }
    };

    // Visual editing helpers
    const pushHistory = useCallback((artifactId: string, html: string) => {
        setHistoryByArtifact((current) => {
            const next = new Map(current);
            const existing = current.get(artifactId);
            const past = [...(existing?.past || []), html].slice(-25);
            next.set(artifactId, { past, future: [] });
            return next;
        });
    }, [setHistoryByArtifact]);

    const applyArtifactHtml = useCallback((artifactId: string, nextHtml: string) => {
        if (!currentSession) return;
        const current = currentSession.artifacts.find((a) => a.id === artifactId);
        if (!current) return;
        const normalized = normalizeArtifactHtml(nextHtml, current.styleName);
        if (!normalized) return;
        pushHistory(artifactId, current.html);
        setSessions((prev) =>
            prev.map((s) =>
                s.id === currentSession.id
                    ? { ...s, artifacts: s.artifacts.map((a) => (a.id === artifactId ? { ...a, html: normalized, status: 'complete', phase: 'complete', error: undefined } : a)) }
                    : s
            )
        );
    }, [currentSession, pushHistory, setSessions]);

    const focusedHistory = focusedArtifact ? historyByArtifact.get(focusedArtifact.id) : undefined;
    const canUndo = Boolean(focusedHistory?.past.length);
    const canRedo = Boolean(focusedHistory?.future.length);

    const undoVisual = () => {
        if (!focusedArtifact) return;
        const entry = historyByArtifact.get(focusedArtifact.id);
        if (!entry || entry.past.length === 0) return;
        const prevHtml = entry.past[entry.past.length - 1];
        setHistoryByArtifact((current) => {
            const next = new Map(current);
            const latest = current.get(focusedArtifact.id);
            if (!latest?.past.length) return current;
            next.set(focusedArtifact.id, {
                past: latest.past.slice(0, -1),
                future: [...latest.future, focusedArtifact.html],
            });
            return next;
        });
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
        const entry = historyByArtifact.get(focusedArtifact.id);
        if (!entry || entry.future.length === 0) return;
        const nextHtml = entry.future[entry.future.length - 1];
        setHistoryByArtifact((current) => {
            const next = new Map(current);
            const latest = current.get(focusedArtifact.id);
            if (!latest?.future.length) return current;
            next.set(focusedArtifact.id, {
                past: [...latest.past, focusedArtifact.html].slice(-25),
                future: latest.future.slice(0, -1),
            });
            return next;
        });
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
        setVisualSelection(null);
        postToFocusedIframe({ type: 'flashui:clear-selection', artifactId: focusedArtifact.id });
        showToast('Text applied to the preview and exports');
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
        setVisualSelection(null);
        postToFocusedIframe({ type: 'flashui:clear-selection', artifactId: focusedArtifact.id });
        showToast('Styles applied to the preview and exports');
    };

    const runVisualAiEdit = async () => {
        if (!currentSession || !focusedArtifact || !visualSelection) return;
        const instruction = visualAiPrompt.trim();
        if (!instruction) return;
        if (!apiKey) {
            setVisualAiFeedback({ tone: 'error', message: `Connect ${activeTextModel.label} before applying an AI change.` });
            openApiKeyModal();
            return;
        }
        const selectedId = visualSelection.flashId;
        setIsLoading(true);
        setVisualAiFeedback({ tone: 'working', message: `${activeTextModel.shortLabel} is editing the selected element.` });
        const controller = new AbortController();
        abortControllerRef.current = controller;
        try {
            const client = createTextClient({ modelId: textModelId, apiKey });
            const direction = focusedArtifact.direction
                || FALLBACK_DESIGN_DIRECTIONS[(focusedArtifactIndex ?? 0) % FALLBACK_DESIGN_DIRECTIONS.length];
            const { ops } = await client.editArtifact({
                selectedId,
                selectedOuterHtml: visualSelection.outerHTML,
                selectedComputedStyles: visualSelection.computed,
                currentHtml: focusedArtifact.html,
                projectPrompt: currentSession.prompt,
                direction,
                memory: (currentSession.memory || []).map((entry) => entry.text),
                instruction,
            }, controller.signal);
            const result = applyVisualAiEdit({ html: focusedArtifact.html, selectedId, ops });
            if (!result.changed) {
                setVisualAiFeedback({ tone: 'error', message: result.summary });
                showToast('No selected-element change was applied');
                return;
            }

            applyArtifactHtml(focusedArtifact.id, result.html);
            setSessions((existingSessions) => existingSessions.map((session) => session.id !== currentSession.id ? session : {
                ...session,
                memory: rememberProjectInstruction(session.memory || [], instruction),
            }));
            setVisualAiPrompt('');
            setVisualAiFeedback({ tone: 'success', message: result.summary });
            if (result.deleted) setVisualSelection(null);
            showToast(result.summary);
        } catch (error: unknown) {
            if (!controller.signal.aborted) {
                setVisualAiFeedback({ tone: 'error', message: generationFailureMessage(error) });
                handleApiError(error);
            }
        } finally {
            if (abortControllerRef.current === controller) abortControllerRef.current = null;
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
        setVisualAiFeedback(null);
        // Show mobile warning if on small screen
        if (window.innerWidth <= 640) {
            showToast('Use desktop for better editing experience');
        } else {
            showToast('Click an element to edit');
        }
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
        const controller = new AbortController();
        abortControllerRef.current = controller;
        try {
            const client = createTextClient({ modelId: textModelId, apiKey });
            const brief = createDesignBriefFromPrompt(currentSession.prompt);
            const direction: DesignDirection = {
                ...FALLBACK_DESIGN_DIRECTIONS[0],
                name: artifact.styleName,
                rationale: `Preserve the existing ${artifact.styleName} direction while applying the requested refinement.`,
            };
            const generatedHtml = await client.generateVariation({
                brief,
                direction,
                references: [],
                currentHtml: artifact.html,
                instruction: chip.prompt,
                memory: (currentSession.memory || []).map((entry) => entry.text),
            }, controller.signal);

            const newHtml = normalizeArtifactHtml(generatedHtml, artifact.styleName, { requireComplete: true });
            if (!newHtml) throw new Error(`${activeTextModel.label} returned an incomplete design update. Retry the change.`);
            if (newHtml !== artifact.html) {
                applyArtifactHtml(artifact.id, newHtml);
                showToast(`Applied: ${chip.label}`);
            } else {
                showToast('No changes applied');
            }
        } catch (e: any) {
            if (!controller.signal.aborted) handleApiError(e);
        } finally {
            if (abortControllerRef.current === controller) abortControllerRef.current = null;
            setIsLoading(false);
        }
    };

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

    const handleShowProjectMemory = () => {
        if (!currentSession) return;
        setDrawerState({ isOpen: true, mode: 'memory', title: 'Project memory', data: null });
    };

    const forgetProjectMemory = (memoryId: string) => {
        if (!currentSession) return;
        setSessions((existing) => existing.map((session) => session.id !== currentSession.id ? session : {
            ...session,
            memory: (session.memory || []).filter((entry) => entry.id !== memoryId),
        }));
    };

    const clearProjectMemory = () => {
        if (!currentSession) return;
        setSessions((existing) => existing.map((session) => session.id !== currentSession.id ? session : {
            ...session,
            memory: [],
        }));
        showToast('Project memory cleared');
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

        const selectedImageModel = getImageGenerationModel(imageGenModel);
        const providerApiKey = getKey(selectedImageModel.provider);
        if (!providerApiKey) {
            openApiKeyModal(selectedImageModel.provider);
            return;
        }

        setImageGenError(null);
        setIsImageLoading(true);
        const controller = new AbortController();
        try {
            const images = selectedImageModel.provider === 'openai'
                ? (await generateOpenAIImage(providerApiKey, {
                    prompt,
                    size: openAIImageSize,
                    quality: openAIImageQuality,
                }, controller.signal)).map((image) => ({ mimeType: image.mimeType, data: image.base64 }))
                : extractInlineImages(await createGeminiClient(providerApiKey).generateImage({
                    model: imageGenModel as 'gemini-3.1-flash-image' | 'gemini-3-pro-image',
                    prompt,
                    aspectRatio: imageGenAspectRatio,
                    imageSize: imageGenResolution,
                }, controller.signal));
            if (images.length === 0) {
                setImageGenError('No image returned. Try a different prompt/model, and verify your API key has access to image generation.');
                return;
            }

            const createdAt = Date.now();
            const additions: GeneratedImage[] = images.map((img) => ({
                id: generateId(),
                dataUrl: `data:${img.mimeType};base64,${img.data}`,
                mimeType: img.mimeType,
                base64: img.data,
                prompt,
                model: imageGenModel,
                createdAt,
            }));
            const bounded = appendImagesWithinBudget(generatedImages, additions, {
                maxCount: 20,
                maxEncodedBytes: 40 * 1024 * 1024,
            });
            setGeneratedImages(bounded.items);
            showToast(bounded.evicted.length
                ? `Image generated; removed ${bounded.evicted.length} older image${bounded.evicted.length === 1 ? '' : 's'}`
                : 'Image generated');
        } catch (e: any) {
            const msg = String(e?.message || 'Image generation failed. Please try again.');
            setImageGenError(msg);
        } finally {
            setIsImageLoading(false);
        }
    };

    const useGeneratedImageAsReference = (img: Pick<GeneratedImage, 'dataUrl' | 'mimeType' | 'base64'>) => {
        if (referenceImages.length >= referenceLimit) {
            showToast(`Reference limit reached (${referenceLimit})`);
            return;
        }
        setReferenceImages((current) => [...current, {
            id: generateId(),
            dataUrl: img.dataUrl,
            mimeType: img.mimeType,
            base64: img.base64,
            name: `generated-reference-${current.length + 1}`,
            role: 'both',
        }]);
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

    const setArtifactViewport = (viewportId: PreviewViewportId) => {
        if (!currentSession || !focusedArtifact) return;
        setSessions((current) => current.map((session) => (
            session.id === currentSession.id
                ? {
                    ...session,
                    artifacts: session.artifacts.map((artifact) => (
                        artifact.id === focusedArtifact.id ? { ...artifact, viewportId } : artifact
                    )),
                }
                : session
        )));
    };

    const downloadFocusedPng = async () => {
        if (!focusedArtifact || focusedArtifact.status !== 'complete') return;
        try {
            const result = await captureArtifactPng({
                html: focusedArtifact.html,
                viewportId: focusedArtifact.viewportId || DEFAULT_VIEWPORT_ID,
                filename: `flash-ui-${focusedArtifact.viewportId || DEFAULT_VIEWPORT_ID}.png`,
            });
            showToast(result.warnings.length ? `PNG downloaded with ${result.warnings.length} fidelity warning(s)` : 'PNG downloaded');
        } catch (error) {
            showToast(error instanceof Error ? error.message : 'PNG capture failed');
        }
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
        setThemeDropdownOpen(false);
        setDrawerState((s) => ({ ...s, isOpen: false }));
        setTimeout(() => inputRef.current?.focus(), 100);
    };

    const confirmDestructiveAction = async () => {
        const action = pendingDestructiveAction;
        if (!action) return;
        setPendingDestructiveAction(null);
        if (action.kind === 'delete-session' && action.sessionId) {
            deleteSession(action.sessionId);
            setDrawerState({ isOpen: true, mode: 'history', title: 'History', data: null });
            showToast('Project deleted');
            return;
        }
        const cleared = await clearAllSessions();
        setHistoryByArtifact(new Map());
        setDrawerState((state) => ({ ...state, isOpen: false }));
        if (action.kind === 'wipe-all') {
            if (!cleared) return;
            wipeAllData();
            window.location.reload();
            return;
        }
        showToast('All projects cleared');
    };

    const confirmationCopy = pendingDestructiveAction?.kind === 'wipe-all'
        ? {
            title: 'Wipe all Flash UI data?',
            description: 'This removes your API key, consent choice, and every locally saved Flash UI project from this browser.',
            confirmLabel: 'Wipe all data',
        }
        : pendingDestructiveAction?.kind === 'clear-history'
            ? {
                title: 'Clear all projects?',
                description: 'Every locally saved project and its generated artifacts will be removed from this browser.',
                confirmLabel: 'Clear all projects',
            }
            : {
                title: 'Delete this project?',
                description: 'This project and all of its generated directions will be removed from this browser.',
                confirmLabel: 'Delete project',
            };

    const cancelDestructiveAction = () => {
        const returnToHistory = pendingDestructiveAction?.kind === 'clear-history'
            || pendingDestructiveAction?.kind === 'delete-session';
        setPendingDestructiveAction(null);
        if (returnToHistory) setDrawerState({ isOpen: true, mode: 'history', title: 'History', data: null });
    };

    const isLoadingDrawer = isLoadingVariations && drawerState.mode === 'variations' && variationSuggestions.length === 0 && componentVariations.length === 0;

    if (sharedPresentation) {
        return (
            <main className="shared-presentation" aria-label={sharedPresentation.styleName || 'Shared Flash UI design'}>
                <iframe
                    srcDoc={buildPreviewDocument(sharedPresentation.html)}
                    title={sharedPresentation.styleName || 'Shared Flash UI design'}
                    sandbox="allow-scripts"
                    referrerPolicy="no-referrer"
                />
                {sharedPresentation.includePrompt && sharedPresentation.prompt && (
                    <div className="shared-presentation-caption">{sharedPresentation.prompt}</div>
                )}
            </main>
        );
    }

    return (
        <>
            <Toast message={persistenceError || toastMessage} />

            <Header
                hasStarted={hasStarted}
                hasApiKey={hasAnyKey}
                showApiKeyButton={focusedArtifactIndex === null}
                onNewDesign={handleNewDesign}
                onShowHistory={handleShowHistory}
                onShowImages={handleShowImages}
                onOpenApiKeyModal={() => openApiKeyModal()}
            />

            <PrivacyModal
                isOpen={showPrivacyModal}
                onAccept={acceptConsent}
            />

            <ApiKeyModal
                isOpen={showApiKeyModal}
                onClose={closeApiKeyModal}
                inputValue={apiKeyInput}
                onInputChange={setApiKeyInput}
                rememberMe={apiKeyInputRememberMe}
                onRememberMeChange={setApiKeyInputRememberMe}
                onSave={async () => {
                    if (await saveApiKey(apiKeyInput, apiKeyInputRememberMe)) {
                        showToast('API key saved');
                    }
                }}
                onClear={() => {
                    clearApiKey();
                    showToast('API key removed');
                }}
                onWipeAll={() => {
                    closeApiKeyModal();
                    setPendingDestructiveAction({ kind: 'wipe-all' });
                }}
                hasExistingKey={Boolean(getKey(apiKeyProvider))}
                isValidating={isValidatingApiKey}
                validationError={apiKeyValidationError}
                provider={apiKeyProvider}
                connectedProviders={connectedProviders}
                onProviderChange={setApiKeyProvider}
            />

            <ErrorModal
                state={errorModal}
                onClose={hideError}
                onChangeApiKey={() => {
                    hideError();
                    openApiKeyModal(activeTextModel.provider);
                }}
                onRetry={lastPrompt ? () => handleSendMessage(lastPrompt) : undefined}
            />

            <KeyboardShortcutsModal
                isOpen={showShortcutsModal}
                onClose={() => setShowShortcutsModal(false)}
            />

            <ConfirmDialog
                isOpen={pendingDestructiveAction !== null}
                {...confirmationCopy}
                onCancel={cancelDestructiveAction}
                onConfirm={() => void confirmDestructiveAction()}
            />

            <Dialog
                isOpen={previewImage !== null}
                title={previewImage?.name || 'Image preview'}
                onClose={() => setPreviewImage(null)}
                contentClassName="modal-content image-preview-modal"
            >
                {previewImage && (
                    <>
                        <img src={previewImage.dataUrl} alt={previewImage.name} />
                        <div className="image-preview-name">{previewImage.name}</div>
                    </>
                )}
            </Dialog>

            <Dialog
                isOpen={sharePreview !== null}
                title="Share design"
                onClose={() => setSharePreview(null)}
                contentClassName="modal-content share-preview-modal"
            >
                {sharePreview && (
                    <>
                        <div className="share-preview-card">
                            <div className="share-preview-iframe">
                                <iframe srcDoc={buildPreviewDocument(sharePreview.html)} title="Share preview" sandbox="allow-scripts" referrerPolicy="no-referrer" />
                            </div>
                            <div className="share-preview-info">
                                <div className="share-preview-style">{sharePreview.styleName}</div>
                                <div className="share-preview-prompt">{sharePreview.prompt}</div>
                            </div>
                        </div>
                        <fieldset className="share-options">
                            <legend>Link experience</legend>
                            <label>
                                <input type="radio" name="share-mode" checked={shareMode === 'clean'} onChange={() => setShareMode('clean')} />
                                <span><strong>Clean presentation</strong><small>Only the design, with no editor controls or close button.</small></span>
                            </label>
                            <label>
                                <input type="radio" name="share-mode" checked={shareMode === 'editable'} onChange={() => setShareMode('editable')} />
                                <span><strong>Editable copy</strong><small>Loads the design into Flash UI so the recipient can continue.</small></span>
                            </label>
                            <label className="share-prompt-option">
                                <input type="checkbox" checked={shareIncludePrompt} onChange={(event) => setShareIncludePrompt(event.target.checked)} />
                                Include the original prompt in the link
                            </label>
                        </fieldset>
                        <button
                            className="share-copy-btn"
                            onClick={async () => {
                                const url = generateShareUrl(sharePreview.html, sharePreview.styleName, sharePreview.prompt, {
                                    mode: shareMode,
                                    includePrompt: shareIncludePrompt,
                                });
                                await copyToClipboard(url);
                                showToast('Link copied!');
                                setSharePreview(null);
                            }}
                        >
                            Copy Share Link
                        </button>
                    </>
                )}
            </Dialog>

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

                {drawerState.mode === 'memory' && (
                    <ProjectMemoryPanel
                        entries={currentSession?.memory || []}
                        onDelete={forgetProjectMemory}
                        onClear={clearProjectMemory}
                    />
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
                                        disabled={isLoadingVariations}
                                    >
                                        ↻ New ideas
                                    </button>
                                </div>
                                {variationSuggestions.map((s, i) => (
                                    <button
                                        key={i}
                                        className={`suggestion-card ${buildingVariation === s.name ? 'building' : ''}`}
                                        onClick={() => buildVariation(s)}
                                        disabled={isLoadingVariations}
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
                                        <button type="button" key={i} className="variation-card" onClick={() => applyVariation(v.html)}>
                                            <div className="variation-preview">
                                                <iframe srcDoc={buildPreviewDocument(v.html)} title={v.name} sandbox="allow-scripts" referrerPolicy="no-referrer" />
                                            </div>
                                            <div className="variation-label">{v.name}</div>
                                        </button>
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
                                        aria-label="Search saved projects"
                                        value={historyQuery}
                                        onChange={(e) => setHistoryQuery(e.target.value)}
                                        placeholder="Search prompts…"
                                    />
                                    <button className={`chip ${favoritesOnly ? 'active' : ''}`} onClick={() => setFavoritesOnly((v) => !v)} aria-pressed={favoritesOnly}>
                                        <StarIcon filled={favoritesOnly} /> Favorites
                                    </button>
                                </div>
                                <div className="history-actions">
                                    <button onClick={() => {
                                        setDrawerState((state) => ({ ...state, isOpen: false }));
                                        setPendingDestructiveAction({ kind: 'clear-history' });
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
                                                        setDrawerState((state) => ({ ...state, isOpen: false }));
                                                        setPendingDestructiveAction({ kind: 'delete-session', sessionId: s.id });
                                                    }}
                                                    aria-label={`Delete project: ${s.prompt}`}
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
                        openAIImageSize={openAIImageSize}
                        openAIImageQuality={openAIImageQuality}
                        isLoading={isImageLoading}
                        error={imageGenError}
                        images={generatedImages}
                        onPromptChange={setImageGenPrompt}
                        onModelChange={setImageGenModel}
                        onAspectRatioChange={setImageGenAspectRatio}
                        onResolutionChange={setImageGenResolution}
                        onOpenAIImageSizeChange={setOpenAIImageSize}
                        onOpenAIImageQualityChange={setOpenAIImageQuality}
                        onGenerate={handleGenerateImage}
                        onUseAsReference={useGeneratedImageAsReference}
                        onDownload={downloadGeneratedImage}
                        onClear={() => setGeneratedImages([])}
                        onDismissError={() => setImageGenError(null)}
                    />
                )}

                {drawerState.mode === 'export' && (
                    <ExportSheet
                        disabled={!focusedArtifact || focusedArtifact.status !== 'complete'}
                        onDownloadHtml={() => focusedArtifact && downloadHtml('flash-ui-export.html', focusedArtifact.html)}
                        onDownloadZip={async () => {
                            if (!currentSession) return;
                            try {
                                await downloadBatchAsZip(
                                    currentSession.artifacts.filter((artifact) => artifact.status === 'complete' && artifact.html),
                                    currentSession.prompt,
                                );
                                showToast('ZIP downloaded');
                            } catch {
                                showToast('ZIP export failed');
                            }
                        }}
                        onDownloadPng={() => void downloadFocusedPng()}
                        onOpenCodeSandbox={() => focusedArtifact && openInCodeSandbox(focusedArtifact.html)}
                        onOpenStackBlitz={() => focusedArtifact && openInStackBlitz(focusedArtifact.html)}
                        onDownloadTokens={() => {
                            if (!focusedArtifact) return;
                            downloadTokensAsJson(analyzeArtifactHtml(focusedArtifact.html).tokens);
                            showToast('Design tokens downloaded');
                        }}
                        onShareLink={() => {
                            if (!focusedArtifact || !currentSession) return;
                            setSharePreview({
                                html: focusedArtifact.html,
                                prompt: currentSession.prompt,
                                styleName: focusedArtifact.styleName,
                            });
                        }}
                        onExperimentalExport={(id) => {
                            if (!focusedArtifact) return;
                            const converters = {
                                react: convertToReact,
                                vue: convertToVue,
                                tailwind: convertToTailwind,
                                shadcn: convertToShadcn,
                                mui: convertToMUI,
                                chakra: convertToChakra,
                            };
                            const result = converters[id](focusedArtifact.html);
                            setExperimentalExportWarnings(result.warnings);
                            void copyText(result.code, `Experimental ${id} export copied; review ${result.warnings.length} warning(s)`);
                        }}
                        warnings={experimentalExportWarnings}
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
                                            <div className="inspect-card">
                                                <div className="inspect-label">Type sizes</div>
                                                <div className="token-list">{analysis.tokens.fontSizes.map((value) => <code key={value}>{value}</code>)}</div>
                                            </div>
                                            <div className="inspect-card">
                                                <div className="inspect-label">Radii &amp; shadows</div>
                                                <div className="token-list">
                                                    {[...analysis.tokens.radii, ...analysis.tokens.shadows].map((value) => <code key={value}>{value}</code>)}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="inspect-section">
                                        <div className="inspect-title">Accessibility</div>
                                        <div className="inspect-kv"><span>Document language</span><strong>{analysis.a11y.missingLang ? 'Missing' : 'Present'}</strong></div>
                                        <div className="inspect-kv"><span>Images missing alt</span><strong>{analysis.a11y.imagesMissingAlt}</strong></div>
                                        <div className="inspect-kv"><span>Controls missing labels</span><strong>{analysis.a11y.inputsMissingLabel}</strong></div>
                                        <div className="inspect-kv"><span>Unnamed buttons</span><strong>{analysis.a11y.buttonsMissingText}</strong></div>
                                    </div>
                                    <div className="inspect-section">
                                        <div className="inspect-title">Resources &amp; behavior</div>
                                        <div className="inspect-kv"><span>Scripts</span><strong>{analysis.resources.hasScriptTag ? 'Present' : 'None'}</strong></div>
                                        <div className="inspect-kv"><span>Forms</span><strong>{analysis.resources.hasForms ? 'Present (blocked in preview)' : 'None'}</strong></div>
                                        <div className="inspect-card">
                                            <div className="inspect-label">External hosts</div>
                                            <div className="token-list">
                                                {analysis.resources.externalHosts.length
                                                    ? analysis.resources.externalHosts.map((host) => <code key={host}>{host}</code>)
                                                    : <span className="drawer-hint">None</span>}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="inspect-section">
                                        <div className="inspect-title">Validation &amp; export warnings</div>
                                        {analysis.validation.findings.length ? (
                                            <div className="inspect-findings">
                                                {analysis.validation.findings.map((finding, index) => (
                                                    <div key={`${finding.code}-${index}`} className={`inspect-finding ${finding.severity}`}>
                                                        <strong>{finding.severity}</strong>
                                                        <span>{finding.message}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="inspect-ok">No validation findings.</div>
                                        )}
                                        {(analysis.resources.hasScriptTag || analysis.resources.hasForms || analysis.resources.externalHosts.length > 0) && (
                                            <p className="drawer-hint">Downloaded HTML is unsandboxed. Review scripts, forms, and external hosts before publishing it.</p>
                                        )}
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
                activeModelLabel={activeTextModel.shortLabel}
                aiFeedback={visualAiFeedback}
                onClose={() => setMode('chat')}
                onDraftChange={(draft) => setVisualEditDraft(d => ({ ...d, ...draft }))}
                onAiPromptChange={(prompt) => {
                    setVisualAiPrompt(prompt);
                    setVisualAiFeedback(null);
                }}
                onApplyText={applyDraftText}
                onApplyStyles={applyDraftStyles}
                onRunAiEdit={runVisualAiEdit}
                onDeleteSelected={deleteSelected}
                onUndo={undoVisual}
                onRedo={redoVisual}
                onToggleXray={() => setVisualXrayEnabled(v => !v)}
            />

            <main className="immersive-app">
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

                    {currentSessionIndex >= 0 && sessions.map((session, sIndex) => {
                        let positionClass = 'hidden';
                        if (sIndex === currentSessionIndex) positionClass = 'active-session';
                        else if (sIndex < currentSessionIndex) positionClass = 'past-session';
                        else if (sIndex > currentSessionIndex) positionClass = 'future-session';

                        return (
                            <div key={session.id} className={`session-group ${positionClass}`}>
                                <div className="artifact-grid" ref={sIndex === currentSessionIndex ? gridScrollRef : null}>
                                    {session.artifacts.map((artifact, aIndex) => {
                                        const isFocused = sIndex === currentSessionIndex && focusedArtifactIndex === aIndex;
                                        return (
                                            <ArtifactCard
                                                key={artifact.id}
                                                artifact={artifact}
                                                artifactIndex={aIndex}
                                                isFocused={isFocused}
                                                onFocusIndex={focusArtifactByIndex}
                                                onRetry={retryArtifact}
                                                onRepairResponsive={repairResponsiveArtifact}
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
                        viewportControl={focusedArtifact ? (
                            <ViewportSelector
                                value={focusedArtifact.viewportId || DEFAULT_VIEWPORT_ID}
                                onChange={setArtifactViewport}
                                disabled={isLoading || focusedArtifact.status !== 'complete'}
                            />
                        ) : null}
                        isVisualMode={mode === 'visual'}
                        showStyleChips={showStyleChips}
                        isFavorite={isFocusedFavorite}
                        moreDropdownOpen={dropdownOpen}
                        onGridView={() => setFocusedArtifactIndex(null)}
                        onToggleVisualMode={() => mode === 'visual' ? setMode('chat') : handleEnterVisualMode()}
                        onToggleStyleChips={() => setShowStyleChips(!showStyleChips)}
                        onToggleFavorite={toggleFavorite}
                        onOpenExport={() => {
                            setDrawerState({ isOpen: true, mode: 'export', title: 'Export', data: null });
                        }}
                        onOpenMemory={handleShowProjectMemory}
                        onToggleMoreDropdown={() => setDropdownOpen(!dropdownOpen)}
                        onGenerateVariations={() => { handleGenerateVariations(); setDropdownOpen(false); }}
                        onShowCode={() => { handleShowCode(); setDropdownOpen(false); }}
                        onShowInspect={() => { handleShowInspect(); setDropdownOpen(false); }}
                        onExportFigma={beginFigmaExport}
                        canExportFigma={focusedArtifact?.status === 'complete'}
                        isExportingFigma={pendingFigmaExport}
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
                <div className={`bottom-bar ${visualEditsEnabled ? 'is-visual-mode' : ''}`}>
                    {focusedArtifactIndex === null && (
                        <AttachmentTray
                            references={referenceImages}
                            maximum={referenceLimit}
                            disabled={isLoading}
                            onPreview={(reference) => setPreviewImage({ dataUrl: reference.dataUrl, name: reference.name })}
                            onRemove={removeReference}
                            onRoleChange={changeReferenceRole}
                        />
                    )}
                    <div className={`input-container ${isLoading ? 'loading' : ''}`}>
                        <div className="composer-primary">
                            <div className="input-field-wrap">
                                {!isLoading ? (
                                    <textarea
                                        ref={inputRef}
                                        className="input-field"
                                        value={inputValue}
                                        placeholder={placeholders[placeholderIndex]}
                                        rows={1}
                                        onChange={(event) => setInputValue(event.target.value)}
                                        onKeyDown={handleKeyDown}
                                        disabled={isLoading}
                                        aria-label={focusedArtifactIndex === null ? 'Describe the interface to generate' : 'Describe a change to this design'}
                                    />
                                ) : (
                                    <div className="loading-indicator" role="status" aria-live="polite">
                                        <span className="loading-text">{focusedArtifactIndex !== null ? lastPrompt : currentSession?.prompt || lastPrompt}</span>
                                        <ThinkingIcon />
                                    </div>
                                )}
                            </div>

                            {!isLoading ? (
                                <button className="send-btn" onClick={() => handleSendMessage()} disabled={!inputValue.trim()} aria-label="Send prompt">
                                    <ArrowUpIcon />
                                </button>
                            ) : (
                                <button className="send-btn" onClick={stopGeneration} aria-label="Stop generation">
                                    <StopIcon />
                                </button>
                            )}
                        </div>

                        <div className="composer-toolbar">
                            <div className="composer-tools">
                                {focusedArtifactIndex !== null ? (
                                    <button
                                        className={`visual-edit-btn ${mode === 'visual' ? 'active' : ''}`}
                                        onClick={() => mode === 'visual' ? setMode('chat') : handleEnterVisualMode()}
                                        title={mode === 'visual' ? 'Exit visual editing' : 'Edit the design visually'}
                                        aria-label={mode === 'visual' ? 'Exit visual editing' : 'Enter visual editing'}
                                    >
                                        <EditIcon />
                                        <span>{mode === 'visual' ? 'Exit visual' : 'Visual edit'}</span>
                                    </button>
                                ) : (
                                    <>
                                        <label className="attach-btn" title={referenceImages.length >= referenceLimit ? 'Reference limit reached' : 'Add reference images'}>
                                            <input
                                                type="file"
                                                aria-label="Attach reference images"
                                                accept="image/png,image/webp,image/jpeg"
                                                multiple
                                                onChange={(event) => {
                                                    const files = event.target.files;
                                                    if (files) void onReferenceFiles(Array.from(files));
                                                    event.target.value = '';
                                                }}
                                                disabled={isLoading || referenceImages.length >= referenceLimit}
                                            />
                                            <ImageIcon />
                                            <span>Add image</span>
                                        </label>

                                        <InputOptionsMenu
                                            prompts={sessions.map((session) => session.prompt)}
                                            selectedTheme={selectedTheme}
                                            onSelectPrompt={(prompt) => setInputValue(prompt)}
                                            onSelectTheme={(theme) => setSelectedTheme(theme)}
                                            disabled={isLoading}
                                        />
                                    </>
                                )}

                                <ModelPicker
                                    value={textModelId}
                                    connectedProviders={connectedProviders}
                                    onChange={chooseTextModel}
                                />
                            </div>
                            {focusedArtifact ? (
                                <span className="composer-context">
                                    Editing current design
                                    {(currentSession?.memory?.length || 0) > 0
                                        ? ` · ${currentSession?.memory?.length} remembered ${(currentSession?.memory?.length || 0) === 1 ? 'change' : 'changes'}`
                                        : ''}
                                </span>
                            ) : (
                                <span className="composer-key-hint">Enter to send · Shift + Enter for a new line</span>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </>
    );
}
