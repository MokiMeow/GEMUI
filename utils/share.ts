/**
 * Share Link utilities for Flash UI
 * - Localhost: Uses long URL with encoded data
 * - Production: Uses is.gd URL shortener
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
 * Check if running on localhost
 */
const isLocalhost = (): boolean => {
    const host = window.location.hostname;
    return host === 'localhost' || host === '127.0.0.1' || host.startsWith('192.168.');
};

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
 * Generate long shareable URL with encoded data
 */
export const generateLongShareUrl = (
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
 * Shorten URL using is.gd (for production only)
 */
const shortenWithIsGd = async (longUrl: string): Promise<string> => {
    try {
        const response = await fetch(
            `https://is.gd/create.php?format=json&url=${encodeURIComponent(longUrl)}`
        );
        if (!response.ok) throw new Error('Shortener failed');
        const data = await response.json();
        if (data.shorturl) {
            return data.shorturl;
        }
        throw new Error(data.errormessage || 'Unknown error');
    } catch {
        return longUrl;
    }
};

/**
 * Generate shareable URL
 * - Localhost: returns long URL (works across tabs)
 * - Production: returns short is.gd URL
 */
export const generateShortShareUrl = async (
    html: string,
    styleName: string,
    prompt: string
): Promise<string> => {
    const longUrl = generateLongShareUrl(html, styleName, prompt);

    // For localhost, just return the long URL
    if (isLocalhost()) {
        return longUrl;
    }

    // For production, use is.gd shortener
    return shortenWithIsGd(longUrl);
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
