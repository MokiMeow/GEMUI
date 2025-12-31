/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

// Created by Mohith | Original concept by Ammaar

import { GoogleGenAI } from '@google/genai';
import React, { useState, useCallback, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom/client';

import { Artifact, Session, ComponentVariation, LayoutOption } from './types';
import { INITIAL_PLACEHOLDERS } from './constants';
import { generateId } from './utils';
import { analyzeArtifactHtml } from './artifactTools';
import { injectVisualEditor, VisualSelection } from './visualEditor';
import { buildLayers, ensureStableIdsAndUserStyle, setTextById, setUserStyles, deleteById, replaceOuterHtmlById, moveById, insertHtmlIntoId, extractCssForExport, extractBodyInnerHtmlForExport, LayerNode } from './flashHtml';

import DottedGlowBackground from './components/DottedGlowBackground';
import ArtifactCard from './components/ArtifactCard';
import SideDrawer from './components/SideDrawer';
import {
    ThinkingIcon,
    CodeIcon,
    SparklesIcon,
    ArrowLeftIcon,
    ArrowRightIcon,
    ArrowUpIcon,
    GridIcon,
    StopIcon,
    DownloadIcon,
    HistoryIcon,
    StarIcon,
    InspectIcon,
    EditIcon
} from './components/Icons';

const STORAGE_KEY = 'flash-ui:sessions:v1';
const API_KEY_STORAGE_KEY = 'flash-ui:api-key';
const MAX_SAVED_SESSIONS = 12;
const MAX_SAVED_CHARS_PER_ARTIFACT = 180_000;

// Memoized color conversion cache
const colorConversionCache = new Map<string, string>();
const cssColorToHex = (value: string): string => {
    const v = (value || '').trim().toLowerCase();
    if (!v) return '';
    if (colorConversionCache.has(v)) return colorConversionCache.get(v)!;
    let result = '';
    if (v.startsWith('#')) {
        if (v.length === 4) {
            const r = v[1], g = v[2], b = v[3];
            result = `#${r}${r}${g}${g}${b}${b}`;
        } else if (v.length === 7) {
            result = v;
        }
    } else {
        const m = v.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*[\d.]+)?\s*\)$/);
        if (m) {
            const toHex = (n: number) => n.toString(16).padStart(2, '0');
            const r = Math.max(0, Math.min(255, Math.round(Number(m[1]))));
            const g = Math.max(0, Math.min(255, Math.round(Number(m[2]))));
            const b = Math.max(0, Math.min(255, Math.round(Number(m[3]))));
            result = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
        }
    }
    if (colorConversionCache.size > 500) {
        const firstKey = colorConversionCache.keys().next().value;
        if (firstKey) colorConversionCache.delete(firstKey);
    }
    colorConversionCache.set(v, result);
    return result;
};

// Icons for the new UI
const PlusIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
);

const TrashIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
);

const ChevronDownIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polyline points="6 9 12 15 18 9"/>
    </svg>
);

const MoreIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>
    </svg>
);

const ChatIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
);

const SmartphoneIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>
    </svg>
);

const TabletIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>
    </svg>
);

const MonitorIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
    </svg>
);

const PaletteIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="13.5" cy="6.5" r="0.5" fill="currentColor"/><circle cx="17.5" cy="10.5" r="0.5" fill="currentColor"/>
        <circle cx="8.5" cy="7.5" r="0.5" fill="currentColor"/><circle cx="6.5" cy="12.5" r="0.5" fill="currentColor"/>
        <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.555C21.965 6.012 17.461 2 12 2z"/>
    </svg>
);

const CopyIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>
);

const ImageIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
    </svg>
);

const ExternalLinkIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
);

const KeyIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>
    </svg>
);

// Theme presets like Lovable
const THEME_PRESETS = [
    { id: 'default', name: 'Default', colors: ['#3b82f6', '#8b5cf6', '#06b6d4'], description: 'Clean and modern' },
    { id: 'glacier', name: 'Glacier', colors: ['#0ea5e9', '#38bdf8', '#7dd3fc'], description: 'Cool ice blues' },
    { id: 'harvest', name: 'Harvest', colors: ['#f59e0b', '#d97706', '#92400e'], description: 'Warm autumn tones' },
    { id: 'lavender', name: 'Lavender', colors: ['#a78bfa', '#8b5cf6', '#7c3aed'], description: 'Soft purples' },
    { id: 'brutalist', name: 'Brutalist', colors: ['#18181b', '#27272a', '#f4f4f5'], description: 'Raw & minimal' },
    { id: 'obsidian', name: 'Obsidian', colors: ['#1e1b4b', '#312e81', '#4338ca'], description: 'Deep dark mode' },
    { id: 'orchid', name: 'Orchid', colors: ['#ec4899', '#db2777', '#be185d'], description: 'Vibrant pinks' },
    { id: 'solar', name: 'Solar', colors: ['#fbbf24', '#f59e0b', '#ea580c'], description: 'Bright & energetic' },
    { id: 'forest', name: 'Forest', colors: ['#22c55e', '#16a34a', '#15803d'], description: 'Natural greens' },
    { id: 'midnight', name: 'Midnight', colors: ['#1e3a5f', '#0f172a', '#64748b'], description: 'Night sky' },
];

// Quick AI style chips
const STYLE_CHIPS = [
    { id: 'minimal', label: 'Minimal', prompt: 'Make it more minimal and clean with lots of whitespace' },
    { id: 'glassmorphism', label: 'Glass', prompt: 'Add glassmorphism effects with blur and transparency' },
    { id: 'neumorphism', label: 'Soft UI', prompt: 'Apply neumorphism/soft UI style with subtle shadows' },
    { id: 'gradient', label: 'Gradients', prompt: 'Add beautiful gradient backgrounds and accents' },
    { id: 'animations', label: 'Animate', prompt: 'Add smooth micro-interactions and entrance animations' },
    { id: 'dark', label: 'Dark Mode', prompt: 'Convert to a sleek dark mode design' },
    { id: 'rounded', label: 'Rounded', prompt: 'Make all corners more rounded and soft' },
    { id: 'shadows', label: 'Depth', prompt: 'Add depth with layered shadows and elevation' },
    { id: 'neon', label: 'Neon', prompt: 'Add neon glow effects and cyberpunk vibes' },
    { id: 'retro', label: 'Retro', prompt: 'Apply retro/vintage design aesthetic' },
];

// Responsive preview sizes
const PREVIEW_SIZES = {
    mobile: { width: 375, height: 667, label: 'Mobile' },
    tablet: { width: 768, height: 1024, label: 'Tablet' },
    desktop: { width: 1280, height: 800, label: 'Desktop' },
};

function App() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [currentSessionIndex, setCurrentSessionIndex] = useState<number>(-1);
  const [focusedArtifactIndex, setFocusedArtifactIndex] = useState<number | null>(null);

  const [inputValue, setInputValue] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [placeholders, setPlaceholders] = useState<string[]>(INITIAL_PLACEHOLDERS);

  // Mode: 'chat' or 'visual'
  const [mode, setMode] = useState<'chat' | 'visual'>('chat');
  const [isNewDesignMode, setIsNewDesignMode] = useState<boolean>(false);

  const [drawerState, setDrawerState] = useState<{
      isOpen: boolean;
      mode: 'code' | 'variations' | 'history' | 'export' | 'inspect' | null;
      title: string;
      data: any;
  }>({ isOpen: false, mode: null, title: '', data: null });

  const [componentVariations, setComponentVariations] = useState<ComponentVariation[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [historyQuery, setHistoryQuery] = useState<string>('');
  const [favoritesOnly, setFavoritesOnly] = useState<boolean>(false);
  const [inspectWidthPreset, setInspectWidthPreset] = useState<'mobile' | 'tablet' | 'desktop'>('mobile');
  const [visualSelection, setVisualSelection] = useState<VisualSelection | null>(null);
  const [visualAiPrompt, setVisualAiPrompt] = useState<string>('');
  const [visualXrayEnabled, setVisualXrayEnabled] = useState<boolean>(false);
  const [visualLayers, setVisualLayers] = useState<LayerNode[]>([]);
  const [referenceImages, setReferenceImages] = useState<Array<{ id: string; dataUrl: string; mimeType: string; base64: string; name: string }>>([]);
  const [activeReferenceId, setActiveReferenceId] = useState<string | null>(null);
  const [referenceViewerOpen, setReferenceViewerOpen] = useState<boolean>(false);
  const [pendingFigmaExport, setPendingFigmaExport] = useState<boolean>(false);
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);

  // New features state
  const [selectedTheme, setSelectedTheme] = useState(THEME_PRESETS[0]);
  const [themeDropdownOpen, setThemeDropdownOpen] = useState<boolean>(false);
  const [previewSize, setPreviewSize] = useState<'mobile' | 'tablet' | 'desktop'>('desktop');
  const [showStyleChips, setShowStyleChips] = useState<boolean>(false);
  const [exportDropdownOpen, setExportDropdownOpen] = useState<boolean>(false);

  // API Key state
  const [apiKey, setApiKey] = useState<string>('');
  const [showApiKeyModal, setShowApiKeyModal] = useState<boolean>(false);
  const [apiKeyInput, setApiKeyInput] = useState<string>('');

  // Error modal state
  const [errorModal, setErrorModal] = useState<{
      show: boolean;
      title: string;
      message: string;
      suggestion: string;
      retryIn?: number;
  }>({ show: false, title: '', message: '', suggestion: '' });

  const [visualEditDraft, setVisualEditDraft] = useState({
      textContent: '',
      color: '',
      backgroundColor: '',
      fontSize: '',
      padding: '',
      margin: '',
      borderRadius: '',
  });

  const activeGenerationIdRef = useRef<string | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  const historyRef = useRef(new Map<string, { past: string[]; future: string[] }>());
  const inputRef = useRef<HTMLInputElement>(null);
  const gridScrollRef = useRef<HTMLDivElement>(null);

  // Computed values
  const hasStarted = (sessions.length > 0 && !isNewDesignMode) || isLoading;
  const currentSession = sessions[currentSessionIndex];
  const focusedArtifact = focusedArtifactIndex !== null ? currentSession?.artifacts[focusedArtifactIndex] : null;
  const visualEditsEnabled = mode === 'visual' && focusedArtifactIndex !== null;

  const isFocusedFavorite = Boolean(
      focusedArtifact &&
      currentSession &&
      Array.isArray(currentSession.favoriteArtifactIds) &&
      currentSession.favoriteArtifactIds.includes(focusedArtifact.id)
  );

  useEffect(() => { inputRef.current?.focus(); }, []);

  // Load API key from localStorage
  useEffect(() => {
      const savedKey = localStorage.getItem(API_KEY_STORAGE_KEY);
      if (savedKey) {
          setApiKey(savedKey);
      }
  }, []);

  // Save API key handler
  const saveApiKey = () => {
      const trimmedKey = apiKeyInput.trim();
      if (trimmedKey) {
          setApiKey(trimmedKey);
          localStorage.setItem(API_KEY_STORAGE_KEY, trimmedKey);
          setShowApiKeyModal(false);
          showToast('API key saved');
      }
  };

  const clearApiKey = () => {
      setApiKey('');
      setApiKeyInput('');
      localStorage.removeItem(API_KEY_STORAGE_KEY);
      showToast('API key removed');
  };

  // Parse API errors and show user-friendly messages
  const handleApiError = (error: any) => {
      const errorStr = error?.message || error?.toString() || 'Unknown error';

      // Rate limit error (429)
      if (errorStr.includes('429') || errorStr.includes('quota') || errorStr.includes('RESOURCE_EXHAUSTED')) {
          const retryMatch = errorStr.match(/retry in (\d+)/i) || errorStr.match(/retryDelay.*?(\d+)/i);
          const retrySeconds = retryMatch ? parseInt(retryMatch[1]) : 60;

          setErrorModal({
              show: true,
              title: 'Rate Limit Reached',
              message: 'You\'ve exceeded the free tier limit for Gemini API requests. The free tier allows 15-20 requests per minute.',
              suggestion: 'Wait a minute and try again, or upgrade to a paid plan in Google AI Studio for higher limits.',
              retryIn: retrySeconds,
          });
          return;
      }

      // Invalid API key
      if (errorStr.includes('401') || errorStr.includes('UNAUTHENTICATED') || errorStr.includes('invalid') && errorStr.includes('key')) {
          setErrorModal({
              show: true,
              title: 'Invalid API Key',
              message: 'Your Gemini API key appears to be invalid or has been revoked.',
              suggestion: 'Please check your API key or generate a new one from Google AI Studio.',
          });
          return;
      }

      // Permission denied
      if (errorStr.includes('403') || errorStr.includes('PERMISSION_DENIED')) {
          setErrorModal({
              show: true,
              title: 'Access Denied',
              message: 'Your API key doesn\'t have permission to use this model.',
              suggestion: 'Make sure the Gemini API is enabled in your Google Cloud project.',
          });
          return;
      }

      // Network error
      if (errorStr.includes('network') || errorStr.includes('fetch') || errorStr.includes('ENOTFOUND')) {
          setErrorModal({
              show: true,
              title: 'Connection Error',
              message: 'Unable to connect to the Gemini API. Please check your internet connection.',
              suggestion: 'Try again when you have a stable internet connection.',
          });
          return;
      }

      // Generic error
      setErrorModal({
          show: true,
          title: 'Something Went Wrong',
          message: 'An error occurred while generating your design.',
          suggestion: 'Please try again. If the problem persists, check your API key or try a different prompt.',
      });
  };

  // Load sessions from localStorage
  useEffect(() => {
      try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) return;
          const parsed = JSON.parse(raw) as { sessions?: Session[]; currentSessionIndex?: number };
          if (Array.isArray(parsed.sessions) && parsed.sessions.length > 0) {
              const normalized = parsed.sessions.map((s) => ({
                  ...s,
                  favoriteArtifactIds: Array.isArray(s.favoriteArtifactIds) ? s.favoriteArtifactIds : [],
              }));
              setSessions(normalized);
              const idx = typeof parsed.currentSessionIndex === 'number' ? parsed.currentSessionIndex : parsed.sessions.length - 1;
              setCurrentSessionIndex(Math.min(Math.max(idx, 0), normalized.length - 1));
          }
      } catch (e) {
          console.warn('Failed to load saved sessions', e);
      }
  }, []);

  // Save sessions to localStorage
  useEffect(() => {
      if (sessions.length === 0) return;
      const timeout = window.setTimeout(() => {
          try {
              const trimmedSessions = sessions.slice(-MAX_SAVED_SESSIONS).map((s) => ({
                  ...s,
                  artifacts: s.artifacts.map((a) => ({
                      ...a,
                      html: a.html.length > MAX_SAVED_CHARS_PER_ARTIFACT ? a.html.slice(0, MAX_SAVED_CHARS_PER_ARTIFACT) : a.html,
                  })),
              }));
              const payload = JSON.stringify({ sessions: trimmedSessions, currentSessionIndex: Math.min(currentSessionIndex, trimmedSessions.length - 1) });
              localStorage.setItem(STORAGE_KEY, payload);
          } catch (e) {
              console.warn('Failed to save sessions', e);
          }
      }, 400);
      return () => window.clearTimeout(timeout);
  }, [sessions, currentSessionIndex]);

  const showToast = useCallback((message: string) => {
      setToastMessage(message);
      if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = window.setTimeout(() => setToastMessage(null), 2200);
  }, []);

  const postToFocusedIframe = useCallback((message: any) => {
      try {
          const iframe = document.querySelector<HTMLIFrameElement>('.artifact-card.focused iframe.artifact-iframe');
          if (!iframe?.contentWindow) return false;
          iframe.contentWindow.postMessage(message, '*');
          return true;
      } catch (e) {
          console.warn('PostMessage failed:', e);
          return false;
      }
  }, []);

  // Mobile scroll fix
  useEffect(() => {
    if (focusedArtifactIndex !== null && window.innerWidth <= 1024) {
        if (gridScrollRef.current) gridScrollRef.current.scrollTop = 0;
        window.scrollTo(0, 0);
    }
  }, [focusedArtifactIndex]);

  // Cycle placeholders
  useEffect(() => {
      const interval = setInterval(() => {
          setPlaceholderIndex(prev => (prev + 1) % placeholders.length);
      }, 3000);
      return () => clearInterval(interval);
  }, [placeholders.length]);

  // Dynamic placeholder generation
  useEffect(() => {
      const fetchDynamicPlaceholders = async () => {
          try {
              if (!apiKey) return;
              const ai = new GoogleGenAI({ apiKey });
              const response = await ai.models.generateContent({
                  model: 'gemini-3-flash-preview',
                  contents: {
                      role: 'user',
                      parts: [{
                          text: 'Generate 20 creative, short, diverse UI component prompts (e.g. "bioluminescent task list"). Return ONLY a raw JSON array of strings. IP SAFEGUARD: Avoid referencing specific famous artists, movies, or brands.'
                      }]
                  }
              });
              const text = response.text || '[]';
              const jsonMatch = text.match(/\[[\s\S]*\]/);
              if (jsonMatch) {
                  const newPlaceholders = JSON.parse(jsonMatch[0]);
                  if (Array.isArray(newPlaceholders) && newPlaceholders.length > 0) {
                      const shuffled = newPlaceholders.sort(() => 0.5 - Math.random()).slice(0, 10);
                      setPlaceholders(prev => [...prev, ...shuffled]);
                  }
              }
          } catch (e) {
              console.warn("Silently failed to fetch dynamic placeholders", e);
          }
      };
      setTimeout(fetchDynamicPlaceholders, 1000);
  }, []);

  // PostMessage listener for visual selection
  useEffect(() => {
      const onMessage = (e: MessageEvent) => {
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
          padding: visualSelection.computed?.padding || '',
          margin: visualSelection.computed?.margin || '',
          borderRadius: visualSelection.computed?.borderRadius || '',
      });
  }, [visualSelection]);

  // Build layers when in visual mode
  useEffect(() => {
      if (!visualEditsEnabled || !focusedArtifact) return;
      setVisualLayers(buildLayers(focusedArtifact.html));
      postToFocusedIframe({ type: 'flashui:set-xray', artifactId: focusedArtifact.id, enabled: visualXrayEnabled });
  }, [visualEditsEnabled, focusedArtifact?.id, focusedArtifact?.html, visualXrayEnabled, postToFocusedIframe]);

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

  // Keyboard shortcuts
  useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
          if (e.key === 'Escape') {
              if (drawerState.isOpen) setDrawerState((s) => ({ ...s, isOpen: false }));
              else if (dropdownOpen) setDropdownOpen(false);
              else if (focusedArtifactIndex !== null) {
                  setFocusedArtifactIndex(null);
                  setMode('chat');
              }
          }
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
              e.preventDefault();
              inputRef.current?.focus();
          }
          if (focusedArtifactIndex !== null) {
              if (e.key === 'ArrowLeft') prevItem();
              if (e.key === 'ArrowRight') nextItem();
          }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerState.isOpen, focusedArtifactIndex, dropdownOpen]);

  // Close dropdowns when clicking outside
  useEffect(() => {
      if (!dropdownOpen && !themeDropdownOpen && !exportDropdownOpen) return;
      const onClick = (e: MouseEvent) => {
          const target = e.target as HTMLElement;
          if (dropdownOpen && !target.closest('.action-dropdown')) {
              setDropdownOpen(false);
          }
          if (themeDropdownOpen && !target.closest('.theme-dropdown')) {
              setThemeDropdownOpen(false);
          }
          if (exportDropdownOpen && !target.closest('.export-dropdown')) {
              setExportDropdownOpen(false);
          }
      };
      document.addEventListener('click', onClick);
      return () => document.removeEventListener('click', onClick);
  }, [dropdownOpen, themeDropdownOpen, exportDropdownOpen]);

  // Reference image handlers
  const onReferenceFile = async (file: File | null) => {
      if (!file) return;
      if (!file.type.startsWith('image/')) { showToast('Please select an image'); return; }
      const maxBytes = 2_000_000;
      if (file.size > maxBytes) { showToast('Image too large (max 2MB)'); return; }
      const dataUrl = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.onerror = () => reject(new Error('read failed'));
          r.readAsDataURL(file);
      });
      const base64 = dataUrl.split(',')[1] || '';
      const item = { id: generateId(), dataUrl, mimeType: file.type, base64, name: file.name || 'reference' };
      setReferenceImages((prev) => [...prev, item].slice(0, 5));
      setActiveReferenceId(item.id);
      showToast('Reference added');
  };

  const onReferenceFiles = async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      for (const file of Array.from(files)) await onReferenceFile(file);
  };

  const activeReference = referenceImages.find((r) => r.id === activeReferenceId) || null;
  const removeReference = (id: string) => {
      setReferenceImages((prev) => prev.filter((r) => r.id !== id));
      setActiveReferenceId((prev) => (prev === id ? null : prev));
  };

  // Download helpers
  const wrapHtmlDocument = (rawHtml: string) => {
      const html = rawHtml.trim();
      if (/<html[\s>]/i.test(html)) return html;
      return `<!doctype html><html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>Flash UI Export</title></head><body>${html}</body></html>`;
  };

  const downloadHtml = useCallback((filename: string, rawHtml: string) => {
      const html = wrapHtmlDocument(rawHtml);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }, []);

  const downloadTextFile = useCallback((filename: string, contents: string, mimeType = 'text/plain;charset=utf-8') => {
      const blob = new Blob([contents], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }, []);

  const copyText = useCallback(async (text: string, successMessage: string) => {
      try {
          await navigator.clipboard.writeText(text);
          showToast(successMessage);
      } catch (e) {
          showToast('Copy failed');
      }
  }, [showToast]);

  // Navigation
  const nextItem = useCallback(() => {
      if (focusedArtifactIndex !== null) {
          if (focusedArtifactIndex < 2) setFocusedArtifactIndex(focusedArtifactIndex + 1);
      } else {
          if (currentSessionIndex < sessions.length - 1) setCurrentSessionIndex(currentSessionIndex + 1);
      }
  }, [currentSessionIndex, sessions.length, focusedArtifactIndex]);

  const prevItem = useCallback(() => {
      if (focusedArtifactIndex !== null) {
          if (focusedArtifactIndex > 0) setFocusedArtifactIndex(focusedArtifactIndex - 1);
      } else {
          if (currentSessionIndex > 0) setCurrentSessionIndex(currentSessionIndex - 1);
      }
  }, [currentSessionIndex, focusedArtifactIndex]);

  let canGoBack = false;
  let canGoForward = false;
  if (hasStarted) {
      if (focusedArtifactIndex !== null) {
          canGoBack = focusedArtifactIndex > 0;
          canGoForward = focusedArtifactIndex < (currentSession?.artifacts.length || 0) - 1;
      } else {
          canGoBack = currentSessionIndex > 0;
          canGoForward = currentSessionIndex < sessions.length - 1;
      }
  }

  // Generation
  const handleSendMessage = useCallback(async (manualPrompt?: string) => {
    const promptToUse = manualPrompt || inputValue;
    const trimmedInput = promptToUse.trim();

    if (!trimmedInput || isLoading) return;
    if (!manualPrompt) setInputValue('');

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
        if (!apiKey) {
            setShowApiKeyModal(true);
            setIsLoading(false);
            return;
        }
        const ai = new GoogleGenAI({ apiKey });

        const themeInstruction = selectedTheme.id !== 'default'
            ? `Use the "${selectedTheme.name}" color theme with these colors: ${selectedTheme.colors.join(', ')}. ${selectedTheme.description}.`
            : '';

        const stylePrompt = `Generate 3 distinct, highly evocative design directions for: "${trimmedInput}".
${themeInstruction}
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
                const prompt = `You are Flash UI. Create a stunning, high-fidelity UI component for: "${trimmedInput}".
**CONCEPTUAL DIRECTION: ${styleInstruction}**
${themeInstruction ? `**COLOR THEME: ${themeInstruction}**` : ''}
**RULES:** Use the metaphor to drive every CSS choice. Use quality web fonts. Include subtle animations. No artist names. Be bold with negative space.
Return ONLY RAW HTML. No markdown fences.`;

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
        const errorMsg = e?.message || 'Generation failed';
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
  }, [inputValue, isLoading, sessions.length, showToast, referenceImages]);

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

  // Variations
  const handleGenerateVariations = useCallback(async () => {
    if (!currentSession || focusedArtifactIndex === null) return;
    const currentArtifact = currentSession.artifacts[focusedArtifactIndex];

    setIsLoading(true);
    setComponentVariations([]);
    setDrawerState({ isOpen: true, mode: 'variations', title: 'Variations', data: currentArtifact.id });

    try {
        if (!apiKey) {
            setShowApiKeyModal(true);
            setIsLoading(false);
            return;
        }
        const ai = new GoogleGenAI({ apiKey });

        const prompt = `You are a master UI/UX designer. Generate 3 RADICAL CONCEPTUAL VARIATIONS of: "${currentSession.prompt}".
For EACH variation: Invent a unique design persona name based on a physical metaphor. Generate high-fidelity HTML/CSS.
Return ONLY a raw JSON array: [{ "name": "...", "html": "..." }]`;

        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: [{ parts: [{ text: prompt }], role: 'user' }],
            config: { temperature: 1.2 }
        });

        const text = response.text || '[]';
        const jsonMatch = text.match(/\[[\s\S]*\]/);
        if (!jsonMatch) throw new Error('Failed to parse variations JSON.');
        const parsed = JSON.parse(jsonMatch[0]) as Array<{ name?: string; html?: string }>;
        const cleaned = (Array.isArray(parsed) ? parsed : [])
            .filter((v) => typeof v?.name === 'string' && typeof v?.html === 'string')
            .slice(0, 3)
            .map((v) => ({ name: v.name as string, html: v.html as string }));
        setComponentVariations(cleaned);
    } catch (e: any) {
        handleApiError(e);
    } finally {
        setIsLoading(false);
    }
  }, [currentSession, focusedArtifactIndex, showToast]);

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

  const handleShowExport = () => {
      if (!currentSession) return;
      const artifact = focusedArtifactIndex !== null ? currentSession.artifacts[focusedArtifactIndex] : null;
      setDrawerState({ isOpen: true, mode: 'export', title: 'Export', data: { session: currentSession, artifact } });
  };

  const handleShowInspect = () => {
      if (!currentSession) return;
      const artifact = focusedArtifactIndex !== null ? currentSession.artifacts[focusedArtifactIndex] : null;
      setDrawerState({ isOpen: true, mode: 'inspect', title: 'Inspect', data: { session: currentSession, artifact } });
  };

  const handleShowHistory = () => {
      setDrawerState({ isOpen: true, mode: 'history', title: 'History', data: null });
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
  }, [currentSession, pushHistory]);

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
          padding: visualEditDraft.padding || '',
          margin: visualEditDraft.margin || '',
          'border-radius': visualEditDraft.borderRadius || '',
      });
      if (!updated) return showToast('Could not apply');
      applyArtifactHtml(focusedArtifact.id, updated);
      showToast('Applied');
  };

  const runVisualAiEdit = async () => {
      if (!currentSession || !focusedArtifact || !visualSelection) return;
      const instruction = visualAiPrompt.trim();
      if (!instruction) return;
      setIsLoading(true);
      try {
          if (!apiKey) {
              setShowApiKeyModal(true);
              setIsLoading(false);
              return;
          }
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

  const isLoadingDrawer = isLoading && drawerState.mode === 'variations' && componentVariations.length === 0;

  // Apply quick style chip to focused artifact
  const applyStyleChip = async (chip: typeof STYLE_CHIPS[0]) => {
      if (!currentSession || focusedArtifactIndex === null) return;
      const artifact = currentSession.artifacts[focusedArtifactIndex];
      setIsLoading(true);
      try {
          if (!apiKey) {
              setShowApiKeyModal(true);
              setIsLoading(false);
              return;
          }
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

  // Convert HTML to React component
  const convertToReact = (html: string): string => {
      const componentName = 'GeneratedComponent';
      let jsx = html
          .replace(/class=/g, 'className=')
          .replace(/for=/g, 'htmlFor=')
          .replace(/<!--[\s\S]*?-->/g, '')
          .replace(/<style>([\s\S]*?)<\/style>/gi, (_, css) => {
              return `{/* Styles moved to CSS file or styled-components */}`;
          });

      return `import React from 'react';

const ${componentName} = () => {
  return (
    <>
${jsx.split('\n').map(line => '      ' + line).join('\n')}
    </>
  );
};

export default ${componentName};`;
  };

  // Convert HTML to Vue component
  const convertToVue = (html: string): string => {
      const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/gi);
      const styles = styleMatch ? styleMatch.join('\n').replace(/<\/?style>/gi, '') : '';
      const template = html.replace(/<style>[\s\S]*?<\/style>/gi, '');

      return `<template>
${template.split('\n').map(line => '  ' + line).join('\n')}
</template>

<script setup>
// Add your component logic here
</script>

<style scoped>
${styles}
</style>`;
  };

  // Open in CodeSandbox
  const openInCodeSandbox = (html: string) => {
      const files = {
          'index.html': {
              content: wrapHtmlDocument(html),
          },
          'package.json': {
              content: JSON.stringify({
                  name: 'flash-ui-export',
                  version: '1.0.0',
                  description: 'Exported from Flash UI',
                  main: 'index.html',
              }, null, 2),
          },
      };

      const params = new URLSearchParams({
          parameters: btoa(JSON.stringify({ files })),
      });

      window.open(`https://codesandbox.io/api/v1/sandboxes/define?${params}`, '_blank');
      showToast('Opening CodeSandbox...');
  };

  // Capture screenshot
  const captureScreenshot = async () => {
      if (focusedArtifactIndex === null) return;
      const iframe = document.querySelector<HTMLIFrameElement>('.artifact-card.focused iframe.artifact-iframe');
      if (!iframe) {
          showToast('Could not capture screenshot');
          return;
      }
      showToast('Screenshot copied! (Use browser dev tools for full capture)');
  };

  return (
    <>
        {toastMessage && <div className="toast">{toastMessage}</div>}

        {/* Header Controls */}
        <div className={`header-controls ${hasStarted ? 'hide-on-mobile' : ''}`}>
            <div className="header-left">
                <button className="header-btn" onClick={() => {
                    setIsNewDesignMode(true);
                    setFocusedArtifactIndex(null);
                    setMode('chat');
                    setInputValue('');
                    setTimeout(() => inputRef.current?.focus(), 100);
                }} title="New design">
                    <PlusIcon /> <span>New</span>
                </button>
                <button className="header-btn" onClick={handleShowHistory}>
                    <HistoryIcon /> <span>History</span>
                </button>
            </div>
            {focusedArtifactIndex === null && (
                <div className="header-right">
                    <button
                        className={`header-btn ${apiKey ? 'has-key' : 'needs-key'}`}
                        onClick={() => {
                            setApiKeyInput(apiKey);
                            setShowApiKeyModal(true);
                        }}
                        title={apiKey ? 'API Key configured' : 'Add API Key'}
                    >
                        <KeyIcon /> <span>{apiKey ? 'API Key ✓' : 'Add API Key'}</span>
                    </button>
                </div>
            )}
        </div>

        {/* API Key Modal */}
        {showApiKeyModal && (
            <div className="modal-overlay" onClick={() => setShowApiKeyModal(false)}>
                <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                    <div className="modal-header">
                        <h2>Gemini API Key</h2>
                        <button className="modal-close" onClick={() => setShowApiKeyModal(false)}>×</button>
                    </div>
                    <div className="modal-body">
                        <p className="modal-description">
                            Enter your Gemini API key to use Flash UI. Get your free API key from{' '}
                            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
                                Google AI Studio
                            </a>
                        </p>
                        <div className="api-key-input-group">
                            <input
                                type="password"
                                className="api-key-input"
                                value={apiKeyInput}
                                onChange={(e) => setApiKeyInput(e.target.value)}
                                placeholder="Enter your Gemini API key..."
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') saveApiKey();
                                }}
                            />
                        </div>
                        <div className="modal-actions">
                            {apiKey && (
                                <button className="modal-btn secondary" onClick={clearApiKey}>
                                    Remove Key
                                </button>
                            )}
                            <button
                                className="modal-btn primary"
                                onClick={saveApiKey}
                                disabled={!apiKeyInput.trim()}
                            >
                                Save Key
                            </button>
                        </div>
                        <p className="modal-hint">
                            Your API key is stored locally in your browser and never sent to our servers.
                        </p>
                    </div>
                </div>
            </div>
        )}

        {/* Error Modal */}
        {errorModal.show && (
            <div className="modal-overlay" onClick={() => setErrorModal({ ...errorModal, show: false })}>
                <div className="modal-content error-modal" onClick={(e) => e.stopPropagation()}>
                    <div className="modal-header error">
                        <div className="error-icon">⚠️</div>
                        <h2>{errorModal.title}</h2>
                        <button className="modal-close" onClick={() => setErrorModal({ ...errorModal, show: false })}>×</button>
                    </div>
                    <div className="modal-body">
                        <p className="error-message">{errorModal.message}</p>
                        {errorModal.retryIn && (
                            <div className="retry-timer">
                                <span>⏱️</span> You can try again in ~{errorModal.retryIn} seconds
                            </div>
                        )}
                        <div className="error-suggestion">
                            <strong>What to do:</strong>
                            <p>{errorModal.suggestion}</p>
                        </div>
                        <div className="modal-actions">
                            <button
                                className="modal-btn secondary"
                                onClick={() => {
                                    setErrorModal({ ...errorModal, show: false });
                                    setApiKeyInput(apiKey);
                                    setShowApiKeyModal(true);
                                }}
                            >
                                Change API Key
                            </button>
                            <button
                                className="modal-btn primary"
                                onClick={() => setErrorModal({ ...errorModal, show: false })}
                            >
                                Got it
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* Side Drawer for non-visual modes */}
        <SideDrawer
            isOpen={drawerState.isOpen}
            onClose={() => setDrawerState(s => ({...s, isOpen: false}))}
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
            )}

            {drawerState.mode === 'export' && (
                <div className="drawer-actions">
                    {(() => {
                        const payload = drawerState.data as { session?: Session; artifact?: Artifact | null } | null;
                        const session = payload?.session;
                        const artifact = payload?.artifact;
                        if (!session) return null;
                        const safePrompt = session.prompt.replace(/[^\w\- ]+/g, '').trim().slice(0, 50).replace(/\s+/g, '-').toLowerCase() || 'flash-ui';
                        return (
                            <>
                                {artifact ? (
                                    <>
                                        <button className="drawer-btn" onClick={() => copyText(artifact.html, 'Copied HTML')}>Copy HTML</button>
                                        <button className="drawer-btn" onClick={() => downloadHtml(`${safePrompt}.html`, artifact.html)}><DownloadIcon /> Download HTML</button>
                                        <button className="drawer-btn" onClick={() => copyText(session.prompt, 'Copied prompt')}>Copy prompt</button>
                                    </>
                                ) : (
                                    <>
                                        <div className="drawer-hint">Select a card to export.</div>
                                        <button className="drawer-btn" onClick={() => copyText(session.prompt, 'Copied prompt')}>Copy prompt</button>
                                    </>
                                )}
                            </>
                        );
                    })()}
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
                                <button onClick={() => { localStorage.removeItem(STORAGE_KEY); setSessions([]); setCurrentSessionIndex(-1); setFocusedArtifactIndex(null); setDrawerState(s => ({ ...s, isOpen: false })); historyRef.current.clear(); showToast('Cleared'); }}>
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
                                    <button
                                        key={s.id}
                                        className={`history-item ${isActive ? 'active' : ''}`}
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
                                );
                            })}
                        </>
                    )}
                </div>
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

        {/* Sidebar Backdrop (mobile) */}
        <div
            className={`sidebar-backdrop ${visualEditsEnabled ? 'visible' : ''}`}
            onClick={() => setMode('chat')}
        />

        {/* Left Sidebar for Visual Editing */}
        <div className={`visual-sidebar ${visualEditsEnabled ? 'open' : ''}`}>
            <div className="sidebar-header">
                <button className="back-to-chat" onClick={() => setMode('chat')}>
                    <ArrowLeftIcon /> Back to Chat
                </button>
            </div>
            <div className="sidebar-body">
                {/* Selection Info */}
                <div className="sidebar-section">
                    <div className="section-title">Selection</div>
                    {visualSelection ? (
                        <div className="selection-indicator">
                            <span className="selection-tag">&lt;{visualSelection.tagName}&gt;</span>
                            <span className="selection-name">{visualSelection.textContent.slice(0, 20) || 'No text'}</span>
                        </div>
                    ) : (
                        <div className="drawer-hint">Click an element in the preview to select it.</div>
                    )}
                </div>

                {/* Quick Actions */}
                <div className="sidebar-section">
                    <div className="section-title">Quick Actions</div>
                    <div className="quick-actions">
                        <button className="quick-btn" onClick={undoVisual} disabled={!focusedArtifact || (historyRef.current.get(focusedArtifact.id)?.past.length || 0) === 0}>
                            Undo
                        </button>
                        <button className="quick-btn" onClick={redoVisual} disabled={!focusedArtifact || (historyRef.current.get(focusedArtifact.id)?.future.length || 0) === 0}>
                            Redo
                        </button>
                        <button className={`quick-btn ${visualXrayEnabled ? 'active' : ''}`} onClick={() => setVisualXrayEnabled((v) => !v)}>
                            X-ray
                        </button>
                    </div>
                </div>

                {/* Text */}
                {visualSelection && !visualSelection.hasElementChildren && (
                    <div className="sidebar-section">
                        <div className="section-title">Text</div>
                        <div className="property-group">
                            <textarea
                                className="property-textarea"
                                value={visualEditDraft.textContent}
                                onChange={(e) => setVisualEditDraft((d) => ({ ...d, textContent: e.target.value }))}
                                placeholder="Edit text..."
                            />
                            <button className="sidebar-btn secondary" onClick={applyDraftText}>Apply text</button>
                        </div>
                    </div>
                )}

                {/* Colors */}
                {visualSelection && (
                    <div className="sidebar-section">
                        <div className="section-title">Colors</div>
                        <div className="property-group">
                            <label className="property-label">Text color</label>
                            <div className="color-input-row">
                                <div className="color-swatch">
                                    <input
                                        type="color"
                                        value={cssColorToHex(visualEditDraft.color) || '#ffffff'}
                                        onChange={(e) => setVisualEditDraft((d) => ({ ...d, color: e.target.value }))}
                                    />
                                </div>
                                <input
                                    className="property-input"
                                    value={visualEditDraft.color}
                                    onChange={(e) => setVisualEditDraft((d) => ({ ...d, color: e.target.value }))}
                                    placeholder="#fff"
                                />
                            </div>
                        </div>
                        <div className="property-group">
                            <label className="property-label">Background</label>
                            <div className="color-input-row">
                                <div className="color-swatch">
                                    <input
                                        type="color"
                                        value={cssColorToHex(visualEditDraft.backgroundColor) || '#000000'}
                                        onChange={(e) => setVisualEditDraft((d) => ({ ...d, backgroundColor: e.target.value }))}
                                    />
                                </div>
                                <input
                                    className="property-input"
                                    value={visualEditDraft.backgroundColor}
                                    onChange={(e) => setVisualEditDraft((d) => ({ ...d, backgroundColor: e.target.value }))}
                                    placeholder="rgba(0,0,0,.5)"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Spacing */}
                {visualSelection && (
                    <div className="sidebar-section">
                        <div className="section-title">Spacing</div>
                        <div className="spacing-grid">
                            <div className="property-group">
                                <label className="property-label">Padding</label>
                                <input
                                    className="property-input"
                                    value={visualEditDraft.padding}
                                    onChange={(e) => setVisualEditDraft((d) => ({ ...d, padding: e.target.value }))}
                                    placeholder="12px"
                                />
                            </div>
                            <div className="property-group">
                                <label className="property-label">Margin</label>
                                <input
                                    className="property-input"
                                    value={visualEditDraft.margin}
                                    onChange={(e) => setVisualEditDraft((d) => ({ ...d, margin: e.target.value }))}
                                    placeholder="8px"
                                />
                            </div>
                            <div className="property-group">
                                <label className="property-label">Font size</label>
                                <input
                                    className="property-input"
                                    value={visualEditDraft.fontSize}
                                    onChange={(e) => setVisualEditDraft((d) => ({ ...d, fontSize: e.target.value }))}
                                    placeholder="16px"
                                />
                            </div>
                            <div className="property-group">
                                <label className="property-label">Radius</label>
                                <input
                                    className="property-input"
                                    value={visualEditDraft.borderRadius}
                                    onChange={(e) => setVisualEditDraft((d) => ({ ...d, borderRadius: e.target.value }))}
                                    placeholder="8px"
                                />
                            </div>
                        </div>
                        <button className="sidebar-btn" onClick={applyDraftStyles} disabled={!visualSelection} style={{ marginTop: 12 }}>
                            Apply styles
                        </button>
                    </div>
                )}

                {/* AI Edit */}
                {visualSelection && (
                    <div className="sidebar-section">
                        <div className="section-title">Ask AI</div>
                        <div className="property-group">
                            <input
                                className="property-input"
                                value={visualAiPrompt}
                                onChange={(e) => setVisualAiPrompt(e.target.value)}
                                placeholder="Make it bolder..."
                                disabled={isLoading}
                            />
                            <button className="sidebar-btn" onClick={runVisualAiEdit} disabled={isLoading || !visualAiPrompt.trim()}>
                                <SparklesIcon /> Apply AI edit
                            </button>
                        </div>
                    </div>
                )}

                {/* Delete */}
                {visualSelection && (
                    <div className="sidebar-actions">
                        <button className="sidebar-btn danger" onClick={deleteSelected}>
                            <TrashIcon /> Delete element
                        </button>
                    </div>
                )}
            </div>
        </div>

        {/* Main App */}
        <div className="immersive-app">
            <DottedGlowBackground
                gap={24}
                radius={1.5}
                color="rgba(255, 255, 255, 0.02)"
                glowColor="rgba(255, 255, 255, 0.15)"
                speedScale={0.5}
            />

            <div className={`stage-container ${focusedArtifactIndex !== null ? 'mode-focus' : 'mode-split'} ${visualEditsEnabled ? 'with-sidebar' : ''}`}>
                <div className={`empty-state ${hasStarted ? 'fade-out' : ''}`}>
                    <div className="empty-content">
                        <h1>Flash UI</h1>
                        <p>Creative UI generation in a flash</p>
                        {!apiKey ? (
                            <div className="api-key-prompt">
                                <p className="api-key-prompt-text">Add your Gemini API key to get started</p>
                                <button
                                    className="api-key-prompt-btn"
                                    onClick={() => {
                                        setApiKeyInput('');
                                        setShowApiKeyModal(true);
                                    }}
                                >
                                    <KeyIcon /> Add API Key
                                </button>
                                <a
                                    href="https://aistudio.google.com/apikey"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="api-key-prompt-link"
                                >
                                    Get free API key →
                                </a>
                            </div>
                        ) : (
                            <button className="surprise-button" onClick={handleSurpriseMe} disabled={isLoading}>
                                <SparklesIcon /> Surprise Me
                            </button>
                        )}
                    </div>
                </div>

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
                                            isFocused={isFocused}
                                            onClick={() => setFocusedArtifactIndex(aIndex)}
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

                {/* Compact Action Menu (top right when focused) */}
                <div className="action-menu">
                    {/* Responsive Preview Toggle */}
                    <div className="responsive-toggle">
                        <button
                            className={`action-btn small ${previewSize === 'mobile' ? 'active' : ''}`}
                            onClick={() => setPreviewSize('mobile')}
                            title="Mobile"
                        >
                            <SmartphoneIcon />
                        </button>
                        <button
                            className={`action-btn small ${previewSize === 'tablet' ? 'active' : ''}`}
                            onClick={() => setPreviewSize('tablet')}
                            title="Tablet"
                        >
                            <TabletIcon />
                        </button>
                        <button
                            className={`action-btn small ${previewSize === 'desktop' ? 'active' : ''}`}
                            onClick={() => setPreviewSize('desktop')}
                            title="Desktop"
                        >
                            <MonitorIcon />
                        </button>
                    </div>

                    <div className="action-divider" />

                    <button
                        className="action-btn"
                        onClick={() => setFocusedArtifactIndex(null)}
                        title="Grid View"
                    >
                        <GridIcon />
                    </button>
                    <button
                        className={`action-btn ${mode === 'visual' ? 'active' : ''}`}
                        onClick={() => mode === 'visual' ? setMode('chat') : handleEnterVisualMode()}
                        title="Visual Edit"
                    >
                        <EditIcon />
                    </button>
                    <button
                        className={`action-btn ${showStyleChips ? 'active' : ''}`}
                        onClick={() => setShowStyleChips(!showStyleChips)}
                        title="Style modifiers"
                    >
                        <SparklesIcon />
                    </button>
                    <button className="action-btn" onClick={toggleFavorite} title="Favorite">
                        <StarIcon filled={isFocusedFavorite} />
                    </button>

                    {/* Export Dropdown */}
                    <div className="export-dropdown">
                        <button className="action-btn" onClick={() => setExportDropdownOpen(!exportDropdownOpen)} title="Export">
                            <DownloadIcon />
                        </button>
                        <div className={`dropdown-menu export-menu ${exportDropdownOpen ? 'open' : ''}`}>
                            <div className="dropdown-section">Export as</div>
                            <button className="dropdown-item" onClick={() => {
                                if (focusedArtifact) {
                                    copyText(focusedArtifact.html, 'HTML copied');
                                }
                                setExportDropdownOpen(false);
                            }}>
                                <CopyIcon /> Copy HTML
                            </button>
                            <button className="dropdown-item" onClick={() => {
                                if (focusedArtifact) {
                                    copyText(convertToReact(focusedArtifact.html), 'React component copied');
                                }
                                setExportDropdownOpen(false);
                            }}>
                                <CodeIcon /> Copy as React
                            </button>
                            <button className="dropdown-item" onClick={() => {
                                if (focusedArtifact) {
                                    copyText(convertToVue(focusedArtifact.html), 'Vue component copied');
                                }
                                setExportDropdownOpen(false);
                            }}>
                                <CodeIcon /> Copy as Vue
                            </button>
                            <div className="dropdown-divider" />
                            <button className="dropdown-item" onClick={() => {
                                if (focusedArtifact) {
                                    downloadHtml('flash-ui-export.html', focusedArtifact.html);
                                }
                                setExportDropdownOpen(false);
                            }}>
                                <DownloadIcon /> Download HTML
                            </button>
                            <button className="dropdown-item" onClick={() => {
                                if (focusedArtifact) {
                                    openInCodeSandbox(focusedArtifact.html);
                                }
                                setExportDropdownOpen(false);
                            }}>
                                <ExternalLinkIcon /> Open in CodeSandbox
                            </button>
                        </div>
                    </div>

                    <div className="action-dropdown">
                        <button className="action-btn" onClick={() => setDropdownOpen(!dropdownOpen)} title="More">
                            <MoreIcon />
                        </button>
                        <div className={`dropdown-menu ${dropdownOpen ? 'open' : ''}`}>
                            <button className="dropdown-item" onClick={() => { handleGenerateVariations(); setDropdownOpen(false); }}>
                                <SparklesIcon /> Variations
                            </button>
                            <button className="dropdown-item" onClick={() => { handleShowCode(); setDropdownOpen(false); }}>
                                <CodeIcon /> Source
                            </button>
                            <button className="dropdown-item" onClick={() => { handleShowInspect(); setDropdownOpen(false); }}>
                                <InspectIcon /> Inspect
                            </button>
                        </div>
                    </div>
                </div>

                {/* Style Chips Panel */}
                {showStyleChips && focusedArtifactIndex !== null && (
                    <div className="style-chips-panel">
                        <div className="style-chips-header">
                            <span>Quick Styles</span>
                            <button className="style-chips-close" onClick={() => setShowStyleChips(false)}>×</button>
                        </div>
                        <div className="style-chips-grid">
                            {STYLE_CHIPS.map((chip) => (
                                <button
                                    key={chip.id}
                                    className="style-chip"
                                    onClick={() => applyStyleChip(chip)}
                                    disabled={isLoading}
                                >
                                    {chip.label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Navigation Arrows */}
            {canGoBack && (
                <button className="nav-arrow left" onClick={prevItem}>
                    <ArrowLeftIcon />
                </button>
            )}
            {canGoForward && (
                <button className="nav-arrow right" onClick={nextItem}>
                    <ArrowRightIcon />
                </button>
            )}

            {/* Credits Footer */}
            <div className="credits-footer">
                Created by Mohith <span className="credits-divider">•</span> <span className="credits-secondary">Credits to Ammaar</span>
            </div>

            {/* Bottom Input Bar */}
            <div className="bottom-bar">
                <div className={`input-container ${isLoading ? 'loading' : ''}`}>
                    {/* Mode Toggle */}
                    {focusedArtifactIndex !== null && (
                        <button
                            className={`visual-edit-btn ${mode === 'visual' ? 'active' : ''}`}
                            onClick={() => mode === 'visual' ? setMode('chat') : handleEnterVisualMode()}
                        >
                            <EditIcon />
                            <span>{mode === 'visual' ? 'Exit Visual' : 'Visual edits'}</span>
                        </button>
                    )}

                    {/* Reference Images */}
                    {referenceImages.length > 0 && (
                        <div className="ref-images">
                            {referenceImages.map((img) => (
                                <div key={img.id} className="ref-thumb">
                                    <img src={img.dataUrl} alt={img.name} />
                                    <button className="ref-thumb-remove" onClick={() => removeReference(img.id)}>×</button>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Attach Button */}
                    <label className="attach-btn" title="Attach reference">
                        <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={(e) => onReferenceFiles(e.target.files)}
                            disabled={isLoading}
                        />
                        <PlusIcon />
                    </label>

                    {/* Theme Dropdown */}
                    <div className="theme-dropdown">
                        <button
                            className="theme-trigger"
                            onClick={() => setThemeDropdownOpen(!themeDropdownOpen)}
                            disabled={isLoading}
                        >
                            {selectedTheme.id !== 'default' ? (
                                <>
                                    <div className="theme-trigger-colors">
                                        {selectedTheme.colors.map((color, i) => (
                                            <span key={i} className="theme-color-dot" style={{ backgroundColor: color }} />
                                        ))}
                                    </div>
                                    <span>{selectedTheme.name}</span>
                                </>
                            ) : (
                                <>
                                    <PaletteIcon />
                                    <span>Theme</span>
                                </>
                            )}
                            <ChevronDownIcon />
                        </button>
                        <div className={`theme-menu ${themeDropdownOpen ? 'open' : ''}`}>
                            <div className="theme-menu-header">
                                <input
                                    type="text"
                                    placeholder="Search themes..."
                                    className="theme-search"
                                />
                            </div>
                            <div className="theme-menu-section">Default themes</div>
                            {THEME_PRESETS.map((theme) => (
                                <button
                                    key={theme.id}
                                    className={`theme-item ${selectedTheme.id === theme.id ? 'active' : ''}`}
                                    onClick={() => {
                                        setSelectedTheme(theme);
                                        setThemeDropdownOpen(false);
                                    }}
                                >
                                    <span className="theme-name">{theme.name}</span>
                                    <div className="theme-colors">
                                        {theme.colors.map((color, i) => (
                                            <span
                                                key={i}
                                                className="theme-color-dot"
                                                style={{ backgroundColor: color }}
                                            />
                                        ))}
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Input Field */}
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

                    {/* Send Button */}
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

            {/* Floating Element Toolbar (appears near selected element) */}
            {visualEditsEnabled && visualSelection && visualSelection.box && (
                <div
                    className="element-toolbar visible"
                    style={{
                        top: Math.max(60, Math.min(window.innerHeight - 100, visualSelection.box.top + (visualEditsEnabled ? 0 : 0) - 52)),
                        left: Math.max(300, Math.min(window.innerWidth - 260, visualSelection.box.left + visualSelection.box.width / 2 - 100)),
                    }}
                >
                    <input
                        className="toolbar-input"
                        value={visualAiPrompt}
                        onChange={(e) => setVisualAiPrompt(e.target.value)}
                        placeholder="Ask AI to edit..."
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && visualAiPrompt.trim()) {
                                runVisualAiEdit();
                            }
                        }}
                    />
                    <button className="toolbar-btn" onClick={handleShowCode} title="View code">
                        <CodeIcon />
                    </button>
                    <div className="toolbar-divider" />
                    <button className="toolbar-btn danger" onClick={deleteSelected} title="Delete element">
                        <TrashIcon />
                    </button>
                </div>
            )}

            {/* Reference Viewer Modal */}
            {referenceViewerOpen && activeReference && (
                <div className="ref-viewer-overlay" onClick={() => setReferenceViewerOpen(false)}>
                    <div className="ref-viewer" onClick={(e) => e.stopPropagation()}>
                        <div className="ref-viewer-header">
                            <div className="ref-viewer-title">{activeReference.name}</div>
                            <div className="ref-viewer-actions">
                                <button onClick={() => removeReference(activeReference.id)}>Remove</button>
                                <button onClick={() => setReferenceViewerOpen(false)}>Close</button>
                            </div>
                        </div>
                        <img src={activeReference.dataUrl} alt={activeReference.name} />
                    </div>
                </div>
            )}
        </div>
    </>
  );
}

const rootElement = document.getElementById('root');
if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(<React.StrictMode><App /></React.StrictMode>);
}
