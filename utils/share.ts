/**
 * Share Link utilities for Flash UI
 * Encodes/decodes design data for URL sharing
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
 * Encode artifact data to URL-safe compressed string
 */
export const encodeShareData = (data: Omit<ShareData, 'version'>): string => {
    const payload = JSON.stringify({ ...data, version: SHARE_VERSION });
    return compressToEncodedURIComponent(payload);
};

/**
 * Decode URL parameter to artifact data
 */
export const decodeShareData = (encoded: string): ShareData | null => {
    try {
        const json = decompressFromEncodedURIComponent(encoded);
        if (!json) return null;
        const data = JSON.parse(json) as ShareData;
        if (!data.html || !data.prompt) return null;
        return data;
    } catch {
        return null;
    }
};

/**
 * Generate full shareable URL for an artifact
 */
export const generateShareUrl = (
    html: string,
    styleName: string,
    prompt: string
): string => {
    const encoded = encodeShareData({ prompt, html, styleName });
    const url = new URL(window.location.href);
    // Clear existing params and hash
    url.search = '';
    url.hash = '';
    url.searchParams.set('share', encoded);
    return url.toString();
};

/**
 * Parse shared design from URL on page load
 * Returns null if no share parameter found or invalid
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
