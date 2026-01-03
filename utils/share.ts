/**
 * Share Link utilities for Flash UI
 * Uses compressed URL encoding for sharing designs
 */

import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';

const SHARE_VERSION = 1;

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
        const json = decompressFromEncodedURIComponent(encoded);
        if (!json) return null;
        const raw = JSON.parse(json);
        const data: ShareData = {
            html: raw.html || raw.h || '',
            prompt: raw.prompt || raw.p || '',
            styleName: raw.styleName || raw.s || '',
            version: raw.version || raw.v || 1
        };
        if (!data.html || !data.prompt) return null;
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
