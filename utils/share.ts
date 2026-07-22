/**
 * Share Link utilities for Flash UI
 * Uses compressed URL encoding for sharing designs
 */

import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';

const SHARE_VERSION = 1;
const MAX_ENCODED_SHARE_LENGTH = 30_000;
const MAX_DECOMPRESSED_SHARE_LENGTH = 300_000;
const MAX_HTML_LENGTH = 250_000;
const MAX_PROMPT_LENGTH = 20_000;
const MAX_STYLE_NAME_LENGTH = 200;

export interface ShareData {
    prompt: string;
    html: string;
    styleName: string;
    version: number;
}

export interface SharedDesign extends ShareData {
    timestamp: number;
}

/**
 * Minify HTML to reduce URL size
 */
const minifyHtml = (html: string): string => {
    return html
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\s+/g, ' ')
        .replace(/>\s+</g, '><')
        .trim();
};

/**
 * Encode for URL
 */
export const encodeShareData = (data: Omit<ShareData, 'version'>): string => {
    const payload = JSON.stringify({
        p: data.prompt,
        h: minifyHtml(data.html),
        s: data.styleName,
        v: SHARE_VERSION
    });
    return compressToEncodedURIComponent(payload);
};

/**
 * Decode from URL
 */
export const decodeShareData = (encoded: string): ShareData | null => {
    try {
        if (!encoded || encoded.length > MAX_ENCODED_SHARE_LENGTH) return null;
        const json = decompressFromEncodedURIComponent(encoded);
        if (!json || json.length > MAX_DECOMPRESSED_SHARE_LENGTH) return null;
        const raw = JSON.parse(json);
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;

        const html = raw.html ?? raw.h;
        const prompt = raw.prompt ?? raw.p;
        const styleName = raw.styleName ?? raw.s ?? '';
        const version = raw.version ?? raw.v ?? SHARE_VERSION;

        if (
            typeof html !== 'string' ||
            typeof prompt !== 'string' ||
            typeof styleName !== 'string' ||
            typeof version !== 'number' ||
            version !== SHARE_VERSION ||
            !html ||
            !prompt ||
            html.length > MAX_HTML_LENGTH ||
            prompt.length > MAX_PROMPT_LENGTH ||
            styleName.length > MAX_STYLE_NAME_LENGTH
        ) {
            return null;
        }

        const data: ShareData = {
            html,
            prompt,
            styleName,
            version,
        };
        return data;
    } catch {
        return null;
    }
};

/**
 * Generate shareable URL with encoded data
 */
export const generateShareUrl = (
    html: string,
    styleName: string,
    prompt: string
): string => {
    const encoded = encodeShareData({ prompt, html, styleName });
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('share', encoded);
    return url.toString();
};

/**
 * Parse shared design from URL on page load
 */
export const parseSharedDesignFromUrl = (): SharedDesign | null => {
    const params = new URLSearchParams(window.location.search);
    const shareParam = params.get('share');
    if (!shareParam) return null;

    const data = decodeShareData(shareParam);
    if (!data) return null;

    return { ...data, timestamp: Date.now() };
};

/**
 * Clear the share parameter from the URL without reloading
 */
export const clearShareFromUrl = (): void => {
    const url = new URL(window.location.href);
    url.searchParams.delete('share');
    window.history.replaceState({}, '', url.toString());
};

/**
 * Check if URL has a share parameter
 */
export const hasShareInUrl = (): boolean => {
    const params = new URLSearchParams(window.location.search);
    return params.has('share');
};
